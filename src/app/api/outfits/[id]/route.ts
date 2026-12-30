import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/server/auth";

const updateSchema = z.object({
  name: z.string().min(1).max(160).optional(),
  favourite: z.boolean().optional(),
  occasion: z.string().nullable().optional(),
  description: z.string().nullable().optional()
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
    .from("outfits")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Outfit not found." }, { status: 404 });
  }

  return NextResponse.json({ outfit: data });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.ctx.supabase.from("outfits").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Could not delete outfit." }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
