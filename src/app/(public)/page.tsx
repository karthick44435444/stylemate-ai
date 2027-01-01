"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Bookmark, Check, Download, Scissors, Shirt, Sparkles, Upload } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";

const STEPS = [
  {
    num: "01",
    title: "Upload your clothes",
    desc: "Drop any shirt, dress, pants, shoes, or accessory photo from your phone or computer.",
    icon: Upload
  },
  {
    num: "02",
    title: "Auto-analyze & remove background",
    desc: "AI automatically fills in category, colour, fabric, and occasion while removing the background cleanly.",
    icon: Scissors
  },
  {
    num: "03",
    title: "Confirm & save to wardrobe",
    desc: "Review or tweak any detail in one glance and save the clean transparent PNG to your wardrobe.",
    icon: Shirt
  },
  {
    num: "04",
    title: "Chat for instant outfit ideas",
    desc: "Ask \"I want to go to a party\" and AI replies with matching combinations using your actual photos.",
    icon: Sparkles
  }
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-6">
      {/* HERO */}
      <section className="grid items-center gap-12 pb-20 pt-14 lg:grid-cols-12 lg:pb-24 lg:pt-20">
        <div className="lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/6 px-3.5 py-1.5 text-xs text-ice backdrop-blur-xl"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Simple Smart Wardrobe & AI Outfit Chat</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-gradient-silver sm:text-6xl"
          >
            Your Wardrobe. Styled in Seconds.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16 }}
            className="mt-5 max-w-xl text-base leading-relaxed text-silver sm:text-lg"
          >
            Upload your clothes once — AI automatically detects details and removes backgrounds. Then simply ask where you&apos;re going and see the best matching outfits from your own photos.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24 }}
            className="mt-8 flex flex-wrap gap-3.5"
          >
            <Link href="/how-it-works" className="btn-pearl inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium">
              <span>Upload Clothes</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/ai-stylist" className="btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-lavender" />
              <span>Open AI Outfit Chat</span>
            </Link>
          </motion.div>

          <div className="mt-8 flex flex-wrap items-center gap-5 text-xs text-silver/75">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-ice" /> Auto-tag & clean PNG cutouts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-ice" /> Recommends only clothes you own
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-ice" /> Clean, distraction-free UI
            </span>
          </div>
        </div>

        {/* Minimal Preview Card */}
        <div className="lg:col-span-5">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.14 }}
            className="glass-panel-strong space-y-4 p-5"
          >
            <div className="rounded-2xl border border-ice/25 bg-ice/10 px-4 py-2.5 text-xs text-pearl">
              &ldquo;I want to go to a party tonight, suggest me an outfit&rdquo;
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/5 p-4">
              <div className="flex items-center justify-between text-[11px] text-lavender">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" /> Evening Party Look
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-ice">From Your Wardrobe</span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {[
                  { label: "Top", name: "White Tee" },
                  { label: "Bottom", name: "Black Jeans" },
                  { label: "Shoes", name: "Sneakers" }
                ].map((piece) => (
                  <div key={piece.label} className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-center">
                    <div className="mx-auto flex aspect-square items-center justify-center rounded-lg bg-white/5">
                      <Shirt className="h-6 w-6 text-pearl/75" strokeWidth={1.3} />
                    </div>
                    <p className="mt-2 truncate text-[11px] font-medium text-pearl">{piece.name}</p>
                    <p className="text-[10px] text-silver/65">{piece.label}</p>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-silver/85">
                Crisp monochrome contrast keeps the look sharp and effortless for a night out.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">How It Works</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl sm:text-4xl">
            Four simple steps. Zero clutter.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.num} delay={i * 0.06}>
                <div className="glass-card flex h-full flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-ice">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="font-display text-xs tracking-widest text-silver/50">{step.num}</span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-medium text-pearl">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver/80">{step.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* DOWNLOAD APP */}
      <section className="py-12">
        <Reveal>
          <div className="glass-panel-strong flex flex-col items-center justify-between gap-8 px-7 py-10 sm:flex-row sm:px-10">
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <img
                src="/logo-mark.png"
                alt="STYLEMATE AI"
                className="h-20 w-20 shrink-0 rounded-[22px] shadow-2xl ring-1 ring-white/15"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ice">Mobile App · v1.0.0</p>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-pearl sm:text-3xl">
                  STYLEMATE AI
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-silver">
                  Snap clothes, auto-tag details, chat for weather-smart outfits, and get daily style reminders right on your phone.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-2.5 sm:items-end">
              <a
                href="/api/download/android"
                download="StyleMate-AI.apk"
                className="btn-pearl inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                <Download className="h-4 w-4" />
                <span>Download App (APK)</span>
              </a>
              <Link href="/download" className="text-xs text-silver/80 transition hover:text-pearl">
                Or scan QR code →
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="py-12">
        <Reveal>
          <div className="glass-panel-strong px-8 py-12 text-center">
            <Bookmark className="mx-auto h-7 w-7 text-ice" />
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-gradient-silver">
              Ready to organize your wardrobe?
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-silver">
              Upload your first clothing photo and let AI take care of the details and background removal.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/features" className="btn-pearl rounded-full px-7 py-3 text-sm font-medium">
                Explore the App
              </Link>
              <Link href="/how-it-works" className="btn-glass rounded-full px-7 py-3 text-sm font-medium">
                How It Works
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
