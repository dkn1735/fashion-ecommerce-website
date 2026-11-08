"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { adminSections } from "./admin-sections";

/**
 * Admin section navigation: a swipeable tab row on small screens, a sidebar
 * list from `md` up (same pattern as `AccountNav`). Display only: hiding or
 * showing links is never access control.
 */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin">
      <ul className="-mx-3 scrollbar-none flex scroll-px-3 overflow-x-auto border-b px-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:flex-col md:overflow-visible md:border-b-0 md:px-0">
        {adminSections.map((item, index) => {
          // Sections stay highlighted on their detail pages.
          const current =
            item.href === "/admin"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-11 items-center border-b-2 px-3 text-sm whitespace-nowrap transition-colors",
                  "md:mb-0 md:h-10 md:border-b-0 md:border-l-2 md:px-4",
                  index === 0 && "max-md:pl-0",
                  current
                    ? "border-ink font-bold text-ink"
                    : "border-transparent text-muted hover:text-ink md:hover:border-line-strong",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
