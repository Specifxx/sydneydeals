import { Compass } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Compass className="h-7 w-7" />
      </span>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Nothing here</h1>
        <p className="mt-1.5 text-sm text-muted">
          This deal may have been removed, or the link was mistyped. The front page is still
          full of them.
        </p>
      </div>
      <div className="flex gap-2">
        <ButtonLink href="/">Browse hot deals</ButtonLink>
        <Link
          href="/search"
          className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium transition-colors hover:bg-surface-2"
        >
          Search
        </Link>
      </div>
    </div>
  );
}
