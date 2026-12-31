import { NextResponse } from "next/server";

const DEFAULT_ANDROID_URL =
  "https://expo.dev/accounts/karthick_master_boss/projects/stylemate-ai/builds/f5bc3053-96b1-4eae-9d47-df1797a329e4";

/**
 * Always points to the latest StyleMate AI Android APK build.
 * Set NEXT_PUBLIC_APK_DOWNLOAD_URL on Netlify to a direct `.apk` URL (e.g. GitHub Releases
 * `StyleMate-AI.apk`) to trigger an instant direct download with zero code changes.
 */
export async function GET() {
  const target = (process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL || DEFAULT_ANDROID_URL).trim();

  if (target.toLowerCase().endsWith(".apk")) {
    try {
      const upstream = await fetch(target, { redirect: "follow" });
      if (upstream.ok && upstream.body) {
        const headers = new Headers();
        headers.set("Content-Type", "application/vnd.android.package-archive");
        headers.set("Content-Disposition", 'attachment; filename="StyleMate-AI.apk"');
        const length = upstream.headers.get("content-length");
        if (length) headers.set("Content-Length", length);
        return new NextResponse(upstream.body, { status: 200, headers });
      }
    } catch {
      // fall through to redirect
    }
  }

  return NextResponse.redirect(target, { status: 302 });
}
