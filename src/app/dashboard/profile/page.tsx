"use client";

import { useEffect, useState } from "react";
import { Camera, Check, KeyRound, Loader2, LogOut, Mail, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { GlassModal } from "@/components/ui/GlassModal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import { STYLE_PREFERENCES, type StylePreference } from "@/types/domain";
import { calculateAgeFromDob, safeErrorMessage } from "@/lib/utils";

const GENDER_OPTIONS = ["", "Male", "Female", "Non-binary", "Prefer not to say"];

export default function ProfilePage() {
  const router = useRouter();
  const { profile, userId, userEmail, dailyUsage, refreshAll } = useWorkspace();
  const { toast } = useToast();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [preferredFit, setPreferredFit] = useState("Regular");
  const [usualSize, setUsualSize] = useState("M");
  const [styles, setStyles] = useState<StylePreference[]>([]);
  const [saving, setSaving] = useState(false);

  // Change Password modal (verifies old password first!)
  const [pwdOpen, setPwdOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);

  const computedAge = calculateAgeFromDob(dob) ?? (profile?.age ?? null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name ?? "");
    setAvatarUrl(profile.avatar_url ?? null);
    setDob(profile.dob ?? profile.measurements_json?.dob ?? "");
    setGender(profile.gender ?? profile.measurements_json?.gender ?? "");
    setPreferredFit(profile.measurements_json?.preferred_fit ?? "Regular");
    setUsualSize(profile.measurements_json?.usual_size ?? "M");
    setStyles(profile.style_preferences ?? []);
  }, [profile]);

  const toggleStyle = (s: StylePreference) => {
    setStyles((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleAvatarUpload = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      toast("Connect Supabase and sign in to save your profile.", "error");
      return;
    }
    if (!name.trim()) {
      toast("Full name is required.", "error");
      return;
    }
    if (!dob.trim()) {
      toast("Date of Birth is required.", "error");
      return;
    }
    if (!gender.trim()) {
      toast("Gender is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const ageNum = calculateAgeFromDob(dob);
      const basePayload = {
        name: name.trim(),
        avatar_url: avatarUrl,
        style_preferences: styles,
        measurements_json: {
          ...(profile?.measurements_json ?? {}),
          preferred_fit: preferredFit,
          usual_size: usualSize,
          ...(dob ? { dob } : {}),
          ...(ageNum != null ? { age: String(ageNum) } : {}),
          ...(gender ? { gender } : {})
        },
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from("profiles")
        .update({ ...basePayload, dob: dob || null, age: ageNum, gender: gender || null })
        .eq("user_id", userId);

      // Graceful fallback if optional 002_profile_fields.sql hasn't been run yet
      if (error) {
        const { error: fallbackErr } = await supabase
          .from("profiles")
          .update(basePayload)
          .eq("user_id", userId);
        if (fallbackErr) throw fallbackErr;
      }

      toast("Profile updated successfully.", "success");
      await refreshAll();
    } catch (err) {
      toast(safeErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword) {
      toast("Please enter your current password.", "error");
      return;
    }
    if (newPassword.length < 8) {
      toast("New password must be at least 8 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast("Passwords do not match.", "error");
      return;
    }
    setPwdBusy(true);
    try {
      const supabase = createClient();
      if (userEmail) {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email: userEmail,
          password: oldPassword
        });
        if (verifyErr) {
          throw new Error("Current password is incorrect.");
        }
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast("Password updated successfully.", "success");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdOpen(false);
    } catch (err) {
      toast(safeErrorMessage(err), "error");
    } finally {
      setPwdBusy(false);
    }
  };

  const initials = (name || userEmail || "S")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-ice">Account</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
            My Profile
          </h1>
        </div>
      </div>

      {/* Profile Summary Header Card */}
      <div className="glass-panel-strong flex flex-col items-center gap-5 p-6 sm:flex-row">
        <label className="group relative flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-white/25 bg-gradient-to-br from-ice/25 to-lavender/20">
          {avatarUrl ? (
            <img src={avatarUrl} alt={name || "Profile"} className="h-full w-full object-cover" />
          ) : (
            <span className="font-display text-2xl font-semibold text-pearl">{initials}</span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
            <Camera className="h-5 w-5 text-pearl" />
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
          />
        </label>

        <div className="flex-1 text-center sm:text-left">
          <h2 className="font-display text-xl font-semibold text-pearl">{name || "StyleMate Member"}</h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-silver">
            <Mail className="h-3.5 w-3.5 text-ice" />
            {userEmail || "Not signed in"}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px] sm:justify-start">
            <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-pearl/90">
              Age: {computedAge != null ? computedAge : "Not set"}
            </span>
            <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-pearl/90">
              Gender: {gender || "Not set"}
            </span>
            <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-ice">
              Fit: {preferredFit}
            </span>
          </div>
        </div>
      </div>

      {/* Daily Free Plan Limits (2 Slider Progress Bars) */}
      <div className="glass-panel space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-ice">Free Plan</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-pearl">Daily Usage Limits</h2>
          </div>
          <span className="rounded-full border border-white/14 bg-white/6 px-3 py-1 text-[11px] text-silver">
            Resets daily at midnight
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* Upload Slider */}
          {(() => {
            const used = dailyUsage?.uploadsUsed ?? 0;
            const limit = dailyUsage?.uploadsLimit ?? 10;
            const pct = Math.min(100, Math.round((used / limit) * 100));
            const full = used >= limit;
            return (
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-pearl">
                    <Upload className="h-3.5 w-3.5 text-ice" />
                    Wardrobe Uploads
                  </span>
                  <span className={full ? "font-semibold text-rose-300" : "text-ice"}>
                    {used} / {limit}
                  </span>
                </div>
                <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      full ? "bg-rose-400" : "bg-gradient-to-r from-ice to-white"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-silver/80">
                  {full
                    ? "Daily limit complete — upgrade or try again tomorrow."
                    : `${Math.max(0, limit - used)} uploads remaining today`}
                </p>
              </div>
            );
          })()}

          {/* Chat Slider */}
          {(() => {
            const used = dailyUsage?.chatsUsed ?? 0;
            const limit = dailyUsage?.chatsLimit ?? 15;
            const pct = Math.min(100, Math.round((used / limit) * 100));
            const full = used >= limit;
            return (
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-pearl">
                    <Sparkles className="h-3.5 w-3.5 text-lavender" />
                    AI Outfit Chats
                  </span>
                  <span className={full ? "font-semibold text-rose-300" : "text-lavender"}>
                    {used} / {limit}
                  </span>
                </div>
                <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      full ? "bg-rose-400" : "bg-gradient-to-r from-lavender to-ice"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-silver/80">
                  {full
                    ? "Daily limit complete — upgrade or try again tomorrow."
                    : `${Math.max(0, limit - used)} chats remaining today`}
                </p>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={(e) => void handleSave(e)} className="glass-panel space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-silver">Full Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="glass-input w-full px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">Email</label>
            <input value={userEmail ?? ""} disabled className="glass-input w-full px-3.5 py-2.5 text-sm opacity-65" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">
              Date of Birth * {computedAge != null ? `(Age ${computedAge})` : ""}
            </label>
            <input
              type="date"
              required
              max={new Date().toISOString().split("T")[0]}
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="glass-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">Gender *</label>
            <select required value={gender} onChange={(e) => setGender(e.target.value)} className="glass-input w-full px-3.5 py-2.5 text-sm">
              {GENDER_OPTIONS.map((opt) => (
                <option key={opt || "none"} value={opt} className="bg-[#0e0f13] text-pearl">
                  {opt || "Select gender…"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">Usual Size</label>
            <input value={usualSize} onChange={(e) => setUsualSize(e.target.value)} placeholder="S / M / L / XL" className="glass-input w-full px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">Preferred Fit</label>
            <select
              value={preferredFit}
              onChange={(e) => setPreferredFit(e.target.value)}
              className="glass-input w-full px-3.5 py-2.5 text-sm"
            >
              {["Slim", "Tailored", "Regular", "Relaxed", "Oversized"].map((f) => (
                <option key={f} value={f} className="bg-[#0e0f13]">
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs text-silver">Style Preferences</p>
          <div className="flex flex-wrap gap-2">
            {STYLE_PREFERENCES.map((s) => {
              const active = styles.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleStyle(s)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition ${
                    active ? "border-ice/50 bg-ice/15 text-pearl" : "border-white/12 bg-white/5 text-silver"
                  }`}
                >
                  {active && <Check className="h-3 w-3 text-ice" />}
                  <span>{s}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-silver/70">
            <ShieldCheck className="h-3.5 w-3.5 text-ice" />
            Private to your account
          </span>
          <button
            type="submit"
            disabled={saving}
            className="btn-pearl inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Save Profile</span>
          </button>
        </div>
      </form>

      {/* Account Security Actions at bottom of Profile page (stacked) */}
      <div className="glass-panel flex flex-col gap-3 p-5">
        <button
          type="button"
          onClick={() => setPwdOpen(true)}
          className="btn-glass inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium"
        >
          <KeyRound className="h-3.5 w-3.5 text-ice" />
          Change Password
        </button>
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/10 px-5 py-2.5 text-xs font-medium text-rose-500 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </button>
      </div>

      {/* Logout Confirmation Modal */}
      <GlassModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Log out?"
        subtitle="You can sign back in anytime"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-silver">Are you sure you want to log out of STYLE MATE AI?</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setLogoutOpen(false)} className="btn-glass rounded-full px-4 py-2 text-xs">
            Cancel
          </button>
          <button
            type="button"
            onClick={async () => {
              setLogoutOpen(false);
              const supabase = createClient();
              await supabase.auth.signOut();
              router.push("/login");
            }}
            className="rounded-full bg-rose-500/90 px-5 py-2 text-xs font-medium text-white transition hover:bg-rose-500"
          >
            Log out
          </button>
        </div>
      </GlassModal>

      {/* Change Password Glass Modal */}
      <GlassModal
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        title="Change Password"
        subtitle="Verify your current password before setting a new one"
        maxWidth="max-w-md"
      >
        <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-silver">Current Password</label>
            <PasswordInput
              value={oldPassword}
              onChange={setOldPassword}
              placeholder="Enter current password"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">New Password (min. 8 chars)</label>
            <PasswordInput
              value={newPassword}
              onChange={setNewPassword}
              minLength={8}
              placeholder="Enter new password"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-silver">Confirm New Password</label>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              minLength={8}
              placeholder="Re-enter new password"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPwdOpen(false)} className="btn-glass rounded-full px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={pwdBusy} className="btn-pearl inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium">
              {pwdBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update Password
            </button>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
