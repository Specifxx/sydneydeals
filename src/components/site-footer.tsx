import { Rss } from "lucide-react";
import Link from "next/link";

const COLUMNS = [
  {
    title: "Browse",
    links: [
      { href: "/", label: "Hot deals" },
      { href: "/new", label: "New deals" },
      { href: "/popular", label: "Popular this week" },
      { href: "/deals?sort=expiring", label: "Ending soon" },
    ],
  },
  {
    title: "Sydney",
    links: [
      { href: "/areas", label: "All areas" },
      { href: "/area/cbd", label: "Sydney CBD" },
      { href: "/area/inner-west", label: "Inner West" },
      { href: "/area/northern-beaches", label: "Northern Beaches" },
    ],
  },
  {
    title: "Community",
    links: [
      { href: "/categories", label: "Categories" },
      { href: "/stores", label: "Stores" },
      { href: "/submit", label: "Post a deal" },
      { href: "/about", label: "About" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-[17px] font-extrabold tracking-tight">
            Sydney<span className="text-brand">Deals</span>
          </p>
          <p className="mt-2 max-w-xs text-sm text-muted">
            Bargains, discounts and freebies posted and voted on by people in Sydney. No
            affiliate spam, no fake countdowns.
          </p>
          <Link
            href="/rss.xml"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-brand"
          >
            <Rss className="h-3.5 w-3.5" /> RSS feed
          </Link>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">
              {column.title}
            </p>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SydneyDeals. Made in Sydney.</p>
          <p>
            Prices and availability change fast — always double-check on the retailer&apos;s
            site before buying.
          </p>
        </div>
      </div>
    </footer>
  );
}
