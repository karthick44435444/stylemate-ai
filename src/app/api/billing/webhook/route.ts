import { NextResponse } from "next/server";
import { verifyStripeWebhookSignature } from "@/lib/ai/billing";
import { createAdminSupabase } from "@/lib/supabase/server";
import { PLAN_DEFINITIONS } from "@/lib/plans";
import type { SubscriptionPlan } from "@/types/domain";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!verifyStripeWebhookSignature(rawBody, sig)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        client_reference_id?: string;
        customer?: string;
        subscription?: string;
        metadata?: { plan?: string; user_id?: string };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json({ error: "Admin database client not configured." }, { status: 503 });
  }

  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object;
    const userId = obj?.metadata?.user_id ?? obj?.client_reference_id;
    const plan = (obj?.metadata?.plan ?? "PRO") as SubscriptionPlan;
    const planDef = PLAN_DEFINITIONS[plan] ?? PLAN_DEFINITIONS.PRO;

    if (userId) {
      const renewal = new Date();
      renewal.setDate(renewal.getDate() + 30);

      await admin.from("subscriptions").upsert(
        {
          user_id: userId,
          plan,
          status: "active",
          credits: planDef.monthlyCredits,
          monthly_credits: planDef.monthlyCredits,
          renewal_date: renewal.toISOString(),
          stripe_customer_id: obj?.customer ?? null,
          stripe_subscription_id: obj?.subscription ?? null,
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id" }
      );
    }
  }

  return NextResponse.json({ received: true });
}
