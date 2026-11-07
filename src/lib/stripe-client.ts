import Stripe from "stripe";

/**
 * Stripe client without the `server-only` guard, so scripts can use it. App
 * code imports `getStripe` from `@/lib/stripe` instead. The SDK pins the API
 * version.
 */
export function createStripe(key = process.env.STRIPE_SECRET_KEY) {
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set. See .env.example.");
  }
  return new Stripe(key, { timeout: 15_000 });
}
