import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/server/auth";
import { createStripeCheckoutSession } from "@/lib/ai/billing";
import { ProviderNotConfiguredError } from "@/lib/ai/errors";

const schema = z.object({
  plan: z.enum(["STARTER", "PRO", "PREMIUM", "BUSINESS"])
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please choose a valid subscription plan." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const { checkoutUrl } = await createStripeCheckoutSession({
      plan: parsed.data.plan,
      userEmail: auth.ctx.user.email ?? "",
      userId: auth.ctx.user.id,
      successUrl: `${appUrl}/dashboard/settings?billing=success`,
      cancelUrl: `${appUrl}/dashboard/settings?billing=cancelled`
    });
    return NextResponse.json({ checkoutUrl });
  } catch (err) {
    if (err instanceof ProviderNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: err.code, envKeys: err.envKeys },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not start checkout." },
      { status: 502 }
    );
  }
}
