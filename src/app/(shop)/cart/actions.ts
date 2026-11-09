"use server";

import { db } from "@/db";
import {
  addLine,
  priceCart,
  reconcileCart,
  removeLine,
  setLineQuantity,
  type CartChange,
  type CartItemRef,
} from "@/lib/cart";
import { getCartProducts, readCart, writeCart } from "@/lib/cart-server";
import { buildCheckoutSession, checkoutBlocker } from "@/lib/checkout";
import {
  attachSession,
  cancelUnstartedOrder,
  expireOrderSession,
  reserveOrder,
  supersedePendingOrder,
} from "@/lib/orders";
import { requireUser } from "@/lib/session";
import { getStripe } from "@/lib/stripe";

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
async function loadCart(userId: string, ref: CartItemRef) {
  const stored = await readCart(userId);
  const codes = new Set([...stored.map((line) => line.code), ref.code]);
  const products = await getCartProducts(userId, [...codes]);
  return {
    lines: reconcileCart(stored, products),
    product: products.get(ref.code),
  };
}

export async function addToCart(input: unknown): Promise<CartResult> {
  const { user } = await requireUser();

  const ref = toRef(input);
  if (!ref) return INVALID;

  const { lines, product } = await loadCart(user.id, ref);
  const change = addLine(lines, ref, product);
  await writeCart(user.id, change.lines);
  return { ok: change.ok, message: change.message };
}

export async function updateCartQuantity(
  input: unknown,
  quantity: unknown,
): Promise<CartResult> {
  const { user } = await requireUser();

  const ref = toRef(input);
  if (!ref || typeof quantity !== "number") return INVALID;

  const { lines, product } = await loadCart(user.id, ref);
  const change = setLineQuantity(lines, ref, quantity, product);
  await writeCart(user.id, change.lines);
  return { ok: change.ok, message: change.message };
}

export async function removeFromCart(input: unknown): Promise<CartResult> {
  const { user } = await requireUser();

  const ref = toRef(input);
  if (!ref) return INVALID;

  const { lines } = await loadCart(user.id, ref);
  await writeCart(user.id, removeLine(lines, ref));
  return { ok: true };
}

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; message: string; orderHref?: string };

const CHECKOUT_FAILED =
  "We couldn't start checkout. You haven't been charged. Please try again.";

const CHECKOUT_STARTING: CheckoutResult = {
  ok: false,
  message: "Your checkout is already starting. Try again in a moment.",
};

/**
 * Takes no input: what's sold comes from the saved cart's references, re-checked
 * here, and every price comes from the database. Stock is reserved before the
 * shopper reaches Stripe, so nobody can pay for something that has sold out.
 */
export async function startCheckout(): Promise<CheckoutResult> {
  const { user } = await requireUser();

  try {
    const stripe = getStripe();

    const previous = await supersedePendingOrder(db, stripe, user.id);
    if (previous.status === "starting") return CHECKOUT_STARTING;
    if (previous.status === "completed") {
      return {
        ok: false,
        message: "Your previous checkout already went through.",
        orderHref: `/account/orders/${previous.orderId}`,
      };
    }

    const stored = await readCart(user.id);
    const products = await getCartProducts(
      user.id,
      stored.map((line) => line.code),
    );
    const cart = priceCart(stored, products);

    const blocker = checkoutBlocker(cart);
    if (blocker) {
      await writeCart(user.id, reconcileCart(stored, products));
      return { ok: false, message: blocker };
    }

    const reserved = await reserveOrder(db, {
      userId: user.id,
      items: cart.items,
    });
    if (!reserved.ok) {
      await writeCart(user.id, reconcileCart(stored, products));
      return reserved.reason === "out-of-stock"
        ? {
            ok: false,
            message: "An item just sold out. Please review your bag.",
          }
        : CHECKOUT_STARTING;
    }

    let url: string | null = null;
    try {
      const session = await stripe.checkout.sessions.create(
        buildCheckoutSession({
          orderId: reserved.orderId,
          email: user.email,
          baseUrl: process.env.BETTER_AUTH_URL ?? "",
          expiresAt: reserved.expiresAt,
          items: reserved.items,
          subtotalCents: cart.subtotal,
        }),
        { idempotencyKey: `checkout-${reserved.orderId}` },
      );

      if (await attachSession(db, reserved.orderId, session.id)) {
        url = session.url;
      } else {
        await expireOrderSession(db, stripe, session.id);
      }
    } catch (error) {
      // The shopper never received a payment page, so this can't be paid.
      await cancelUnstartedOrder(db, reserved.orderId);
      throw error;
    }

    return url ? { ok: true, url } : { ok: false, message: CHECKOUT_FAILED };
  } catch (error) {
    console.error("Checkout failed:", error);
    return { ok: false, message: CHECKOUT_FAILED };
  }
}
