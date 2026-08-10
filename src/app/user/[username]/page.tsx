import { CalendarDays, MapPin, MessageSquare, Tag, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DealList } from "@/components/deal-list";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getDeals,
  getUserByUsername,
  getUserComments,
  getUserStats,
} from "@/lib/db/queries";
import { cn, timeAgo, truncate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getUserByUsername(username);
  if (!profile) return { title: "User not found" };

  return {
    title: `${profile.username}`,
    description: profile.bio ?? `Deals and comments posted by ${profile.username} on SydneyDeals.`,
  };
}

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ username }, search] = await Promise.all([params, searchParams]);
  const profile = await getUserByUsername(username);
  if (!profile) notFound();

  const viewer = await getCurrentUser();
  const tab = search.tab === "comments" ? "comments" : "deals";

  const [stats, deals, comments] = await Promise.all([
    getUserStats(profile.id),
    tab === "deals"
      ? getDeals({ authorId: profile.id, sort: "new", perPage: 25, viewerId: viewer?.id ?? null })
      : Promise.resolve([]),
    tab === "comments" ? getUserComments(profile.id, 30) : Promise.resolve([]),
  ]);

  const joined = profile.createdAt.toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric",
  });

  const tabStyle =
    "rounded-lg px-3 py-2 text-sm font-medium transition-colors inline-flex items-center gap-1.5";

  return (
    <div className="mx-auto max-w-3xl">
      <header className="card mb-4 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar
            username={profile.username}
            color={profile.avatarColor}
            size="xl"
            className="shrink-0"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight">{profile.username}</h1>
              {profile.role !== "member" ? (
                <Badge tone="brand">{profile.role}</Badge>
              ) : null}
              {viewer?.id === profile.id ? (
                <Link
                  href="/settings"
                  className="ml-auto rounded-lg border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2"
                >
                  Edit profile
                </Link>
              ) : null}
            </div>

            {profile.bio ? (
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{profile.bio}</p>
            ) : null}

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-faint">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" /> Joined {joined}
              </span>
              {profile.homeSuburb ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {profile.homeSuburb}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-surface-2 text-center">
          <div className="px-2 py-3">
            <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wide text-faint">
              <Trophy className="h-3 w-3" /> Karma
            </dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums text-brand">
              {profile.karma.toLocaleString("en-AU")}
            </dd>
          </div>
          <div className="px-2 py-3">
            <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wide text-faint">
              <Tag className="h-3 w-3" /> Deals
            </dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums">{stats.dealCount}</dd>
          </div>
          <div className="px-2 py-3">
            <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wide text-faint">
              <MessageSquare className="h-3 w-3" /> Comments
            </dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums">{stats.commentCount}</dd>
          </div>
        </dl>
      </header>

      <div className="mb-3 flex gap-1 border-b border-line pb-2">
        <Link
          href={`/user/${profile.username}`}
          className={cn(
            tabStyle,
            tab === "deals"
              ? "bg-brand text-brand-fg"
              : "text-muted hover:bg-surface-2 hover:text-ink",
          )}
        >
          <Tag className="h-4 w-4" /> Deals
        </Link>
        <Link
          href={`/user/${profile.username}?tab=comments`}
          className={cn(
            tabStyle,
            tab === "comments"
              ? "bg-brand text-brand-fg"
              : "text-muted hover:bg-surface-2 hover:text-ink",
          )}
        >
          <MessageSquare className="h-4 w-4" /> Comments
        </Link>
      </div>

      {tab === "deals" ? (
        <DealList
          deals={deals}
          viewerId={viewer?.id ?? null}
          emptyTitle={`${profile.username} hasn't posted a deal yet`}
          emptyDescription=""
        />
      ) : comments.length === 0 ? (
        <p className="card px-6 py-12 text-center text-sm text-muted">No comments yet.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {comments.map((comment) => (
            <li key={comment.id} className="card p-3.5">
              <Link
                href={`/deals/${comment.dealSlug}#comment-${comment.id}`}
                className="text-xs font-medium text-brand hover:underline"
              >
                {comment.dealTitle}
              </Link>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {truncate(comment.body.replace(/\s+/g, " "), 280)}
              </p>
              <p className="mt-2 text-xs text-faint">
                {comment.score > 0 ? `+${comment.score}` : comment.score} ·{" "}
                {timeAgo(comment.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
