import { Flame, MapPin, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "What SydneyDeals is, how the ranking works, and the rules of the road.",
};

const PILLARS = [
  {
    Icon: MapPin,
    title: "Sydney first",
    body: "Every in-store deal is pinned to an area — the CBD, the Inner West, the Shire — so you only see bargains you can actually get to. Online deals still show up for everyone.",
  },
  {
    Icon: Flame,
    title: "Votes decide, not sellers",
    body: "The front page is ranked by net votes weighted against how fresh a deal is. Nothing can be paid into a higher spot, and a deal that people downvote drops off fast.",
  },
  {
    Icon: ShieldCheck,
    title: "No affiliate spam",
    body: "Referral and affiliate links aren't allowed. If a deal looks like an ad, report it and a moderator will take a look.",
  },
  {
    Icon: Users,
    title: "The comments are the point",
    body: "Someone always knows whether that 'was' price is real, whether it's cheaper at the other store, or that it went for less last Black Friday. That's the good bit.",
  },
];

const RULES = [
  "Post the real price, including delivery if it changes the deal.",
  "Be honest about the “was” price — no inflated RRPs.",
  "No affiliate, referral or tracking links of any kind.",
  "Mark your deal expired once it's done, so nobody wastes a trip.",
  "In-store find? Say exactly which store, and which suburb.",
  "Disagree in the comments all you like; keep it civil.",
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Bargains, for people who live here
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          SydneyDeals is a community noticeboard for discounts, coupon codes and freebies around
          Sydney. Anyone can post, everyone votes, and the best stuff rises.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {PILLARS.map(({ Icon, title, body }) => (
          <section key={title} className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
          </section>
        ))}
      </div>

      <section className="card mt-4 p-5">
        <h2 className="font-semibold">How the ranking works</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          A deal&apos;s position is the log of its net score plus a time term. In practice that
          means an hour-old deal with 15 votes can outrank a two-day-old one with 200, and a deal
          needs exponentially more support to hold the top spot as it ages. It&apos;s the same
          shape of formula Reddit and Hacker News use, tuned tighter — bargains go stale faster
          than news does.
        </p>
      </section>

      <section className="card mt-4 p-5">
        <h2 className="font-semibold">House rules</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-2.5 text-sm text-muted">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              {rule}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-muted">Got one to share?</p>
        <ButtonLink href="/submit" size="lg">
          Post a deal
        </ButtonLink>
      </div>
    </div>
  );
}
