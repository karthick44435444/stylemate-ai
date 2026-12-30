import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/server/auth";
import { WARDROBE_CATEGORIES } from "@/types/domain";

const updateSchema = z.object({
  name: z.string().min(1).max(160).optional(),
  category: z.enum(WARDROBE_CATEGORIES).optional(),
  subcategory: z.string().nullable().optional(),
  colour: z.string().nullable().optional(),
  pattern: z.string().nullable().optional(),
  material: z.string().nullable().optional(),
  style: z.string().nullable().optional(),
  fit: z.string().nullable().optional(),
  season: z.string().nullable().optional(),
  occasion: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative().nullable().optional(),
  sizes: z.array(z.string()).optional(),
  stock_quantity: z.number().int().nonnegative().nullable().optional(),
  collection_name: z.string().nullable().optional(),
  favourite: z.boolean().optional()
});

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { data, error } = await auth.ctx.supabase
    .from("wardrobe_items")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not update item." }, { status: 404 });
  }

  return NextResponse.json({ item: data });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.ctx.supabase.from("wardrobe_items").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Could not delete item." }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
