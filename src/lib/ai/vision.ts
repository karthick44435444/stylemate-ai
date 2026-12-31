import { z } from "zod";
import { WARDROBE_CATEGORIES, type ClothingAnalysisResult, type WardrobeCategory } from "@/types/domain";
import { ProviderNotConfiguredError, ProviderRequestError } from "./errors";
import { getActiveVisionProvider } from "./providers";

const analysisSchema = z.object({
  is_clothing_or_accessory: z.boolean().default(false),
  detected_subject: z.string().default(""),
  name: z.string().min(1).default("Clothing Item"),
  category: z.string().default("Accessories"),
  subcategory: z.string().default("General"),
  colour: z.string().default("Unknown"),
  secondary_colours: z.array(z.string()).default([]),
  pattern: z.string().default("Solid"),
  material: z.string().default("Unknown"),
  style: z.string().default("Casual"),
  fit: z.string().default("Regular"),
  season: z.string().default("All-season"),
  occasion: z.string().default("Casual"),
  gender_category: z.string().default("Unisex"),
  description: z.string().default("")
});

function normalizeCategory(raw: string): WardrobeCategory {
  const lower = raw.toLowerCase();
  const exact = WARDROBE_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes("t-shirt") || lower.includes("tee") || lower.includes("polo")) return "T-shirts";
  if (lower.includes("shirt") || lower.includes("blouse") || lower.includes("button")) return "Shirts";
  if (lower.includes("jean") || lower.includes("denim")) return "Jeans";
  if (lower.includes("track") || lower.includes("jogger") || lower.includes("sweatpant")) return "Track Pants";
  if (lower.includes("short")) return "Shorts";
  if (lower.includes("pant") || lower.includes("trouser") || lower.includes("chino")) return "Pants";
  if (lower.includes("hoodie") || lower.includes("sweatshirt")) return "Hoodies";
  if (lower.includes("jacket") || lower.includes("coat") || lower.includes("blazer")) return "Jackets";
  if (lower.includes("sneaker") || lower.includes("trainer")) return "Sneakers";
  if (lower.includes("shoe") || lower.includes("boot") || lower.includes("loafer")) return "Shoes";
  if (lower.includes("watch")) return "Watches";
  if (lower.includes("cap") || lower.includes("hat") || lower.includes("beanie")) return "Caps";
  if (lower.includes("sunglass") || lower.includes("eyewear") || lower.includes("glass")) return "Sunglasses";
  return "Accessories";
}

const ANALYSIS_PROMPT = `You are a STRICT fashion inventory validator for STYLEMATE AI.

STEP 1 — Identify what the MAIN subject of the image actually is (write it in "detected_subject").
STEP 2 — Decide "is_clothing_or_accessory":
- Set "is_clothing_or_accessory": true ONLY if the image clearly shows an actual wearable garment, dress, footwear, or fashion accessory (Shirt, T-shirt, Dress, Top, Pants, Jeans, Track Pants, Shorts, Jacket, Hoodie, Shoes, Sneakers, Watch, Cap, Hat, Sunglasses, Bag, Belt, Jewelry).
- Set "is_clothing_or_accessory": false for ALL non-fashion images, including:
  * Animals or pets (cats, dogs, birds, etc.)
  * Text images, quotes, memes, posters, screenshots, documents, receipts, logos
  * Food, drinks, plants, furniture, rooms, cars, electronics, toys
  * Landscapes, sky, abstract patterns, blank walls, blurry or unidentifiable images
  * If you are UNSURE, ALWAYS set "is_clothing_or_accessory": false.

Return ONLY valid JSON matching this schema:
{
  "detected_subject": "What the image actually shows (e.g. 'Black cotton T-shirt' or 'Orange cat' or 'Text screenshot')",
  "is_clothing_or_accessory": true or false,
  "name": "Short descriptive product name (3-6 words, empty string if not clothing)",
  "category": "One of: ${WARDROBE_CATEGORIES.join(", ")}",
  "subcategory": "Specific type e.g. Oxford Shirt, Running Sneaker, Bomber Jacket",
  "colour": "Primary colour",
  "secondary_colours": ["array of secondary colours if any"],
  "pattern": "e.g. Solid, Striped, Plaid, Graphic, Textured",
  "material": "Estimated material e.g. Cotton, Denim, Leather, Polyester",
  "style": "e.g. Casual, Streetwear, Formal, Sporty, Traditional, Luxury, Minimal",
  "fit": "e.g. Slim, Regular, Relaxed, Oversized, Tailored, N/A",
  "season": "e.g. Summer, Winter, Spring/Fall, All-season",
  "occasion": "e.g. Casual, Office, Party, Formal, Wedding, Sporty, Travel",
  "gender_category": "e.g. Unisex, Men, Women",
  "description": "Concise 1-2 sentence editorial styling description"
}`;

function extractJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(trimmed);
}

function parseProviderError(errText: string, fallback: string): string {
  try {
    const parsed = JSON.parse(errText) as { error?: { message?: string } | string; message?: string };
    if (typeof parsed.error === "string") return parsed.error;
    if (parsed.error?.message) return parsed.error.message;
    if (parsed.message) return parsed.message;
  } catch {
    // not JSON
  }
  return errText.replace(/\s+/g, " ").trim().slice(0, 220) || fallback;
}

export async function analyzeClothingImage(input: {
  base64: string;
  mimeType: string;
}): Promise<ClothingAnalysisResult> {
  const provider = getActiveVisionProvider();

  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
    if (!apiKey || apiKey.includes("your-gemini-api-key")) {
      throw new ProviderNotConfiguredError("Gemini Vision", ["GEMINI_API_KEY"]);
    }
    const configuredModel = process.env.GEMINI_VISION_MODEL?.trim();
    const candidates = Array.from(
      new Set([configuredModel, "gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"].filter(Boolean) as string[])
    );

    let lastStatus = 500;
    let lastMsg = "Gemini request failed.";
    const RETRYABLE_STATUSES = new Set([404, 429, 500, 502, 503, 504]);

    for (const model of candidates) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: ANALYSIS_PROMPT },
                  {
                    inline_data: {
                      mime_type: input.mimeType,
                      data: input.base64
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json"
            }
          })
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          lastStatus = res.status;
          lastMsg = parseProviderError(errText, `HTTP ${res.status}`);

          if (res.status === 404) break; // move straight to next fallback model
          if (RETRYABLE_STATUSES.has(res.status)) {
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 650));
              continue; // quick retry on same model
            }
            break; // fall through to next fallback model
          }
          throw new ProviderRequestError("Gemini Vision", `${model}: ${lastMsg}`, res.status);
        }

        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          lastMsg = "Model returned an empty analysis response.";
          break;
        }

        const parsed = analysisSchema.parse(extractJson(rawText));
        return { ...parsed, category: normalizeCategory(parsed.category), provider: `gemini:${model}` };
      }
    }

    throw new ProviderRequestError("Gemini Vision", lastMsg, lastStatus);
  }

  // OpenAI Vision adapter
  const apiKey = process.env.OPENAI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey || apiKey.includes("your-openai-api-key")) {
    throw new ProviderNotConfiguredError("OpenAI Vision", ["OPENAI_API_KEY"]);
  }
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: ANALYSIS_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:${input.mimeType};base64,${input.base64}` }
            }
          ]
        }
      ]
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new ProviderRequestError("OpenAI Vision", parseProviderError(errText, `HTTP ${res.status}`), res.status);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new ProviderRequestError("OpenAI Vision", "Model returned an empty analysis response.");
  }

  const parsed = analysisSchema.parse(extractJson(rawText));
  return { ...parsed, category: normalizeCategory(parsed.category), provider: `openai:${model}` };
}
