import Link from "next/link";
import { Activity, AlertTriangle, CheckCircle2, Shield } from "lucide-react";
import { getAllProviderStatuses } from "@/lib/ai/providers";
import { PLAN_LIST } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  const providers = getAllProviderStatuses();
  const configuredCount = providers.filter((p) => p.configured).length;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-lavender">
            <Shield className="h-3.5 w-3.5" /> Protected Admin Console
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
            System Overview & Provider Health
          </h1>
          <p className="mt-1 text-sm text-silver">
            Secret API keys are never displayed after configuration. Access is restricted to emails listed in <code className="rounded bg-white/10 px-1.5 py-0.5">ADMIN_EMAILS</code>.
          </p>
        </div>
        <Link href="/dashboard" className="btn-glass rounded-full px-5 py-2 text-xs">
          ← Back to Dashboard
        </Link>
      </div>

      {/* System Summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Configured Services", value: `${configuredCount} / ${providers.length}` },
          { label: "Billing Plans", value: PLAN_LIST.length },
          { label: "System Status", value: configuredCount > 0 ? "Operational" : "Setup Pending" },
          { label: "Credits Billing Policy", value: "Charge on Success" }
        ].map((card) => (
          <div key={card.label} className="glass-card p-5">
            <p className="text-xs text-silver/75">{card.label}</p>
            <p className="mt-2 font-display text-2xl font-semibold text-pearl">{card.value}</p>
          </div>
        ))}
      </div>

      {/* AI Provider Health Table */}
      <section className="glass-panel mt-8 p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-ice" />
          <h2 className="font-display text-lg font-medium text-pearl">AI & Infrastructure Connection Status</h2>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {providers.map((p) => (
            <div key={p.id} className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-pearl">{p.name}</p>
                  <p className="mt-0.5 text-xs text-silver/75">{p.role}</p>
                </div>
                {p.configured ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ice/15 px-2.5 py-0.5 text-[10px] text-ice">
                    <CheckCircle2 className="h-3 w-3" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/15 px-2.5 py-0.5 text-[10px] text-amber-200">
                    <AlertTriangle className="h-3 w-3" /> Missing Keys
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-[11px] text-silver/65">{p.docsNote}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plan Configuration Snapshot */}
      <section className="glass-panel mt-8 overflow-x-auto p-6">
        <h2 className="font-display text-lg font-medium text-pearl">Subscription Plans (Configurable)</h2>
        <table className="mt-4 w-full min-w-[520px] text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-silver/70">
              <th className="py-2 pr-4">Plan</th>
              <th className="py-2 pr-4">Monthly Price</th>
              <th className="py-2 pr-4">Wardrobe Limit</th>
              <th className="py-2">Monthly Credits</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8 text-pearl/85">
            {PLAN_LIST.map((plan) => (
              <tr key={plan.id}>
                <td className="py-3 pr-4 font-medium">{plan.name}</td>
                <td className="py-3 pr-4">{plan.priceMonthly === 0 ? "Free" : formatCurrency(plan.priceMonthly)}</td>
                <td className="py-3 pr-4">{plan.wardrobeLimit}</td>
                <td className="py-3">{plan.monthlyCredits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
