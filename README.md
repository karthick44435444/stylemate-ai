# STYLEMATE AI

Simple, clean AI personal wardrobe and outfit chat app.

## What It Does

1. **Upload Clothes** — Drop any photo and STYLEMATE AI **automatically** analyzes its details (name, category, colour, fabric, fit, occasion) and removes the background into a clean transparent PNG. Review/edit the details and click **Confirm & Save**.
2. **My Wardrobe** — Browse all saved clothes across 14 categories with search, colour filter, sorting, grid/list toggle, favourites, editing, and bulk delete.
3. **AI Outfit Chat** — Ask naturally (e.g. *"I want to go to a party, suggest me an outfit"*) and get outfit combinations displayed with your actual saved clothing photos.
4. **Random Outfit & Saved Outfits** — Quickly generate colour-matched outfits or view saved favourites.

## Quick Start

```powershell
npm install
Copy-Item .env.example .env.local
# Fill in Supabase + Gemini + Bria/Remove.bg keys in .env.local
npm run dev
```

Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL editor to create the tables, RLS policies, and private storage buckets.

## Scripts

```powershell
npm run dev        # Start development server
npm run typecheck  # TypeScript check
npm run test       # Unit tests (Vitest)
npm run build      # Production build (stop dev server first)
```
