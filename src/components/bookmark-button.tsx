"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useState, useTransition } from "react";

import { toggleBookmarkAction } from "@/lib/actions/votes";
import { cn } from "@/lib/utils";

export function BookmarkButton({
  dealId,
  initialSaved,
  withLabel = false,
  className,
}: {
  dealId: string;
  initialSaved: boolean;
  withLabel?: boolean;
  className?: string;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !saved;
    setSaved(next);
    setMessage(null);

    startTransition(async () => {
      const result = await toggleBookmarkAction(dealId);
      if (!result.ok) {
        setSaved(!next);
        setMessage(result.message ?? "Could not save");
        return;
      }
      // As with voting, no router.refresh(): /saved is revalidated server-side
      // and refreshing here would re-rank the feed underneath the user.
      setSaved(Boolean(result.bookmarked));
    });
  }

  const Icon = saved ? BookmarkCheck : Bookmark;

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        title={saved ? "Saved" : "Save for later"}
        aria-label={saved ? "Remove from saved deals" : "Save deal"}
        aria-pressed={saved}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
          saved ? "text-brand" : "text-faint hover:bg-surface-2 hover:text-ink",
          className,
        )}
      >
        <Icon className={cn("h-4 w-4", saved && "fill-current")} />
        {withLabel ? <span>{saved ? "Saved" : "Save"}</span> : null}
      </button>
      {message ? (
        <span className="absolute right-0 top-full z-20 mt-1 w-max rounded-lg border border-line bg-surface px-2 py-1 text-[11px] text-muted shadow-lift">
          {message}
        </span>
      ) : null}
    </div>
  );
}
