"use client";

import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Deal images are arbitrary third-party URLs pasted in by whoever posted the
 * deal, and retailers rotate their CDN paths constantly. A plain <img> is used
 * rather than next/image so a dead host degrades instead of erroring out of the
 * optimiser — and if it does 404, the thumbnail removes itself rather than
 * leaving a broken-image box in the middle of the card.
 */
export function DealThumbnail({
  src,
  slug,
  eager = false,
}: {
  src: string;
  slug: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <Link
      href={`/deals/${slug}`}
      className="hidden shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2 sm:block"
      tabIndex={-1}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        width={104}
        height={104}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className="h-[104px] w-[104px] object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </Link>
  );
}

export function DealHeroImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <div className={cn("border-y border-line bg-surface-2 px-4 py-4 sm:px-5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="mx-auto max-h-96 w-auto rounded-xl object-contain"
      />
    </div>
  );
}
