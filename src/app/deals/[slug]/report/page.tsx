import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ReportForm } from "@/components/report-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getDealBySlug } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report a deal",
  robots: { index: false, follow: false },
};

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirectTo=/deals/${slug}/report`);

  const deal = await getDealBySlug(slug);
  if (!deal) notFound();

  return (
    <div className="mx-auto max-w-lg py-6">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Report this deal</h1>
        <p className="mt-1 text-sm text-muted">
          Reporting{" "}
          <Link href={`/deals/${deal.slug}`} className="font-medium text-brand hover:underline">
            {deal.title}
          </Link>
        </p>
      </header>

      <ReportForm dealId={deal.id} dealSlug={deal.slug} />
    </div>
  );
}
