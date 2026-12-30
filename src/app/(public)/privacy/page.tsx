export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">Legal</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-pearl">Privacy Policy</h1>
      <div className="glass-panel mt-8 space-y-5 p-8 text-sm leading-relaxed text-silver/90">
        <section>
          <h2 className="font-display text-base font-medium text-pearl">1. Sensitive Personal Data & Consent</h2>
          <p className="mt-1.5">
            Face photographs, full-body images, and optional body measurements are treated as sensitive personal data. STYLEMATE AI requests explicit consent before processing photographs for virtual try-on or proportion analysis.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-medium text-pearl">2. Private Storage & Access Control</h2>
          <p className="mt-1.5">
            All user images are stored in private Supabase Storage buckets scoped by user ID and protected with PostgreSQL Row Level Security (RLS). Other accounts cannot access your wardrobe or photographs without explicit workspace membership.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-medium text-pearl">3. No Implicit Model Training</h2>
          <p className="mt-1.5">
            Customer photographs are never used to train AI models unless you separately and explicitly opt in.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-medium text-pearl">4. Retention, Export & Deletion</h2>
          <p className="mt-1.5">
            You can export your complete profile and wardrobe JSON or permanently delete your account and stored images at any time inside Dashboard → Settings.
          </p>
        </section>
      </div>
    </div>
  );
}
