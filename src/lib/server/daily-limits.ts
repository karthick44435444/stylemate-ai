import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminSupabase } from "@/lib/supabase/server";

export const DAILY_FREE_UPLOAD_LIMIT = 10;
export const DAILY_FREE_CHAT_LIMIT = 15;

export interface DailyUsageSnapshot {
  plan: string;
  uploadsUsed: number;
  uploadsLimit: number;
  uploadsRemaining: number;
  chatsUsed: number;
  chatsLimit: number;
  chatsRemaining: number;
  resetsAt: string;
}

function getDayBounds(): { startIso: string; resetsAtIso: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const reset = new Date(start);
  reset.setDate(reset.getDate() + 1);
  return { startIso: start.toISOString(), resetsAtIso: reset.toISOString() };
}

export async function getDailyUsage(
  userId: string,
  fallbackClient?: SupabaseClient
): Promise<DailyUsageSnapshot> {
  const { startIso, resetsAtIso } = getDayBounds();
  const db = createAdminSupabase() ?? fallbackClient;

  const base: DailyUsageSnapshot = {
    plan: "FREE",
    uploadsUsed: 0,
    uploadsLimit: DAILY_FREE_UPLOAD_LIMIT,
    uploadsRemaining: DAILY_FREE_UPLOAD_LIMIT,
    chatsUsed: 0,
    chatsLimit: DAILY_FREE_CHAT_LIMIT,
    chatsRemaining: DAILY_FREE_CHAT_LIMIT,
    resetsAt: resetsAtIso
  };

  if (!db) return base;

  try {
    const [uploadRes, chatRes] = await Promise.all([
      db
        .from("wardrobe_items")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", startIso),
      db
        .from("ai_usage")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("operation", "stylist_recommendation")
        .eq("status", "succeeded")
        .gte("created_at", startIso)
    ]);

    const uploadsUsed = typeof uploadRes.count === "number" ? uploadRes.count : 0;
    const chatsUsed = typeof chatRes.count === "number" ? chatRes.count : 0;

    return {
      plan: "FREE",
      uploadsUsed,
      uploadsLimit: DAILY_FREE_UPLOAD_LIMIT,
      uploadsRemaining: Math.max(0, DAILY_FREE_UPLOAD_LIMIT - uploadsUsed),
      chatsUsed,
      chatsLimit: DAILY_FREE_CHAT_LIMIT,
      chatsRemaining: Math.max(0, DAILY_FREE_CHAT_LIMIT - chatsUsed),
      resetsAt: resetsAtIso
    };
  } catch {
    return base;
  }
}
