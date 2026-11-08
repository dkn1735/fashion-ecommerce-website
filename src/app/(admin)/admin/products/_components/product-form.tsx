"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  MAX_COLORS,
  MAX_INITIAL_QUANTITY,
  MAX_SIZES,
  type ProductField,
  type ProductFormValues,
} from "@/lib/admin/product-input";

import type { ProductFormState } from "../actions";
import {
  FieldError,
  FormSection,
  SelectField,
  TextAreaField,
  TextField,
} from "../../_components/form-field";

type Props = {
  mode: "create" | "edit";
  action: (
    state: ProductFormState,
    formData: FormData,
  ) => Promise<ProductFormState>;
  /** Saved values (edit) or blanks (create). */
  initialValues: ProductFormValues;
  categories: { id: number; name: string }[];
};

const fieldId = (field: ProductField) => `product-${field}`;

const STATUS_OPTIONS = [
  {
    value: "active",
    label: "Active",
    hint: "Shown in the store and can be bought.",
  },
  {
    value: "draft",
    label: "Draft",
    hint: "Hidden from the store and search. Shoppers can't buy it, and it's removed from their bags.",
  },
] as const;

/**
 * Create and edit form for a product. Validation happens on the server
 * (`noValidate`), so the messages shown always come from the one set of rules
 * in `product-input.ts`.
 */
