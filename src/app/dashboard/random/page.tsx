"use client";

import { useState } from "react";
import { Bookmark, RefreshCw, Shuffle } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { useToast } from "@/components/ui/ToastProvider";
import { generateRandomOutfit, type GeneratedOutfit } from "@/lib/outfit-generator";
import { OCCASIONS } from "@/types/domain";

const RANDOM_OCCASIONS = OCCASIONS.slice(0, 10);

export default function RandomOutfitPage() {
  const { items, activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const [occasion, setOccasion] = useState<string>("Completely Random");
  const [result, setResult] = useState<GeneratedOutfit | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());

  const handleGenerate = () => {
    const outfit = generateRandomOutfit(items, occasion, seen);
    if (!outfit) {
      toast("Upload items to your wardrobe first to generate outfits.", "error");
      return;
    }
    setResult(outfit);
    setSeen((prev) => new Set(prev).add(outfit.signature));
  };

  const handleSave = async () => {
    if (!result || !activeWorkspace) {
      toast("Connect Supabase and sign in to save outfits.", "error");
      return;
    }
    const res = await fetch("/api/outfits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: activeWorkspace.id,
        name: result.name,
        occasion: result.occasion,
        product_ids: result.product_ids,
        colour_explanation: result.colour_explanation,
        favourite: true
      })
    });
    if (res.ok) toast("Outfit saved to Saved Outfits.", "success");
    else toast("Could not save outfit.", "error");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-ice">Quick Picker</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
          Random Outfit Generator
        </h1>
        <p className="mt-1.5 text-sm text-silver">
          Picks matching clothes from your saved wardrobe photos with compatible colours.
        </p>
      </div>

      <div className="glass-panel p-6">
        <div className="flex flex-wrap gap-2">
          {RANDOM_OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              className={`rounded-full border px-4 py-1.5 text-xs transition ${
                occasion === occ
                  ? "border-ice/50 bg-ice/15 text-pearl"
                  : "border-white/12 bg-white/5 text-silver hover:border-white/25"
              }`}
            >
              {occ}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          className="btn-pearl mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium"
        >
          <Shuffle className="h-4 w-4" />
          <span>Generate Outfit</span>
        </button>
      </div>

      {result && (
        <div className="glass-panel-strong p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-pearl">{result.name}</h2>
              <p className="mt-1 text-xs text-silver/85">{result.colour_explanation}</p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-ice">{result.occasion}</span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            {result.items.map((item) => (
              <div key={item.id} className="glass-card p-3">
                <img
                  src={item.transparent_image_url ?? item.processed_image_url ?? item.original_image_url}
                  alt={item.name}
                  className="checker-bg aspect-square w-full rounded-xl object-contain p-2"
                />
                <p className="mt-2.5 truncate text-sm font-medium text-pearl">{item.name}</p>
                <p className="text-[11px] text-silver/70">
                  {item.category} · {item.colour ?? "—"}
                </p>
              </div>
            ))}
          </div>

          {result.missing_categories.length > 0 && (
            <p className="mt-4 rounded-xl border border-amber-300/25 bg-amber-300/10 px-3.5 py-2 text-xs text-amber-100">
              Incomplete outfit — missing: {result.missing_categories.join(", ")}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleGenerate}
              className="btn-pearl inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Generate Another
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
            >
              <Bookmark className="h-3.5 w-3.5" /> Save Outfit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
