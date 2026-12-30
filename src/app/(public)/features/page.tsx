import Link from "next/link";
import { Bookmark, Lock, ScanLine, Scissors, Shirt, Shuffle, Sparkles } from "lucide-react";

const ALL_FEATURES = [
  {
    icon: ScanLine,
    title: "Automatic Clothing Analysis",
    desc: "Upload any clothing photo and Vision AI immediately fills in product name, category, colour, material, fit, season, and occasion."
  },
  {
    icon: Scissors,
    title: "Automatic Background Removal",
    desc: "Every uploaded image runs through real background segmentation (Bria AI, Remove.bg, fal.ai, or Replicate) to produce a clean transparent PNG."
  },
  {
    icon: Shirt,
    title: "Clean Digital Wardrobe",
    desc: "Browse 14 categories with search, colour filtering, sorting, grid/list toggle, favourites, editing, and bulk deletion."
  },
  {
    icon: Sparkles,
    title: "AI Outfit Chat",
    desc: "Tell AI where you're going (party, office, wedding, college, travel) and receive outfit suggestions displayed with your actual wardrobe pictures."
  },
  {
    icon: Shuffle,
    title: "Random Outfit Generator",
    desc: "Quick occasion-filtered outfit ideas paired by compatible colours strictly from your saved inventory."
  },
  {
    icon: Bookmark,
    title: "Saved Outfits & Privacy",
    desc: "Bookmark favourite looks, export your data anytime, and keep your wardrobe protected by Supabase Row Level Security."
  }
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">Features</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-gradient-silver sm:text-5xl">
          Everything you need. Nothing you don&apos;t.
        </h1>
        <p className="mt-4 text-base text-silver">
          Focused on fast clothing digitization, clean background removal, and conversational outfit suggestions using your own photos.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {ALL_FEATURES.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="glass-card p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/8 text-ice">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-display text-lg font-medium text-pearl">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-silver/80">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex items-center gap-3">
        <Link href="/dashboard/upload" className="btn-pearl rounded-full px-6 py-3 text-sm font-medium">
          Upload Clothes
        </Link>
        <Link href="/dashboard/stylist" className="btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium">
          <Lock className="h-4 w-4 text-ice" />
          Try AI Outfit Chat
        </Link>
      </div>
    </div>
  );
}
