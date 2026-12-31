export const WARDROBE_CATEGORIES = [
  "Shirts",
  "T-shirts",
  "Pants",
  "Jeans",
  "Track Pants",
  "Shorts",
  "Jackets",
  "Hoodies",
  "Shoes",
  "Sneakers",
  "Watches",
  "Caps",
  "Sunglasses",
  "Accessories"
] as const;

export type WardrobeCategory = (typeof WARDROBE_CATEGORIES)[number];

export const STYLE_PREFERENCES = [
  "Casual",
  "Streetwear",
  "Formal",
  "Sporty",
  "Traditional",
  "Luxury",
  "Minimal"
] as const;

export type StylePreference = (typeof STYLE_PREFERENCES)[number];

export const OCCASIONS = [
  "Completely Random",
  "Casual",
  "Party",
  "Formal",
  "Streetwear",
  "Sporty",
  "Wedding",
  "Traditional",
  "Summer",
  "Winter",
  "Office",
  "Travel",
  "Birthday",
  "College"
] as const;

export type Occasion = (typeof OCCASIONS)[number];

export type WorkspaceType = "personal" | "business";
export type WorkspaceRole = "owner" | "admin" | "member";
export type SubscriptionPlan = "FREE" | "STARTER" | "PRO" | "PREMIUM" | "BUSINESS";

export interface Measurements {
  shoulder?: string;
  chest?: string;
  waist?: string;
  hip?: string;
  inseam?: string;
  preferred_fit?: string;
  usual_size?: string;
  age?: string;
  gender?: string;
  dob?: string;
}

export interface Profile {
  id: string;
  user_id: string;
  name: string;
  email?: string;
  account_type: WorkspaceType;
  avatar_url: string | null;
  age?: number | null;
  gender?: string | null;
  dob?: string | null;
  face_photo_url: string | null;
  full_body_photo_url: string | null;
  side_photo_url: string | null;
  photo_consent: boolean;
  consent_updated_at: string | null;
  height: number | null;
  weight: number | null;
  measurements_json: Measurements;
  style_preferences: StylePreference[];
  onboarding_completed: boolean;
  notifications_enabled: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  workspace_type: WorkspaceType;
  description: string | null;
  slug: string | null;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  created_at: string;
}

export interface WardrobeItem {
  id: string;
  user_id: string;
  workspace_id: string;
  name: string;
  category: WardrobeCategory;
  subcategory: string | null;
  original_image_url: string;
  processed_image_url: string | null;
  transparent_image_url: string | null;
  colour: string | null;
  secondary_colours: string[];
  pattern: string | null;
  material: string | null;
  style: string | null;
  fit: string | null;
  season: string | null;
  occasion: string | null;
  gender_category: string | null;
  description: string | null;
  price: number | null;
  sizes: string[];
  stock_quantity: number | null;
  collection_name: string | null;
  metadata_json: Record<string, unknown>;
  favourite: boolean;
  created_at: string;
}

export interface Outfit {
  id: string;
  user_id: string;
  workspace_id: string;
  name: string;
  occasion: string | null;
  description: string | null;
  product_ids: string[];
  generated_image_url: string | null;
  colour_explanation?: string | null;
  styling_explanation?: string | null;
  favourite: boolean;
  created_at: string;
}

export type TryOnStatus = "pending" | "processing" | "succeeded" | "failed";

export interface TryOnJob {
  id: string;
  user_id: string;
  profile_id: string | null;
  outfit_id: string | null;
  workspace_id: string | null;
  provider: string;
  status: TryOnStatus;
  input_data: Record<string, unknown>;
  output_image_url: string | null;
  error_message: string | null;
  created_at: string;
}

export interface UploadRecord {
  id: string;
  user_id: string;
  workspace_id: string | null;
  original_url: string;
  processed_url: string | null;
  status: "pending" | "analyzing" | "segmenting" | "completed" | "failed";
  error_message: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: SubscriptionPlan;
  status: "active" | "trialing" | "past_due" | "canceled";
  credits: number;
  monthly_credits: number;
  renewal_date: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
}

export interface AiUsageRecord {
  id: string;
  user_id: string;
  provider: string;
  operation: string;
  credits_used: number;
  cost_estimate: number;
  status: "succeeded" | "failed";
  created_at: string;
}

export interface StylistOutfitRecommendation {
  id: string;
  name: string;
  occasion: string;
  style_description: string;
  item_ids: string[];
  colour_explanation: string;
  styling_explanation: string;
  missing_categories: string[];
  items?: WardrobeItem[];
}

export interface ClothingAnalysisResult {
  is_clothing_or_accessory?: boolean;
  name: string;
  category: WardrobeCategory;
  subcategory: string;
  colour: string;
  secondary_colours: string[];
  pattern: string;
  material: string;
  style: string;
  fit: string;
  season: string;
  occasion: string;
  gender_category: string;
  description: string;
  provider: string;
}

export interface ProviderStatus {
  id: string;
  name: string;
  role: string;
  activeProvider: string;
  configured: boolean;
  envKeys: string[];
  docsNote: string;
}

export interface PlanDefinition {
  id: SubscriptionPlan;
  name: string;
  priceMonthly: number;
  wardrobeLimit: number | "Unlimited";
  monthlyCredits: number;
  stylistLimit: string;
  features: string[];
  highlighted?: boolean;
}
