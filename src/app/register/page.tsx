"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, KeyRound, Loader2, Mail, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/ui/Logo";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/ToastProvider";
import { calculateAgeFromDob, safeErrorMessage } from "@/lib/utils";

const GENDER_OPTIONS = ["", "Male", "Female", "Non-binary", "Prefer not to say"];

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState<"form" | "otp">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const computedAge = calculateAgeFromDob(dob);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAvatarPick = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const saveProfileMetadata = async (userId: string) => {
    const supabase = createClient();
    const ageNum = calculateAgeFromDob(dob);
    const { data: existing } = await supabase
      .from("profiles")
      .select("measurements_json")
      .eq("user_id", userId)
      .maybeSingle();

    const mergedMeasurements = {
      ...((existing?.measurements_json as Record<string, unknown> | null) ?? {}),
      ...(dob ? { dob } : {}),
      ...(ageNum != null ? { age: String(ageNum) } : {}),
      ...(gender ? { gender } : {})
    };

    const payload: Record<string, unknown> = {
      name: name.trim(),
      avatar_url: avatarDataUrl,
      measurements_json: mergedMeasurements,
      onboarding_completed: true,
      updated_at: new Date().toISOString()
    };

    const { error: err } = await supabase
      .from("profiles")
      .update({ ...payload, dob: dob || null, age: ageNum, gender: gender || null })
      .eq("user_id", userId);

    // Fallback if optional 002_profile_fields.sql columns aren't added yet
    if (err) {
      await supabase.from("profiles").update(payload).eq("user_id", userId);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Full name is required.");
      return;
    }
    if (!dob.trim()) {
      setError("Please select your Date of Birth.");
      return;
    }
    if (!gender.trim()) {
      setError("Please select your Gender.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name: name.trim(),
            dob: dob || null,
            age: computedAge,
            gender: gender || null
          }
        }
      });
      if (signUpErr) throw signUpErr;

      // If instant session is returned (email confirm off), go straight to dashboard!
      if (data.session && data.user) {
        await saveProfileMetadata(data.user.id);
        toast("Welcome to STYLE MATE AI!", "success");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      // Otherwise verify with 6-digit Email OTP right here (no magic link needed!)
      toast("We sent a verification OTP code to your email.", "info");
      setStep("otp");
    } catch (err) {
      setError(safeErrorMessage(err, "Unable to create account. Verify Supabase configuration in .env.local."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otp.trim().length < 6) {
      setError("Please enter the 6-digit OTP code from your email.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: otpErr } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "signup"
      });
      if (otpErr) throw otpErr;
      if (data.user) {
        await saveProfileMetadata(data.user.id);
      }
      toast("Email verified! Taking you to your dashboard.", "success");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(safeErrorMessage(err, "Invalid or expired OTP code. Please retry or resend."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim()
      });
      if (resendErr) throw resendErr;
      toast("A fresh OTP code has been sent to your email.", "success");
    } catch (err) {
      setError(safeErrorMessage(err, "Could not resend OTP."));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="glass-panel-strong w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 font-display text-2xl font-semibold text-pearl">
            {step === "form" ? "Create your account" : "Enter Email OTP"}
          </h1>
          <p className="mt-1.5 text-sm text-silver">
            {step === "form"
              ? "Build your smart wardrobe & get AI outfit suggestions."
              : `Enter the 6-digit code sent to ${email}`}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-100">
            {error}
          </div>
        )}

        {step === "form" ? (
          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            {/* Optional Profile Picture */}
            <div className="flex flex-col items-center gap-2">
              <label className="group relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/8 transition hover:border-ice/60">
                {avatarDataUrl ? (
                  <img src={avatarDataUrl} alt="Profile preview" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-6 w-6 text-silver group-hover:text-ice" />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleAvatarPick(e.target.files?.[0])}
                />
              </label>
              <span className="text-[11px] text-silver/70">Profile photo (optional)</span>
            </div>

            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs text-silver">
                Full name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-silver/60" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="glass-input w-full py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dob" className="mb-1.5 block text-xs text-silver">
                  Date of Birth * {computedAge != null ? `(Age ${computedAge})` : ""}
                </label>
                <input
                  id="dob"
                  type="date"
                  required
                  max={new Date().toISOString().split("T")[0]}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="glass-input w-full px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="gender" className="mb-1.5 block text-xs text-silver">
                  Gender *
                </label>
                <select
                  id="gender"
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="glass-input w-full px-3 py-2.5 text-sm"
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt || "none"} value={opt} className="bg-[#0e0f13] text-pearl">
                      {opt || "Select gender…"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs text-silver">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-silver/60" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="glass-input w-full py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs text-silver">
                Password (min. 8 characters)
              </label>
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                minLength={8}
                placeholder="Create a strong password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-pearl flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create Account</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label htmlFor="otp" className="mb-1.5 block text-xs text-silver">
                6-digit OTP code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-silver/60" />
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="glass-input w-full py-2.5 pl-10 pr-4 text-center font-display text-lg tracking-[0.35em]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-pearl flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Verify OTP & Open Dashboard</span>
            </button>

            <div className="flex items-center justify-between text-xs text-silver">
              <button type="button" onClick={() => setStep("form")} className="hover:text-pearl">
                ← Change email
              </button>
              <button type="button" disabled={resending} onClick={() => void handleResendOtp()} className="text-ice hover:underline">
                {resending ? "Sending…" : "Resend OTP"}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-silver">
          Already have an account?{" "}
          <Link href="/login" className="text-ice hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
