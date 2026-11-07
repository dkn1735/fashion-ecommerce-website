import "server-only";

import type Stripe from "stripe";

import { createStripe } from "@/lib/stripe-client";

let client: Stripe | undefined;

/** Created on first use so `next build` doesn't need the Stripe key. */
export function getStripe() {
  client ??= createStripe();
  return client;
}
