export class ProviderNotConfiguredError extends Error {
  readonly code = "PROVIDER_NOT_CONFIGURED";
  readonly provider: string;
  readonly envKeys: string[];

  constructor(provider: string, envKeys: string[], message?: string) {
    super(
      message ??
        `StyleMate AI is not fully configured yet. Please check your server configuration and try again.`
    );
    this.name = "ProviderNotConfiguredError";
    this.provider = provider;
    this.envKeys = envKeys;
  }
}

export class ProviderRequestError extends Error {
  readonly code = "PROVIDER_REQUEST_FAILED";
  readonly provider: string;
  readonly status?: number;
  readonly publicMessage: string;

  constructor(provider: string, message: string, status?: number) {
    const publicMessage = sanitizePublicAiError(message, status);
    super(publicMessage);
    this.name = "ProviderRequestError";
    this.provider = provider;
    this.status = status;
    this.publicMessage = publicMessage;
  }
}

/**
 * Strips any upstream AI vendor/model names (Gemini, OpenAI, Bria, etc.) so users
 * only ever see polished StyleMate AI messaging.
 */
export function sanitizePublicAiError(raw: string, status?: number): string {
  const lower = (raw || "").toLowerCase();

  if (
    status === 503 ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable") ||
    lower.includes("capacity")
  ) {
    return "StyleMate AI is experiencing high demand right now. Please try again in a moment.";
  }

  if (
    status === 429 ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("resource exhausted")
  ) {
    return "StyleMate AI is busy right now. Please wait a moment and try again.";
  }

  if (status === 401 || status === 403 || lower.includes("api key") || lower.includes("auth_failed")) {
    return "StyleMate AI is temporarily unavailable. Please try again later.";
  }

  if (lower.includes("empty response") || lower.includes("did not return")) {
    return "StyleMate AI could not complete that request. Please try again.";
  }

  if (
    lower.includes("too_small") ||
    lower.includes("zoderror") ||
    lower.startsWith("[") ||
    lower.startsWith("{")
  ) {
    return "No dress or accessory detected. Please upload a clear photo of clothing or an accessory.";
  }

  if (
    lower.includes("gemini") ||
    lower.includes("openai") ||
    lower.includes("gpt-") ||
    lower.includes("bria") ||
    lower.includes("remove.bg") ||
    lower.includes("removebg") ||
    lower.includes("fal.ai") ||
    lower.includes("replicate") ||
    lower.includes("generativelanguage")
  ) {
    return "StyleMate AI ran into a temporary issue. Please try again in a moment.";
  }

  const trimmed = raw.replace(/\s+/g, " ").trim();
  return trimmed && trimmed.length <= 180
    ? trimmed
    : "StyleMate AI ran into a temporary issue. Please try again in a moment.";
}
