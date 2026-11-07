/**
 * Catches up orders whose webhook never arrived, by asking Stripe for the
 * current state of every order still waiting on payment. Safe to run at any
 * time and as often as you like, because it uses the same sync as the webhook.
 *   npm run orders:reconcile
 */

import { loadEnvConfig } from "@next/env";
import { inArray } from "drizzle-orm";

import {
  cancelUnstartedOrder,
  isStaleUnstartedOrder,
  syncOrderFromSession,
} from "@/lib/orders";
import { createStripe } from "@/lib/stripe-client";

import { createDb } from "./client";
import { orders } from "./schema";

loadEnvConfig(process.cwd());

async function main() {
  const { db, pool } = createDb();
  const stripe = createStripe();

  try {
    const active = await db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        createdAt: orders.createdAt,
        sessionId: orders.stripeCheckoutSessionId,
      })
      .from(orders)
      .where(inArray(orders.status, ["pending", "processing"]));

    let changed = 0;
    for (const order of active) {
      if (!order.sessionId) {
        // Stopped before a session existed, so no payment page was ever shown.
        if (isStaleUnstartedOrder(order.createdAt)) {
          await cancelUnstartedOrder(db, order.id);
          console.log(`Order ${order.number}: cancelled, never started`);
          changed += 1;
        }
        continue;
      }

      const updated = await syncOrderFromSession(db, stripe, order.sessionId);
      if (updated && updated.status !== order.status) {
        console.log(
          `Order ${order.number}: ${order.status} -> ${updated.status}`,
        );
        changed += 1;
      }
    }

    console.log(`Checked ${active.length} orders, updated ${changed}.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
