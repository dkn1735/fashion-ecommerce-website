"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

import { startCheckout } from "../actions";

type Failure = { message: string; orderHref?: string };

const UNREACHABLE: Failure = {
  message:
    "We couldn't reach the store, so you haven't been charged. Check your connection and try again.",
};

/**
 * Starts checkout and leaves for Stripe's page. The action reads the bag on the
 * server, so this sends nothing. Two busy stages, because reserving stock and
 * loading Stripe's page each take a moment.
 */
export function CheckoutButton({ disabled }: { disabled: boolean }) {
  const [reserving, startTransition] = useTransition();
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const busy = reserving || leaving;

  // Back from Stripe can restore this page from the browser's cache exactly as
  // it was, with the button still busy.
  useEffect(() => {
    function reset(event: PageTransitionEvent) {
      if (event.persisted) setLeaving(false);
    }
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function checkout() {
    if (busy) return;
    setFailure(undefined);
    startTransition(async () => {
      try {
        const result = await startCheckout();
        if (result.ok) {
          setLeaving(true);
          window.location.assign(result.url);
        } else {
          setFailure(result);
        }
      } catch {
        setFailure(UNREACHABLE);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {failure && (
        <Notice role="alert" tone="problem" className="bg-white">
          <p>{failure.message}</p>
          {failure.orderHref && (
            <Link href={failure.orderHref} className="w-fit font-bold link">
              View your order
            </Link>
          )}
        </Notice>
      )}

      <Button
        size="lg"
        fullWidth
        disabled={disabled}
        aria-disabled={busy || undefined}
        aria-busy={busy || undefined}
        onClick={checkout}
      >
        {busy && <Loader2 className="animate-spin" aria-hidden />}
        {leaving
          ? "Opening secure payment…"
          : reserving
            ? "Reserving your items…"
            : "Checkout"}
      </Button>

      <p className="flex items-start gap-2 text-xs text-muted">
        <Lock
          className="mt-px size-3.5 shrink-0"
          strokeWidth={1.75}
          aria-hidden
        />
        Secure payment with Stripe. We&apos;ll hold your items for 30 minutes
        while you pay.
      </p>
    </div>
  );
}
