import { createHmac, timingSafeEqual } from "crypto";
import { ProviderNotConfiguredError } from "./errors";
import type { SubscriptionPlan } from "@/types/domain";

export function getStripePriceId(plan: SubscriptionPlan): string | null {
  switch (plan) {
    case "STARTER":
      return process.env.STRIPE_PRICE_STARTER ?? null;
    case "PRO":
      return process.env.STRIPE_PRICE_PRO ?? null;
    case "PREMIUM":
      return process.env.STRIPE_PRICE_PREMIUM ?? null;
    case "BUSINESS":
      return process.env.STRIPE_PRICE_BUSINESS ?? null;
    default:
      return null;
  }
}

export async function createStripeCheckoutSession(input: {
  plan: SubscriptionPlan;
  userEmail: string;
  userId: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ checkoutUrl: string }> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || secretKey.includes("your_stripe_secret_key")) {
    throw new ProviderNotConfiguredError("Stripe Billing", ["STRIPE_SECRET_KEY"]);
  }

  const priceId = getStripePriceId(input.plan);
  if (!priceId) {
    throw new ProviderNotConfiguredError("Stripe Price Configuration", [`STRIPE_PRICE_${input.plan}`]);
  }

  const params = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    customer_email: input.userEmail,
    client_reference_id: input.userId,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    "metadata[plan]": input.plan,
    "metadata[user_id]": input.userId
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params.toString()
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw new Error(data.error?.message ?? "Failed to create Stripe checkout session.");
  }

  return { checkoutUrl: data.url };
}

export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret || !signatureHeader) return false;

  const parts = signatureHeader.split(",").reduce<Record<string, string>>((acc, pair) => {
    const [k, v] = pair.split("=");
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const sig = parts.v1;
  if (!timestamp || !sig) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = createHmac("sha256", webhookSecret).update(signedPayload, "utf8").digest("hex");

  try {
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(sig, "hex"));
  } catch {
    return false;
  }
}
