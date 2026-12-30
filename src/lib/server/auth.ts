import { createServerSupabase } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { isAdminEmail, isSupabaseConfigured } from "@/lib/env";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export interface AuthenticatedContext {
  user: { id: string; email?: string | null };
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>;
  isAdmin: boolean;
}

/**
 * Supports BOTH browser cookie sessions (Next.js web app) AND
 * Authorization: Bearer <jwt> tokens (Expo / React Native mobile app).
 */
export async function requireAuth(): Promise<
  { ok: true; ctx: AuthenticatedContext } | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
          code: "SUPABASE_NOT_CONFIGURED"
        },
        { status: 503 }
      )
    };
  }

  const hdrs = await headers();
  const authHeader = hdrs.get("authorization");
  const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (bearerToken) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const tokenClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${bearerToken}` } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const {
      data: { user },
      error
    } = await tokenClient.auth.getUser(bearerToken);

    if (error || !user) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Invalid mobile session token. Please sign in again." }, { status: 401 })
      };
    }

    return {
      ok: true,
      ctx: {
        user: { id: user.id, email: user.email },
        supabase: tokenClient as unknown as AuthenticatedContext["supabase"],
        isAdmin: isAdminEmail(user.email)
      }
    };
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Database client unavailable." }, { status: 503 })
    };
  }

  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required. Please sign in." }, { status: 401 })
    };
  }

  return {
    ok: true,
    ctx: {
      user: { id: user.id, email: user.email },
      supabase,
      isAdmin: isAdminEmail(user.email)
    }
  };
}
