"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, ProviderStatus, Subscription, WardrobeItem, Workspace } from "@/types/domain";

export interface DailyUsage {
  plan: string;
  uploadsUsed: number;
  uploadsLimit: number;
  uploadsRemaining: number;
  chatsUsed: number;
  chatsLimit: number;
  chatsRemaining: number;
  resetsAt: string;
}

interface WorkspaceContextValue {
  loading: boolean;
  supabaseReady: boolean;
  userId: string | null;
  userEmail: string | null;
  profile: Profile | null;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: string) => void;
  subscription: Subscription | null;
  items: WardrobeItem[];
  providers: ProviderStatus[];
  dailyUsage: DailyUsage | null;
  setDailyUsage: (u: DailyUsage | null) => void;
  refreshDailyUsage: () => Promise<void>;
  refreshAll: () => Promise<void>;
  refreshItems: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  loading: true,
  supabaseReady: false,
  userId: null,
  userEmail: null,
  profile: null,
  workspaces: [],
  activeWorkspace: null,
  setActiveWorkspaceId: () => {},
  subscription: null,
  items: [],
  providers: [],
  dailyUsage: null,
  setDailyUsage: () => {},
  refreshDailyUsage: async () => {},
  refreshAll: async () => {},
  refreshItems: async () => {}
});

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [supabaseReady, setSupabaseReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [dailyUsage, setDailyUsage] = useState<DailyUsage | null>(null);
  const skipNextAutoFetchWs = useRef<string | null>(null);

  // Instant stale-while-revalidate hydration from sessionStorage
  useEffect(() => {
    try {
      const cached = window.sessionStorage.getItem("stylemate_ws_cache_v1");
      if (!cached) return;
      const parsed = JSON.parse(cached) as {
        profile?: Profile | null;
        workspaces?: Workspace[];
        dailyUsage?: DailyUsage | null;
        items?: WardrobeItem[];
      };
      if (parsed.profile) setProfile(parsed.profile);
      if (Array.isArray(parsed.workspaces)) setWorkspaces(parsed.workspaces);
      if (parsed.dailyUsage) setDailyUsage(parsed.dailyUsage);
      if (Array.isArray(parsed.items)) setItems(parsed.items);
      if (parsed.profile || (parsed.items && parsed.items.length > 0)) {
        setLoading(false);
      }
    } catch {
      // ignore corrupted cache
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    try {
      // Cache lightweight metadata only (skip huge inline base64 data URLs)
      const lightItems = items.slice(0, 60).map((it) => ({
        ...it,
        original_image_url: it.original_image_url?.startsWith("data:") ? "" : it.original_image_url
      }));
      window.sessionStorage.setItem(
        "stylemate_ws_cache_v1",
        JSON.stringify({ profile, workspaces, dailyUsage, items: lightItems })
      );
    } catch {
      // ignore storage quota
    }
  }, [userId, profile, workspaces, dailyUsage, items]);

  const fetchDailyUsage = useCallback(async () => {
    try {
      const res = await fetch("/api/usage/daily");
      if (res.ok) {
        const data = (await res.json()) as { usage: DailyUsage };
        setDailyUsage(data.usage);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchProviders = useCallback(async () => {
    try {
      const res = await fetch("/api/providers/status");
      if (res.ok) {
        const data = (await res.json()) as { providers: ProviderStatus[] };
        setProviders(data.providers);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshItems = useCallback(async () => {
    if (!activeWorkspaceId) return;
    try {
      const res = await fetch(`/api/wardrobe?workspaceId=${encodeURIComponent(activeWorkspaceId)}`);
      if (res.ok) {
        const data = (await res.json()) as { items: WardrobeItem[] };
        setItems(data.items);
      }
    } catch {
      // ignore
    }
  }, [activeWorkspaceId]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    // Fetch provider statuses in parallel with Supabase auth & data for faster initial load
    const providerPromise = fetchProviders();

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const ready = Boolean(url && anon && !url.includes("your-project-ref"));
    setSupabaseReady(ready);

    if (!ready) {
      await providerPromise;
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) {
        setUserId(null);
        setUserEmail(null);
        await providerPromise;
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const [profRes, wsRes, subRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("workspaces").select("*").order("created_at", { ascending: true }),
        supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle()
      ]);
      void fetchDailyUsage();

      setProfile((profRes.data as Profile | null) ?? null);
      const wsList = (wsRes.data as Workspace[] | null) ?? [];
      setWorkspaces(wsList);
      setSubscription((subRes.data as Subscription | null) ?? null);

      const chosenWs =
        wsList.find((w) => w.id === activeWorkspaceId)?.id ?? wsList[0]?.id ?? null;

      if (chosenWs) {
        skipNextAutoFetchWs.current = chosenWs;
        setActiveWorkspaceId(chosenWs);
        const itemsRes = await supabase
          .from("wardrobe_items")
          .select("*")
          .eq("workspace_id", chosenWs)
          .order("created_at", { ascending: false });
        setItems((itemsRes.data as WardrobeItem[] | null) ?? []);
      }
      await providerPromise;
    } catch {
      // Leave graceful empty state
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId, fetchProviders]);

  useEffect(() => {
    void refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only re-fetch items when the user manually switches to a DIFFERENT workspace
  useEffect(() => {
    if (!activeWorkspaceId || !supabaseReady || !userId) return;
    if (skipNextAutoFetchWs.current === activeWorkspaceId) {
      skipNextAutoFetchWs.current = null;
      return;
    }
    void refreshItems();
  }, [activeWorkspaceId, supabaseReady, userId, refreshItems]);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        loading,
        supabaseReady,
        userId,
        userEmail,
        profile,
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        subscription,
        items,
        providers,
        dailyUsage,
        setDailyUsage,
        refreshDailyUsage: fetchDailyUsage,
        refreshAll,
        refreshItems
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
