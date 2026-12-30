import { describe, expect, it } from "vitest";
import { createHmac } from "crypto";
import { validateImageFileMeta } from "@/lib/env";
import { areColoursCompatible, generateRandomOutfit } from "@/lib/outfit-generator";
import { verifyStripeWebhookSignature } from "@/lib/ai/billing";
import { getAllProviderStatuses } from "@/lib/ai/providers";
import { checkCredits } from "@/lib/server/credits";
import type { WardrobeItem } from "@/types/domain";

function makeItem(overrides: Partial<WardrobeItem>): WardrobeItem {
  return {
    id: overrides.id ?? "item-1",
    user_id: "user-1",
    workspace_id: "ws-1",
    name: overrides.name ?? "Sample Item",
    category: overrides.category ?? "Shirts",
    subcategory: null,
    original_image_url: "https://example.com/item.png",
    processed_image_url: null,
    transparent_image_url: null,
    colour: overrides.colour ?? "Black",
    secondary_colours: [],
    pattern: "Solid",
    material: "Cotton",
    style: "Casual",
    fit: "Regular",
    season: "All-season",
    occasion: overrides.occasion ?? "Casual",
    gender_category: "Unisex",
    description: null,
    price: null,
    sizes: [],
    stock_quantity: overrides.stock_quantity ?? null,
    collection_name: null,
    metadata_json: {},
    favourite: false,
    created_at: new Date().toISOString()
  };
}

describe("Image Upload Validation", () => {
  it("accepts JPG, PNG, and WEBP under 10 MB", () => {
    expect(validateImageFileMeta("image/jpeg", 1024 * 500).valid).toBe(true);
    expect(validateImageFileMeta("image/png", 1024 * 500).valid).toBe(true);
    expect(validateImageFileMeta("image/webp", 1024 * 500).valid).toBe(true);
  });

  it("rejects unsupported mime types and oversized files", () => {
    expect(validateImageFileMeta("application/pdf", 1024).valid).toBe(false);
    expect(validateImageFileMeta("image/png", 15 * 1024 * 1024).valid).toBe(false);
    expect(validateImageFileMeta("image/png", 0).valid).toBe(false);
  });
});

describe("Outfit Colour Compatibility & Random Generator", () => {
  it("pairs neutral colours with any shade", () => {
    expect(areColoursCompatible("Black", "Emerald")).toBe(true);
    expect(areColoursCompatible("White", "Burgundy")).toBe(true);
  });

  it("only returns product IDs from real inventory and flags missing categories", () => {
    const inventory: WardrobeItem[] = [
      makeItem({ id: "shirt-1", name: "Black Oxford Shirt", category: "Shirts", colour: "Black", occasion: "Party" }),
      makeItem({ id: "jeans-1", name: "Grey Slim Jeans", category: "Jeans", colour: "Grey", occasion: "Party" }),
      makeItem({ id: "watch-1", name: "Silver Steel Watch", category: "Watches", colour: "Silver", occasion: "Party" })
    ];

    const validIds = new Set(inventory.map((i) => i.id));
    const outfit = generateRandomOutfit(inventory, "Party");

    expect(outfit).not.toBeNull();
    expect(outfit!.product_ids.length).toBeGreaterThan(0);
    for (const id of outfit!.product_ids) {
      expect(validIds.has(id)).toBe(true);
    }
    expect(outfit!.missing_categories).toContain("Footwear (Shoes / Sneakers)");
  });

  it("returns null for empty inventory", () => {
    expect(generateRandomOutfit([], "Casual")).toBeNull();
  });

  it("ignores out-of-stock items in business inventory", () => {
    const inventory: WardrobeItem[] = [
      makeItem({ id: "sold-out", category: "Shirts", stock_quantity: 0 })
    ];
    expect(generateRandomOutfit(inventory, "Casual")).toBeNull();
  });
});

describe("Provider Status & Webhook Security", () => {
  it("reports provider statuses without exposing secret key values", () => {
    const statuses = getAllProviderStatuses();
    expect(statuses.length).toBe(5);
    for (const s of statuses) {
      expect(typeof s.configured).toBe("boolean");
      expect(Array.isArray(s.envKeys)).toBe(true);
    }
  });

  it("verifies valid Stripe HMAC-SHA256 webhook signatures and rejects tampered payloads", () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_123456";
    const body = JSON.stringify({ type: "checkout.session.completed" });
    const ts = "1700000000";
    const sig = createHmac("sha256", "whsec_test_secret_123456")
      .update(`${ts}.${body}`, "utf8")
      .digest("hex");

    expect(verifyStripeWebhookSignature(body, `t=${ts},v1=${sig}`)).toBe(true);
    expect(verifyStripeWebhookSignature(body + " ", `t=${ts},v1=${sig}`)).toBe(false);
    expect(verifyStripeWebhookSignature(body, null)).toBe(false);
  });

  it("allows AI requests when ENFORCE_CREDITS is not enabled", async () => {
    delete process.env.ENFORCE_CREDITS;
    const res = await checkCredits("test-user-id", 1);
    expect(res.allowed).toBe(true);
    expect(res.enforced).toBe(false);
  });
});
