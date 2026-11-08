/**
 * Server-side validation for the admin product form. Pure: it takes the
 * submitted form fields and returns either clean values ready for the
 * database or one message per invalid field. Server Actions are public
 * endpoints, so nothing here trusts the browser's own validation.
 *
 * The rules mirror the database's CHECK constraints (non-negative price,
 * compare-at above price) so a bad submission gets a field message instead
 * of a constraint error.
 */

import type { Department, Swatch } from "@/lib/types";

export const DEPARTMENTS = ["women", "men", "unisex"] as const;
export const PRODUCT_STATUSES = ["active", "draft"] as const;
export const PRODUCT_BADGES = ["new", "bestseller"] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export type ProductBadge = (typeof PRODUCT_BADGES)[number];

/** $100,000: far above any real price, far below the integer limit. */
export const MAX_PRICE_CENTS = 10_000_000;
export const MAX_COLORS = 12;
export const MAX_SIZES = 15;
export const MAX_INITIAL_QUANTITY = 9_999;

/** Every field the form can send. */
export type ProductField =
  | "code"
  | "slug"
  | "name"
  | "description"
  | "material"
  | "categoryId"
  | "department"
  | "status"
  | "price"
  | "compareAt"
  | "badge"
  | "bestSellerRank"
  | "colors"
  | "sizes"
  | "initialQuantity"
  | "imageUrl"
  | "imageAlt";

/** Raw form values, as strings, for redisplaying a rejected submission. */
export type ProductFormValues = Partial<Record<ProductField, string>>;
export type ProductFieldErrors = Partial<Record<ProductField, string>>;

/** What both create and edit may change. */
export type ProductDetails = {
  slug: string;
  name: string;
  description: string;
  material: string;
  categoryId: number;
  department: Department;
  status: ProductStatus;
  priceCents: number;
  compareAtCents: number | null;
  badge: ProductBadge | null;
  bestSellerRank: number | null;
  colors: Swatch[];
  imageUrl: string;
  imageAlt: string;
};

/** Create also sets the code (fixed afterwards) and the initial sizes. */
export type NewProduct = ProductDetails & {
  code: string;
  sizes: string[];
  initialQuantity: number;
};

export type ParseResult<T> =
  { ok: true; value: T } | { ok: false; errors: ProductFieldErrors };

type FormLike = { get(name: string): unknown };

const FIELDS: ProductField[] = [
  "code",
  "slug",
  "name",
  "description",
  "material",
  "categoryId",
  "department",
  "status",
  "price",
  "compareAt",
  "badge",
  "bestSellerRank",
  "colors",
  "sizes",
  "initialQuantity",
  "imageUrl",
  "imageAlt",
];

/** The submitted strings, so a rejected form can be shown again as typed. */
export function readProductForm(form: FormLike): ProductFormValues {
  const values: ProductFormValues = {};
  for (const field of FIELDS) {
    const value = form.get(field);
    // Files and other non-text entries are ignored; cap length defensively.
    if (typeof value === "string") values[field] = value.slice(0, 5_000);
  }
  return values;
}

/* ------------------------------------------------------------------ */
/* Field parsers                                                       */
/* ------------------------------------------------------------------ */

type Parsed<T> = { value: T } | { error: string };

const fail = (error: string) => ({ error });

function text(raw: string | undefined, label: string, max: number) {
  const value = (raw ?? "").trim();
  if (!value) return fail(`Enter ${label}.`);
  if (value.length > max) return fail(`Keep it to ${max} characters or fewer.`);
  return { value };
}

function oneOf<T extends string>(
  raw: string | undefined,
  options: readonly T[],
  message: string,
): Parsed<T> {
  return options.includes(raw as T) ? { value: raw as T } : fail(message);
}

const CODE = /^[A-Z0-9][A-Z0-9-]{0,15}$/;

