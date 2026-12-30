import type { WardrobeCategory, WardrobeItem } from "@/types/domain";

const TOP_CATEGORIES: WardrobeCategory[] = ["Shirts", "T-shirts", "Hoodies"];
const OUTER_CATEGORIES: WardrobeCategory[] = ["Jackets"];
const BOTTOM_CATEGORIES: WardrobeCategory[] = ["Jeans", "Pants", "Track Pants", "Shorts"];
const FOOTWEAR_CATEGORIES: WardrobeCategory[] = ["Shoes", "Sneakers"];
const ACCESSORY_CATEGORIES: WardrobeCategory[] = ["Watches", "Caps", "Sunglasses", "Accessories"];

const NEUTRAL_COLOURS = new Set([
  "black",
  "white",
  "grey",
  "gray",
  "charcoal",
  "silver",
  "beige",
  "cream",
  "ivory",
  "navy",
  "brown",
  "tan",
  "khaki",
  "taupe",
  "olive"
]);

export function areColoursCompatible(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return true;
  const ca = a.toLowerCase();
  const cb = b.toLowerCase();
  if (ca === cb) return true;
  if (NEUTRAL_COLOURS.has(ca) || NEUTRAL_COLOURS.has(cb)) return true;
  const harmoniousPairs: Array<[string, string]> = [
    ["blue", "camel"],
    ["blue", "mustard"],
    ["blue", "burgundy"],
    ["green", "brown"],
    ["green", "cream"],
    ["pink", "denim"],
    ["maroon", "beige"]
  ];
  return harmoniousPairs.some(([x, y]) => (ca.includes(x) && cb.includes(y)) || (ca.includes(y) && cb.includes(x)));
}

export interface GeneratedOutfit {
  name: string;
  occasion: string;
  items: WardrobeItem[];
  product_ids: string[];
  colour_explanation: string;
  missing_categories: string[];
  signature: string;
}

function pickRandom<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)] ?? null;
}

function filterByOccasion(items: WardrobeItem[], occasion: string): WardrobeItem[] {
  if (!occasion || occasion === "Completely Random") return items;
  const target = occasion.toLowerCase();
  const matched = items.filter((item) => {
    const itemOcc = (item.occasion ?? "").toLowerCase();
    const itemStyle = (item.style ?? "").toLowerCase();
    const itemSeason = (item.season ?? "").toLowerCase();
    return (
      itemOcc.includes(target) ||
      itemStyle.includes(target) ||
      itemSeason.includes(target)
    );
  });
  return matched.length > 0 ? matched : items;
}

export function generateRandomOutfit(
  inventory: WardrobeItem[],
  occasion: string,
  previousSignatures: Set<string> = new Set()
): GeneratedOutfit | null {
  if (inventory.length === 0) return null;

  const available = inventory.filter((item) => item.stock_quantity === null || item.stock_quantity > 0);
  if (available.length === 0) return null;

  const pool = filterByOccasion(available, occasion);

  for (let attempt = 0; attempt < 12; attempt++) {
    const chosen: WardrobeItem[] = [];
    const usedCategories = new Set<WardrobeCategory>();
    const missing: string[] = [];

    const topPool = pool.filter((i) => TOP_CATEGORIES.includes(i.category));
    const top = pickRandom(topPool.length > 0 ? topPool : available.filter((i) => TOP_CATEGORIES.includes(i.category)));
    if (top) {
      chosen.push(top);
      usedCategories.add(top.category);
    } else {
      missing.push("Top (Shirt / T-shirt / Hoodie)");
    }

    const baseColour = top?.colour ?? null;

    const bottomPool = pool.filter(
      (i) => BOTTOM_CATEGORIES.includes(i.category) && areColoursCompatible(baseColour, i.colour)
    );
    const fallbackBottoms = available.filter((i) => BOTTOM_CATEGORIES.includes(i.category));
    const bottom = pickRandom(bottomPool.length > 0 ? bottomPool : fallbackBottoms);
    if (bottom) {
      chosen.push(bottom);
      usedCategories.add(bottom.category);
    } else {
      missing.push("Bottom (Jeans / Pants / Shorts)");
    }

    const shoePool = pool.filter(
      (i) => FOOTWEAR_CATEGORIES.includes(i.category) && areColoursCompatible(baseColour, i.colour)
    );
    const fallbackShoes = available.filter((i) => FOOTWEAR_CATEGORIES.includes(i.category));
    const shoes = pickRandom(shoePool.length > 0 ? shoePool : fallbackShoes);
    if (shoes) {
      chosen.push(shoes);
      usedCategories.add(shoes.category);
    } else {
      missing.push("Footwear (Shoes / Sneakers)");
    }

    // Optional jacket for Winter / Formal / Streetwear / random
    const includeOuter = occasion === "Winter" || occasion === "Streetwear" || Math.random() > 0.55;
    if (includeOuter) {
      const outer = pickRandom(available.filter((i) => OUTER_CATEGORIES.includes(i.category)));
      if (outer && !usedCategories.has(outer.category)) {
        chosen.push(outer);
        usedCategories.add(outer.category);
      }
    }

    // Add up to 2 unique-category accessories
    const accessoryPool = available.filter((i) => ACCESSORY_CATEGORIES.includes(i.category));
    for (const acc of accessoryPool.sort(() => Math.random() - 0.5)) {
      if (chosen.filter((c) => ACCESSORY_CATEGORIES.includes(c.category)).length >= 2) break;
      if (!usedCategories.has(acc.category)) {
        chosen.push(acc);
        usedCategories.add(acc.category);
      }
    }

    const signature = chosen.map((c) => c.id).sort().join("|");
    if (!previousSignatures.has(signature) || attempt === 11) {
      const colours = Array.from(new Set(chosen.map((c) => c.colour).filter(Boolean)));
      return {
        name: `${occasion === "Completely Random" ? "Curated" : occasion} Edit`,
        occasion: occasion === "Completely Random" ? "Everyday" : occasion,
        items: chosen,
        product_ids: chosen.map((c) => c.id),
        colour_explanation:
          colours.length > 0
            ? `Balances ${colours.join(", ")} using neutral anchoring and compatible tones from your available wardrobe.`
            : "Selected from compatible categories in your current wardrobe inventory.",
        missing_categories: missing,
        signature
      };
    }
  }

  return null;
}
