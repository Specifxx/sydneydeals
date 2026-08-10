import { CalendarClock, Flame, MessageSquare, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";

import type { DealSort } from "@/lib/db/queries";
import { cn } from "@/lib/utils";

const TABS: { value: DealSort; label: string; Icon: typeof Flame }[] = [
  { value: "hot", label: "Hot", Icon: Flame },
  { value: "new", label: "New", Icon: Sparkles },
  { value: "top", label: "Top", Icon: Trophy },
  { value: "discussed", label: "Discussed", Icon: MessageSquare },
  { value: "expiring", label: "Ending soon", Icon: CalendarClock },
];

/**
 * Sort switcher. Keeps every other query param intact so it composes with the
 * category / area / search filters.
 */
export function SortTabs({
  active,
  basePath,
  params,
}: {
  active: DealSort;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  function hrefFor(sort: DealSort) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value && key !== "sort" && key !== "page") query.set(key, value);
    }
    if (sort !== "hot") query.set("sort", sort);
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
      {TABS.map(({ value, label, Icon }) => {
        const isActive = value === active;
        return (
          <Link
            key={value}
            href={hrefFor(value)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-brand text-brand-fg shadow-soft"
                : "text-muted hover:bg-surface-2 hover:text-ink",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </div>
  );
}
