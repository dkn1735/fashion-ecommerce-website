import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

/**
 * The 404 title. Only the root `not-found.tsx` can export metadata, and only
 * unmatched URLs use it: when a page calls `notFound()`, that page's own
 * metadata still sets the title. So every page that can call `notFound()`
 * returns this from `generateMetadata` when its resource is missing, or the
 * tab would read "Order details" over a 404.
 */
export const notFoundMetadata: Metadata = { title: "Page not found" };

/**
 * The 404 body, without a landmark: the root `not-found.tsx` wraps it in its
 * own `<main>`, while `(shop)/not-found.tsx` renders inside the shop layout's.
 */
export function NotFoundMessage({ className }: { className?: string }) {
  return (
    <div className={className}>
      <h1 className="text-2xl">Page not found</h1>
      <Link href="/" className={buttonVariants({ variant: "secondary" })}>
        Back to home
      </Link>
    </div>
  );
}
