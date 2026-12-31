import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { checkCredits, recordAiUsageAndDeduct } from "@/lib/server/credits";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { validateImageFileMeta } from "@/lib/env";
import { removeBackground } from "@/lib/ai/background-removal";
import { ProviderNotConfiguredError, ProviderRequestError, sanitizePublicAiError } from "@/lib/ai/errors";
import { CREDIT_COSTS } from "@/lib/plans";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`removebg:${auth.ctx.user.id}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and retry." }, { status: 429 });
  }

  const creditCheck = await checkCredits(auth.ctx.user.id, CREDIT_COSTS.background_removal);
  if (!creditCheck.allowed) {
    return NextResponse.json(
      { error: "Insufficient credits for background removal.", code: "CREDITS_EXHAUSTED" },
      { status: 402 }
    );
  }

  try {
    const contentType = req.headers.get("content-type") ?? "";
    let buffer: Buffer;
    let mimeType: string;
    let fileName = "clothing.jpg";

    if (contentType.includes("application/json")) {
      const json = (await req.json().catch(() => null)) as {
        base64?: string;
        mimeType?: string;
        fileName?: string;
      } | null;
      if (!json?.base64) {
        return NextResponse.json({ error: "Missing base64 image data." }, { status: 400 });
      }
      const rawBase64 = json.base64.replace(/^data:[^;]+;base64,/, "");
      mimeType = json.mimeType || "image/jpeg";
      fileName = json.fileName || "clothing.jpg";
      buffer = Buffer.from(rawBase64, "base64");
    } else {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
      }
      mimeType = file.type;
      fileName = file.name || "clothing.jpg";
      buffer = Buffer.from(await file.arrayBuffer());
    }

    const validation = validateImageFileMeta(mimeType, buffer.length);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const result = await removeBackground({
      imageBuffer: buffer,
      fileName,
      mimeType
    });

    // Save transparent PNG to private Supabase storage bucket
    const storagePath = `${auth.ctx.user.id}/processed/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;
    const { error: uploadErr } = await auth.ctx.supabase.storage
      .from("wardrobe-images")
      .upload(storagePath, result.pngBuffer, {
        contentType: "image/png",
        upsert: false
      });

    let signedUrl: string | null = null;
    if (!uploadErr) {
      const { data: signed } = await auth.ctx.supabase.storage
        .from("wardrobe-images")
        .createSignedUrl(storagePath, 60 * 60 * 24 * 7);
      signedUrl = signed?.signedUrl ?? null;
    }

    await recordAiUsageAndDeduct({
      userId: auth.ctx.user.id,
      provider: result.provider,
      operation: "background_removal",
      credits: CREDIT_COSTS.background_removal,
      status: "succeeded"
    });

    const fallbackDataUrl = `data:image/png;base64,${result.pngBuffer.toString("base64")}`;
    return NextResponse.json({
      provider: result.provider,
      storagePath: uploadErr ? null : storagePath,
      signedUrl,
      dataUrl: signedUrl ? null : fallbackDataUrl
    });
  } catch (err) {
    if (err instanceof ProviderNotConfiguredError) {
      return NextResponse.json(
        { error: "StyleMate AI is temporarily unavailable. Please try again later.", code: err.code },
        { status: 503 }
      );
    }

    await recordAiUsageAndDeduct({
      userId: auth.ctx.user.id,
      provider: err instanceof ProviderRequestError ? err.provider : "bg_removal",
      operation: "background_removal",
      credits: 0,
      status: "failed"
    });

    const msg =
      err instanceof ProviderRequestError
        ? err.publicMessage
        : sanitizePublicAiError(err instanceof Error ? err.message : "");

    console.error("[/api/ai/remove-bg] failed:", {
      provider: err instanceof ProviderRequestError ? err.provider : "unknown",
      status: err instanceof ProviderRequestError ? err.status : undefined,
      message: err instanceof Error ? err.message : String(err)
    });

    return NextResponse.json(
      {
        error: msg || "StyleMate AI could not remove the background. Your original image is preserved.",
        code: "BG_REMOVAL_FAILED"
      },
      { status: 502 }
    );
  }
}
