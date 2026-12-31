import type { PlanDefinition, SubscriptionPlan } from "@/types/domain";

export const PLAN_DEFINITIONS: Record<SubscriptionPlan, PlanDefinition> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceMonthly: 0,
    wardrobeLimit: 50,
    monthlyCredits: 25,
    stylistLimit: "15 chats / day",
    features: [
      "10 wardrobe uploads per day",
      "15 AI outfit chats per day",
      "Auto clothing scanner & BG removal",
      "Weather-aware outfit suggestions",
      "Private encrypted photo storage"
    ]
  },
  STARTER: {
    id: "STARTER",
    name: "Starter",
    priceMonthly: 49,
    wardrobeLimit: 200,
    monthlyCredits: 150,
    stylistLimit: "50 chats / day",
    highlighted: true,
    features: [
      "Higher daily wardrobe uploads",
      "50 AI outfit chats per day",
      "Priority background removal",
      "Saved outfits & favourites archive",
      "Personal style & fit profile"
    ]
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    priceMonthly: 199,
    wardrobeLimit: "Unlimited",
    monthlyCredits: 600,
    stylistLimit: "Unlimited styling chat",
    features: [
      "Unlimited digital wardrobe items",
      "Unlimited AI outfit chat",
      "Fastest AI analysis & BG removal",
      "Full outfit history & lookbook",
      "Priority support"
    ]
  },
  PREMIUM: {
    id: "PREMIUM",
    name: "Premium",
    priceMonthly: 199,
    wardrobeLimit: "Unlimited",
    monthlyCredits: 600,
    stylistLimit: "Priority AI queue",
    features: [
      "Unlimited wardrobe items",
      "Unlimited AI outfit chat",
      "Priority processing",
      "Advanced lookbook history"
    ]
  },
  BUSINESS: {
    id: "BUSINESS",
    name: "Business",
    priceMonthly: 199,
    wardrobeLimit: "Unlimited",
    monthlyCredits: 2000,
    stylistLimit: "Team & Store ready",
    features: [
      "Isolated fashion store workspaces",
      "Price, size, stock & collection management",
      "Role-based workspace permissions"
    ]
  }
};

export const PLAN_LIST: PlanDefinition[] = [
  PLAN_DEFINITIONS.FREE,
  PLAN_DEFINITIONS.STARTER,
  PLAN_DEFINITIONS.PRO
];

export const CREDIT_COSTS = {
  clothing_analysis: 1,
  background_removal: 1,
  stylist_recommendation: 1,
  virtual_tryon: 3,
  garment_swap: 2
} as const;
