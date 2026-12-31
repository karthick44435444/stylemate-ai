"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload
} from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { ProviderBanner } from "@/components/ui/ProviderBanner";
import { useToast } from "@/components/ui/ToastProvider";
import { validateImageFileMeta } from "@/lib/env";
import { WARDROBE_CATEGORIES, type ClothingAnalysisResult, type WardrobeCategory } from "@/types/domain";
import { safeErrorMessage } from "@/lib/utils";

interface ScanItem {
  id: string;
  file: File;
  previewUrl: string;
  analyzing: boolean;
  removingBg: boolean;
  analysisDone: boolean;
  bgDone: boolean;
  analysisError?: string;
  bgError?: string;
  status: "processing" | "ready" | "saving" | "saved" | "error";
  saveError?: string;
  analysis?: ClothingAnalysisResult;
  transparentUrl?: string;
  name: string;
  category: WardrobeCategory;
  colour: string;
  style: string;
  season: string;
  occasion: string;
  material: string;
  fit: string;
  description: string;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Read failed")));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export default function UploadClothesPage() {
  const { activeWorkspace, providers, refreshItems, dailyUsage, setDailyUsage, refreshDailyUsage, supabaseReady } = useWorkspace();
  const uploadLimitReached = dailyUsage ? dailyUsage.uploadsRemaining <= 0 : false;
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<ScanItem[]>([]);

  const visionStatus = providers.find((p) => p.id === "vision");
  const bgStatus = providers.find((p) => p.id === "bg_removal");

  const updateItem = (id: string, patch: Partial<ScanItem>) => {
    setQueue((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  /**
   * Runs BOTH Vision AI analysis (auto-fills metadata) AND Background Removal (transparent PNG)
   * automatically as soon as the user uploads an image.
   */
  const runAutoPipeline = async (id: string, file: File) => {
    updateItem(id, {
      analyzing: true,
      removingBg: false,
      analysisError: undefined,
      bgError: undefined,
      saveError: undefined,
      status: "processing"
    });

    try {
      // STEP 1: Analyze FIRST to verify it's actually a dress/clothing item or accessory
      const analyzeForm = new FormData();
      analyzeForm.append("file", file);
      const analyzeRes = await fetch("/api/ai/analyze", { method: "POST", body: analyzeForm });
      const analyzeData = await analyzeRes.json();
      if (!analyzeRes.ok) throw new Error(analyzeData.error ?? "StyleMate AI could not analyze this photo.");

      const a = analyzeData.analysis as ClothingAnalysisResult;
      if (a.is_clothing_or_accessory === false) {
        updateItem(id, {
          analyzing: false,
          removingBg: false,
          analysisDone: false,
          status: "error",
          analysisError: "No dress or accessory detected. Please re-upload a clear photo of clothing or an accessory."
        });
        toast("No dress or accessory detected. Please re-upload properly.", "error");
        return;
      }

      // Valid clothing/accessory detected — fill details silently & now remove background
      updateItem(id, {
        analyzing: false,
        analysisDone: true,
        removingBg: true,
        analysis: a,
        name: a.name,
        category: a.category,
        colour: a.colour,
        style: a.style,
        season: a.season,
        occasion: a.occasion,
        material: a.material,
        fit: a.fit,
        description: a.description
      });

      const bgForm = new FormData();
      bgForm.append("file", file);
      const bgRes = await fetch("/api/ai/remove-bg", { method: "POST", body: bgForm });
      const bgData = await bgRes.json();
      if (!bgRes.ok) throw new Error(bgData.error ?? "StyleMate AI could not remove the background.");

      updateItem(id, {
        removingBg: false,
        bgDone: true,
        transparentUrl: bgData.signedUrl ?? bgData.dataUrl ?? undefined,
        status: "ready"
      });
    } catch (err) {
      updateItem(id, {
        analyzing: false,
        removingBg: false,
        status: "ready",
        analysisError: safeErrorMessage(err)
      });
    }
  };

  const addFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const validFiles: File[] = [];
    Array.from(fileList).forEach((file) => {
      const check = validateImageFileMeta(file.type, file.size);
      if (!check.valid) {
        toast(`${file.name}: ${check.error}`, "error");
        return;
      }
      validFiles.push(file);
    });

    if (validFiles.length === 0) return;

    const created: ScanItem[] = [];
    for (const file of validFiles) {
      const previewUrl = await fileToDataUrl(file).catch(() => URL.createObjectURL(file));
      created.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
        analyzing: true,
        removingBg: true,
        analysisDone: false,
        bgDone: false,
        status: "processing",
        name: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
        category: "T-shirts",
        colour: "",
        style: "Casual",
        season: "All-season",
        occasion: "Casual",
        material: "",
        fit: "Regular",
        description: ""
      });
    }

    setQueue((prev) => [...created, ...prev]);

    // Trigger automatic AI analysis + background removal immediately!
    for (const item of created) {
      void runAutoPipeline(item.id, item.file);
    }
  };

