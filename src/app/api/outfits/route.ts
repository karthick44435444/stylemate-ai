import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/server/auth";

const createOutfitSchema = z.object({
  workspace_id: z.string().uuid(),
  name: z.string().min(1).max(160),
  occasion: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  product_ids: z.array(z.string().uuid()).default([]),
  generated_image_url: z.string().nullable().optional(),
  colour_explanation: z.string().nullable().optional(),
  styling_explanation: z.string().nullable().optional(),
  favourite: z.boolean().default(false)
});

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");

  let query = auth.ctx.supabase.from("outfits").select("*").order("created_at", { ascending: false });
  if (workspaceId) query = query.eq("workspace_id", workspaceId);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Failed to load saved outfits." }, { status: 500 });
  }

  return NextResponse.json({ outfits: data ?? [] });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const parsed = createOutfitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outfit payload." }, { status: 400 });
  }

  const { data, error } = await auth.ctx.supabase
    .from("outfits")
    .insert({
      ...parsed.data,
      user_id: auth.ctx.user.id
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to save outfit." }, { status: 500 });
  }

  return NextResponse.json({ outfit: data }, { status: 201 });
}
