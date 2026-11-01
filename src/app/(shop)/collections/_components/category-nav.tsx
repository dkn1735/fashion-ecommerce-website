import Link from "next/link";

import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type CategoryNavProps = {
  categories: Category[];
  /** Slug of the category being shown. */
  active: string;
};

/**
 * Category switcher for category pages: a swipeable row on small screens
 * that bleeds to the edge, a wrapping row on desktop.
 */
export function CategoryNav({ categories, active }: CategoryNavProps) {
  const items = [
    { slug: "", name: "All", href: "/collections" },
    ...categories.map((category) => ({
      ...category,
      href: `/collections/${category.slug}`,
    })),
  ];

  return (
    <nav aria-label="Categories" className="container-wide pb-5 md:pb-6">
      <ul className="-mx-3 scrollbar-none flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:flex-wrap md:px-0">
        {items.map((item) => {
          const current = item.slug === active;
          return (
            <li
              key={item.href}
              className={cn(
                "shrink-0 snap-start",
                // Swipeable row: keep "All" and the current category in view.
                item.slug === "" && "max-md:-order-2",
                current && "max-md:-order-1",
              )}
            >
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center border px-4 text-xs whitespace-nowrap transition-colors",
                  current
                    ? "border-ink bg-ink font-bold text-white"
                    : "border-line-strong bg-background hover:border-ink",
                )}
              >
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
