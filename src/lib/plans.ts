import type { PlanDefinition, SubscriptionPlan } from "@/types/domain";

export const PLAN_DEFINITIONS: Record<SubscriptionPlan, PlanDefinition> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceMonthly: 0,
    wardrobeLimit: 25,
    monthlyCredits: 10,
    stylistLimit: "10 requests / mo",
    features: [
      "Up to 25 digital wardrobe items",
      "AI clothing scanner & auto-categorization",
      "10 AI stylist & try-on credits / month",
      "Random outfit generator",
      "Private encrypted photo storage"
    ]
  },
  STARTER: {
    id: "STARTER",
    name: "Starter",
    priceMonthly: 12,
    wardrobeLimit: 100,
    monthlyCredits: 60,
    stylistLimit: "60 requests / mo",
    features: [
      "Up to 100 digital wardrobe items",
      "Background removal & transparent PNGs",
      "60 monthly AI credits",
      "Personal fashion profile & fit preferences",
      "Saved outfits archive"
    ]
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    priceMonthly: 29,
    wardrobeLimit: 500,
    monthlyCredits: 200,
    stylistLimit: "Unlimited styling chat",
    highlighted: true,
    features: [
      "Up to 500 digital wardrobe items",
      "200 monthly virtual try-on & AI credits",
      "Single-garment swap try-on workflows",
      "Weather & occasion-aware AI stylist",
      "3D fashion viewer access"
    ]
  },
  PREMIUM: {
    id: "PREMIUM",
    name: "Premium",
    priceMonthly: 59,
    wardrobeLimit: "Unlimited",
    monthlyCredits: 600,
    stylistLimit: "Priority AI queue",
    features: [
      "Unlimited wardrobe items",
      "600 monthly AI credits",
      "Priority virtual try-on processing",
      "Advanced lookbook export & history",
      "Early access to new 3D avatars"
    ]
  },
  BUSINESS: {
    id: "BUSINESS",
    name: "Business",
    priceMonthly: 149,
    wardrobeLimit: "Unlimited",
    monthlyCredits: 2000,
    stylistLimit: "Team & Store API ready",
    features: [
      "Isolated fashion store workspaces",
      "Price, size, stock & collection management",
      "2,000 monthly credits across team",
      "Shareable product links foundation",
      "Role-based workspace permissions"
    ]
  }
};

export const PLAN_LIST: PlanDefinition[] = [
  PLAN_DEFINITIONS.FREE,
  PLAN_DEFINITIONS.STARTER,
  PLAN_DEFINITIONS.PRO,
  PLAN_DEFINITIONS.PREMIUM,
  PLAN_DEFINITIONS.BUSINESS
];

export const CREDIT_COSTS = {
  clothing_analysis: 1,
  background_removal: 1,
  stylist_recommendation: 1,
  virtual_tryon: 3,
  garment_swap: 2
} as const;
