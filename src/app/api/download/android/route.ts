import { NextResponse } from "next/server";

// Direct APK artifact from latest finished EAS build (83cecdea-122a-4a5d-9bf8-948abd458abe)
const DEFAULT_ANDROID_APK_URL =
  "https://expo.dev/artifacts/eas/Nt33K_tpFMCztD7PVBg0_1vAXtkMaI7UnlJEwOgu6Pk.apk";

/**
 * Streams the Android APK directly with filename "StyleMate-AI.apk" (no EAS build page!).
 * Override anytime via NEXT_PUBLIC_APK_DOWNLOAD_URL in Netlify env vars.
 */
export async function GET() {
  const target = (process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL || DEFAULT_ANDROID_APK_URL).trim();

  try {
    const upstream = await fetch(target, { redirect: "follow" });
    if (upstream.ok && upstream.body) {
      const headers = new Headers();
      headers.set("Content-Type", "application/vnd.android.package-archive");
      headers.set("Content-Disposition", 'attachment; filename="StyleMate-AI.apk"');
      headers.set("Cache-Control", "no-store");
      const length = upstream.headers.get("content-length");
      if (length) headers.set("Content-Length", length);
      return new NextResponse(upstream.body, { status: 200, headers });
    }
  } catch {
    // fallback redirect
  }

  return NextResponse.redirect(target, { status: 302 });
}
