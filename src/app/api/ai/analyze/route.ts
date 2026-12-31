import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { checkCredits, recordAiUsageAndDeduct } from "@/lib/server/credits";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { validateImageFileMeta } from "@/lib/env";
import { analyzeClothingImage } from "@/lib/ai/vision";
import { ProviderNotConfiguredError, ProviderRequestError, sanitizePublicAiError } from "@/lib/ai/errors";
import { CREDIT_COSTS } from "@/lib/plans";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`analyze:${auth.ctx.user.id}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and retry." }, { status: 429 });
  }

  const creditCheck = await checkCredits(auth.ctx.user.id, CREDIT_COSTS.clothing_analysis);
  if (!creditCheck.allowed) {
    return NextResponse.json(
      { error: "Insufficient credits for clothing analysis. Upgrade your plan to continue.", code: "CREDITS_EXHAUSTED" },
      { status: 402 }
    );
  }

  try {
    const contentType = req.headers.get("content-type") ?? "";
    let buffer: Buffer;
    let mimeType: string;

    if (contentType.includes("application/json")) {
      const json = (await req.json().catch(() => null)) as { base64?: string; mimeType?: string } | null;
      if (!json?.base64) {
        return NextResponse.json({ error: "Missing base64 image data." }, { status: 400 });
      }
      const rawBase64 = json.base64.replace(/^data:[^;]+;base64,/, "");
      mimeType = json.mimeType || "image/jpeg";
      buffer = Buffer.from(rawBase64, "base64");
    } else {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
      }
      mimeType = file.type;
      buffer = Buffer.from(await file.arrayBuffer());
    }

    const validation = validateImageFileMeta(mimeType, buffer.length);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const result = await analyzeClothingImage({
      base64: buffer.toString("base64"),
      mimeType
    });

    await recordAiUsageAndDeduct({
      userId: auth.ctx.user.id,
      provider: result.provider,
      operation: "clothing_analysis",
      credits: CREDIT_COSTS.clothing_analysis,
      status: "succeeded"
    });

    return NextResponse.json({ analysis: result });
  } catch (err) {
    if (err instanceof ProviderNotConfiguredError) {
      return NextResponse.json(
        { error: "StyleMate AI is temporarily unavailable. Please try again later.", code: err.code },
        { status: 503 }
      );
    }

    await recordAiUsageAndDeduct({
      userId: auth.ctx.user.id,
      provider: err instanceof ProviderRequestError ? err.provider : "vision",
      operation: "clothing_analysis",
      credits: 0,
      status: "failed"
    });

    const msg =
      err instanceof ProviderRequestError
        ? err.publicMessage
        : sanitizePublicAiError(err instanceof Error ? err.message : "");

    console.error("[/api/ai/analyze] failed:", {
      provider: err instanceof ProviderRequestError ? err.provider : "unknown",
      status: err instanceof ProviderRequestError ? err.status : undefined,
      message: err instanceof Error ? err.message : String(err)
    });

    return NextResponse.json(
      {
        error: msg || "StyleMate AI could not analyze this image. Your original upload is preserved.",
        code: "ANALYSIS_FAILED"
      },
      { status: 502 }
    );
  }
}
