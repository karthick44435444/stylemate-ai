import { NextResponse } from "next/server";
import { getAllProviderStatuses } from "@/lib/ai/providers";

export async function GET() {
  return NextResponse.json({
    providers: getAllProviderStatuses(),
    timestamp: new Date().toISOString()
  });
}
