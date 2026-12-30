import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const [profile, workspaces, items, outfits, usage] = await Promise.all([
    auth.ctx.supabase.from("profiles").select("*").eq("user_id", auth.ctx.user.id).maybeSingle(),
    auth.ctx.supabase.from("workspaces").select("*"),
    auth.ctx.supabase.from("wardrobe_items").select("*"),
    auth.ctx.supabase.from("outfits").select("*"),
    auth.ctx.supabase.from("ai_usage").select("*")
  ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    user: { id: auth.ctx.user.id, email: auth.ctx.user.email },
    profile: profile.data,
    workspaces: workspaces.data ?? [],
    wardrobeItems: items.data ?? [],
    outfits: outfits.data ?? [],
    aiUsage: usage.data ?? []
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="stylemate-ai-export.json"'
    }
  });
}
