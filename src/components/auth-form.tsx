"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { loginAction, registerAction } from "@/lib/actions/auth";
import { idleState } from "@/lib/actions/types";

const INPUT =
  "h-11 w-full rounded-lg border border-line bg-surface-2 px-3 text-sm placeholder:text-faint " +
  "focus:border-brand focus:bg-surface focus:outline-none transition-colors";

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
      {label}
    </Button>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
    >
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      {message}
    </div>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, idleState);
  const params = useSearchParams();
  const redirectTo = params.get("redirectTo") ?? "/";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <FormError message={state.errors?.form} />

      <Field label="Username or email" htmlFor="identifier" error={state.errors?.identifier}>
        <input
          id="identifier"
          name="identifier"
          required
          autoComplete="username"
          autoFocus
          defaultValue={state.values?.identifier}
          className={INPUT}
        />
      </Field>

      <Field label="Password" htmlFor="password" error={state.errors?.password}>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={INPUT}
        />
      </Field>

      <Submit label="Sign in" />

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-medium text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, idleState);
  const params = useSearchParams();
  const redirectTo = params.get("redirectTo") ?? "/";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <FormError message={state.errors?.form} />

      <Field label="Username" htmlFor="username" error={state.errors?.username}>
        <input
          id="username"
          name="username"
          required
          minLength={3}
          maxLength={24}
          autoComplete="username"
          autoFocus
          placeholder="bondi_bargains"
          defaultValue={state.values?.username}
          className={INPUT}
        />
      </Field>

      <Field label="Email" htmlFor="email" error={state.errors?.email}>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state.values?.email}
          className={INPUT}
        />
      </Field>

      <Field label="Password" htmlFor="password" error={state.errors?.password}>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          className={INPUT}
        />
      </Field>

      <Field
        label="Confirm password"
        htmlFor="confirmPassword"
        error={state.errors?.confirmPassword}
      >
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={INPUT}
        />
      </Field>

      <Submit label="Create account" />

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
