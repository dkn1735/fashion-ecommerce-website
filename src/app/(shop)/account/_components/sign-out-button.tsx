"use client";

import { useState, useTransition } from "react";
import { LogOut } from "lucide-react";

import { authClient } from "@/lib/auth-client";

/**
 * Goes through the auth client so the header's session state updates, here
 * and in other open tabs. Then a full page load, like signing in, so the
 * client router forgets the signed-in pages.
 */
export function SignOutButton() {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function signOut() {
    if (pending) return;
    setFailed(false);
    startTransition(async () => {
      const { error } = await authClient.signOut();
      if (error) setFailed(true);
      else window.location.replace("/");
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={signOut}
        aria-disabled={pending}
        className="flex h-11 cursor-pointer items-center gap-2 px-3 text-sm whitespace-nowrap text-muted transition-colors hover:text-ink md:h-10 md:px-4"
      >
        <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {failed && (
        <p role="alert" className="px-3 text-xs font-bold md:px-4">
          Couldn&apos;t sign out. Please try again.
        </p>
      )}
    </>
  );
}
