"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Shirt } from "lucide-react";
import type { WardrobeItem } from "@/types/domain";

/**
 * Resilient wardrobe image component with a clean loading spinner while fetching
 * and automatic fallback cascade through transparent PNG -> processed -> original image.
 */
export function SmartWardrobeImage({
  item,
  className = "h-full w-full object-contain p-2",
  loading = "lazy"
}: {
  item: Pick<WardrobeItem, "name" | "transparent_image_url" | "processed_image_url" | "original_image_url">;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const candidates = useMemo(
    () =>
      Array.from(
        new Set(
          [item.transparent_image_url, item.processed_image_url, item.original_image_url].filter(
            (u): u is string => Boolean(u && typeof u === "string" && u.trim() && !u.startsWith("blob:"))
          )
        )
      ),
    [item.transparent_image_url, item.processed_image_url, item.original_image_url]
  );

  const [index, setIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const src = candidates[index];

  useEffect(() => {
    setImgLoaded(false);
  }, [src]);

  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center text-silver/40">
        <Shirt className="h-7 w-7" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {!imgLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-[1px]">
          <Loader2 className="h-5 w-5 animate-spin text-ice/80" />
        </div>
      )}
      <img
        src={src}
        alt={item.name}
        loading={loading}
        className={`${className} transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
        onLoad={() => setImgLoaded(true)}
        onError={() => {
          setImgLoaded(false);
          setIndex((i) => i + 1);
        }}
      />
    </div>
  );
}
