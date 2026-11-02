import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RotateCcw, Truck } from "lucide-react";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { siteConfig } from "@/config/site";
import { authImagery } from "@/lib/content";
import { safeRedirect } from "@/lib/redirect";
import { getSession } from "@/lib/session";

import { AuthForm, type AuthMode } from "./auth-form";

type AuthPageProps = {
  mode: AuthMode;
  searchParams: Record<string, string | string[] | undefined>;
};

const copy = {
  "sign-in": {
    title: "Sign in",
    intro: "Welcome back. Sign in with your email and password.",
    switchText: "New to " + siteConfig.name + "?",
    switchLabel: "Create an account",
    switchPath: "/sign-up",
  },
  "sign-up": {
    title: "Create an account",
    intro: "It takes less than a minute. All you need is an email address.",
    switchText: "Already have an account?",
    switchLabel: "Sign in",
    switchPath: "/sign-in",
  },
} as const;

/**
 * Shared shell for /sign-in and /sign-up. From tablet up, campaign
 * photography sits beside the form (like the homepage editorial band);
 * on phones the form comes first and the image is dropped.
 */
export async function AuthPage({ mode, searchParams }: AuthPageProps) {
  const next =
    typeof searchParams.next === "string" ? searchParams.next : undefined;
  const redirectTo = safeRedirect(next);

  // Already signed in: skip the form.
  if (await getSession()) redirect(redirectTo);

  const text = copy[mode];
  const image = authImagery[mode];
  // Keep the destination when switching between the two forms.
  const otherHref = next
    ? `${text.switchPath}?next=${encodeURIComponent(redirectTo)}`
    : text.switchPath;

  return (
    <div className="grid sm:grid-cols-2">
      <div className="relative hidden bg-surface-warm sm:block sm:min-h-[40rem] md:min-h-[46rem]">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 768px) 50vw, 1px"
          className="object-cover object-[50%_30%]"
        />
      </div>

      <div className="flex flex-col gutter-x pt-4 pb-16 sm:px-8 md:px-12 md:pb-24 lg:px-20">
        <Breadcrumb
          items={[{ label: "Home", href: "/" }, { label: text.title }]}
        />

        <div className="flex flex-1 flex-col justify-center pt-8 md:pt-12">
          <div className="mx-auto flex w-full max-w-sm flex-col gap-8 sm:mx-0 md:max-w-md">
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl tracking-tight md:text-4xl">
                {text.title}
              </h1>
              <p className="text-base text-muted">{text.intro}</p>
            </header>

            <AuthForm
              mode={mode}
              redirectTo={redirectTo}
              otherHref={otherHref}
            />

            <p className="border-t pt-6 text-muted">
              {text.switchText}{" "}
              {/* `replace`: only one auth page ever sits in history, and the
                  form replaces it on success, so Back never returns to it. */}
              <Link
                href={otherHref}
                replace
                className="font-bold text-ink underline underline-offset-3"
              >
                {text.switchLabel}
              </Link>
            </p>

            {/* Real store promises only; nothing about features that don't exist yet. */}
            <ul className="flex flex-col gap-2 text-xs text-muted">
              <li className="flex items-center gap-2">
                <Truck
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden
                />
                {siteConfig.service.shipping}
              </li>
              <li className="flex items-center gap-2">
                <RotateCcw
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden
                />
                {siteConfig.service.returns}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
