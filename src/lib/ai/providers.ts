import type { ProviderStatus } from "@/types/domain";
import { isSupabaseConfigured } from "@/lib/env";

function hasKey(name: string): boolean {
  const v = process.env[name];
  if (!v) return false;
  const lower = v.toLowerCase();
  if (lower.includes("your-") || lower.includes("_your_")) return false;
  return v.trim().length > 6;
}

export function getActiveVisionProvider(): "gemini" | "openai" {
  return process.env.VISION_PROVIDER === "openai" ? "openai" : "gemini";
}

export function getActiveLlmProvider(): "openai" | "gemini" {
  return process.env.LLM_PROVIDER === "gemini" ? "gemini" : "openai";
}

export function getActiveBgRemovalProvider(): "removebg" | "bria" | "fal" | "replicate" {
  const p = process.env.BG_REMOVAL_PROVIDER?.trim().toLowerCase();
  if (p === "bria" || p === "fal" || p === "replicate") return p;
  return "removebg";
}

export function getAllProviderStatuses(): ProviderStatus[] {
  const vision = getActiveVisionProvider();
  const llm = getActiveLlmProvider();
  const bg = getActiveBgRemovalProvider();

  return [
    {
      id: "supabase",
      name: "Supabase",
      role: "PostgreSQL Database, Auth & Private Storage",
      activeProvider: "supabase",
      configured: isSupabaseConfigured(),
      envKeys: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
      docsNote: "Run supabase/migrations/001_initial_schema.sql in your Supabase SQL editor."
    },
    {
      id: "vision",
      name: "Vision AI (Auto Clothing Scanner)",
      role: "Automatically detects category, colour, fit, fabric & occasion",
      activeProvider: vision,
      configured: vision === "gemini" ? hasKey("GEMINI_API_KEY") : hasKey("OPENAI_API_KEY"),
      envKeys: vision === "gemini" ? ["VISION_PROVIDER", "GEMINI_API_KEY"] : ["VISION_PROVIDER", "OPENAI_API_KEY"],
      docsNote: "Configure GEMINI_API_KEY or switch VISION_PROVIDER=openai."
    },
    {
      id: "bg_removal",
      name: "Background Removal",
      role: "Automatically removes photo backgrounds into transparent PNGs",
      activeProvider: bg,
      configured:
        bg === "bria"
          ? hasKey("BRIA_API_KEY") || hasKey("REMOVEBG_API_KEY")
          : bg === "removebg"
            ? hasKey("REMOVEBG_API_KEY")
            : bg === "fal"
              ? hasKey("FAL_KEY")
              : hasKey("REPLICATE_API_TOKEN"),
      envKeys:
        bg === "bria"
          ? ["BG_REMOVAL_PROVIDER", "BRIA_API_KEY"]
          : bg === "removebg"
            ? ["BG_REMOVAL_PROVIDER", "REMOVEBG_API_KEY"]
            : bg === "fal"
              ? ["BG_REMOVAL_PROVIDER", "FAL_KEY"]
              : ["BG_REMOVAL_PROVIDER", "REPLICATE_API_TOKEN"],
      docsNote: "Uses Bria AI, Remove.bg, fal.ai, or Replicate segmentation."
    },
    {
      id: "llm",
      name: "AI Stylist Chat",
      role: "Suggests complete outfits using only your saved wardrobe photos",
      activeProvider: llm,
      configured: llm === "openai" ? hasKey("OPENAI_API_KEY") : hasKey("GEMINI_API_KEY"),
      envKeys: llm === "openai" ? ["LLM_PROVIDER", "OPENAI_API_KEY"] : ["LLM_PROVIDER", "GEMINI_API_KEY"],
      docsNote: "Configure OPENAI_API_KEY or switch LLM_PROVIDER=gemini."
    },
    {
      id: "billing",
      name: "Billing & Payments",
      role: "Optional Stripe subscriptions & monthly credit renewal",
      activeProvider: process.env.BILLING_PROVIDER ?? "stripe",
      configured: hasKey("STRIPE_SECRET_KEY") && hasKey("STRIPE_WEBHOOK_SECRET"),
      envKeys: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"],
      docsNote: "Optional. Stripe checkout & webhook handler live in /api/billing/webhook."
    }
  ];
}
