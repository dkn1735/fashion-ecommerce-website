"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { notifyCartChanged } from "@/components/layout/cart-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { OrderStatus } from "@/lib/order-status";

import { refreshOrderStatus } from "../actions";

/** About two minutes, slowing down as it goes. */
const MAX_CHECKS = 14;
const FIRST_DELAY_MS = 1500;
const LONGEST_DELAY_MS = 10_000;

/**
 * Keeps checking an unsettled order, and re-renders the page from the server
 * when its status changes. It never decides what the status means: the page
 * does that from the database. Checks stop after a while, because a delayed
 * bank payment can take days.
 */
export function PaymentWatcher({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let checks = 0;

    function schedule() {
      const delay = FIRST_DELAY_MS * 1.5 ** checks;
      timer = setTimeout(check, Math.min(delay, LONGEST_DELAY_MS));
    }

    async function check() {
      let latest: OrderStatus | undefined;
      try {
        latest = await refreshOrderStatus(orderId);
      } catch {
        // Offline or a failed request: treat it as no news and try again.
      }
      if (!active) return;

      if (latest && latest !== status) {
        notifyCartChanged();
        router.refresh();
        return;
      }

      checks += 1;
      if (checks < MAX_CHECKS) schedule();
      else setStopped(true);
    }

    schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, status, round, router]);

  // A delayed payment is expected to take a while, so it has nothing to add.
  if (status !== "pending") return null;

  if (!stopped) {
    return (
      <p className="flex items-center gap-2 text-muted">
        <Loader2
          className="size-4 motion-safe:animate-spin"
          strokeWidth={1.75}
          aria-hidden
        />
        Checking for confirmation…
      </p>
    );
  }

  return (
    <Notice
      role="status"
      tone="waiting"
      title="This is taking longer than usual"
    >
      <div className="flex flex-col items-start gap-3">
        <p>
          It&apos;s safe to leave this page. If your payment went through,
          we&apos;ll confirm your order and it will appear in your orders.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setStopped(false);
              setRound((value) => value + 1);
            }}
          >
            Check again
          </Button>
          <Link
            href="/cart"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Back to your bag
          </Link>
        </div>
      </div>
    </Notice>
  );
}
