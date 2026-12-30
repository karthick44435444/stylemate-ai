import Link from "next/link";
import { Check } from "lucide-react";
import { PLAN_LIST } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">Pricing</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-gradient-silver sm:text-5xl">
          Simple credit-based plans.
        </h1>
        <p className="mt-4 text-sm text-silver sm:text-base">
          Failed AI generations never deduct credits. Switch plans or manage renewals anytime inside Settings.
        </p>
      </div>

      <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
        {PLAN_LIST.map((plan) => (
          <div
            key={plan.id}
            className={`flex flex-col rounded-[24px] border p-6 backdrop-blur-xl ${
              plan.highlighted
                ? "border-ice/40 bg-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
                : "border-white/12 bg-white/[0.045]"
            }`}
          >
            <h2 className="font-display text-lg font-semibold text-pearl">{plan.name}</h2>
            <p className="mt-4 font-display text-3xl font-semibold text-pearl">
              {plan.priceMonthly === 0 ? "Free" : formatCurrency(plan.priceMonthly)}
              {plan.priceMonthly > 0 && <span className="text-xs font-normal text-silver">/mo</span>}
            </p>
            <p className="mt-1 text-xs text-ice/90">{plan.monthlyCredits} credits / month</p>
            <p className="mt-1 text-xs text-silver/70">Wardrobe: {plan.wardrobeLimit}</p>

            <ul className="mt-6 flex-1 space-y-2.5 text-xs text-pearl/85">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`/register?plan=${plan.id}`}
              className={`mt-7 rounded-full px-4 py-2.5 text-center text-xs font-medium ${
                plan.highlighted ? "btn-pearl" : "btn-glass"
              }`}
            >
              Get Started
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
