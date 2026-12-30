export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="glass-panel-strong flex flex-col items-center gap-4 px-8 py-7">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-ice" />
        <p className="text-xs tracking-[0.16em] text-silver uppercase">Loading STYLE MATE AI…</p>
      </div>
    </div>
  );
}