  const saveToWardrobe = async (item: ScanItem) => {
    if (!activeWorkspace) {
      toast("Connect Supabase and sign in to save items to your wardrobe.", "error");
      return;
    }
    if (!item.name.trim() || !item.category.trim() || !item.colour.trim() || !item.occasion.trim()) {
      toast("Product name, category, colour, and occasion are all required.", "error");
      updateItem(item.id, { saveError: "Please fill in Product Name, Category, Colour, and Occasion." });
      return;
    }
    updateItem(item.id, { status: "saving", saveError: undefined });
    try {
      const res = await fetch("/api/wardrobe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace_id: activeWorkspace.id,
          name: item.name,
          category: item.category,
          original_image_url: item.previewUrl,
          processed_image_url: item.transparentUrl ?? null,
          transparent_image_url: item.transparentUrl ?? null,
          colour: item.colour || null,
          style: item.style || null,
          season: item.season || null,
          occasion: item.occasion || null,
          material: item.material || null,
          fit: item.fit || null,
          description: item.description || null,
          metadata_json: item.analysis ? { analysis: item.analysis } : {}
        })
      });
      const data = await res.json();
      if (data.usage) setDailyUsage(data.usage);
      if (!res.ok) throw new Error(data.error ?? "Could not save item.");
      updateItem(item.id, { status: "saved" });
      toast(`Saved "${item.name}" to ${item.category}.`, "success");
      await Promise.all([refreshItems(), refreshDailyUsage()]);
    } catch (err) {
      const msg = safeErrorMessage(err);
      updateItem(item.id, { status: "error", saveError: msg });
      toast(msg, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-ice">Step 1 · Upload</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
          Upload Clothes
        </h1>
        <p className="mt-1.5 text-sm text-silver">
          Drop a photo — AI automatically fills in every detail and removes the background. Review, confirm, and save.
        </p>
      </div>

      {uploadLimitReached && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-400/10 px-4 py-3 text-xs text-rose-100">
          Daily upload limit reached ({dailyUsage?.uploadsLimit ?? 10}/{dailyUsage?.uploadsLimit ?? 10}). Upgrade your plan or try again tomorrow.
        </div>
      )}

      {(!visionStatus?.configured || !bgStatus?.configured) && (
        <div className="grid gap-3 md:grid-cols-2">
          {!visionStatus?.configured && (
            <ProviderBanner
              providerName="StyleMate Vision AI"
              configured={false}
              message="StyleMate AI is temporarily unavailable. Please try again later."
            />
          )}
          {!bgStatus?.configured && (
            <ProviderBanner
              providerName="StyleMate Background Studio"
              configured={false}
              message="StyleMate AI is temporarily unavailable. Please try again later."
            />
          )}
        </div>
      )}

      {/* Dropzone */}
      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(e.dataTransfer.files);
        }}
        animate={{ scale: dragging ? 1.01 : 1 }}
        className={`glass-panel-strong flex flex-col items-center justify-center border-2 border-dashed px-6 py-14 text-center transition ${
          dragging ? "border-ice bg-ice/10" : "border-white/18"
        }`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/18 bg-white/8 text-ice">
          <Upload className="h-6 w-6" />
        </div>
        <h2 className="mt-5 font-display text-lg font-medium text-pearl">
          Drop clothing photos here
        </h2>
        <p className="mt-1 text-xs text-silver/80">
          Auto-analyzes details & removes background immediately (JPG, PNG, WEBP up to 10 MB)
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          multiple
          onChange={(e) => void addFiles(e.target.files)}
          className="hidden"
        />

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-pearl inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-medium"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Select Photos</span>
          </button>
          <label className="btn-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium">
            <Camera className="h-3.5 w-3.5 text-ice" />
            <span>Take Photo</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => void addFiles(e.target.files)}
              className="hidden"
            />
          </label>
        </div>
      </motion.div>

      {/* Queue */}
      {queue.length > 0 && (
        <div className="space-y-4">
          {queue.map((item) => {
            const busy = item.analyzing || item.removingBg;
            return (
              <div key={item.id} className="glass-panel grid gap-6 p-5 lg:grid-cols-12">
                {/* Preview */}
                <div className="lg:col-span-4">
                  <div className="checker-bg relative aspect-square overflow-hidden rounded-2xl border border-white/15">
                    <img
                      src={item.transparentUrl ?? item.previewUrl}
                      alt={item.name}
                      className="h-full w-full object-contain p-3"
                    />
                    {busy && (
                      <div className="pointer-events-none absolute inset-0 bg-black/40">
                        <div className="animate-scanline h-16 w-full bg-gradient-to-b from-transparent via-ice/45 to-transparent" />
                        <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-1.5">
                          <span className="inline-flex items-center gap-2 rounded-full border border-ice/40 bg-black/75 px-3 py-1 text-[11px] text-ice">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            {item.analyzing && item.removingBg
                              ? "Analyzing & removing background..."
                              : item.analyzing
                                ? "Analyzing clothing details..."
                                : "Removing background..."}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Step Pills */}
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                        item.analysisDone
                          ? "border-ice/35 bg-ice/15 text-ice"
                          : item.analysisError
                            ? "border-rose-400/35 bg-rose-400/10 text-rose-200"
                            : "border-white/12 bg-white/5 text-silver"
                      }`}
                    >
                      {item.analysisDone && <CheckCircle2 className="h-3 w-3" />}
                      {item.analyzing ? "Analyzing..." : item.analysisDone ? "Details Filled" : "Analysis Failed"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                        item.bgDone
                          ? "border-lavender/35 bg-lavender/15 text-lavender"
                          : item.bgError
                            ? "border-rose-400/35 bg-rose-400/10 text-rose-200"
                            : "border-white/12 bg-white/5 text-silver"
                      }`}
                    >
                      {item.bgDone && <CheckCircle2 className="h-3 w-3" />}
                      {item.removingBg ? "Removing BG..." : item.bgDone ? "BG Removed" : "BG Failed"}
                    </span>
                  </div>
                </div>

                {/* Confirm & Edit Details */}
                <div className="flex flex-col justify-between lg:col-span-8">
                  <div className="space-y-4">
                    {(item.analysisError || item.bgError || item.saveError) && (
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-100">
                        <div className="space-y-1">
                          {item.analysisError && <p>Analysis: {item.analysisError}</p>}
                          {item.bgError && <p>Background Removal: {item.bgError}</p>}
                          {item.saveError && <p>Save: {item.saveError}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => void runAutoPipeline(item.id, item.file)}
                          className="inline-flex shrink-0 items-center gap-1 text-rose-50 underline"
                        >
                          <RotateCcw className="h-3 w-3" /> Retry
                        </button>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] text-silver">Product Name</label>
                        <input
                          value={item.name}
                          onChange={(e) => updateItem(item.id, { name: e.target.value })}
                          className="glass-input w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-silver">Category</label>
                        <select
                          value={item.category}
                          onChange={(e) => updateItem(item.id, { category: e.target.value as WardrobeCategory })}
                          className="glass-input w-full px-3 py-2 text-sm"
                        >
                          {WARDROBE_CATEGORIES.map((c) => (
                            <option key={c} value={c} className="bg-[#0e0f13]">
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-silver">Main Colour</label>
                        <input
                          value={item.colour}
                          onChange={(e) => updateItem(item.id, { colour: e.target.value })}
                          placeholder="e.g. Black, Ivory, Navy"
                          className="glass-input w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-silver">Occasion</label>
                        <input
                          value={item.occasion}
                          onChange={(e) => updateItem(item.id, { occasion: e.target.value })}
                          className="glass-input w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-silver">Material</label>
                        <input
                          value={item.material}
                          onChange={(e) => updateItem(item.id, { material: e.target.value })}
                          placeholder="e.g. Cotton, Denim"
                          className="glass-input w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-silver">Fit / Season</label>
                        <input
                          value={item.fit}
                          onChange={(e) => updateItem(item.id, { fit: e.target.value })}
                          className="glass-input w-full px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-silver">Description</label>
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) => updateItem(item.id, { description: e.target.value })}
                        className="glass-input w-full px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                        className="inline-flex items-center gap-1.5 text-xs text-silver/70 transition hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                      {!busy && item.status !== "saved" && (
                        <button
                          type="button"
                          onClick={() => void runAutoPipeline(item.id, item.file)}
                          className="inline-flex items-center gap-1.5 text-xs text-ice hover:underline"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Re-scan</span>
                        </button>
                      )}
                    </div>

                    {item.status === "saved" ? (
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ice/15 px-4 py-2 text-xs text-ice">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Saved to {item.category}
                        </span>
                        <Link href="/dashboard/wardrobe" className="text-xs text-pearl underline">
                          View Wardrobe
                        </Link>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || item.status === "saving"}
                        onClick={() => void saveToWardrobe(item)}
                        className="btn-pearl inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-medium disabled:opacity-60"
                      >
                        {item.status === "saving" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>{supabaseReady ? "Confirm & Save" : "Connect Supabase to Save"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
