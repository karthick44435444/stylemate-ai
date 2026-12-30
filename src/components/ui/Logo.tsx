import Link from "next/link";

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 focus:outline-none">
      <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-white/25 bg-white shadow-[0_6px_20px_rgba(0,0,0,0.28)] transition group-hover:scale-105">
        <img
          src="/logo-mark.png"
          alt="STYLEMATE AI"
          className="h-8 w-8 object-contain"
        />
      </span>
      {!compact && (
        <span className="font-display text-sm font-semibold tracking-[0.15em] text-pearl">
          STYLE MATE <span className="font-normal text-silver">AI</span>
        </span>
      )}
    </Link>
  );
}
