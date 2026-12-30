import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/server/auth";
import { getDailyUsage } from "@/lib/server/daily-limits";
import { WARDROBE_CATEGORIES } from "@/types/domain";

const createItemSchema = z.object({
  workspace_id: z.string().uuid(),
  name: z.string().min(1).max(160),
  category: z.enum(WARDROBE_CATEGORIES),
  subcategory: z.string().nullable().optional(),
  original_image_url: z.string().min(1),
  processed_image_url: z.string().nullable().optional(),
  transparent_image_url: z.string().nullable().optional(),
  colour: z.string().nullable().optional(),
  secondary_colours: z.array(z.string()).default([]),
  pattern: z.string().nullable().optional(),
  material: z.string().nullable().optional(),
  style: z.string().nullable().optional(),
  fit: z.string().nullable().optional(),
  season: z.string().nullable().optional(),
  occasion: z.string().nullable().optional(),
  gender_category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative().nullable().optional(),
  sizes: z.array(z.string()).default([]),
  stock_quantity: z.number().int().nonnegative().nullable().optional(),
  collection_name: z.string().nullable().optional(),
  metadata_json: z.record(z.unknown()).default({})
});

function extractStoragePath(url: string | null | undefined, bucket: string): string | null {
  if (!url) return null;
  if (!url.startsWith("http") && !url.startsWith("data:") && !url.startsWith("blob:")) {
    return url;
  }
  const marker = `/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split("?")[0] ?? "");
}

// 1-hour in-memory signed URL cache so repeated wardrobe fetches stay fast
const SIGNED_URL_CACHE = new Map<string, { url: string; exp: number }>();
const SIGNED_URL_CACHE_TTL_MS = 60 * 60 * 1000;

/**
 * Automatically refreshes expired Supabase private signed URLs (7-day TTL) with in-memory
 * caching so old wardrobe photos always render quickly without repeated Storage API calls.
 */
async function refreshSignedUrlIfNeeded(
  supabase: { storage: { from: (b: string) => { createSignedUrl: (p: string, e: number) => Promise<{ data: { signedUrl: string } | null }> } } },
  url: string | null | undefined
): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith("data:")) return url;
  if (url.startsWith("blob:")) return null;
  const path = extractStoragePath(url, "wardrobe-images");
  if (!path) return url;
  const cached = SIGNED_URL_CACHE.get(path);
  if (cached && cached.exp > Date.now()) {
    return cached.url;
  }
  try {
    const { data } = await supabase.storage.from("wardrobe-images").createSignedUrl(path, 60 * 60 * 24 * 7);
    const fresh = data?.signedUrl ?? url;
    if (data?.signedUrl) {
      if (SIGNED_URL_CACHE.size > 500) SIGNED_URL_CACHE.clear();
      SIGNED_URL_CACHE.set(path, { url: fresh, exp: Date.now() + SIGNED_URL_CACHE_TTL_MS });
    }
    return fresh;
  } catch {
    return url;
  }
}

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const colour = searchParams.get("colour");
  const occasion = searchParams.get("occasion");
  const sort = searchParams.get("sort") ?? "newest";

  let query = auth.ctx.supabase.from("wardrobe_items").select("*");
  if (workspaceId) query = query.eq("workspace_id", workspaceId);
  if (category && category !== "All Items") query = query.eq("category", category);
  if (colour) query = query.ilike("colour", `%${colour}%`);
  if (occasion) query = query.ilike("occasion", `%${occasion}%`);
  if (search) query = query.or(`name.ilike.%${search}%,colour.ilike.%${search}%,description.ilike.%${search}%`);

  if (sort === "oldest") {
    query = query.order("created_at", { ascending: true });
  } else if (sort === "name") {
    query = query.order("name", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Failed to load wardrobe items." }, { status: 500 });
  }

  const items = await Promise.all(
    (data ?? []).map(async (item) => {
      const [transparent, processed, original] = await Promise.all([
        refreshSignedUrlIfNeeded(auth.ctx.supabase, item.transparent_image_url),
        refreshSignedUrlIfNeeded(auth.ctx.supabase, item.processed_image_url),
        refreshSignedUrlIfNeeded(auth.ctx.supabase, item.original_image_url)
      ]);
      const safeOriginal = original ?? processed ?? transparent ?? item.original_image_url;
      return {
        ...item,
        transparent_image_url: transparent,
        processed_image_url: processed,
        original_image_url: safeOriginal
      };
    })
  );

  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=60" } }
  );
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const parsed = createItemSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid wardrobe item data." },
      { status: 400 }
    );
  }

  const usage = await getDailyUsage(auth.ctx.user.id, auth.ctx.supabase);
  if (usage.uploadsRemaining <= 0) {
    return NextResponse.json(
      {
        error: `Daily upload limit reached (${usage.uploadsLimit}/${usage.uploadsLimit}). Upgrade your plan or try again tomorrow.`,
        code: "DAILY_UPLOAD_LIMIT",
        usage
      },
      { status: 429 }
    );
  }

  const { data, error } = await auth.ctx.supabase
    .from("wardrobe_items")
    .insert({
      ...parsed.data,
      user_id: auth.ctx.user.id
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to save clothing item." }, { status: 500 });
  }

  const updatedUsage = await getDailyUsage(auth.ctx.user.id, auth.ctx.supabase);
  return NextResponse.json({ item: data, usage: updatedUsage }, { status: 201 });
}
