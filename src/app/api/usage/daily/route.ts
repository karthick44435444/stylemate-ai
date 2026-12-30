import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDailyUsage } from "@/lib/server/daily-limits";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const usage = await getDailyUsage(auth.ctx.user.id, auth.ctx.supabase);
  return NextResponse.json(
    { usage },
    { headers: { "Cache-Control": "private, max-age=10, stale-while-revalidate=30" } }
  );
}
