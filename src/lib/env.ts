export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anon &&
      !url.includes("your-project-ref") &&
      !anon.includes("your-supabase-anon-key")
  );
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS ?? "";
  const list = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export const UPLOAD_CONSTRAINTS = {
  maxFileSizeBytes: 10 * 1024 * 1024, // 10 MB
  allowedMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"]
};

export function validateImageFileMeta(mimeType: string, sizeBytes: number): { valid: boolean; error?: string } {
  if (!UPLOAD_CONSTRAINTS.allowedMimeTypes.includes(mimeType.toLowerCase())) {
    return {
      valid: false,
      error: "Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP."
    };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: "Image file appears to be empty." };
  }
  if (sizeBytes > UPLOAD_CONSTRAINTS.maxFileSizeBytes) {
    return {
      valid: false,
      error: "Image exceeds the 10 MB upload limit. Please compress or choose a smaller file."
    };
  }
  return { valid: true };
}
