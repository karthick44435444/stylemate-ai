import { z } from "zod";
import type { StylistOutfitRecommendation, WardrobeItem } from "@/types/domain";
import { ProviderNotConfiguredError, ProviderRequestError } from "./errors";
import { getActiveLlmProvider } from "./providers";

const recommendationSchema = z.object({
  summary: z.string().default("Here are curated looks from your available wardrobe."),
  outfits: z
    .array(
      z.object({
        name: z.string(),
        occasion: z.string(),
        style_description: z.string(),
        item_ids: z.array(z.string()),
        colour_explanation: z.string(),
        styling_explanation: z.string(),
        missing_categories: z.array(z.string()).default([])
      })
    )
    .default([])
});

export interface StylistResponse {
  summary: string;
  outfits: StylistOutfitRecommendation[];
  provider: string;
}

/**
 * Generates outfit recommendations grounded STRICTLY in the user's real wardrobe inventory.
 * Any IDs not present in `inventory` are stripped so hallucinated products can never appear.
 */
export async function generateStylistRecommendations(input: {
  prompt: string;
  stylePreferences: string[];
  fitPreference?: string;
  gender?: string;
  age?: number | string;
  weatherContext?: string;
  inventory: WardrobeItem[];
}): Promise<StylistResponse> {
  if (input.inventory.length === 0) {
    return {
      summary:
        "Your wardrobe is currently empty. Upload clothing items in Upload Clothes so I can assemble real outfit combinations from your collection.",
      outfits: [],
      provider: "inventory-check"
    };
  }

  const lowerPrompt = input.prompt.toLowerCase();
  const skipWeather =
    lowerPrompt.includes("skip weather") ||
    lowerPrompt.includes("skip the weather") ||
    lowerPrompt.includes("ignore weather") ||
    lowerPrompt.includes("ignore the weather") ||
    lowerPrompt.includes("without weather") ||
    lowerPrompt.includes("no weather") ||
    lowerPrompt.includes("regardless of weather");

  const validIds = new Set(input.inventory.map((i) => i.id));
  const compactInventory = input.inventory.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    colour: item.colour,
    pattern: item.pattern,
    style: item.style,
    fit: item.fit,
    season: item.season,
    occasion: item.occasion,
    gender_category: item.gender_category
  }));

  const systemPrompt = `You are STYLE MATE AI, a warm, knowledgeable, realistic personal fashion guide.
CRITICAL RULES:
1. You may ONLY recommend item IDs that exist verbatim in the provided INVENTORY array.
2. NEVER invent product IDs or suggest items the user does not own.
3. Tailor every suggestion to the client's gender, age, style preferences, fit preference, and specific request.
4. Weather handling:
   - ${skipWeather ? "The client explicitly asked to SKIP/IGNORE the weather. Do NOT factor weather in — focus purely on their occasion, style, and personal request." : "Consider the provided weatherContext naturally (e.g. breathable cotton/lighter layers for hot weather, layering/jackets/safe footwear for cool or rainy weather). Mention weather briefly only when relevant."}
5. Speak like a realistic fashion guide: give practical, wearable styling tips (how to tuck, cuff/roll sleeves, balance silhouette, shoe/accessory match).
6. If an essential category (e.g. Shoes, Top, Bottom) is missing from inventory, list it in missing_categories and clearly note the outfit is incomplete.
7. Provide up to 3 distinct, cohesive outfit recommendations when sufficient inventory exists.
8. Return ONLY valid JSON matching:
{
  "summary": "Brief, natural fashion guide response",
  "outfits": [
    {
      "name": "Editorial outfit name",
      "occasion": "Target occasion",
      "style_description": "Concise look summary",
      "item_ids": ["exact-id-from-inventory"],
      "colour_explanation": "Why the colours harmonize",
      "styling_explanation": "Practical, realistic wearing tips (tuck, layers, sleeves, balance)",
      "missing_categories": ["any missing essential category"]
    }
  ]
}`;

  const userContent = JSON.stringify({
    request: input.prompt,
    clientProfile: {
      gender: input.gender ?? null,
      age: input.age ?? null,
      stylePreferences: input.stylePreferences,
      fitPreference: input.fitPreference ?? null
    },
    weatherContext: skipWeather ? null : (input.weatherContext ?? null),
    skipWeatherRequested: skipWeather,
    INVENTORY: compactInventory
  });

  const provider = getActiveLlmProvider();
  let rawText: string | undefined;
  let usedProvider = "";

  if (provider === "openai") {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.includes("your-openai-api-key")) {
      throw new ProviderNotConfiguredError("OpenAI Stylist", ["OPENAI_API_KEY"]);
    }
    const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
    usedProvider = `openai:${model}`;

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent }
        ]
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new ProviderRequestError("OpenAI Stylist", `Request failed (${res.status}): ${errText.slice(0, 180)}`, res.status);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    rawText = data.choices?.[0]?.message?.content;
  } else {
    const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
    if (!apiKey || apiKey.includes("your-gemini-api-key")) {
      throw new ProviderNotConfiguredError("Gemini Stylist", ["GEMINI_API_KEY"]);
    }
    const configuredModel = process.env.GEMINI_VISION_MODEL?.trim();
    const candidates = Array.from(
      new Set([configuredModel, "gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"].filter(Boolean) as string[])
    );

    let lastMsg = "Gemini stylist request failed.";
    let lastStatus = 500;
    const RETRYABLE_STATUSES = new Set([404, 429, 500, 502, 503, 504]);

    for (const model of candidates) {
      usedProvider = `gemini:${model}`;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ parts: [{ text: userContent }] }],
            generationConfig: {
              temperature: 0.5,
              responseMimeType: "application/json"
            }
          })
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          lastStatus = res.status;
          try {
            const parsedErr = JSON.parse(errText) as { error?: { message?: string } };
            lastMsg = parsedErr.error?.message ?? errText.replace(/\s+/g, " ").trim().slice(0, 200);
          } catch {
            lastMsg = errText.replace(/\s+/g, " ").trim().slice(0, 200);
          }

          if (res.status === 404) break; // jump to next fallback model
          if (RETRYABLE_STATUSES.has(res.status)) {
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 650));
              continue; // quick automatic retry
            }
            break; // fall through to next fallback model
          }
          throw new ProviderRequestError("Gemini Stylist", `${model}: ${lastMsg}`, res.status);
        }

        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) break;
      }
      if (rawText) break;
    }

    if (!rawText) {
      throw new ProviderRequestError("Gemini Stylist", lastMsg, lastStatus);
    }
  }

  if (!rawText) {
    throw new ProviderRequestError(usedProvider || "Stylist LLM", "Model returned an empty response.");
  }

  const cleaned = rawText.trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  const parsed = recommendationSchema.parse(JSON.parse(cleaned));

  // Enforce strict inventory grounding: drop any hallucinated IDs
  const groundedOutfits: StylistOutfitRecommendation[] = parsed.outfits
    .map((o, idx) => {
      const filteredIds = o.item_ids.filter((id) => validIds.has(id));
      const items = filteredIds
        .map((id) => input.inventory.find((item) => item.id === id))
        .filter((x): x is WardrobeItem => Boolean(x));
      return {
        id: `rec-${Date.now()}-${idx}`,
        name: o.name,
        occasion: o.occasion,
        style_description: o.style_description,
        item_ids: filteredIds,
        colour_explanation: o.colour_explanation,
        styling_explanation: o.styling_explanation,
        missing_categories: o.missing_categories,
        items
      };
    })
    .filter((o) => o.item_ids.length > 0);

  return {
    summary: parsed.summary,
    outfits: groundedOutfits,
    provider: usedProvider
  };
}
