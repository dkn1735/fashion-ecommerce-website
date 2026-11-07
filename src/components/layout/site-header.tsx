import Link from "next/link";
import { Search } from "lucide-react";

import { AccountLink } from "@/components/layout/account-link";
import { CartLink } from "@/components/layout/cart-link";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

function NavLinks({ className }: { className?: string }) {
  return (
    <ul className={cn("scrollbar-none flex overflow-x-auto", className)}>
      {siteConfig.nav.map((item) => (
        <li key={item.label} className="shrink-0">
          <Link
            href={item.href}
            className={cn(
              "block py-2 text-sm whitespace-nowrap link",
              "sale" in item && item.sale && "font-bold text-sale",
            )}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SiteHeader() {
  const icon = buttonVariants({ variant: "ghost", size: "icon" });

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="container-wide flex h-(--header-height) items-center justify-between gap-6">
        {/* Equal side columns keep the nav centred as the account label loads. */}
        <div className="md:flex-1">
          <Link href="/" className="text-xl font-bold tracking-tight">
            {siteConfig.name}
          </Link>
        </div>

        <nav aria-label="Main" className="hidden md:block">
          <NavLinks className="gap-6" />
        </nav>

        {/* The session and bag count are read in the browser: reading them
            on the server would make every page dynamic. */}
        <div className="-mr-2 flex items-center md:flex-1 md:justify-end">
          <Link href="/search" aria-label="Search" className={icon}>
            <Search className="size-5!" strokeWidth={1.75} />
          </Link>
          <CartLink className={icon} />
          <AccountLink />
        </div>
      </div>

      {/* Below desktop the nav becomes a swipeable row. */}
      <nav aria-label="Main mobile" className="border-t md:hidden">
        <NavLinks className="container-wide gap-5" />
      </nav>
    </header>
  );
}
