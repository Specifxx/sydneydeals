import { z } from "zod";

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "moderator",
  "mod",
  "sydneydeals",
  "support",
  "help",
  "root",
  "system",
  "deals",
  "api",
  "null",
  "undefined",
]);

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(24, "Username must be 24 characters or fewer")
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Username can only contain letters, numbers, hyphens and underscores",
  )
  .refine((v) => !RESERVED_USERNAMES.has(v.toLowerCase()), "That username is reserved");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(200, "Password is too long");

export const registerSchema = z
  .object({
    username: usernameSchema,
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});

export const profileSchema = z.object({
  bio: z.string().trim().max(280, "Bio must be 280 characters or fewer").optional(),
  homeSuburb: z.string().trim().max(64).optional(),
});

/** Accepts "49", "$49", "49.95", "1,299.00" and returns cents. */
function parseMoney(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const cleaned = String(value).replace(/[$,\s]/g, "");
  if (cleaned === "") return undefined;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

const moneyField = z
  .unknown()
  .transform(parseMoney)
  .refine((v) => v !== null, "Enter a valid dollar amount")
  .refine((v) => v === undefined || v <= 100_000_000, "That price is too large");

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => {
    if (!v) return true;
    try {
      const parsed = new URL(v);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http(s) link");

export const dealSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(10, "Give the deal a descriptive title (at least 10 characters)")
      .max(200, "Title must be 200 characters or fewer"),
    url: optionalUrl,
    imageUrl: optionalUrl,
    description: z
      .string()
      .trim()
      .max(10_000, "Description is too long")
      .optional()
      .transform((v) => (v === "" ? undefined : v)),
    price: moneyField,
    originalPrice: moneyField,
    priceLabel: z.string().trim().max(48).optional(),
    couponCode: z.string().trim().max(64).optional(),
    dealType: z.enum(["online", "instore", "both"]).default("online"),
    categoryId: z.coerce.number().int().positive("Choose a category"),
    storeName: z.string().trim().max(96).optional(),
    areaId: z.coerce.number().int().positive().optional(),
    location: z.string().trim().max(120).optional(),
    expiresAt: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" || v === undefined ? undefined : new Date(v)))
      .refine((v) => v === undefined || !Number.isNaN(v.getTime()), "Enter a valid expiry date"),
    tags: z.string().trim().max(200).optional(),
  })
  .refine(
    (data) =>
      data.price === undefined ||
      data.originalPrice === undefined ||
      data.originalPrice > data.price,
    { message: "The was-price must be higher than the deal price", path: ["originalPrice"] },
  )
  .refine((data) => data.dealType === "online" || data.areaId !== undefined, {
    message: "Pick the Sydney area where this deal is available",
    path: ["areaId"],
  })
  .refine((data) => data.url !== undefined || data.description !== undefined, {
    message: "Add either a link to the deal or a description",
    path: ["url"],
  });

export type DealInput = z.infer<typeof dealSchema>;

export const commentSchema = z.object({
  dealId: z.string().min(1),
  parentId: z.string().optional(),
  body: z
    .string()
    .trim()
    .min(2, "Say a little more than that")
    .max(5000, "Comment is too long (5000 characters max)"),
});

export const reportSchema = z.object({
  dealId: z.string().optional(),
  commentId: z.string().optional(),
  reason: z.enum(["spam", "expired", "wrong-price", "not-sydney", "abusive", "other"]),
  detail: z.string().trim().max(500).optional(),
});

export const voteSchema = z.object({
  id: z.string().min(1),
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

/** Turns a flat zod error into `{ field: message }` for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
