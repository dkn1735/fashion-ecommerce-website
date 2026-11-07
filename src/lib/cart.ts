/**
 * Cart rules. Pure and safe to import from client components: no database or
 * cookie access here (see `@/lib/cart-server`).
 *
 * The cart is a browser cookie holding product references and quantities only.
 * Prices, names and stock always come from the database, so editing the cookie
 * can't change what anything costs.
 */

import { getStockState, type ImageAsset } from "@/lib/types";

export const CART_COOKIE = "cart";

/** Receives focus when a line is removed, so keyboard users keep their place. */
export const BAG_HEADING_ID = "bag-heading";

/** Keeps the cookie well under the browser's 4 KB limit. */
export const MAX_CART_LINES = 30;

const MAX_COOKIE_LENGTH = 4096;

/** What identifies a line. Colours share the stock of their size. */
export type CartItemRef = { code: string; size: string; color: string };

export type CartLine = CartItemRef & { quantity: number };

/** Current product data for pricing and validating a cart. */
export type CartProduct = {
  code: string;
  slug: string;
  name: string;
  /** Minor units (cents). */
  price: number;
  compareAt?: number;
  image: ImageAsset;
  colors: string[];
  /**
   * Units on hand by size. A Map because sizes arrive from untrusted input,
   * and an object lookup would find keys like "constructor".
   */
  stock: Map<string, number>;
};

export type CartChange = {
  ok: boolean;
  lines: CartLine[];
  message?: string;
};

export type CartLineStatus = "ok" | "reduced" | "sold-out";

export type CartItem = CartItemRef & {
  slug: string;
  name: string;
  image: ImageAsset;
  unitPrice: number;
  compareAt?: number;
  /** Units counted in the subtotal, after applying stock. */
  quantity: number;
  /** The most this line can hold, net of other lines of the same size. */
  limit: number;
  lineTotal: number;
  status: CartLineStatus;
};

export type CartView = {
  items: CartItem[];
  /** Lines dropped because the product, size or colour no longer exists. */
  removedCount: number;
  itemCount: number;
  /** Minor units (cents). */
  subtotal: number;
};

const sameLine = (a: CartItemRef, b: CartItemRef) =>
  a.code === b.code && a.size === b.size && a.color === b.color;

const isQuantity = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 1;

function mergeLine(lines: CartLine[], next: CartLine) {
  const existing = lines.find((line) => sameLine(line, next));
  if (existing) existing.quantity += next.quantity;
  else lines.push(next);
}

/** Never throws: anything unusable is dropped, down to an empty cart. */
export function parseCart(raw: string | undefined): CartLine[] {
  if (!raw || raw.length > MAX_COOKIE_LENGTH) return [];

  let entries: unknown;
  try {
    entries = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(entries)) return [];

  const lines: CartLine[] = [];
  for (const entry of entries) {
    if (!Array.isArray(entry)) continue;
    const [code, size, color, quantity] = entry as unknown[];
    if (
      typeof code === "string" &&
      typeof size === "string" &&
      typeof color === "string" &&
      isQuantity(quantity)
    ) {
      mergeLine(lines, { code, size, color, quantity });
    }
  }
  return lines.slice(0, MAX_CART_LINES);
}

export function serializeCart(lines: CartLine[]) {
  return JSON.stringify(
    lines.map((line) => [line.code, line.size, line.color, line.quantity]),
  );
}

