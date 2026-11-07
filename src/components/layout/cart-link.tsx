"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { CART_COOKIE, countItems, parseCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

const CART_CHANGE = "cart-change";

/** Call after a cart action so the header count updates. */
export function notifyCartChanged() {
  window.dispatchEvent(new Event(CART_CHANGE));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CART_CHANGE, onChange);
  // Picks up changes made in another tab.
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(CART_CHANGE, onChange);
    window.removeEventListener("focus", onChange);
  };
}

function readCount() {
  const prefix = `${CART_COOKIE}=`;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));
  if (!cookie) return 0;

  try {
    const value = decodeURIComponent(cookie.slice(prefix.length));
    return countItems(parseCart(value));
  } catch {
    return 0;
  }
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
  const count = useSyncExternalStore(subscribe, readCount, () => 0);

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
