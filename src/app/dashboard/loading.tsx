export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-28 rounded-full bg-white/10" />
        <div className="h-9 w-64 rounded-2xl bg-white/10" />
      </div>
      <div className="glass-panel h-40 w-full bg-white/[0.04]" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-card h-28 bg-white/[0.04]" />
        <div className="glass-card h-28 bg-white/[0.04]" />
        <div className="glass-card h-28 bg-white/[0.04]" />
      </div>
    </div>
  );
}