function parseCode(raw: string | undefined): Parsed<string> {
  const value = (raw ?? "").trim().toUpperCase();
  if (!value) return fail("Enter a product code.");
  if (!CODE.test(value)) {
    return fail("Use up to 16 letters, numbers or hyphens, e.g. P42.");
  }
  return { value };
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "Linen Wrap Dress" → "linen-wrap-dress". */
export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** A blank slug is made from the name. */
function parseSlug(raw: string | undefined, name: string): Parsed<string> {
  const value = (raw ?? "").trim().toLowerCase() || slugify(name);
  if (!value) return fail("Enter a URL slug.");
  if (value.length > 80) return fail("Keep it to 80 characters or fewer.");
  if (!SLUG.test(value)) {
    return fail("Use lowercase letters, numbers and single hyphens only.");
  }
  return { value };
}

function parseId(raw: string | undefined, message: string): Parsed<number> {
  const value = (raw ?? "").trim();
  if (!/^\d{1,9}$/.test(value) || Number(value) < 1) return fail(message);
  return { value: Number(value) };
}

/** "$1,250.5" → 125050. Whole cents only; no negatives, no exponents. */
export function parseDollars(raw: string): number | undefined {
  const value = raw.trim().replace(/^\$/, "").replace(/,/g, "");
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return undefined;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

/** 125050 → "1250.50", the form's editable format. */
export function centsToDollars(cents: number) {
  return (cents / 100).toFixed(2);
}

function parsePrice(raw: string | undefined): Parsed<number> {
  if (!(raw ?? "").trim()) return fail("Enter a price.");
  const cents = parseDollars(raw!);
  if (cents === undefined) return fail("Enter an amount like 48 or 48.50.");
  if (cents > MAX_PRICE_CENTS) return fail("That price is too high.");
  return { value: cents };
}

function parseCompareAt(
  raw: string | undefined,
  priceCents: number | undefined,
): Parsed<number | null> {
  if (!(raw ?? "").trim()) return { value: null };
  const cents = parseDollars(raw!);
  if (cents === undefined) return fail("Enter an amount like 60 or 59.99.");
  if (cents > MAX_PRICE_CENTS) return fail("That price is too high.");
  if (priceCents !== undefined && cents <= priceCents) {
    return fail("The original price must be higher than the price.");
  }
  return { value: cents };
}

function parseOptionalInt(
  raw: string | undefined,
  min: number,
  max: number,
  message: string,
): Parsed<number | null> {
  const value = (raw ?? "").trim();
  if (!value) return { value: null };
  if (!/^\d{1,6}$/.test(value)) return fail(message);
  const number = Number(value);
  return number < min || number > max ? fail(message) : { value: number };
}

const HEX = /^#[0-9a-f]{6}$/i;

/** One colour per line: "Black #151515". The hex is the last word. */
export function parseColors(raw: string | undefined): Parsed<Swatch[]> {
  const lines = (raw ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return fail("Add at least one colour.");
  if (lines.length > MAX_COLORS) {
    return fail(`Add up to ${MAX_COLORS} colours.`);
  }

  const colors: Swatch[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const split = line.lastIndexOf(" ");
    const name = split > 0 ? line.slice(0, split).trim() : "";
    const hex = split > 0 ? line.slice(split + 1) : line;
    if (!name || !HEX.test(hex)) {
      return fail(`"${line.slice(0, 40)}" should look like "Black #151515".`);
    }
    if (name.length > 32) return fail(`"${name.slice(0, 32)}…" is too long.`);
    const key = name.toLowerCase();
    if (seen.has(key)) return fail(`"${name}" is listed twice.`);
    seen.add(key);
    colors.push({ name, hex: hex.toLowerCase() });
  }
  return { value: colors };
}

/** Comma-separated, in display order: "XS, S, M, L" or "One size". */
export function parseSizes(raw: string | undefined): Parsed<string[]> {
  const sizes = (raw ?? "")
    .split(",")
    .map((size) => size.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  if (sizes.length === 0) return fail("Add at least one size.");
  if (sizes.length > MAX_SIZES) return fail(`Add up to ${MAX_SIZES} sizes.`);

  const seen = new Set<string>();
  for (const size of sizes) {
    if (size.length > 16) return fail(`"${size.slice(0, 16)}…" is too long.`);
    const key = size.toLowerCase();
    if (seen.has(key)) return fail(`"${size}" is listed twice.`);
    seen.add(key);
  }
  return { value: sizes };
}

/** Only Unsplash photos render: it's the one host in `images.remotePatterns`. */
function parseImageUrl(raw: string | undefined): Parsed<string> {
  const value = (raw ?? "").trim();
  if (!value) return fail("Enter an image URL.");
  if (value.length > 500) return fail("That URL is too long.");
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return fail("Enter a full URL starting with https://.");
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "images.unsplash.com" ||
    !url.pathname.startsWith("/photo-") ||
    url.username ||
    url.password
  ) {
    return fail("Use an https://images.unsplash.com/photo-… image URL.");
  }
  return { value: url.toString() };
}

/* ------------------------------------------------------------------ */
/* Whole form                                                          */
/* ------------------------------------------------------------------ */

function collect<T extends object>(
  fields: { [K in keyof T]: Parsed<T[K]> },
  names: { [K in keyof T]: ProductField },
): ParseResult<T> {
  const errors: ProductFieldErrors = {};
  const value = {} as T;
  for (const key of Object.keys(fields) as (keyof T)[]) {
    const result = fields[key];
    if ("error" in result) errors[names[key]] = result.error;
    else value[key] = result.value;
  }
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value };
}

function detailFields(values: ProductFormValues) {
  const name = text(values.name, "a name", 120);
  const price = parsePrice(values.price);
  return {
    slug: parseSlug(values.slug, "value" in name ? name.value : ""),
    name,
    description: text(values.description, "a description", 2_000),
    material: text(values.material, "the material", 200),
    categoryId: parseId(values.categoryId, "Choose a category."),
    department: oneOf(values.department, DEPARTMENTS, "Choose a department."),
    status: oneOf(values.status, PRODUCT_STATUSES, "Choose a status."),
    priceCents: price,
    compareAtCents: parseCompareAt(
      values.compareAt,
      "value" in price ? price.value : undefined,
    ),
    badge: values.badge
      ? oneOf(values.badge, PRODUCT_BADGES, "Choose a badge.")
      : { value: null },
    bestSellerRank: parseOptionalInt(
      values.bestSellerRank,
      1,
      999,
      "Use a whole number from 1 to 999, or leave it blank.",
    ),
    colors: parseColors(values.colors),
    imageUrl: parseImageUrl(values.imageUrl),
    imageAlt: text(values.imageAlt, "a description of the image", 200),
  } satisfies { [K in keyof ProductDetails]: Parsed<ProductDetails[K]> };
}

const DETAIL_NAMES: { [K in keyof ProductDetails]: ProductField } = {
  slug: "slug",
  name: "name",
  description: "description",
  material: "material",
  categoryId: "categoryId",
  department: "department",
  status: "status",
  priceCents: "price",
  compareAtCents: "compareAt",
  badge: "badge",
  bestSellerRank: "bestSellerRank",
  colors: "colors",
  imageUrl: "imageUrl",
  imageAlt: "imageAlt",
};

export function parseProductDetails(
  values: ProductFormValues,
): ParseResult<ProductDetails> {
  return collect<ProductDetails>(detailFields(values), DETAIL_NAMES);
}

export function parseNewProduct(
  values: ProductFormValues,
): ParseResult<NewProduct> {
  const initialQuantity = parseOptionalInt(
    values.initialQuantity,
    0,
    MAX_INITIAL_QUANTITY,
    `Use a whole number from 0 to ${MAX_INITIAL_QUANTITY}.`,
  );
  return collect<NewProduct>(
    {
      ...detailFields(values),
      code: parseCode(values.code),
      sizes: parseSizes(values.sizes),
      initialQuantity:
        "value" in initialQuantity
          ? { value: initialQuantity.value ?? 0 }
          : initialQuantity,
    },
    {
      ...DETAIL_NAMES,
      code: "code",
      sizes: "sizes",
      initialQuantity: "initialQuantity",
    },
  );
}

/** A saved product as form strings, for the edit form's starting values. */
export function productToFormValues(
  product: ProductDetails & { code: string },
): ProductFormValues {
  return {
    code: product.code,
    slug: product.slug,
    name: product.name,
    description: product.description,
    material: product.material,
    categoryId: String(product.categoryId),
    department: product.department,
    status: product.status,
    price: centsToDollars(product.priceCents),
    compareAt:
      product.compareAtCents === null
        ? ""
        : centsToDollars(product.compareAtCents),
    badge: product.badge ?? "",
    bestSellerRank:
      product.bestSellerRank === null ? "" : String(product.bestSellerRank),
    colors: product.colors.map((c) => `${c.name} ${c.hex}`).join("\n"),
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
  };
}