export function countItems(lines: CartLine[]) {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

function isPurchasable(ref: CartItemRef, product: CartProduct | undefined) {
  if (!product || !product.stock.has(ref.size)) return false;
  return product.colors.length === 0
    ? ref.color === ""
    : product.colors.includes(ref.color);
}

/**
 * Hand out a size's stock to its lines in cart order. Returns the units given
 * to `target` and the most `target` could hold given what the others received.
 */
function allocate(
  lines: CartLine[],
  target: CartItemRef,
  product: CartProduct,
) {
  const onHand = product.stock.get(target.size) ?? 0;
  let remaining = onHand;
  let quantity = 0;
  let others = 0;

  for (const line of lines) {
    if (line.code !== target.code || line.size !== target.size) continue;
    const units = Math.min(line.quantity, remaining);
    remaining -= units;
    if (sameLine(line, target)) quantity = units;
    else others += units;
  }
  return { onHand, quantity, limit: onHand - others };
}

const UNAVAILABLE = "This item is no longer available.";
const SOLD_OUT = "This size is sold out.";

export function addLine(
  lines: CartLine[],
  ref: CartItemRef,
  product: CartProduct | undefined,
): CartChange {
  if (!product || !isPurchasable(ref, product)) {
    return { ok: false, lines, message: UNAVAILABLE };
  }

  const { onHand, limit } = allocate(lines, ref, product);
  if (onHand <= 0) return { ok: false, lines, message: SOLD_OUT };

  const existing = lines.find((line) => sameLine(line, ref));
  if ((existing?.quantity ?? 0) >= limit) {
    return {
      ok: false,
      lines,
      message:
        onHand === 1
          ? "You already have the last one in your bag."
          : `You already have all ${onHand} in your bag.`,
    };
  }
  if (!existing && lines.length >= MAX_CART_LINES) {
    return { ok: false, lines, message: "Your bag is full." };
  }

  const next = lines.map((line) => ({ ...line }));
  mergeLine(next, { ...ref, quantity: 1 });
  return { ok: true, lines: next };
}

/** Quantities above the available stock are lowered to it, with a message. */
export function setLineQuantity(
  lines: CartLine[],
  ref: CartItemRef,
  quantity: number,
  product: CartProduct | undefined,
): CartChange {
  if (!isQuantity(quantity)) {
    return { ok: false, lines, message: "Choose a quantity of at least 1." };
  }
  if (!lines.some((line) => sameLine(line, ref))) {
    return { ok: false, lines, message: "This item is no longer in your bag." };
  }
  if (!product || !isPurchasable(ref, product)) {
    return { ok: false, lines, message: UNAVAILABLE };
  }

  const { limit } = allocate(lines, ref, product);
  if (limit <= 0) return { ok: false, lines, message: SOLD_OUT };

  const allowed = Math.min(quantity, limit);
  return {
    ok: true,
    lines: lines.map((line) =>
      sameLine(line, ref) ? { ...line, quantity: allowed } : line,
    ),
    message: allowed < quantity ? `Only ${limit} available.` : undefined,
  };
}

export function removeLine(lines: CartLine[], ref: CartItemRef) {
  return lines.filter((line) => !sameLine(line, ref));
}

/**
 * Bring a cart in line with current data: drop what no longer exists and lower
 * quantities to the stock. Sold-out lines stay so shoppers can see what happened.
 */
export function reconcileCart(
  lines: CartLine[],
  products: Map<string, CartProduct>,
): CartLine[] {
  return lines.flatMap((line) => {
    const product = products.get(line.code);
    if (!product || !isPurchasable(line, product)) return [];
    const { quantity } = allocate(lines, line, product);
    return [{ ...line, quantity: Math.max(quantity, 1) }];
  });
}

/** The only place cart money is calculated. */
export function priceCart(
  lines: CartLine[],
  products: Map<string, CartProduct>,
): CartView {
  const items = lines.flatMap((line): CartItem[] => {
    const product = products.get(line.code);
    if (!product || !isPurchasable(line, product)) return [];

    const { quantity, limit } = allocate(lines, line, product);
    let status: CartLineStatus = "ok";
    if (quantity === 0) status = "sold-out";
    else if (quantity < line.quantity) status = "reduced";

    return [
      {
        code: line.code,
        size: line.size,
        color: line.color,
        slug: product.slug,
        name: product.name,
        image: product.image,
        unitPrice: product.price,
        compareAt: product.compareAt,
        quantity,
        limit,
        lineTotal: product.price * quantity,
        status,
      },
    ];
  });

  return {
    items,
    removedCount: lines.length - items.length,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.lineTotal, 0),
  };
}

/** The stock message for a line, if it needs one. Sold-out lines have their own treatment. */
export function cartStockNote(item: CartItem): string | undefined {
  if (item.status === "sold-out") return undefined;
  if (item.status === "reduced") {
    return `Only ${item.limit} left, so we lowered your quantity`;
  }
  if (item.quantity >= item.limit) {
    return item.limit === 1
      ? "The last one is in your bag"
      : `All ${item.limit} left are in your bag`;
  }
  return getStockState({ stock: item.limit }) === "low-stock"
    ? `Low stock: only ${item.limit} left`
    : undefined;
}
