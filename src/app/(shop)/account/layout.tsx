import { LogOut } from "lucide-react";

import { Breadcrumb } from "@/components/layout/breadcrumb";

import { signOut } from "./actions";
import { AccountNav } from "./_components/account-nav";

/**
 * Account section shell: title, then navigation beside (or above) the page.
 * NOT an auth boundary (layouts don't re-run on client navigation) and it
 * holds no customer data: every account page calls `requireUser()` itself.
 * Pages start at <h2>; the section's <h1> lives here.
 */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="container-wide pb-16 md:pb-24">
      <Breadcrumb
        className="pt-4"
        items={[{ label: "Home", href: "/" }, { label: "My account" }]}
      />
      <h1 className="pt-6 pb-5 text-2xl tracking-tight md:pt-8 md:pb-10 md:text-4xl">
        My account
      </h1>

      <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        <aside className="md:sticky md:top-[calc(var(--header-height)+1.5rem)] md:self-start">
          <AccountNav
            footer={
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex h-11 cursor-pointer items-center gap-2 px-3 text-sm whitespace-nowrap text-muted transition-colors hover:text-ink md:h-10 md:px-4"
                >
                  <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
                  Sign out
                </button>
              </form>
            }
          />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
