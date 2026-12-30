import Link from "next/link";

const WORKFLOW = [
  {
    step: "01",
    title: "Upload your clothing photo",
    body: "Drag and drop one or multiple photos (JPG, PNG, or WEBP) or snap directly from your phone camera."
  },
  {
    step: "02",
    title: "AI fills details & removes the background",
    body: "Both Vision AI analysis and background removal run automatically the moment you drop the photo, showing a clean transparent PNG alongside editable metadata."
  },
  {
    step: "03",
    title: "Confirm & save to your wardrobe",
    body: "Review the category, colour, fabric, and occasion, tweak anything you like, and click Confirm & Save."
  },
  {
    step: "04",
    title: "Chat to get outfits with your photos",
    body: "Ask \"I want to go to a party, suggest me an outfit\" and AI recommends matching combinations using your real saved images."
  }
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">How It Works</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-gradient-silver sm:text-5xl">
        Upload once. Get styled every day.
      </h1>

      <div className="mt-12 space-y-5">
        {WORKFLOW.map((item) => (
          <div key={item.step} className="glass-card flex flex-col gap-4 p-7 sm:flex-row sm:items-start">
            <span className="font-display text-2xl font-semibold text-ice/80 sm:w-16">{item.step}</span>
            <div>
              <h2 className="font-display text-xl font-medium text-pearl">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-silver/85">{item.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <Link href="/dashboard/upload" className="btn-pearl inline-block rounded-full px-6 py-3 text-sm font-medium">
          Start Uploading
        </Link>
      </div>
    </div>
  );
}
