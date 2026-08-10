import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { RegisterForm } from "@/components/auth-form";
import { Logo } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Join SydneyDeals to post bargains, vote and comment.",
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div className="mx-auto max-w-sm py-8">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <Logo compact />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Join SydneyDeals</h1>
          <p className="mt-1 text-sm text-muted">
            Free, takes a minute. No newsletter, no spam.
          </p>
        </div>
      </div>

      <div className="card p-5">
        <Suspense fallback={<div className="h-96" />}>
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  );
}
