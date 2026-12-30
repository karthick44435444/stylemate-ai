import Link from "next/link";
import { Sparkles } from "lucide-react";

const SAMPLE_PROMPTS = [
  "Suggest a birthday party outfit using my black shirt.",
  "Create a premium casual look for a weekend dinner.",
  "What should I wear to the office tomorrow?",
  "Suggest a wedding guest outfit from my wardrobe.",
  "Build a stylish travel outfit for a cool evening."
];

export default function AiStylistPublicPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lavender">AI Personal Stylist</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-gradient-silver sm:text-5xl">
        Grounded exclusively in what you actually own.
      </h1>
      <p className="mt-5 max-w-2xl text-base text-silver">
        Unlike generic fashion chatbots, STYLEMATE AI reads your live wardrobe inventory, style preferences, fit details, and optional weather context—then returns verified product IDs and colour-matching explanations.
      </p>

      <div className="glass-panel-strong mt-12 p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ice">
          <Sparkles className="h-4 w-4" />
          <span>Example Prompts</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {SAMPLE_PROMPTS.map((p) => (
            <Link
              key={p}
              href="/dashboard/stylist"
              className="glass-card px-4 py-3 text-sm text-pearl/90 transition hover:text-pearl"
            >
              &ldquo;{p}&rdquo;
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <Link href="/dashboard/stylist" className="btn-pearl inline-block rounded-full px-6 py-3 text-sm font-medium">
          Launch AI Stylist
        </Link>
      </div>
    </div>
  );
}
