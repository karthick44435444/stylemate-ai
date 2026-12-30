"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Shirt, Store, User } from "lucide-react";
import { STYLE_PREFERENCES, type StylePreference, type WorkspaceType } from "@/types/domain";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/ui/Logo";
import { useToast } from "@/components/ui/ToastProvider";

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState<WorkspaceType>("personal");
  const [name, setName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [styles, setStyles] = useState<StylePreference[]>(["Minimal", "Casual"]);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleStyle = (style: StylePreference) => {
    setStyles((prev) => (prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]));
  };

  const finishOnboarding = async () => {
    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        await supabase
          .from("profiles")
          .update({
            name: name || user.email?.split("@")[0] || "Stylist",
            account_type: accountType,
            style_preferences: styles,
            photo_consent: photoConsent,
            consent_updated_at: photoConsent ? new Date().toISOString() : null,
            onboarding_completed: true,
            updated_at: new Date().toISOString()
          })
          .eq("user_id", user.id);

        if (accountType === "business" && storeName.trim()) {
          const { data: ws } = await supabase
            .from("workspaces")
            .insert({
              owner_id: user.id,
              name: storeName.trim(),
              workspace_type: "business",
              slug: storeName
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .slice(0, 40)
            })
            .select("id")
            .single();

          if (ws?.id) {
            await supabase.from("workspace_members").insert({
              workspace_id: ws.id,
              user_id: user.id,
              role: "owner"
            });
          }
        }
      }

      toast("Welcome to your STYLEMATE AI studio.", "success");
      router.push("/dashboard");
    } catch {
      // Allow browsing dashboard even if Supabase isn't connected yet
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="mb-8">
        <Logo />
      </div>

      <div className="glass-panel-strong w-full max-w-2xl p-8">
        {/* Progress bar */}
        <div className="mb-8 flex items-center justify-between gap-2">
          {[1, 2, 3, 4, 5].map((s) => (
            <div key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-ice to-lavender transition-all duration-300"
                style={{ width: s <= step ? "100%" : "0%" }}
              />
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="min-h-[260px]"
          >
            {step === 1 && (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-ice">Step 1 of 5</p>
                <h1 className="mt-2 font-display text-2xl font-semibold text-pearl">How will you use STYLEMATE AI?</h1>
                <p className="mt-1.5 text-sm text-silver">Both modes can coexist with separate isolated workspaces.</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAccountType("personal")}
                    className={`rounded-2xl border p-5 text-left transition ${
                      accountType === "personal"
                        ? "border-ice/50 bg-ice/10"
                        : "border-white/12 bg-white/5 hover:border-white/25"
                    }`}
                  >
                    <User className="h-6 w-6 text-ice" />
                    <p className="mt-3 font-display text-base font-medium text-pearl">Individual</p>
                    <p className="mt-1 text-xs text-silver">Build a personal digital wardrobe, get AI styling, and try on outfits.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType("business")}
                    className={`rounded-2xl border p-5 text-left transition ${
                      accountType === "business"
                        ? "border-ice/50 bg-ice/10"
                        : "border-white/12 bg-white/5 hover:border-white/25"
                    }`}
                  >
                    <Store className="h-6 w-6 text-lavender" />
                    <p className="mt-3 font-display text-base font-medium text-pearl">Fashion Store / Business</p>
                    <p className="mt-1 text-xs text-silver">Manage store inventory, prices, stock, collections, and team roles.</p>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-ice">Step 2 of 5</p>
                <h1 className="mt-2 font-display text-2xl font-semibold text-pearl">Tell us about you</h1>
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs text-silver">Your Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Maya Patel"
                      className="glass-input w-full px-4 py-2.5 text-sm"
                    />
                  </div>
                  {accountType === "business" && (
                    <div>
                      <label className="mb-1.5 block text-xs text-silver">Store / Brand Name</label>
                      <input
                        type="text"
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="e.g. Atelier Noir"
                        className="glass-input w-full px-4 py-2.5 text-sm"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-ice">Step 3 of 5</p>
                <h1 className="mt-2 font-display text-2xl font-semibold text-pearl">Choose your style DNA</h1>
                <p className="mt-1.5 text-sm text-silver">Select all aesthetics you gravitate toward.</p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  {STYLE_PREFERENCES.map((s) => {
                    const active = styles.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleStyle(s)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition ${
                          active
                            ? "border-ice/50 bg-ice/15 text-pearl"
                            : "border-white/14 bg-white/5 text-silver hover:border-white/30"
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-ice" />}
                        <span>{s}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-ice">Step 4 of 5</p>
                <h1 className="mt-2 font-display text-2xl font-semibold text-pearl">Optional profile photos</h1>
                <p className="mt-1.5 text-sm text-silver">
                  You can browse the entire platform without uploading a photo now. When you are ready for virtual try-on, add photos privately under My Profile.
                </p>
                <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/12 bg-white/5 p-4">
                  <input
                    type="checkbox"
                    checked={photoConsent}
                    onChange={(e) => setPhotoConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#c8e1f5]"
                  />
                  <span className="text-xs leading-relaxed text-silver/90">
                    I understand face and body photographs are sensitive personal data and consent to private processing only when I explicitly trigger a virtual try-on.
                  </span>
                </label>
              </div>
            )}

            {step === 5 && (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-ice/30 bg-ice/10 text-ice">
                  <Shirt className="h-7 w-7" />
                </div>
                <p className="mt-5 text-xs uppercase tracking-[0.18em] text-ice">Step 5 of 5</p>
                <h1 className="mt-2 font-display text-2xl font-semibold text-pearl">Your digital wardrobe is ready</h1>
                <p className="mx-auto mt-2 max-w-md text-sm text-silver">
                  Next, upload your first clothing photos so AI can scan, remove backgrounds, and assemble complete outfits tailored to you.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="btn-pearl inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium"
            >
              <span>Continue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={finishOnboarding}
              className="btn-pearl inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-medium"
            >
              <span>{saving ? "Preparing..." : "Enter Dashboard"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
