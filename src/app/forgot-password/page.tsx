"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/ui/Logo";
import { safeErrorMessage } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`
      });
      if (resetErr) throw resetErr;
      setSent(true);
    } catch (err) {
      setError(safeErrorMessage(err, "Unable to send reset email."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="glass-panel-strong w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 font-display text-2xl font-semibold text-pearl">Reset password</h1>
          <p className="mt-1.5 text-sm text-silver">We&apos;ll send a secure reset link to your email.</p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-100">
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-6 rounded-2xl border border-ice/25 bg-ice/10 p-5 text-center text-sm text-ice">
            Check your inbox for a password reset link.
          </div>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-silver/60" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="glass-input w-full py-2.5 pl-10 pr-4 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-pearl flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Send Reset Link</span>
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-silver">
          <Link href="/login" className="text-ice hover:underline">
            ← Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
