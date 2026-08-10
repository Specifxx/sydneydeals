import { Bell, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { SearchBar } from "@/components/search-bar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { getCurrentUser } from "@/lib/auth/session";
import { countUnreadNotifications } from "@/lib/db/queries";

const NAV = [
  { href: "/", label: "Hot" },
  { href: "/new", label: "New" },
  { href: "/popular", label: "Popular" },
  { href: "/areas", label: "Areas" },
  { href: "/stores", label: "Stores" },
];

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-2" aria-label="SydneyDeals home">
      <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-[10px] bg-gradient-to-br from-brand to-accent shadow-soft">
        {/* Stylised Harbour Bridge arch — the mark reads at 16px. */}
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            d="M2 17h20M4 17v-3M20 17v-3M4 14c2.8-5.2 5.6-7.8 8-7.8s5.2 2.6 8 7.8"
            fill="none"
            stroke="white"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path d="M12 6.2V3.4" stroke="white" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      </span>
      {!compact ? (
        <span className="text-[17px] font-extrabold tracking-tight">
          Sydney<span className="text-brand">Deals</span>
        </span>
      ) : null}
    </Link>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser();
  const unread = user ? await countUnreadNotifications(user.id) : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:px-4">
        <Logo />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden max-w-sm flex-1 md:block">
          <Suspense fallback={<div className="h-10 rounded-xl border border-line bg-surface-2" />}>
            <SearchBar />
          </Suspense>
        </div>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <Link
            href="/search"
            aria-label="Search"
            className="grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink md:hidden"
          >
            <Menu className="h-4.5 w-4.5" />
          </Link>

          <ThemeToggle className="hidden sm:inline-flex" />

          {user ? (
            <>
              <Link
                href="/notifications"
                aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
                className="relative grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unread > 0 ? (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </Link>

              <ButtonLink href="/submit" size="sm" className="hidden sm:inline-flex">
                <Plus className="h-4 w-4" /> Post a deal
              </ButtonLink>

              <UserMenu
                username={user.username}
                avatarColor={user.avatarColor}
                karma={user.karma}
              />
            </>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm">
                Sign in
              </ButtonLink>
              <ButtonLink href="/register" size="sm">
                Join
              </ButtonLink>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-line px-3 py-2 md:hidden">
        <Suspense fallback={<div className="h-10 rounded-xl border border-line bg-surface-2" />}>
          <SearchBar />
        </Suspense>
      </div>
    </header>
  );
}
