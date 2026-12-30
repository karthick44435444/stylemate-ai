import { AlertTriangle, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export function ProviderBanner({
  providerName,
  configured,
  message,
  envKeys
}: {
  providerName: string;
  configured: boolean;
  message?: string;
  envKeys?: string[];
}) {
  if (configured) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-ice/25 bg-ice/10 px-4 py-2.5 text-xs text-ice">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>
          <strong>{providerName}</strong> is connected and ready for real server-side processing.
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-xs text-amber-100 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
        <div>
          <p className="font-medium text-amber-50">{providerName} is not configured</p>
          <p className="mt-0.5 text-amber-100/80">
            {message ?? "Connect your server-side API credentials in .env.local to run live processing."}
            {envKeys && envKeys.length > 0 && (
              <>
                {" "}
                Required: <code className="rounded bg-black/30 px-1.5 py-0.5">{envKeys.join(", ")}</code>
              </>
            )}
          </p>
        </div>
      </div>
      <Link
        href="/dashboard/settings"
        className="shrink-0 rounded-full border border-amber-200/30 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-amber-50 transition hover:bg-white/20"
      >
        Setup Status
      </Link>
    </div>
  );
}
