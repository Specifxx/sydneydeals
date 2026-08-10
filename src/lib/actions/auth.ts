"use server";

import { eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createId, pickAvatarColor } from "@/lib/utils";
import { fieldErrors, loginSchema, profileSchema, registerSchema } from "@/lib/validation";

import type { FormState } from "./types";

function safeRedirectTarget(raw: FormDataEntryValue | null): string {
  const value = typeof raw === "string" ? raw : "";
  // Only allow same-origin relative paths — never a full URL an attacker controls.
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return "/";
}

export async function registerAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: fieldErrors(parsed.error),
      values: { username: raw.username, email: raw.email },
    };
  }

  const { username, email, password } = parsed.data;

  const existing = await db
    .select({ id: users.id, username: users.usernameLower, email: users.email })
    .from(users)
    .where(or(eq(users.usernameLower, username.toLowerCase()), eq(users.email, email)))
    .limit(1);

  if (existing.length > 0) {
    const clash = existing[0];
    return {
      ok: false,
      errors:
        clash.email === email
          ? { email: "An account with that email already exists" }
          : { username: "That username is taken" },
      values: { username, email },
    };
  }

  // Whoever opens the account on a brand-new install runs the place — otherwise
  // a fresh deployment has no way to reach the moderation controls.
  const [existingAny] = await db.select({ id: users.id }).from(users).limit(1);
  const isFirstAccount = !existingAny;

  const userId = createId();
  await db.insert(users).values({
    id: userId,
    username,
    usernameLower: username.toLowerCase(),
    email,
    passwordHash: await hashPassword(password),
    avatarColor: pickAvatarColor(username),
    role: isFirstAccount ? "admin" : "member",
  });

  await createSession(userId);
  redirect(safeRedirectTarget(formData.get("redirectTo")));
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: { identifier: raw.identifier } };
  }

  const identifier = parsed.data.identifier.toLowerCase();
  const rows = await db
    .select()
    .from(users)
    .where(or(eq(users.usernameLower, identifier), eq(users.email, identifier)))
    .limit(1);

  const user = rows[0];
  // Same message either way so the form can't be used to enumerate accounts.
  const invalid: FormState = {
    ok: false,
    errors: { form: "Incorrect username or password" },
    values: { identifier: raw.identifier },
  };

  if (!user) {
    // Burn roughly the same time as a real verify to avoid a timing oracle.
    await hashPassword(raw.password);
    return invalid;
  }
  if (!(await verifyPassword(raw.password, user.passwordHash))) return invalid;
  if (user.isBanned) {
    return { ok: false, errors: { form: "This account has been suspended" } };
  }

  await createSession(user.id);
  redirect(safeRedirectTarget(formData.get("redirectTo")));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { form: "You need to be signed in" } };

  const parsed = profileSchema.safeParse({
    bio: String(formData.get("bio") ?? ""),
    homeSuburb: String(formData.get("homeSuburb") ?? ""),
  });

  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  await db
    .update(users)
    .set({
      bio: parsed.data.bio || null,
      homeSuburb: parsed.data.homeSuburb || null,
    })
    .where(eq(users.id, user.id));

  revalidatePath("/settings");
  revalidatePath(`/user/${user.username}`);
  return { ok: true, message: "Profile updated" };
}
