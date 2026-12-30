import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function DELETE() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      {
        error: "Account deletion requires SUPABASE_SERVICE_ROLE_KEY on the server.",
        code: "SERVICE_KEY_MISSING"
      },
      { status: 503 }
    );
  }

  // Delete user files from private buckets best-effort
  for (const bucket of ["wardrobe-images", "profile-photos", "tryon-results"]) {
    const { data: files } = await admin.storage.from(bucket).list(auth.ctx.user.id);
    if (files && files.length > 0) {
      await admin.storage.from(bucket).remove(files.map((f) => `${auth.ctx.user.id}/${f.name}`));
    }
  }

  const { error } = await admin.auth.admin.deleteUser(auth.ctx.user.id);
  if (error) {
    return NextResponse.json({ error: "Failed to delete account. Please contact support." }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
