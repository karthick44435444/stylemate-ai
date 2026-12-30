"use client";

import { useCallback, useEffect, useState } from "react";
import { Bookmark, Heart, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { useToast } from "@/components/ui/ToastProvider";
import type { Outfit } from "@/types/domain";
import { formatDate } from "@/lib/utils";

export default function SavedOutfitsPage() {
  const { activeWorkspace, supabaseReady, items } = useWorkspace();
  const { toast } = useToast();
  const [outfits, setOutfits] = useState<Outfit[]>([]);

  const load = useCallback(async () => {
    if (!activeWorkspace || !supabaseReady) return;
    const res = await fetch(`/api/outfits?workspaceId=${encodeURIComponent(activeWorkspace.id)}`);
    if (res.ok) {
      const data = (await res.json()) as { outfits: Outfit[] };
      setOutfits(data.outfits);
    }
  }, [activeWorkspace, supabaseReady]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleFav = async (outfit: Outfit) => {
    const res = await fetch(`/api/outfits/${outfit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favourite: !outfit.favourite })
    });
    if (res.ok) await load();
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/outfits/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Outfit deleted.", "info");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-ice">Lookbook Archive</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
          Saved Outfits ({outfits.length})
        </h1>
      </div>

      {outfits.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-28 text-center">
          <Bookmark className="h-10 w-10 text-silver/45" />
          <p className="mt-4 font-display text-base font-medium text-pearl">No saved outfits yet</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {outfits.map((outfit) => {
            const matchedItems = outfit.product_ids
              .map((id) => items.find((i) => i.id === id))
              .filter((x): x is NonNullable<typeof x> => Boolean(x));

            return (
              <div key={outfit.id} className="glass-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-medium text-pearl">{outfit.name}</h2>
                      <p className="mt-0.5 text-[11px] text-silver/70">
                        {outfit.occasion ?? "Everyday"} · {formatDate(outfit.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleFav(outfit)}
                      className="rounded-full border border-white/12 p-1.5"
                      aria-label="Toggle favourite"
                    >
                      <Heart className={`h-3.5 w-3.5 ${outfit.favourite ? "fill-rose-400 text-rose-400" : "text-silver"}`} />
                    </button>
                  </div>

                  {matchedItems.length > 0 && (
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {matchedItems.map((it) => (
                        <div key={it.id} className="checker-bg aspect-square overflow-hidden rounded-lg border border-white/10">
                          <img
                            src={it.transparent_image_url ?? it.processed_image_url ?? it.original_image_url}
                            alt={it.name}
                            title={it.name}
                            className="h-full w-full object-contain p-1"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {outfit.description && <p className="mt-3 text-xs text-silver/85">{outfit.description}</p>}
                  {outfit.colour_explanation && (
                    <p className="mt-1.5 text-[11px] text-pearl/75">
                      <strong className="text-ice">Colours:</strong> {outfit.colour_explanation}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex justify-end border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void remove(outfit.id)}
                    className="btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
