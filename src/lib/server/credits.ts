import { createAdminSupabase } from "@/lib/supabase/server";

const COST_ESTIMATES: Record<string, number> = {
  clothing_analysis: 0.004,
  background_removal: 0.02,
  stylist_recommendation: 0.006
};

const DEFAULT_FREE_CREDITS = 100;

/**
 * Checks whether a user can run an AI operation.
 *
 * - By default (when ENFORCE_CREDITS is not "true"), credit gating is bypassed so
 *   users running with their own AI provider keys are never falsely blocked.
 * - When ENFORCE_CREDITS="true", if a user's `subscriptions` row is missing or the
 *   database query errors, it safely auto-provisions or allows rather than falsely
 *   returning "Insufficient credits".
 */
export async function checkCredits(
  userId: string,
  required: number
): Promise<{ allowed: boolean; balance: number; enforced: boolean }> {
  const enforced = process.env.ENFORCE_CREDITS?.trim().toLowerCase() === "true";
  if (!enforced) {
    return { allowed: true, balance: DEFAULT_FREE_CREDITS, enforced: false };
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return { allowed: true, balance: DEFAULT_FREE_CREDITS, enforced: false };
  }

  try {
    const { data, error } = await admin
      .from("subscriptions")
      .select("credits")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return { allowed: true, balance: DEFAULT_FREE_CREDITS, enforced: false };
    }

    // Auto-provision missing subscription row for legacy users created before trigger
    if (!data) {
      const renewal = new Date();
      renewal.setDate(renewal.getDate() + 30);
      await admin.from("subscriptions").upsert(
        {
          user_id: userId,
          plan: "FREE",
          status: "active",
          credits: DEFAULT_FREE_CREDITS,
          monthly_credits: DEFAULT_FREE_CREDITS,
          renewal_date: renewal.toISOString()
        },
        { onConflict: "user_id" }
      );
      return { allowed: DEFAULT_FREE_CREDITS >= required, balance: DEFAULT_FREE_CREDITS, enforced: true };
    }

    const balance = typeof data.credits === "number" ? data.credits : DEFAULT_FREE_CREDITS;
    return { allowed: balance >= required, balance, enforced: true };
  } catch {
    return { allowed: true, balance: DEFAULT_FREE_CREDITS, enforced: false };
  }
}

/**
 * Records AI usage best-effort. Credits are only deducted when ENFORCE_CREDITS="true"
 * and the AI operation succeeded. Failed generations never charge credits.
 */
export async function recordAiUsageAndDeduct(input: {
  userId: string;
  provider: string;
  operation: keyof typeof COST_ESTIMATES | string;
  credits: number;
  status: "succeeded" | "failed";
}) {
  const admin = createAdminSupabase();
  if (!admin) return;

  const enforced = process.env.ENFORCE_CREDITS?.trim().toLowerCase() === "true";
  const creditsToCharge = enforced && input.status === "succeeded" ? input.credits : 0;

  try {
    await admin.from("ai_usage").insert({
      user_id: input.userId,
      provider: input.provider,
      operation: input.operation,
      credits_used: creditsToCharge,
      cost_estimate: input.status === "succeeded" ? (COST_ESTIMATES[input.operation] ?? 0.01) : 0,
      status: input.status
    });

    if (creditsToCharge > 0) {
      const { data: sub } = await admin
        .from("subscriptions")
        .select("credits")
        .eq("user_id", input.userId)
        .maybeSingle();

      if (sub && typeof sub.credits === "number") {
        await admin
          .from("subscriptions")
          .update({
            credits: Math.max(0, sub.credits - creditsToCharge),
            updated_at: new Date().toISOString()
          })
          .eq("user_id", input.userId);
      }
    }
  } catch {
    // Non-fatal: never fail a user's successful AI call due to usage logging
  }
}
