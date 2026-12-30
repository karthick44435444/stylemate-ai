"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Bookmark, Cloud, RefreshCw, Shirt, Sparkles, Sun, CloudRain } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { ProviderBanner } from "@/components/ui/ProviderBanner";
import { getGreeting } from "@/lib/utils";

interface WeatherData {
  city: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  condition: string;
  kind: "sun" | "cloud" | "rain";
  tip: string;
}

export default function DashboardOverviewPage() {
  const router = useRouter();
  const { items, profile, providers, supabaseReady, dailyUsage, activeWorkspace } = useWorkspace();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [savedCount, setSavedCount] = useState<number>(0);

  const supabaseStatus = providers.find((p) => p.id === "supabase");
  const suggestedCount = dailyUsage?.chatsUsed ?? 0;

  const loadWeather = (useGeo = true) => {
    setWeatherLoading(true);
    const fetchByQuery = async (query: string) => {
      try {
        const res = await fetch(`/api/weather?${query}`);
        if (res.ok) setWeather((await res.json()) as WeatherData);
      } catch {
        // ignore
      } finally {
        setWeatherLoading(false);
      }
    };

    if (useGeo && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => void fetchByQuery(`lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`),
        () => void fetchByQuery("city=Chennai"),
        { timeout: 6000 }
      );
    } else {
      void fetchByQuery("city=Chennai");
    }
  };

  useEffect(() => {
    loadWeather(true);
  }, []);

  useEffect(() => {
    if (!activeWorkspace || !supabaseReady) return;
    void fetch(`/api/outfits?workspaceId=${encodeURIComponent(activeWorkspace.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { outfits?: unknown[] } | null) => {
        if (d?.outfits) setSavedCount(d.outfits.length);
      })
      .catch(() => {});
  }, [activeWorkspace, supabaseReady]);

  const handleSuggest = () => {
    const prompt = weather
      ? `Today's weather is ${weather.tempC}°C (${weather.condition}). Suggest a stylish, comfortable outfit from my wardrobe for today!`
      : "Suggest a clean, comfortable outfit from my wardrobe for today!";
    router.push(`/dashboard/stylist?prompt=${encodeURIComponent(prompt)}`);
  };

  const WeatherIcon = weather?.kind === "rain" ? CloudRain : weather?.kind === "cloud" ? Cloud : Sun;

  return (
    <div className="space-y-6">
      {!supabaseReady && (
        <ProviderBanner
          providerName="Supabase Database & Auth"
          configured={Boolean(supabaseStatus?.configured)}
          message="Connect Supabase in .env.local and run supabase/migrations/001_initial_schema.sql to save your wardrobe and outfits."
          envKeys={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]}
        />
      )}

      {/* Next-Gen Glass Hero Card (no emoji, no person image) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel-strong flex flex-col justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-9"
      >
        <div>
          <p className="text-sm font-medium text-silver">{getGreeting().replace(/[.,!]+$/, "")}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-pearl sm:text-4xl">
            {profile?.name || "StyleMate Member"}
          </h1>
          <p className="mt-2 text-sm text-silver/80">Ready to discover your next look?</p>
        </div>

        <button
          type="button"
          onClick={handleSuggest}
          className="btn-pearl inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold"
        >
          <Sparkles className="h-4 w-4" />
          <span>Suggest Today&apos;s Outfit</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </motion.div>

      {/* Transparent Glass Weather Card */}
      <div className="glass-panel p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ice">
              {weather?.city ?? "Local Weather"}
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-display text-4xl font-semibold text-pearl">
                {weather ? `${weather.tempC}°` : weatherLoading ? "…" : "--°"}
              </span>
              <span className="text-sm text-silver">
                {weather ? weather.condition : weatherLoading ? "Checking weather…" : "Tap refresh"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadWeather(true)}
            aria-label="Refresh weather"
            className="btn-glass flex h-10 w-10 items-center justify-center rounded-full"
          >
            {weatherLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin text-ice" />
            ) : (
              <WeatherIcon className="h-5 w-5 text-ice" />
            )}
          </button>
        </div>

        {weather && (
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap gap-3 text-xs text-pearl/85">
              <span className="rounded-full bg-white/6 px-3 py-1">Feels {weather.feelsLikeC}°C</span>
              <span className="rounded-full bg-white/6 px-3 py-1">Humidity {weather.humidity}%</span>
              <span className="rounded-full bg-white/6 px-3 py-1">Wind {weather.windKmh} km/h</span>
            </div>
            <p className="text-xs text-silver/85">{weather.tip}</p>
          </div>
        )}
      </div>

      {/* 3 Clean Clickable Glass Stat Cards (No Plan card, No Quick Actions) */}
      <div className="grid grid-cols-3 gap-3 sm:gap-5">
        <Link
          href="/dashboard/wardrobe"
          className="glass-card flex flex-col items-center justify-center gap-2 p-5 text-center sm:p-7"
        >
          <Shirt className="h-6 w-6 text-ice" />
          <p className="font-display text-2xl font-semibold text-pearl sm:text-3xl">{items.length}</p>
          <p className="text-xs text-silver">Wardrobe</p>
        </Link>

        <Link
          href="/dashboard/stylist"
          className="glass-card flex flex-col items-center justify-center gap-2 p-5 text-center sm:p-7"
        >
          <Sparkles className="h-6 w-6 text-lavender" />
          <p className="font-display text-2xl font-semibold text-pearl sm:text-3xl">{suggestedCount}</p>
          <p className="text-xs text-silver">Suggested</p>
        </Link>

        <Link
          href="/dashboard/saved"
          className="glass-card flex flex-col items-center justify-center gap-2 p-5 text-center sm:p-7"
        >
          <Bookmark className="h-6 w-6 text-ice" />
          <p className="font-display text-2xl font-semibold text-pearl sm:text-3xl">{savedCount}</p>
          <p className="text-xs text-silver">Saved</p>
        </Link>
      </div>
    </div>
  );
}
