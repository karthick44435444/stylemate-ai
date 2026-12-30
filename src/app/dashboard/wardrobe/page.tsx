"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Grid2x2, Heart, List, Loader2, Search, Shirt, Trash2, Upload } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { GlassModal } from "@/components/ui/GlassModal";
import { SmartWardrobeImage } from "@/components/ui/SmartWardrobeImage";
import { useToast } from "@/components/ui/ToastProvider";
import { WARDROBE_CATEGORIES, type WardrobeCategory, type WardrobeItem } from "@/types/domain";
import { formatDate } from "@/lib/utils";

export default function WardrobePage() {
  const { items, refreshItems } = useWorkspace();
  const { toast } = useToast();

  const [category, setCategory] = useState<string>("All Items");
  const [search, setSearch] = useState("");
  const [colourFilter, setColourFilter] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "name">("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<WardrobeItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ ids: string[]; label: string } | null>(null);
  const [bulkIds, setBulkIds] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(20);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(20);
  }, [category, search, colourFilter, sort]);

  // Only show category tabs that actually contain saved items!
  const availableTabs = useMemo(() => {
    const present = new Set(items.map((i) => i.category));
    const ordered = WARDROBE_CATEGORIES.filter((cat) => present.has(cat));
    const hasFavs = items.some((i) => i.favourite);
    return [
      { key: "All Items", label: "All Items", count: items.length },
      ...(hasFavs ? [{ key: "Favourites", label: "Favourites", count: items.filter((i) => i.favourite).length }] : []),
      ...ordered.map((cat) => ({
        key: cat,
        label: cat,
        count: items.filter((i) => i.category === cat).length
      }))
    ];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cf = colourFilter.trim().toLowerCase();
    const base = items.filter((item) => {
      if (category === "Favourites" && !item.favourite) return false;
      if (category !== "All Items" && category !== "Favourites" && item.category !== category) return false;
      if (cf && !(item.colour ?? "").toLowerCase().includes(cf)) return false;
      if (
        q &&
        !`${item.name} ${item.colour ?? ""} ${item.occasion ?? ""} ${item.style ?? ""}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sort === "oldest") return [...base].sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (sort === "name") return [...base].sort((a, b) => a.name.localeCompare(b.name));
    return [...base].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [items, category, search, colourFilter, sort]);

  const visibleItems = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const hasMore = visibleCount < filtered.length;

  useEffect(() => {
    if (!hasMore) return;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => prev + 20);
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore]);

  const toggleFav = async (item: WardrobeItem) => {
    const res = await fetch(`/api/wardrobe/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favourite: !item.favourite })
    });
    if (res.ok) {
      toast(!item.favourite ? "Added to favourites." : "Removed from favourites.", "success");
      await refreshItems();
    } else {
      toast("Could not update favourite status.", "error");
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    await Promise.all(confirmDelete.ids.map((id) => fetch(`/api/wardrobe/${id}`, { method: "DELETE" })));
    setConfirmDelete(null);
    setSelected(null);
    setBulkIds(new Set());
    toast("Deleted from wardrobe.", "info");
    await refreshItems();
  };

  const saveEdit = async () => {
    if (!selected) return;
    const res = await fetch(`/api/wardrobe/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: selected.name,
        category: selected.category,
        colour: selected.colour,
        occasion: selected.occasion,
        description: selected.description
      })
    });
    if (res.ok) {
      toast("Changes saved.", "success");
      await refreshItems();
    } else {
      toast("Failed to save changes.", "error");
    }
  };

  const toggleBulk = (id: string) => {
    setBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-ice">Digital Wardrobe</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
            My Wardrobe ({items.length})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {bulkIds.size > 0 && (
            <button
              type="button"
              onClick={() =>
                setConfirmDelete({
                  ids: Array.from(bulkIds),
                  label: `${bulkIds.size} selected item(s)`
                })
              }
              className="btn-glass inline-flex items-center gap-1.5 rounded-full border-rose-400/30 px-4 py-2 text-xs text-rose-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete ({bulkIds.size})
            </button>
          )}
          <Link href="/dashboard/upload" className="btn-pearl inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Clothes</span>
          </Link>
        </div>
      </div>

      {/* Dynamic Category Tabs (ONLY categories you actually own!) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {availableTabs.map((tab) => {
          const active = category === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategory(tab.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition ${
                active
                  ? "border-ice/50 bg-ice/15 text-pearl"
                  : "border-white/12 bg-white/5 text-silver hover:border-white/25 hover:text-pearl"
              }`}
            >
              {tab.key === "Favourites" && <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />}
              <span>{tab.label}</span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-silver">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="glass-panel flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-silver/60" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, colour, occasion..."
            className="glass-input w-full py-2 pl-10 pr-4 text-xs"
          />
        </div>
        <input
          value={colourFilter}
          onChange={(e) => setColourFilter(e.target.value)}
          placeholder="Filter colour..."
          className="glass-input px-3 py-2 text-xs sm:w-36"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as "newest" | "oldest" | "name")}
          className="glass-input px-3 py-2 text-xs sm:w-36"
        >
          <option value="newest" className="bg-[#0e0f13]">Newest first</option>
          <option value="oldest" className="bg-[#0e0f13]">Oldest first</option>
          <option value="name" className="bg-[#0e0f13]">Name A–Z</option>
        </select>
        <div className="flex rounded-full border border-white/12 bg-white/5 p-0.5">
          <button
            type="button"
            onClick={() => setView("grid")}
            className={`rounded-full p-1.5 ${view === "grid" ? "bg-white/15 text-pearl" : "text-silver"}`}
            aria-label="Grid view"
          >
            <Grid2x2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            className={`rounded-full p-1.5 ${view === "list" ? "bg-white/15 text-pearl" : "text-silver"}`}
            aria-label="List view"
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center px-6 py-20 text-center">
          <Shirt className="h-10 w-10 text-silver/45" />
          <h2 className="mt-4 font-display text-lg font-medium text-pearl">No items found</h2>
          <p className="mt-1 max-w-sm text-xs text-silver/75">
            {items.length === 0
              ? "Your wardrobe is empty. Upload a photo to auto-analyze and remove its background."
              : "Try clearing your search or category filters."}
          </p>
          <Link href="/dashboard/upload" className="btn-pearl mt-5 rounded-full px-5 py-2 text-xs font-medium">
            Upload Clothes
          </Link>
        </div>
      ) : view === "grid" ? (
        <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleItems.map((item) => (
            <div key={item.id} className="glass-card group flex flex-col overflow-hidden p-3">
              <div
                onClick={() => setSelected(item)}
                className="checker-bg relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-white/10"
              >
                <SmartWardrobeImage
                  item={item}
                  className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-105"
                />
                <input
                  type="checkbox"
                  checked={bulkIds.has(item.id)}
                  onChange={() => toggleBulk(item.id)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Select ${item.name}`}
                  className="absolute left-2.5 top-2.5 h-4 w-4 accent-[#c8e1f5]"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void toggleFav(item);
                  }}
                  aria-label="Toggle favourite"
                  className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-md transition hover:scale-110"
                >
                  <Heart className={`h-4 w-4 ${item.favourite ? "fill-rose-400 text-rose-400" : "text-pearl"}`} />
                </button>
              </div>

              <div className="mt-3 flex-1">
                <p className="truncate text-sm font-medium text-pearl">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-silver/75">
                  {item.category} · {item.colour ?? "—"} · {formatDate(item.created_at)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(item)}
                className="btn-glass mt-3 w-full rounded-full px-3 py-1.5 text-[11px]"
              >
                View / Edit Details
              </button>
            </div>
          ))}
        </div>
        {hasMore && (
          <div ref={loadMoreRef} className="flex flex-col items-center gap-2 py-4">
            <Loader2 className="h-5 w-5 animate-spin text-ice" />
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="btn-glass rounded-full px-5 py-2 text-xs"
            >
              Load more ({filtered.length - visibleItems.length} left)
            </button>
          </div>
        )}
        </div>
      ) : (
        <div className="space-y-4">
        <div className="glass-panel divide-y divide-white/10">
          {visibleItems.map((item) => (
            <div key={item.id} className="flex items-center gap-4 p-4">
              <div className="checker-bg h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10">
                <SmartWardrobeImage item={item} className="h-full w-full object-contain p-1" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-pearl">{item.name}</p>
                <p className="text-xs text-silver/70">
                  {item.category} · {item.colour ?? "—"} · {formatDate(item.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleFav(item)}
                aria-label="Toggle favourite"
                className="rounded-full border border-white/12 p-2"
              >
                <Heart className={`h-4 w-4 ${item.favourite ? "fill-rose-400 text-rose-400" : "text-silver"}`} />
              </button>
              <button type="button" onClick={() => setSelected(item)} className="btn-glass rounded-full px-3 py-1.5 text-xs">
                Edit
              </button>
            </div>
          ))}
        </div>
        {hasMore && (
          <div ref={loadMoreRef} className="flex flex-col items-center gap-2 py-4">
            <Loader2 className="h-5 w-5 animate-spin text-ice" />
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="btn-glass rounded-full px-5 py-2 text-xs"
            >
              Load more ({filtered.length - visibleItems.length} left)
            </button>
          </div>
        )}
        </div>
      )}

      {/* Glass Detail Modal */}
      <GlassModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Item Details"}
        subtitle={selected ? `${selected.category} · Added ${formatDate(selected.created_at)}` : undefined}
      >
        {selected && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <div className="checker-bg aspect-square overflow-hidden rounded-2xl border border-white/15">
                <SmartWardrobeImage item={selected} className="h-full w-full object-contain p-3" />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] text-silver">Name</label>
                <input
                  value={selected.name}
                  onChange={(e) => setSelected({ ...selected, name: e.target.value })}
                  className="glass-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-silver">Category</label>
                <select
                  value={selected.category}
                  onChange={(e) => setSelected({ ...selected, category: e.target.value as WardrobeCategory })}
                  className="glass-input w-full px-3 py-2 text-sm"
                >
                  {WARDROBE_CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-[#0e0f13]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-silver">Colour</label>
                  <input
                    value={selected.colour ?? ""}
                    onChange={(e) => setSelected({ ...selected, colour: e.target.value })}
                    className="glass-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-silver">Occasion</label>
                  <input
                    value={selected.occasion ?? ""}
                    onChange={(e) => setSelected({ ...selected, occasion: e.target.value })}
                    className="glass-input w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-silver">Description</label>
                <textarea
                  rows={3}
                  value={selected.description ?? ""}
                  onChange={(e) => setSelected({ ...selected, description: e.target.value })}
                  className="glass-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-3">
                <button type="button" onClick={() => void saveEdit()} className="btn-pearl rounded-full px-5 py-2 text-xs font-medium">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ ids: [selected.id], label: `"${selected.name}"` })}
                  className="btn-glass rounded-full border-rose-400/30 px-4 py-2 text-xs text-rose-200"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Glass Confirm Delete Modal */}
      <GlassModal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Delete"
        subtitle="This action cannot be undone"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-silver">
          Are you sure you want to permanently remove {confirmDelete?.label} from your wardrobe?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmDelete(null)} className="btn-glass rounded-full px-4 py-2 text-xs">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void executeDelete()}
            className="rounded-full bg-rose-500/90 px-5 py-2 text-xs font-medium text-white transition hover:bg-rose-500"
          >
            Delete
          </button>
        </div>
      </GlassModal>
    </div>
  );
}
