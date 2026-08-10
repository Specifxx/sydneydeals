"use client";

import { Bookmark, Flame, MapPin, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Hot", Icon: Flame },
  { href: "/new", label: "New", Icon: Sparkles },
  { href: "/submit", label: "Post", Icon: Plus, highlight: true },
  { href: "/areas", label: "Areas", Icon: MapPin },
  { href: "/saved", label: "Saved", Icon: Bookmark },
];

/** Thumb-reachable nav; the desktop header carries the same destinations. */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around">
        {ITEMS.map(({ href, label, Icon, highlight }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors",
                active ? "text-brand" : "text-faint hover:text-ink",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-9 place-items-center rounded-lg transition-colors",
                  highlight && "bg-brand text-brand-fg",
                  active && !highlight && "bg-brand-soft",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
