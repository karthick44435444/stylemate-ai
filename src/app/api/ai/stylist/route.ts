import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/server/auth";
import { checkCredits, recordAiUsageAndDeduct } from "@/lib/server/credits";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { generateStylistRecommendations } from "@/lib/ai/stylist";
import { ProviderNotConfiguredError, ProviderRequestError, sanitizePublicAiError } from "@/lib/ai/errors";
import { getDailyUsage } from "@/lib/server/daily-limits";
import { CREDIT_COSTS } from "@/lib/plans";
import type { WardrobeItem } from "@/types/domain";

const bodySchema = z.object({
  prompt: z.string().min(2).max(600),
  workspaceId: z.string().uuid().optional(),
  weatherContext: z.string().max(160).optional()
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`stylist:${auth.ctx.user.id}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many stylist requests. Please slow down." }, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid styling request." }, { status: 400 });
  }

  const usage = await getDailyUsage(auth.ctx.user.id, auth.ctx.supabase);
  if (usage.chatsRemaining <= 0) {
    return NextResponse.json(
      {
        error: `Daily chat limit reached (${usage.chatsLimit}/${usage.chatsLimit}). Upgrade your plan or try again tomorrow.`,
        code: "DAILY_CHAT_LIMIT",
        usage
      },
      { status: 429 }
    );
  }

  const creditCheck = await checkCredits(auth.ctx.user.id, CREDIT_COSTS.stylist_recommendation);
  if (!creditCheck.allowed) {
    return NextResponse.json(
      { error: "Insufficient credits for AI Stylist requests.", code: "CREDITS_EXHAUSTED" },
      { status: 402 }
    );
  }

  const { data: profile } = await auth.ctx.supabase
    .from("profiles")
    .select("*")
    .eq("user_id", auth.ctx.user.id)
    .maybeSingle();

  const meas = (profile?.measurements_json as { preferred_fit?: string; gender?: string; age?: string } | null) ?? null;

  let query = auth.ctx.supabase.from("wardrobe_items").select("*").order("created_at", { ascending: false }).limit(120);
  if (parsed.data.workspaceId) {
    query = query.eq("workspace_id", parsed.data.workspaceId);
  }
  const { data: inventory, error: invErr } = await query;

  if (invErr) {
    return NextResponse.json({ error: "Unable to read wardrobe inventory." }, { status: 500 });
  }

  // Refresh signed URLs so images embedded in stylist responses always render cleanly
  const refreshUrl = async (url: string | null | undefined): Promise<string | null> => {
    if (!url || url.startsWith("data:") || url.startsWith("blob:")) return url ?? null;
    const marker = "/wardrobe-images/";
    const idx = url.indexOf(marker);
    if (idx === -1) return url;
    const storagePath = decodeURIComponent(url.slice(idx + marker.length).split("?")[0] ?? "");
    if (!storagePath) return url;
    try {
      const { data } = await auth.ctx.supabase.storage
        .from("wardrobe-images")
        .createSignedUrl(storagePath, 60 * 60 * 24 * 7);
      return data?.signedUrl ?? url;
    } catch {
      return url;
    }
  };

  const freshInventory = await Promise.all(
    ((inventory ?? []) as WardrobeItem[]).map(async (item) => {
      const [transparent, processed, original] = await Promise.all([
        refreshUrl(item.transparent_image_url),
        refreshUrl(item.processed_image_url),
        refreshUrl(item.original_image_url)
      ]);
      return {
        ...item,
        transparent_image_url: transparent,
        processed_image_url: processed,
        original_image_url: original ?? processed ?? transparent ?? item.original_image_url
      };
    })
  );

  try {
    const result = await generateStylistRecommendations({
      prompt: parsed.data.prompt,
      stylePreferences: (profile?.style_preferences as string[]) ?? [],
      fitPreference: meas?.preferred_fit,
      gender: (profile?.gender as string | null) ?? meas?.gender,
      age: (profile?.age as number | null) ?? meas?.age,
      weatherContext: parsed.data.weatherContext,
      inventory: freshInventory
    });

    if (result.provider !== "inventory-check") {
      await recordAiUsageAndDeduct({
        userId: auth.ctx.user.id,
        provider: result.provider,
        operation: "stylist_recommendation",
        credits: CREDIT_COSTS.stylist_recommendation,
        status: "succeeded"
      });
    }

    const updatedUsage = await getDailyUsage(auth.ctx.user.id, auth.ctx.supabase);
    return NextResponse.json({
      summary: result.summary,
      outfits: result.outfits,
      provider: "stylemate",
      usage: updatedUsage
    });
  } catch (err) {
    if (err instanceof ProviderNotConfiguredError) {
      return NextResponse.json(
        { error: "StyleMate AI is temporarily unavailable. Please try again later.", code: err.code },
        { status: 503 }
      );
    }

    await recordAiUsageAndDeduct({
      userId: auth.ctx.user.id,
      provider: err instanceof ProviderRequestError ? err.provider : "llm",
      operation: "stylist_recommendation",
      credits: 0,
      status: "failed"
    });

    const msg =
      err instanceof ProviderRequestError
        ? err.publicMessage
        : sanitizePublicAiError(err instanceof Error ? err.message : "");

    console.error("[/api/ai/stylist] failed:", {
      provider: err instanceof ProviderRequestError ? err.provider : "unknown",
      status: err instanceof ProviderRequestError ? err.status : undefined,
      message: err instanceof Error ? err.message : String(err)
    });

    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
