import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SettingsForm } from "@/components/settings-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirectTo=/settings");

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted">Your account and how the site looks.</p>
      </header>

      <section className="card mb-4 flex items-center gap-4 p-5">
        <Avatar username={user.username} color={user.avatarColor} size="lg" />
        <div className="min-w-0">
          <p className="font-semibold">{user.username}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
          <Link
            href={`/user/${user.username}`}
            className="mt-0.5 inline-block text-xs font-medium text-brand hover:underline"
          >
            View public profile
          </Link>
        </div>
      </section>

      <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-faint">
        Profile
      </h2>
      <SettingsForm bio={user.bio} homeSuburb={user.homeSuburb} />

      <h2 className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-wider text-faint">
        Appearance
      </h2>
      <div className="card flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-sm font-medium">Theme</p>
          <p className="text-xs text-muted">Follows your system setting by default.</p>
        </div>
        <ThemeToggle />
      </div>

      <h2 className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-wider text-faint">
        Account
      </h2>
      <div className="card flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-sm font-medium">Sign out</p>
          <p className="text-xs text-muted">Ends this session on this device.</p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-surface-2"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
