"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  LayoutDashboard,
  LogOut,
  Settings,
  Shirt,
  Shuffle,
  Sparkles,
  Upload,
  User
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { GlassModal } from "@/components/ui/GlassModal";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/upload", label: "Upload", icon: Upload },
  { href: "/dashboard/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/dashboard/stylist", label: "Chat", icon: Sparkles },
  { href: "/dashboard/random", label: "Random", icon: Shuffle },
  { href: "/dashboard/saved", label: "Saved", icon: Bookmark }
];

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/dashboard/upload", label: "Upload", icon: Upload, primary: true },
  { href: "/dashboard/stylist", label: "Chat", icon: Sparkles },
  { href: "/dashboard/profile", label: "Profile", icon: User }
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, userEmail, workspaces, activeWorkspace, setActiveWorkspaceId, loading, dailyUsage } = useWorkspace();
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("stylemate-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
    }
  }, []);

  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  const handleNavStart = (href: string) => {
    if (href !== pathname) {
      setNavigatingTo(href);
    }
  };

  const initials = (profile?.name || userEmail || "S")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    setProfileOpen(false);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    router.push("/login");
  };

  return (
    <div className="relative min-h-screen pb-28 lg:pb-12">
      {/* Instant Top Glass Progress Bar on Navigation / Loading */}
      <AnimatePresence>
        {(navigatingTo || loading) && (
          <motion.div
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: navigatingTo ? 0.72 : 0.45 }}
            exit={{ opacity: 0, scaleX: 1 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gradient-to-r from-ice via-white to-lavender shadow-[0_0_12px_rgba(200,225,245,0.8)]"
          />
        )}
      </AnimatePresence>

      {/* Floating Transparent Glass Top Bar (Desktop & Mobile Brand/Profile) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-3">
          {/* Floating Brand Pill */}
          <div className="flex items-center gap-3 rounded-full border border-white/14 bg-white/[0.06] px-3.5 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl">
            <Logo href="/dashboard" />
          </div>

          {/* Floating Center Glass Navigation Dock (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full border border-white/14 bg-white/[0.06] p-1.5 shadow-[0_16px_44px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl lg:flex"
          >
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => handleNavStart(item.href)}
                  className={cn(
                    "relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors",
                    active ? "text-obsidian" : "text-silver/90 hover:text-pearl"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-b from-white to-[#dce2ec] shadow-[0_6px_20px_rgba(220,226,236,0.28)]"
                    />
                  )}
                  <Icon className={cn("h-3.5 w-3.5", active ? "text-obsidian" : "text-ice/80")} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Floating Limits Pill + Profile Pill & Dropdown */}
          <div className="relative flex items-center gap-2">
            {dailyUsage && (
              <Link
                href="/dashboard/profile"
                title={`Daily Free Plan: ${dailyUsage.uploadsRemaining}/${dailyUsage.uploadsLimit} uploads left, ${dailyUsage.chatsRemaining}/${dailyUsage.chatsLimit} chats left`}
                className="flex items-center gap-2 rounded-full border border-white/14 bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-pearl shadow-[0_14px_38px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl transition hover:border-white/25 hover:bg-white/[0.1]"
              >
                <span className={cn("inline-flex items-center gap-1", dailyUsage.uploadsRemaining === 0 && "text-rose-300")}>
                  <Upload className="h-3 w-3 text-ice" />
                  <span>{dailyUsage.uploadsRemaining}</span>
                </span>
                <span className="h-3 w-px bg-white/18" />
                <span className={cn("inline-flex items-center gap-1", dailyUsage.chatsRemaining === 0 && "text-rose-300")}>
                  <Sparkles className="h-3 w-3 text-lavender" />
                  <span>{dailyUsage.chatsRemaining}</span>
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
              className="flex items-center gap-2.5 rounded-full border border-white/14 bg-white/[0.06] py-1.5 pl-1.5 pr-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl transition hover:border-white/25 hover:bg-white/[0.1]"
            >
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-gradient-to-br from-ice/35 to-lavender/30 font-display text-xs font-semibold text-pearl">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.name || "Profile"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </span>
              <span className="hidden max-w-[110px] truncate text-xs font-medium text-pearl sm:inline">
                {profile?.name || "Profile"}
              </span>
            </button>

            <AnimatePresence>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="glass-panel-strong absolute right-0 z-40 mt-2.5 w-60 overflow-hidden p-2"
                  >
                    <div className="border-b border-white/10 px-3 py-2.5">
                      <p className="truncate text-sm font-medium text-pearl">{profile?.name || "StyleMate Member"}</p>
                      <p className="truncate text-[11px] text-silver/70">{userEmail || "Personal Wardrobe"}</p>
                    </div>

                    {workspaces.length > 1 && (
                      <div className="border-b border-white/10 px-3 py-2.5">
                        <label className="mb-1 block text-[10px] uppercase tracking-wider text-silver/60">
                          Workspace
                        </label>
                        <select
                          value={activeWorkspace?.id ?? ""}
                          onChange={(e) => setActiveWorkspaceId(e.target.value)}
                          className="glass-input w-full px-2.5 py-1.5 text-xs"
                        >
                          {workspaces.map((ws) => (
                            <option key={ws.id} value={ws.id} className="bg-[#0e0f13]">
                              {ws.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="py-1">
                      <Link
                        href="/dashboard/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-pearl/90 transition hover:bg-white/10"
                      >
                        <User className="h-3.5 w-3.5 text-ice" />
                        <span>My Style Profile</span>
                      </Link>
                      <Link
                        href="/dashboard/saved"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-pearl/90 transition hover:bg-white/10"
                      >
                        <Bookmark className="h-3.5 w-3.5 text-lavender" />
                        <span>Saved Outfits</span>
                      </Link>
                      <Link
                        href="/dashboard/random"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-pearl/90 transition hover:bg-white/10"
                      >
                        <Shuffle className="h-3.5 w-3.5 text-ice" />
                        <span>Random Outfit</span>
                      </Link>
                      <Link
                        href="/dashboard/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-pearl/90 transition hover:bg-white/10"
                      >
                        <Settings className="h-3.5 w-3.5 text-silver" />
                        <span>Settings & Providers</span>
                      </Link>
                    </div>

                    <div className="border-t border-white/10 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          setLogoutConfirmOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-rose-200 transition hover:bg-rose-400/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 lg:pt-28">
        <div className={cn("transition-opacity duration-150", navigatingTo ? "opacity-60" : "opacity-100")}>
          {children}
        </div>
      </main>

      {/* Floating Transparent Glass Bottom Dock (Mobile & Tablet App-Style Nav) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:hidden"
      >
        <div className="flex w-full max-w-md items-center justify-around rounded-full border border-white/16 bg-white/[0.08] px-2 py-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.24)] backdrop-blur-2xl">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);

            if (item.primary) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  className="-mt-5 flex h-13 w-13 items-center justify-center rounded-full border border-white/60 bg-gradient-to-b from-white to-[#d4dce8] text-obsidian shadow-[0_12px_30px_rgba(200,225,245,0.32)] transition active:scale-95"
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex min-w-[56px] flex-col items-center gap-0.5 rounded-full px-2.5 py-1.5 text-[10px] font-medium transition",
                  active ? "text-pearl" : "text-silver/75"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-white/14"
                  />
                )}
                <Icon className={cn("h-4 w-4", active ? "text-ice" : "text-silver/70")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Logout Confirmation Modal */}
      <GlassModal
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        title="Log out?"
        subtitle="You can sign back in anytime"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-silver">Are you sure you want to log out of STYLE MATE AI?</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(false)}
            className="btn-glass rounded-full px-4 py-2 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="rounded-full bg-rose-500/90 px-5 py-2 text-xs font-medium text-white transition hover:bg-rose-500"
          >
            Log out
          </button>
        </div>
      </GlassModal>
    </div>
  );
}
