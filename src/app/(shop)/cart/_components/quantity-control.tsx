"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Minus, Plus, X } from "lucide-react";

import { notifyCartChanged } from "@/components/layout/cart-link";
import { Button } from "@/components/ui/button";
import { BAG_HEADING_ID, type CartItemRef } from "@/lib/cart";
import { cn } from "@/lib/utils";

import { removeFromCart, updateCartQuantity } from "../actions";

type QuantityControlProps = {
  item: CartItemRef;
  name: string;
  quantity: number;
  limit: number;
  soldOut: boolean;
};

const STEP = "size-11 border-0 sm:size-10";

/**
 * Quantity stepper and remove button. The limit here is only a hint: the
 * server decides what is allowed, and the quantity falls back to its answer.
 * The steppers use `aria-disabled` rather than `disabled` so keyboard focus
 * isn't lost on reaching the limit.
 */
export function QuantityControl({
  item,
  name,
  quantity,
  limit,
  soldOut,
}: QuantityControlProps) {
  const [pending, startTransition] = useTransition();
  const [shownQuantity, showQuantity] = useOptimistic(quantity);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState<string>();

  function update(next: number) {
    if (pending) return;
    setMessage(undefined);
    startTransition(async () => {
      showQuantity(next);
      const result = await updateCartQuantity(item, next);
      setMessage(result.message);
      notifyCartChanged();
    });
  }

  function remove() {
    if (pending) return;
    setMessage(undefined);
    setRemoving(true);
    startTransition(async () => {
      const result = await removeFromCart(item);
      if (result.ok) {
        notifyCartChanged();
        document.getElementById(BAG_HEADING_ID)?.focus();
      } else {
        setMessage(result.message);
        setRemoving(false);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        {!soldOut && (
          <div
            role="group"
            aria-label={`Quantity of ${name}`}
            className="inline-flex items-center border border-line-strong"
          >
            <Button
              variant="ghost"
              size="icon"
              className={STEP}
              aria-label={`Decrease quantity of ${name}`}
              aria-disabled={shownQuantity <= 1 || pending}
              onClick={() => {
                if (shownQuantity > 1) update(shownQuantity - 1);
              }}
            >
              <Minus aria-hidden />
            </Button>
            <span
              aria-live="polite"
              className={cn(
                "w-9 text-center text-sm font-bold tabular-nums transition-opacity",
                pending && "opacity-50",
              )}
            >
              <span className="sr-only">Quantity </span>
              {shownQuantity}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className={STEP}
              aria-label={`Increase quantity of ${name}`}
              aria-disabled={shownQuantity >= limit || pending}
              onClick={() => update(shownQuantity + 1)}
            >
              <Plus aria-hidden />
            </Button>
          </div>
        )}
        <button
          type="button"
          aria-label={`Remove ${name} from bag`}
          aria-disabled={pending}
          onClick={remove}
          className={cn(
            "flex h-11 cursor-pointer items-center gap-1 text-xs text-muted transition-colors hover:text-ink sm:h-10",
            pending && "pointer-events-none",
          )}
        >
          <X className="size-3.5" strokeWidth={1.75} aria-hidden />
          {removing ? "Removing..." : "Remove"}
        </button>
      </div>
      {message && (
        <p role="alert" className="text-xs font-bold">
          {message}
        </p>
      )}
    </div>
  );
}
