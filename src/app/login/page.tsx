import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "@/components/auth-form";
import { Logo } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to vote, comment and save Sydney deals.",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div className="mx-auto max-w-sm py-8">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <Logo compact />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">
            Sign in to vote, comment and save deals.
          </p>
        </div>
      </div>

      <div className="card p-5">
        <Suspense fallback={<div className="h-72" />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
