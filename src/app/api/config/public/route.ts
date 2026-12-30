import { NextResponse } from "next/server";

/**
 * Returns ONLY safe, intentionally public client configuration for the mobile app
 * (Expo Go / standalone APK) so it never gets stuck on placeholder Supabase URLs.
 * Never returns secret API keys or SUPABASE_SERVICE_ROLE_KEY.
 */
export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  const configured = Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      !supabaseUrl.includes("your-project-ref") &&
      !supabaseAnonKey.includes("your-supabase-anon-key")
  );

  return NextResponse.json({
    configured,
    supabaseUrl: configured ? supabaseUrl : null,
    supabaseAnonKey: configured ? supabaseAnonKey : null
  });
}
