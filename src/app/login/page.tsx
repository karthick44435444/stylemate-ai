"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/ui/Logo";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/ToastProvider";
import { safeErrorMessage } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
      if (authErr) throw authErr;
      toast("Welcome back to STYLEMATE AI.", "success");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(safeErrorMessage(err, "Unable to sign in. Check your credentials and Supabase configuration."));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    try {
      const supabase = createClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` }
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      setError(safeErrorMessage(err, "Google authentication is not configured yet."));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="glass-panel-strong w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 font-display text-2xl font-semibold text-pearl">Welcome back</h1>
          <p className="mt-1.5 text-sm text-silver">Sign in to access your digital wardrobe & AI stylist.</p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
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
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-xs text-silver">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-ice hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-pearl flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Sign In</span>
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-silver/50">
          <span className="h-px flex-1 bg-white/10" />
          <span>or</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="btn-glass w-full rounded-full py-2.5 text-sm font-medium"
        >
          Continue with Google
        </button>

        <p className="mt-6 text-center text-xs text-silver">
          New to STYLEMATE AI?{" "}
          <Link href="/register" className="text-ice hover:underline">
            Create an account
          </Link>
        </p>
        <p className="mt-3 text-center text-[11px] text-silver/60">
          <Link href="/dashboard" className="hover:text-pearl">
            Preview dashboard workspace →
          </Link>
        </p>
      </div>
    </div>
  );
}
