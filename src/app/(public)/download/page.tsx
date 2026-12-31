import { Download, Smartphone } from "lucide-react";

const DOWNLOAD_ENDPOINT = "https://stylematezai.netlify.app/api/download/android";
const QR_IMAGE_URL = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&color=070709&bgcolor=ffffff&data=${encodeURIComponent(
  DOWNLOAD_ENDPOINT
)}`;

export default function DownloadPage() {
  const directUrl = process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL || "/api/download/android";

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-16 text-center sm:py-24">
      <div className="glass-panel-strong w-full max-w-md p-8 sm:p-10">
        {/* App Logo */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-[22px] border border-white/25 bg-white p-2 shadow-[0_14px_34px_rgba(0,0,0,0.4)]">
          <img src="/logo-mark.png" alt="STYLEMATE AI" className="h-full w-full object-contain" />
        </div>

        {/* Name, Version & Short Description */}
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-pearl sm:text-3xl">
          STYLEMATE AI
        </h1>
        <span className="mt-2 inline-block rounded-full border border-white/14 bg-white/8 px-3 py-0.5 text-[11px] font-medium text-ice">
          Version 1.0.0
        </span>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-silver">
          Upload your wardrobe, chat with your AI fashion guide, and dress smarter every day.
        </p>

        {/* Desktop / Laptop: QR Code to Scan & Download on Phone */}
        <div className="mt-8 hidden flex-col items-center md:flex">
          <div className="overflow-hidden rounded-2xl border border-white/20 bg-white p-2 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <img
              src={QR_IMAGE_URL}
              alt="Scan QR code to download STYLEMATE AI Android app"
              width={216}
              height={216}
              className="h-52 w-52"
            />
          </div>
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-silver">
            <Smartphone className="h-3.5 w-3.5 text-ice" />
            Scan with your phone camera to download the app
          </p>
          <a
            href={directUrl}
            download="StyleMate-AI.apk"
            className="mt-3 text-xs font-medium text-ice underline-offset-4 hover:underline"
          >
            Or download directly on this computer
          </a>
        </div>

        {/* Mobile Web: Prominent Direct Download Button */}
        <div className="mt-8 flex flex-col items-center md:hidden">
          <a
            href={directUrl}
            download="StyleMate-AI.apk"
            className="btn-pearl inline-flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold"
          >
            <Download className="h-4 w-4" />
            <span>Download App (Android)</span>
          </a>
          <p className="mt-3 text-[11px] text-silver/75">
            Tap to download &amp; install STYLEMATE AI v1.0.0
          </p>
        </div>
      </div>

      <p className="mt-6 text-xs text-silver/70">
        Android APK ready now · iOS support prepared
      </p>
    </div>
  );
}
