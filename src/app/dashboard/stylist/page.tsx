"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Bookmark, ChevronLeft, ChevronRight, Palette, Send, Shirt, Sparkles, Sun, X } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { ProviderBanner } from "@/components/ui/ProviderBanner";
import { SmartWardrobeImage } from "@/components/ui/SmartWardrobeImage";
import { useToast } from "@/components/ui/ToastProvider";
import type { StylistOutfitRecommendation } from "@/types/domain";
import { safeErrorMessage } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: number;
  outfits?: StylistOutfitRecommendation[];
  provider?: string;
}

const CHAT_TTL_MS = 24 * 60 * 60 * 1000;

const WELCOME_MSG: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Tell me where you're going — I'll look through your saved wardrobe photos and recommend the best matching outfits with pictures."
};

function pruneExpiredMessages(list: ChatMessage[]): ChatMessage[] {
  const now = Date.now();
  const kept = list.filter((m) => m.id === "welcome" || !m.createdAt || now - m.createdAt < CHAT_TTL_MS);
  return kept.length > 0 ? kept : [WELCOME_MSG];
}

const THINKING_STEPS = [
  { icon: Sparkles, text: "Reading your request & personal style…" },
  { icon: Shirt, text: "Scanning your saved wardrobe pieces…" },
  { icon: Palette, text: "Matching colours, cuts & proportions…" },
  { icon: Sun, text: "Checking occasion & weather balance…" }
];

const PROMPTS = [
  "I want to go to a party, suggest me an outfit",
  "Skip the weather and suggest a clean casual look",
  "What should I wear to the office?",
  "Suggest a wedding outfit",
  "Create a stylish travel look"
];

