import { Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SubmitForm } from "@/components/submit-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getAreas, getCategories } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Post a deal",
  description: "Share a Sydney bargain with the community.",
  robots: { index: false, follow: false },
};

export default async function SubmitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirectTo=/submit");

  const [categories, areas] = await Promise.all([getCategories(), getAreas()]);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Post a deal</h1>
        <p className="mt-1 text-sm text-muted">
          Found something genuinely good? Share it — the community decides how far it goes.
        </p>
      </header>

      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-line bg-brand-soft/50 p-3.5 text-sm">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <div className="text-muted">
          <p className="font-medium text-ink">What makes a deal land on the front page</p>
          <p className="mt-0.5">
            A clear title with the price, an honest &ldquo;was&rdquo; price, and the catches
            spelled out. In-store find? Pin it to the right area so locals see it first.
          </p>
        </div>
      </div>

      <SubmitForm categories={categories} areas={areas} />
    </div>
  );
}
