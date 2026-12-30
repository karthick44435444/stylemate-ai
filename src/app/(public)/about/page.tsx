export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">About</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-gradient-silver sm:text-5xl">
        Simple, intelligent daily styling.
      </h1>
      <div className="glass-panel mt-10 space-y-5 p-8 text-sm leading-relaxed text-silver/90">
        <p>
          STYLEMATE AI keeps fashion effortless: upload your clothes, let AI automatically fill in the details and remove the background, and save everything inside a clean digital wardrobe.
        </p>
        <p>
          Whenever you need an outfit idea, just chat naturally — AI inspects your real wardrobe photos and recommends cohesive combinations with pictures and colour notes.
        </p>
      </div>
    </div>
  );
}
