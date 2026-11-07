"use client";

import Link from "next/link";
import { User } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { firstName, userInitial } from "@/lib/user-display";

const link = buttonVariants({
  variant: "ghost",
  size: "icon",
  className: "w-auto min-w-10 font-normal sm:px-2",
});

const userIcon = <User className="size-5!" strokeWidth={1.75} aria-hidden />;

/**
 * The header's account link, showing whether someone is signed in.
 *
 * The session is fetched in the browser because reading it on the server
 * would make every storefront page dynamic. This is display only: pages and
 * actions still check access through `@/lib/session`.
 */
export function AccountLink() {
  const { data, isPending, error } = authClient.useSession();

  if (data) {
    const { name } = data.user;
    return (
      <Link
        href="/account"
        prefetch={false}
        aria-label={`Account, signed in as ${name}`}
        title={`Signed in as ${name}`}
        className={link}
      >
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white"
        >
          {userInitial(name) || <User className="size-3.5!" />}
        </span>
        <span className="hidden max-w-24 truncate text-sm sm:block">
          {firstName(name)}
        </span>
      </Link>
    );
  }

  // Until the session is known, stay neutral: a signed-in shopper should
  // never see "Sign in" flash up. /account sends everyone to the right place.
  if (isPending || error) {
    return (
      <Link
        href="/account"
        prefetch={false}
        aria-label="Account"
        className={link}
      >
        {userIcon}
      </Link>
    );
  }

  return (
    <Link
      href="/sign-in"
      prefetch={false}
      aria-label="Sign in"
      className={link}
    >
      {userIcon}
      <span className="hidden text-sm sm:block">Sign in</span>
    </Link>
  );
}
