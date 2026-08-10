"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { createDealAction } from "@/lib/actions/deals";
import { idleState } from "@/lib/actions/types";
import { cn } from "@/lib/utils";

interface Option {
  id: number;
  name: string;
  suburbs?: string | null;
}

const INPUT =
  "h-10 w-full rounded-lg border border-line bg-surface-2 px-3 text-sm placeholder:text-faint " +
  "focus:border-brand focus:bg-surface focus:outline-none transition-colors";

function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
      {pending ? "Posting…" : "Post deal"}
    </Button>
  );
}

export function SubmitForm({
  categories,
  areas,
}: {
  categories: Option[];
  areas: Option[];
}) {
  const [state, formAction] = useActionState(createDealAction, idleState);
  const [dealType, setDealType] = useState(state.values?.dealType ?? "online");
  const errors = state.errors ?? {};
  const values = state.values ?? {};
  const needsArea = dealType !== "online";

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {errors.form ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {errors.form}
        </div>
      ) : null}

      <section className="card p-4 sm:p-5">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-faint">
          The deal
        </h2>

        <div className="flex flex-col gap-4">
          <Field
            label="Title"
            htmlFor="title"
            required
            error={errors.title}
            hint="What it is, and why it's a bargain. e.g. “Sony WH-1000XM5 $398 (was $649) — JB Hi-Fi”"
          >
            <input
              id="title"
              name="title"
              required
              maxLength={200}
              defaultValue={values.title}
              placeholder="Sony WH-1000XM5 $398 (was $649) at JB Hi-Fi"
              className={INPUT}
            />
          </Field>

          <Field
            label="Link to the deal"
            htmlFor="url"
            error={errors.url}
            hint="Optional if you're describing an in-store special. No affiliate or referral links."
          >
            <input
              id="url"
              name="url"
              type="url"
              inputMode="url"
              defaultValue={values.url}
              placeholder="https://www.jbhifi.com.au/products/…"
              className={INPUT}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price" htmlFor="price" error={errors.price} hint="Leave blank if n/a">
              <input
                id="price"
                name="price"
                inputMode="decimal"
                defaultValue={values.price}
                placeholder="398"
                className={INPUT}
              />
            </Field>
            <Field label="Was price" htmlFor="originalPrice" error={errors.originalPrice}>
              <input
                id="originalPrice"
                name="originalPrice"
                inputMode="decimal"
                defaultValue={values.originalPrice}
                placeholder="649"
                className={INPUT}
              />
            </Field>
            <Field
              label="Or a label"
              htmlFor="priceLabel"
              error={errors.priceLabel}
              hint="e.g. “50% off”"
            >
              <input
                id="priceLabel"
                name="priceLabel"
                maxLength={48}
                defaultValue={values.priceLabel}
                placeholder="30% off sitewide"
                className={INPUT}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store" htmlFor="storeName" error={errors.storeName} hint="Created automatically if it's new">
              <input
                id="storeName"
                name="storeName"
                maxLength={96}
                defaultValue={values.storeName}
                placeholder="JB Hi-Fi"
                className={INPUT}
                list="store-suggestions"
              />
              <datalist id="store-suggestions">
                {[
                  "JB Hi-Fi",
                  "Woolworths",
                  "Coles",
                  "Aldi",
                  "Bunnings",
                  "Kmart",
                  "Big W",
                  "Officeworks",
                  "Harvey Norman",
                  "Rebel",
                  "Chemist Warehouse",
                  "Dan Murphy's",
                  "Amazon AU",
                  "eBay AU",
                  "The Good Guys",
                  "Uber Eats",
                ].map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </Field>

            <Field label="Coupon code" htmlFor="couponCode" error={errors.couponCode}>
              <input
                id="couponCode"
                name="couponCode"
                maxLength={64}
                defaultValue={values.couponCode}
                placeholder="SAVE20"
                className={cn(INPUT, "font-mono uppercase")}
              />
            </Field>
          </div>
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-faint">
          Where &amp; what
        </h2>

        <div className="flex flex-col gap-4">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Where can people get it?</legend>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "online", label: "Online" },
                { value: "instore", label: "In-store" },
                { value: "both", label: "Both" },
              ].map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-medium transition-colors",
                    dealType === option.value
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-surface-2 text-muted hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    name="dealType"
                    value={option.value}
                    checked={dealType === option.value}
                    onChange={(event) => setDealType(event.target.value)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="categoryId" required error={errors.categoryId}>
              <select
                id="categoryId"
                name="categoryId"
                required
                defaultValue={values.categoryId ?? ""}
                className={INPUT}
              >
                <option value="" disabled>
                  Choose a category…
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Sydney area"
              htmlFor="areaId"
              error={errors.areaId}
              required={needsArea}
              hint={needsArea ? undefined : "Optional for online-only deals"}
            >
              <select
                id="areaId"
                name="areaId"
                defaultValue={values.areaId ?? ""}
                className={INPUT}
              >
                <option value="">
                  {needsArea ? "Choose an area…" : "Not location specific"}
                </option>
                {areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {needsArea ? (
            <Field
              label="Exact location"
              htmlFor="location"
              error={errors.location}
              hint="The specific store or centre, e.g. “Westfield Bondi Junction, level 3”"
            >
              <input
                id="location"
                name="location"
                maxLength={120}
                defaultValue={values.location}
                placeholder="Westfield Bondi Junction"
                className={INPUT}
              />
            </Field>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Expires"
              htmlFor="expiresAt"
              error={errors.expiresAt}
              hint="Optional — adds a countdown to the deal"
            >
              <input
                id="expiresAt"
                name="expiresAt"
                type="datetime-local"
                defaultValue={values.expiresAt}
                className={INPUT}
              />
            </Field>

            <Field
              label="Tags"
              htmlFor="tags"
              error={errors.tags}
              hint="Comma separated, up to 6"
            >
              <input
                id="tags"
                name="tags"
                maxLength={200}
                defaultValue={values.tags}
                placeholder="headphones, sony, clearance"
                className={INPUT}
              />
            </Field>
          </div>

          <Field
            label="Image URL"
            htmlFor="imageUrl"
            error={errors.imageUrl}
            hint="Paste a product image link — deals with an image get about twice the clicks"
          >
            <input
              id="imageUrl"
              name="imageUrl"
              type="url"
              inputMode="url"
              defaultValue={values.imageUrl}
              placeholder="https://…/product.jpg"
              className={INPUT}
            />
          </Field>
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-faint">
          Details
        </h2>
        <Field
          label="Description"
          htmlFor="description"
          error={errors.description}
          hint="Markdown works. Mention any catches — minimum spend, click &amp; collect only, per-customer limits."
        >
          <textarea
            id="description"
            name="description"
            rows={8}
            maxLength={10000}
            defaultValue={values.description}
            placeholder={"What's included, any catches, and how long you think it'll last."}
            className="w-full resize-y rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm placeholder:text-faint focus:border-brand focus:bg-surface focus:outline-none"
          />
        </Field>
      </section>

      <div className="flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-between">
        <p className="text-xs text-faint">
          By posting you agree to keep it genuine — no affiliate links, no fake &ldquo;was&rdquo;
          prices.
        </p>
        <SubmitButton />
      </div>
    </form>
  );
}
