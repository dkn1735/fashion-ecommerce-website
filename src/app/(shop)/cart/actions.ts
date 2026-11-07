"use server";

import {
  addLine,
  reconcileCart,
  removeLine,
  setLineQuantity,
  type CartChange,
  type CartItemRef,
} from "@/lib/cart";
import { getCartProducts, readCart, writeCart } from "@/lib/cart-server";
import { requireUser } from "@/lib/session";

/*
 * Server Actions are public POST endpoints, so arguments are untrusted even
 * though only our own components call them. They carry references and a
 * quantity, never a price: `priceCart()` reads prices from the database.
 *
 * The cart is for signed-in shoppers only, so every action starts with
 * `requireUser()`.
 */

type CartResult = Pick<CartChange, "ok" | "message">;

const INVALID: CartResult = { ok: false, message: "Something went wrong." };

const isField = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 64;

function toRef(input: unknown): CartItemRef | undefined {
  if (typeof input !== "object" || input === null) return undefined;
  const { code, size, color } = input as Record<string, unknown>;
  if (!isField(code) || !isField(size) || !isField(color)) return undefined;
  return { code, size, color };
}

/** The saved cart, corrected against current data, plus that data. */
async function loadCart(ref: CartItemRef) {
  const stored = await readCart();
  const codes = new Set([...stored.map((line) => line.code), ref.code]);
  const products = await getCartProducts([...codes]);
  return {
    lines: reconcileCart(stored, products),
    product: products.get(ref.code),
  };
}

export async function addToCart(input: unknown): Promise<CartResult> {
  await requireUser();

  const ref = toRef(input);
  if (!ref) return INVALID;

  const { lines, product } = await loadCart(ref);
  const change = addLine(lines, ref, product);
  await writeCart(change.lines);
  return { ok: change.ok, message: change.message };
}

export async function updateCartQuantity(
  input: unknown,
  quantity: unknown,
): Promise<CartResult> {
  await requireUser();

  const ref = toRef(input);
  if (!ref || typeof quantity !== "number") return INVALID;

  const { lines, product } = await loadCart(ref);
  const change = setLineQuantity(lines, ref, quantity, product);
  await writeCart(change.lines);
  return { ok: change.ok, message: change.message };
}

export async function removeFromCart(input: unknown): Promise<CartResult> {
  await requireUser();

  const ref = toRef(input);
  if (!ref) return INVALID;

  const { lines } = await loadCart(ref);
  await writeCart(removeLine(lines, ref));
  return { ok: true };
}
