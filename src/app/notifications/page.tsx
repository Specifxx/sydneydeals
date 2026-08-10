import { Inbox, MessageSquare, Reply } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Avatar } from "@/components/ui/avatar";
import { markNotificationsReadAction } from "@/lib/actions/comments";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/db/queries";
import { cn, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false, follow: false },
};

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirectTo=/notifications");

  const items = await getNotifications(user.id);
  const hasUnread = items.some((item) => !item.isRead);

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Notifications</h1>
        {hasUnread ? (
          <form action={markNotificationsReadAction}>
            <button
              type="submit"
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2"
            >
              Mark all read
            </button>
          </form>
        ) : null}
      </header>

      {items.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-faint">
            <Inbox className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold">Nothing yet</p>
            <p className="mt-1 text-sm text-muted">
              Replies to your deals and comments will land here.
            </p>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const Icon = item.type === "comment_reply" ? Reply : MessageSquare;
            const href = item.dealSlug
              ? `/deals/${item.dealSlug}${item.commentId ? `#comment-${item.commentId}` : "#comments"}`
              : "/";

            return (
              <li key={item.id}>
                <Link
                  href={href}
                  className={cn(
                    "card flex gap-3 p-3.5 transition-colors hover:border-line-strong",
                    !item.isRead && "border-brand/40 bg-brand-soft/30",
                  )}
                >
                  {item.actorUsername ? (
                    <Avatar
                      username={item.actorUsername}
                      color={item.actorColor}
                      size="sm"
                      className="mt-0.5"
                    />
                  ) : (
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-faint">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-semibold">{item.actorUsername ?? "Someone"}</span>{" "}
                      <span className="text-muted">
                        {item.type === "comment_reply"
                          ? "replied to your comment on"
                          : "commented on your deal"}
                      </span>{" "}
                      <span className="font-medium">{item.dealTitle}</span>
                    </p>
                    {item.excerpt ? (
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{item.excerpt}</p>
                    ) : null}
                    <p className="mt-1 text-xs text-faint">{timeAgo(item.createdAt)}</p>
                  </div>

                  {!item.isRead ? (
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                      aria-label="Unread"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