function StylistInner() {
  const searchParams = useSearchParams();
  const { activeWorkspace, providers, items, userId, dailyUsage, setDailyUsage, refreshDailyUsage } = useWorkspace();
  const { toast } = useToast();

  const chatStorageKey = `stylemate_chat_${userId ?? "guest"}`;
  const [input, setInput] = useState(searchParams.get("prompt") ?? "");
  const [loading, setLoading] = useState(false);
  const [thinkingIdx, setThinkingIdx] = useState(0);
  const [chatHydrated, setChatHydrated] = useState(false);

  useEffect(() => {
    if (!loading) {
      setThinkingIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setThinkingIdx((i) => (i + 1) % THINKING_STEPS.length);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [loading]);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [visibleMsgCount, setVisibleMsgCount] = useState(20);
  const [lightbox, setLightbox] = useState<{ items: NonNullable<StylistOutfitRecommendation["items"]>; index: number } | null>(null);
  const visibleMessages = messages.slice(-visibleMsgCount);
  const hasOlderMessages = messages.length > visibleMsgCount;

  // Load persisted messages and auto-prune any older than 24h (survives closing browser/app)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(chatStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed)) {
          setMessages(pruneExpiredMessages(parsed));
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setChatHydrated(true);
    }
  }, [chatStorageKey]);

  // Persist messages whenever they change
  useEffect(() => {
    if (!chatHydrated) return;
    try {
      window.localStorage.setItem(chatStorageKey, JSON.stringify(pruneExpiredMessages(messages)));
    } catch {
      // ignore quota errors
    }
  }, [messages, chatStorageKey, chatHydrated]);

  // Periodically check and clear messages older than 24 hours
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMessages((prev) => {
        const next = pruneExpiredMessages(prev);
        return next.length === prev.length ? prev : next;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const llmStatus = providers.find((p) => p.id === "llm");
  const chatLimitReached = dailyUsage ? dailyUsage.chatsRemaining <= 0 : false;

  const sendPrompt = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || loading) return;

    if (chatLimitReached) {
      const limitMsg = `Daily chat limit reached (${dailyUsage?.chatsLimit ?? 15}/${dailyUsage?.chatsLimit ?? 15}). Upgrade your plan or try again tomorrow.`;
      toast(limitMsg, "error");
      return;
    }

    const now = Date.now();
    setMessages((prev) => [
      ...pruneExpiredMessages(prev),
      { id: `u-${now}`, role: "user", content: q, createdAt: now }
    ]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q,
          workspaceId: activeWorkspace?.id
        })
      });
      const data = await res.json();
      if (data.usage) setDailyUsage(data.usage);
      if (!res.ok) throw new Error(data.error ?? "StyleMate AI is experiencing high demand right now. Please try again.");

      setMessages((prev) => [
        ...pruneExpiredMessages(prev),
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.summary ?? "Here are your recommended outfits:",
          createdAt: Date.now(),
          outfits: data.outfits ?? [],
          provider: "stylemate"
        }
      ]);
      void refreshDailyUsage();
    } catch (err) {
      const msg = safeErrorMessage(err);
      setMessages((prev) => [
        ...pruneExpiredMessages(prev),
        { id: `e-${Date.now()}`, role: "assistant", content: msg, createdAt: Date.now() }
      ]);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get("prompt");
    if (initial) setInput(initial);
  }, [searchParams]);

  const saveOutfit = async (rec: StylistOutfitRecommendation) => {
    if (!activeWorkspace) {
      toast("Sign in with Supabase configured to save outfits.", "error");
      return;
    }
    const res = await fetch("/api/outfits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: activeWorkspace.id,
        name: rec.name,
        occasion: rec.occasion,
        description: rec.style_description,
        product_ids: rec.item_ids,
        colour_explanation: rec.colour_explanation,
        styling_explanation: rec.styling_explanation,
        favourite: true
      })
    });
    if (res.ok) toast(`Saved "${rec.name}" to Saved Outfits.`, "success");
    else toast("Failed to save outfit.", "error");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-lavender">Step 2 · Chat</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
            AI Outfit Chat
          </h1>
          <p className="mt-1 text-sm text-silver">
            Ask for any occasion — StyleMate AI picks directly from your <strong>{items.length}</strong> saved wardrobe photos.{" "}
            <span className="text-silver/65">Messages auto-clear 24h after sending.</span>
          </p>
        </div>
        {dailyUsage && (
          <span
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
              chatLimitReached
                ? "border-rose-400/40 bg-rose-400/15 text-rose-200"
                : "border-white/14 bg-white/6 text-lavender"
            }`}
          >
            {dailyUsage.chatsUsed}/{dailyUsage.chatsLimit} chats today
          </span>
        )}
      </div>

      {chatLimitReached && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-400/10 px-4 py-3 text-xs text-rose-100">
          Daily chat limit reached ({dailyUsage?.chatsLimit ?? 15}/{dailyUsage?.chatsLimit ?? 15}). Upgrade your plan or try again tomorrow.
        </div>
      )}

      {!llmStatus?.configured && (
        <ProviderBanner
          providerName="StyleMate AI Stylist"
          configured={false}
          message="StyleMate AI is temporarily unavailable. Please try again later."
        />
      )}

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => void sendPrompt(p)}
            className="rounded-full border border-white/12 bg-white/5 px-3.5 py-1.5 text-xs text-silver transition hover:border-ice/40 hover:text-pearl"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Stream */}
      <div className="glass-panel min-h-[440px] space-y-5 p-5 sm:p-6">
        {hasOlderMessages && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleMsgCount((prev) => prev + 20)}
              className="btn-glass rounded-full px-4 py-1.5 text-xs"
            >
              Load earlier messages ({messages.length - visibleMessages.length} more)
            </button>
          </div>
        )}
        {visibleMessages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "border border-ice/25 bg-ice/15 text-pearl"
                  : "border border-white/12 bg-white/6 text-pearl/90"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-lavender">
                  <Sparkles className="h-3 w-3" />
                  <span>STYLEMATE AI</span>
                </div>
              )}
              <p>{msg.content}</p>
            </div>

            {msg.outfits && msg.outfits.length > 0 && (
              <div className="mt-4 grid w-full gap-4 md:grid-cols-2 lg:grid-cols-3">
                {msg.outfits.map((outfit, idx) => (
                  <motion.div
                    key={outfit.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    className="glass-card flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-medium text-pearl">{outfit.name}</h3>
                        <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] text-ice">
                          {outfit.occasion}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-silver/85">{outfit.style_description}</p>

                      {/* Real wardrobe photos displayed clearly */}
                      {outfit.items && outfit.items.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 gap-2.5">
                          {outfit.items.map((it, itemIdx) => (
                            <button
                              key={it.id}
                              type="button"
                              onClick={() => setLightbox({ items: outfit.items ?? [], index: itemIdx })}
                              className="rounded-xl border border-white/12 bg-black/25 p-2 text-left transition hover:border-ice/45"
                            >
                              <div className="checker-bg aspect-square overflow-hidden rounded-lg">
                                <SmartWardrobeImage item={it} className="h-full w-full object-contain p-1.5" />
                              </div>
                              <p className="mt-1.5 truncate text-[11px] font-medium text-pearl">{it.name}</p>
                              <p className="text-[10px] text-silver/70">
                                {it.category}
                                {it.colour ? ` · ${it.colour}` : ""}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}

                      <p className="mt-3 text-[11px] leading-relaxed text-pearl/80">
                        <strong className="text-ice">Why the colours work:</strong> {outfit.colour_explanation}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-pearl/80">
                        <strong className="text-lavender">Styling tip:</strong> {outfit.styling_explanation}
                      </p>

                      {outfit.missing_categories.length > 0 && (
                        <p className="mt-2 rounded-lg border border-amber-300/25 bg-amber-300/10 px-2.5 py-1.5 text-[11px] text-amber-100">
                          Missing from wardrobe: {outfit.missing_categories.join(", ")}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void saveOutfit(outfit)}
                      className="btn-pearl mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Save Outfit
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="inline-flex items-center gap-2.5 rounded-full border border-ice/25 bg-ice/10 px-4 py-2 text-xs text-pearl">
            <Sparkles className="h-4 w-4 animate-[spin_2.8s_linear_infinite] text-ice" />
            <span className="font-medium">Thinking…</span>
          </div>
        )}
      </div>

      {/* Pinned Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="glass-panel-strong sticky bottom-4 z-20 flex flex-col gap-3 p-3 sm:flex-row"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. I want to go to a party, suggest me an outfit..."
          className="flex-1 border-0 bg-transparent px-4 py-3 text-sm text-pearl placeholder:text-silver/60 focus:outline-none focus:ring-0"
        />
        <button
          type="submit"
          disabled={loading}
          className="btn-pearl inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          <span>Ask AI</span>
        </button>
      </form>

      {/* Full-screen Lightbox Viewer */}
      {lightbox && lightbox.items.length > 0 && (() => {
        const current = lightbox.items[lightbox.index] ?? lightbox.items[0];
        const total = lightbox.items.length;
        const prev = () =>
          setLightbox((lb) => (lb ? { ...lb, index: (lb.index - 1 + lb.items.length) % lb.items.length } : null));
        const next = () =>
          setLightbox((lb) => (lb ? { ...lb, index: (lb.index + 1) % lb.items.length } : null));
        return (
          <div className="fixed inset-0 z-50 flex flex-col justify-between bg-black/92 p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white/85">
                {lightbox.index + 1} / {total}
              </span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close image preview"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="relative flex flex-1 items-center justify-center py-4">
              {total > 1 && (
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous image"
                  className="absolute left-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              )}
              <div className="h-[68vh] w-full max-w-2xl rounded-2xl bg-white/6 p-6">
                <SmartWardrobeImage item={current} className="h-full w-full object-contain" loading="eager" />
              </div>
              {total > 1 && (
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next image"
                  className="absolute right-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              )}
            </div>
            <div className="text-center">
              <p className="font-display text-lg font-semibold text-white">{current.name}</p>
              <p className="text-xs text-white/70">
                {current.category}
                {current.colour ? ` · ${current.colour}` : ""}
              </p>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default function StylistPage() {
  return (
    <Suspense fallback={<div className="glass-panel p-8 text-sm text-silver">Loading AI Stylist...</div>}>
      <StylistInner />
    </Suspense>
  );
}