export function ProductForm({
  mode,
  action,
  initialValues,
  categories,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {
    status: "idle",
  });
  const formRef = useRef<HTMLFormElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const errors = state.status === "error" ? state.errors : {};
  // A rejected submission is shown again as typed. After a save the page has
  // re-rendered with the stored values, which are the source of truth.
  const values = state.status === "error" ? state.values : initialValues;
  const creating = mode === "create";

  // After each answer, move focus to the first problem, or to the message.
  const submission = state.status === "idle" ? 0 : state.submission;
  useEffect(() => {
    if (!submission) return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>(
      "[aria-invalid=true]",
    );
    (firstInvalid ?? noticeRef.current)?.focus();
  }, [submission]);

  const field = (name: ProductField) => ({
    id: fieldId(name),
    name,
    error: errors[name],
    defaultValue: values[name] ?? "",
  });

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      // Remount after each answer so fields take the new default values.
      key={submission}
      className="flex flex-col gap-8"
    >
      {state.status !== "idle" && (
        <div ref={noticeRef} tabIndex={-1} className="outline-none">
          <Notice
            role={state.status === "error" ? "alert" : "status"}
            tone={state.status === "error" ? "problem" : "success"}
          >
            {state.message}
          </Notice>
        </div>
      )}

      <FormSection
        id="product-basics"
        title="Basics"
        description={
          creating
            ? "The code can't be changed after the product is created."
            : undefined
        }
      >
        <TextField
          {...field("name")}
          label="Name"
          maxLength={120}
          autoComplete="off"
          className="sm:col-span-2"
        />
        <TextField
          {...field("code")}
          label="Product code"
          hint={
            creating
              ? "Up to 16 letters, numbers or hyphens, e.g. P42."
              : "Fixed: bags and order history refer to it."
          }
          readOnly={!creating}
          // Not sent on edit, so it can't be changed by tampering either.
          name={creating ? "code" : undefined}
          maxLength={16}
          autoCapitalize="characters"
          spellCheck={false}
          autoComplete="off"
        />
        <TextField
          {...field("slug")}
          label="URL slug"
          hint={
            creating
              ? "Leave blank to make one from the name."
              : "Changing it changes the product's URL and removes it from curated lists that use the old slug."
          }
          maxLength={80}
          spellCheck={false}
          autoComplete="off"
        />
      </FormSection>

      <FormSection
        id="product-availability"
        title="Availability"
        description="Draft products stay here in the admin until you make them active."
      >
        <fieldset
          className="flex flex-col gap-2 sm:col-span-2"
          aria-describedby={errors.status ? "product-status-error" : undefined}
        >
          <legend className="sr-only">Status</legend>
          {STATUS_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer gap-3 border border-line-strong p-3 transition-colors hover:border-ink has-checked:border-ink has-checked:shadow-[inset_0_0_0_1px_var(--color-ink)]"
            >
              <input
                type="radio"
                name="status"
                value={option.value}
                defaultChecked={(values.status ?? "draft") === option.value}
                className="mt-0.5 size-4 shrink-0 accent-ink"
              />
              <span className="flex flex-col gap-0.5">
                <span className="font-bold">{option.label}</span>
                <span className="text-xs text-muted">{option.hint}</span>
              </span>
            </label>
          ))}
          {errors.status && (
            <FieldError id="product-status-error">{errors.status}</FieldError>
          )}
        </fieldset>
      </FormSection>

      <FormSection id="product-category" title="Category">
        <SelectField {...field("categoryId")} label="Category">
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField {...field("department")} label="Department">
          <option value="" disabled>
            Choose a department
          </option>
          <option value="women">Women</option>
          <option value="men">Men</option>
          <option value="unisex">Unisex</option>
        </SelectField>
        <SelectField
          {...field("badge")}
          label="Badge"
          hint="Shown on product cards."
        >
          <option value="">None</option>
          <option value="new">New</option>
          <option value="bestseller">Bestseller</option>
        </SelectField>
        <TextField
          {...field("bestSellerRank")}
          label="Best-seller rank"
          hint="1 is the top seller. Leave blank to leave it out of best sellers."
          inputMode="numeric"
          maxLength={3}
          autoComplete="off"
        />
      </FormSection>

      <FormSection
        id="product-pricing"
        title="Pricing"
        description="In US dollars. Bags and checkout always use the current price."
      >
        <TextField
          {...field("price")}
          label="Price"
          inputMode="decimal"
          placeholder="0.00"
          maxLength={12}
          autoComplete="off"
        />
        <TextField
          {...field("compareAt")}
          label="Original price"
          hint="Only when on sale. Must be higher than the price."
          inputMode="decimal"
          placeholder="0.00"
          maxLength={12}
          autoComplete="off"
        />
      </FormSection>

      <FormSection id="product-details" title="Details">
        <TextAreaField
          {...field("description")}
          label="Description"
          maxLength={2000}
          rows={5}
          className="sm:col-span-2"
        />
        <TextField
          {...field("material")}
          label="Material"
          maxLength={200}
          autoComplete="off"
          className="sm:col-span-2"
        />
        <TextAreaField
          {...field("colors")}
          label="Colours"
          hint={`One per line, name then hex, e.g. "Black #151515". Up to ${MAX_COLORS}. Renaming a colour removes it from shoppers' bags.`}
          rows={4}
          spellCheck={false}
          className="sm:col-span-2"
        />
      </FormSection>

      {creating && (
        <FormSection
          id="product-sizes"
          title="Sizes"
          description="Set once here. Stock per size is managed in Stock."
        >
          <TextField
            {...field("sizes")}
            label="Sizes"
            hint={`Comma-separated, in display order, e.g. "XS, S, M, L" or "One size". Up to ${MAX_SIZES}.`}
            autoComplete="off"
          />
          <TextField
            {...field("initialQuantity")}
            label="Starting units per size"
            hint={`0 to ${MAX_INITIAL_QUANTITY}. Blank means 0 (sold out).`}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
          />
        </FormSection>
      )}

      <FormSection
        id="product-image"
        title="Image"
        description="Unsplash photos only: it's the one image host the store allows."
      >
        <TextField
          {...field("imageUrl")}
          label="Image URL"
          type="url"
          placeholder="https://images.unsplash.com/photo-…"
          spellCheck={false}
          autoComplete="off"
          className="sm:col-span-2"
        />
        <TextField
          {...field("imageAlt")}
          label="Image description"
          hint="Describes the photo for people using screen readers."
          maxLength={200}
          className="sm:col-span-2"
        />
      </FormSection>

      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          {creating ? "Create product" : "Save changes"}
        </Button>
        <Link
          href="/admin/products"
          className={buttonVariants({ variant: "ghost" })}
        >
          {creating ? "Cancel" : "Back to products"}
        </Link>
      </div>
    </form>
  );
}
