"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Download, Moon, Sun, Trash2, XCircle } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { GlassModal } from "@/components/ui/GlassModal";
import { useToast } from "@/components/ui/ToastProvider";
import { PLAN_LIST } from "@/lib/plans";
import { formatCurrency, safeErrorMessage } from "@/lib/utils";

export default function SettingsPage() {
  const router = useRouter();
  const { providers, subscription, userEmail } = useWorkspace();
  const { toast } = useToast();
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("stylemate-theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    }
  }, []);

  const applyTheme = (next: "dark" | "light") => {
    setTheme(next);
    window.localStorage.setItem("stylemate-theme", next);
    document.documentElement.setAttribute("data-theme", next);
    toast(`Switched to ${next === "light" ? "Light" : "Dark"} mode.`, "success");
  };

  const handleCheckout = async (planId: string) => {
    setBusyPlan(planId);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Billing is not configured yet.");
      if (data.checkoutUrl) window.location.href = data.checkoutUrl;
    } catch (err) {
      toast(safeErrorMessage(err), "error");
    } finally {
      setBusyPlan(null);
    }
  };

  const handleDeleteAccount = async () => {
    setConfirmDeleteOpen(false);
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Account deletion failed.");
      toast("Account deleted.", "info");
      router.push("/");
    } catch (err) {
      toast(safeErrorMessage(err), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-ice">Configuration & Privacy</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
          Settings
        </h1>
        {userEmail && <p className="mt-1 text-sm text-silver">{userEmail}</p>}
      </div>

      {/* Appearance / Theme */}
      <section className="glass-panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-medium text-pearl">Appearance</h2>
          <p className="mt-1 text-xs text-silver/75">Choose between Obsidian Dark and Clean Light mode.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => applyTheme("dark")}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
              theme === "dark" ? "border-ice/60 bg-ice/15 text-pearl" : "border-white/14 bg-white/5 text-silver"
            }`}
          >
            <Moon className="h-3.5 w-3.5" /> Dark
          </button>
          <button
            type="button"
            onClick={() => applyTheme("light")}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
              theme === "light" ? "border-ice/60 bg-ice/15 text-pearl" : "border-white/14 bg-white/5 text-silver"
            }`}
          >
            <Sun className="h-3.5 w-3.5" /> Light
          </button>
        </div>
      </section>

      {/* AI Provider Connection Status */}
      <section className="glass-panel p-6">
        <h2 className="font-display text-lg font-medium text-pearl">Integration & AI Provider Status</h2>
        <p className="mt-1 text-xs text-silver/75">
          Secret API keys are never exposed in browser code. Configure them in <code className="rounded bg-white/10 px-1.5 py-0.5">.env.local</code>.
        </p>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {providers.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-pearl">{p.name}</p>
                  <p className="mt-0.5 text-[11px] text-silver/75">{p.role}</p>
                </div>
                {p.configured ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ice/15 px-2.5 py-0.5 text-[10px] font-medium text-ice">
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-300/15 px-2.5 py-0.5 text-[10px] font-medium text-amber-200">
                    <XCircle className="h-3 w-3" /> Setup Needed
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-[11px] text-silver/65">
                Active adapter: <strong className="text-pearl/85">{p.activeProvider}</strong> · Env:{" "}
                <code className="rounded bg-black/30 px-1 py-0.5">{p.envKeys.join(", ")}</code>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Subscription & Credits */}
      <section className="glass-panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-medium text-pearl">
              <CreditCard className="h-4 w-4 text-ice" />
              Subscription & Credits
            </h2>
            <p className="mt-1 text-xs text-silver/75">
              Active plan: <strong className="text-pearl">{subscription?.plan ?? "FREE"}</strong> · Remaining credits:{" "}
              <strong className="text-ice">{subscription?.credits ?? 0}</strong>
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN_LIST.filter((p) => p.id !== "FREE").map((plan) => (
            <div key={plan.id} className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <p className="font-display text-sm font-semibold text-pearl">{plan.name}</p>
              <p className="mt-1 font-display text-xl font-semibold text-pearl">
                {formatCurrency(plan.priceMonthly)}
                <span className="text-[11px] font-normal text-silver">/mo</span>
              </p>
              <p className="mt-1 text-[11px] text-ice/85">{plan.monthlyCredits} credits / mo</p>
              <button
                type="button"
                disabled={busyPlan === plan.id}
                onClick={() => handleCheckout(plan.id)}
                className="btn-glass mt-4 w-full rounded-full py-2 text-xs font-medium"
              >
                {busyPlan === plan.id ? "Opening Checkout..." : `Upgrade to ${plan.name}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Data Export & Account Deletion */}
      <section className="glass-panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-medium text-pearl">Privacy, Export & Account Deletion</h2>
          <p className="mt-1 text-xs text-silver/75">
            Download a JSON copy of your profile, wardrobe, and outfits, or permanently delete your account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a
            href="/api/account/export"
            className="btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export My Data
          </a>
          <button
            type="button"
            disabled={deleting}
            onClick={() => setConfirmDeleteOpen(true)}
            className="btn-glass inline-flex items-center gap-1.5 rounded-full border-rose-400/35 px-4 py-2 text-xs text-rose-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? "Deleting..." : "Delete Account"}
          </button>
        </div>
      </section>

      <GlassModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete Account?"
        subtitle="Permanent action"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-silver">
          This will permanently delete your account, wardrobe items, and private photographs.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmDeleteOpen(false)} className="btn-glass rounded-full px-4 py-2 text-xs">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDeleteAccount()}
            className="rounded-full bg-rose-500/90 px-5 py-2 text-xs font-medium text-white hover:bg-rose-500"
          >
            Delete Permanently
          </button>
        </div>
      </GlassModal>
    </div>
  );
}
