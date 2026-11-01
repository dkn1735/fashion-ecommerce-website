import Link from "next/link";
import { Search, ShoppingBag, User } from "lucide-react";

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
        <Link href="/" className="text-xl font-bold tracking-tight">
          {siteConfig.name}
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <NavLinks className="gap-6" />
        </nav>

        {/* Account and cart are placeholders until they are built. */}
        <div className="-mr-2 flex items-center">
          <Link href="/search" aria-label="Search" className={icon}>
            <Search className="size-5!" strokeWidth={1.75} />
          </Link>
          <span
            aria-label="Account"
            role="img"
            className={cn(icon, "hidden sm:inline-flex")}
          >
            <User className="size-5!" strokeWidth={1.75} />
          </span>
          <span aria-label="Cart" role="img" className={icon}>
            <ShoppingBag className="size-5!" strokeWidth={1.75} />
          </span>
        </div>
      </div>

      {/* Below desktop the nav becomes a swipeable row. */}
      <nav aria-label="Main mobile" className="border-t md:hidden">
        <NavLinks className="container-wide gap-5" />
      </nav>
    </header>
  );
}
