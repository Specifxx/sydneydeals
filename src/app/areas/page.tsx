import { MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { getAreasWithCounts } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deals by Sydney area",
  description:
    "Find in-store bargains near you — the CBD, Inner West, Northern Beaches, Parramatta, the Shire and everywhere between.",
};

export default async function AreasPage() {
  const areas = await getAreasWithCounts();

  return (
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Deals by area</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          The bit OzBargain can&apos;t do: every in-store deal is pinned to a part of Sydney, so
          you only see the bargains you can actually get to.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => (
          <Link
            key={area.id}
            href={`/area/${area.slug}`}
            className="card group relative overflow-hidden p-4 transition-all hover:border-line-strong hover:shadow-lift"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand transition-transform group-hover:scale-105">
                <MapPin className="h-4.5 w-4.5" />
              </span>
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold tabular-nums text-muted">
                {area.dealCount}
              </span>
            </div>
            <p className="mt-3 font-semibold">{area.name}</p>
            {area.suburbs ? (
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                {area.suburbs}
              </p>
            ) : null}
          </Link>
        ))}
      </div>
    </div>
  );
}
