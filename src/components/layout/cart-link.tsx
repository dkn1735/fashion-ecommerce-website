"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const CART_CHANGE = "cart-change";

/** Call after a cart action so the header count updates. */
export function notifyCartChanged() {
  window.dispatchEvent(new Event(CART_CHANGE));
}

/**
 * The header's bag link, for signed-in shoppers only. It stays hidden until a
 * session is confirmed, so guests never see it flash. The session and count
 * are read in the browser because reading them on the server would make every
 * storefront page dynamic. Hiding it is display only: `/cart` and the cart
 * actions enforce the rule themselves.
 */
export function CartLink({ className }: { className?: string }) {
  const { data: session } = authClient.useSession();
  const userId = session?.user.id;
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) return;

    let request: AbortController | undefined;
    async function refresh() {
      // A newer refresh replaces this one, so an old count can't land last.
      request?.abort();
      request = new AbortController();
      try {
        const response = await fetch("/api/cart/count", {
          signal: request.signal,
        });
        if (response.ok) setCount((await response.json()).count);
      } catch {
        // Aborted or offline: keep the last known count.
      }
    }

    void refresh();
    window.addEventListener(CART_CHANGE, refresh);
    // Picks up changes made in another tab or on another device.
    window.addEventListener("focus", refresh);
    return () => {
      request?.abort();
      window.removeEventListener(CART_CHANGE, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [userId]);

  if (!session) return null;

  return (
    <Link
      href="/cart"
      prefetch={false}
      aria-label={
        count > 0 ? `Bag, ${count} ${count === 1 ? "item" : "items"}` : "Bag"
      }
      className={cn("relative", className)}
    >
      <ShoppingBag className="size-5!" strokeWidth={1.75} />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-2xs font-bold text-white tabular-nums"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
