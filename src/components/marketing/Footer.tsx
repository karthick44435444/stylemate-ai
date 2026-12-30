import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

const FOOTER_GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/how-it-works", label: "How It Works" },
      { href: "/ai-stylist", label: "AI Outfit Chat" },
      { href: "/pricing", label: "Pricing" }
    ]
  },
  {
    title: "App",
    links: [
      { href: "/dashboard", label: "Overview" },
      { href: "/dashboard/upload", label: "Upload Clothes" },
      { href: "/dashboard/wardrobe", label: "My Wardrobe" },
      { href: "/dashboard/stylist", label: "AI Outfit Chat" }
    ]
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms & Conditions" }
    ]
  }
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-black/30 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-silver/80">
              Upload your clothes, let AI auto-tag and remove backgrounds, then chat to get outfit suggestions with your own photos.
            </p>
          </div>
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-silver/70">
                {group.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-pearl/75 transition hover:text-pearl">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-silver/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} STYLEMATE AI. All rights reserved.</p>
          <p>Simple, clean, privacy-first digital wardrobe.</p>
        </div>
      </div>
    </footer>
  );
}
