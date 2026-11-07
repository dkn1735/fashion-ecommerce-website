import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  isActiveOrder,
  nextOrderState,
  nextRefundState,
  type OrderSnapshot,
  type OrderStatus,
  type SessionSnapshot,
} from "./order-status";

const ALL_STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "paid",
  "payment_failed",
  "expired",
  "cancelled",
  "refunded",
  "needs_review",
];

function order(status: OrderStatus): OrderSnapshot {
  return { status, subtotalCents: 3600, currency: "usd" };
}

const open: SessionSnapshot = {
  status: "open",
  paymentStatus: "unpaid",
  paymentIntentStatus: "requires_payment_method",
  currency: "usd",
  amountSubtotal: 3600,
  amountShipping: 0,
  amountTax: 0,
  amountTotal: 3600,
};

const expired: SessionSnapshot = { ...open, status: "expired" };

const paid: SessionSnapshot = {
  ...open,
  status: "complete",
  paymentStatus: "paid",
  paymentIntentStatus: "succeeded",
  amountShipping: 500,
  amountTotal: 4100,
};

const settling: SessionSnapshot = {
  ...paid,
  paymentStatus: "unpaid",
  paymentIntentStatus: "processing",
};

const failed: SessionSnapshot = {
  ...paid,
  paymentStatus: "unpaid",
  paymentIntentStatus: "requires_payment_method",
};

describe("nextOrderState from pending", () => {
  test("waits while the session is open, even after a decline", () => {
    assert.deepEqual(nextOrderState(order("pending"), open), {
      status: "pending",
      releaseStock: false,
    });
  });

  test("releases stock when the session expires", () => {
    assert.deepEqual(nextOrderState(order("pending"), expired), {
      status: "expired",
      releaseStock: true,
    });
  });

  test("marks a matching payment as paid and keeps the stock sold", () => {
    assert.deepEqual(nextOrderState(order("pending"), paid), {
      status: "paid",
      releaseStock: false,
    });
  });

  test("holds stock while a delayed payment settles", () => {
    for (const paymentIntentStatus of ["processing", "requires_action"]) {
      assert.deepEqual(
        nextOrderState(order("pending"), { ...settling, paymentIntentStatus }),
        { status: "processing", releaseStock: false },
      );
    }
  });

  test("releases stock when a delayed payment fails", () => {
    for (const paymentIntentStatus of ["requires_payment_method", "canceled"]) {
      assert.deepEqual(
        nextOrderState(order("pending"), { ...failed, paymentIntentStatus }),
        { status: "payment_failed", releaseStock: true },
      );
    }
  });

  test("does not trust a complete session that isn't paid", () => {
    const state = nextOrderState(order("pending"), settling);
    assert.notEqual(state.status, "paid");
  });
});

describe("nextOrderState from processing", () => {
  test("settles to paid", () => {
    assert.equal(nextOrderState(order("processing"), paid).status, "paid");
  });

  test("settles to failed and releases stock", () => {
    assert.deepEqual(nextOrderState(order("processing"), failed), {
      status: "payment_failed",
      releaseStock: true,
    });
  });

  test("stays put while still settling", () => {
    assert.deepEqual(nextOrderState(order("processing"), settling), {
      status: "processing",
      releaseStock: false,
    });
  });
});

describe("nextOrderState amount checks", () => {
  const mismatches: [string, Partial<SessionSnapshot>][] = [
    ["subtotal", { amountSubtotal: 1 }],
    ["shipping the subtotal wasn't offered", { amountShipping: 123 }],
    ["missing shipping", { amountShipping: null }],
    ["total", { amountTotal: 1 }],
    ["currency", { currency: "eur" }],
  ];

  for (const [name, change] of mismatches) {
    test(`sends a wrong ${name} to review and keeps the stock`, () => {
      const state = nextOrderState(order("pending"), { ...paid, ...change });
      assert.equal(state.status, "needs_review");
      assert.equal(state.releaseStock, false);
      assert.ok(state.problem);
    });
  }

  test("accepts tax in the total", () => {
    const state = nextOrderState(order("pending"), {
      ...paid,
      amountTax: 300,
      amountTotal: 4400,
    });
    assert.equal(state.status, "paid");
  });
});

describe("nextOrderState after stock was released", () => {
  for (const status of ["expired", "cancelled", "payment_failed"] as const) {
    test(`flags a payment on a ${status} order without retaking stock`, () => {
      const state = nextOrderState(order(status), paid);
      assert.equal(state.status, "needs_review");
      assert.equal(state.releaseStock, false);
      assert.ok(state.problem);
    });
  }
});

describe("nextOrderState safety", () => {
  const sessions = [open, expired, paid, settling, failed];

  test("a redelivered session never releases stock twice", () => {
    for (const session of sessions) {
      const first = nextOrderState(order("pending"), session);
      const second = nextOrderState(order(first.status), session);
      assert.equal(second.status, first.status);
      assert.equal(second.releaseStock, false);
    }
  });

  test("a stale session can't undo a later state", () => {
    for (const status of ["paid", "refunded", "needs_review"] as const) {
      for (const session of sessions) {
        const state = nextOrderState(order(status), session);
        assert.equal(state.status, status);
        assert.equal(state.releaseStock, false);
      }
    }
  });

  test("only pending and processing orders can release stock", () => {
    for (const status of ALL_STATUSES) {
      for (const session of sessions) {
        const { releaseStock } = nextOrderState(order(status), session);
        if (releaseStock) assert.equal(isActiveOrder(status), true);
      }
    }
  });
});

describe("nextRefundState", () => {
  const snapshot = (status: OrderStatus, totalCents: number | null = 4100) => ({
    status,
    totalCents,
  });

  test("keeps a partly refunded order paid", () => {
    assert.deepEqual(nextRefundState(snapshot("paid"), 1000), {
      kind: "apply",
      status: "paid",
      refundedCents: 1000,
    });
  });

  test("marks a fully refunded order", () => {
    assert.deepEqual(nextRefundState(snapshot("paid"), 4100), {
      kind: "apply",
      status: "refunded",
      refundedCents: 4100,
    });
  });

  test("gives the same answer when repeated", () => {
    assert.deepEqual(nextRefundState(snapshot("refunded"), 4100), {
      kind: "apply",
      status: "refunded",
      refundedCents: 4100,
    });
  });

  test("asks for a retry when the payment isn't recorded yet", () => {
    assert.deepEqual(nextRefundState(snapshot("pending", null), 1000), {
      kind: "retry",
    });
  });

  test("records the refund on an order under review", () => {
    assert.deepEqual(nextRefundState(snapshot("needs_review"), 4100), {
      kind: "apply",
      status: "needs_review",
      refundedCents: 4100,
    });
  });
});
