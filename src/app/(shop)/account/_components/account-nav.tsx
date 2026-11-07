"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export const accountNav = [
  { label: "Overview", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Account details", href: "/account/details" },
] as const;

/**
 * Account section navigation: underlined tabs in a swipeable row on small
 * screens (bleeding to the edge like `CategoryNav`), a sidebar list from
 * `md` up. `footer` (the sign-out form) sits after the links.
 */
export function AccountNav({ footer }: { footer: ReactNode }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Account">
      <ul className="-mx-3 scrollbar-none flex scroll-px-3 overflow-x-auto border-b px-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:flex-col md:overflow-visible md:border-b-0 md:px-0">
        {accountNav.map((item, index) => {
          // Sections stay highlighted on their detail pages.
          const current =
            item.href === "/account"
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
                  // Line the first tab's text up with the page title.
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
        <li className="ml-auto shrink-0 md:mt-4 md:ml-0 md:border-t md:pt-4">
          {footer}
        </li>
      </ul>
    </nav>
  );
}
