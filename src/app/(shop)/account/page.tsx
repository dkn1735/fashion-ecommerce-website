import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

import { DetailList, formatDate } from "./_components/detail-list";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false },
};

function Card({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn("flex flex-col gap-4 border p-5 md:p-6", className)}
    >
      <h3 className="text-label text-subtle">{title}</h3>
      {children}
    </section>
  );
}

export default async function AccountOverviewPage() {
  const { user } = await requireUser("/account");
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl tracking-tight break-words md:text-2xl">
          Hi, {firstName}
        </h2>
        <p className="text-muted">Member since {formatDate(user.createdAt)}.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Your details">
          <DetailList
            className="border-b-0"
            items={[
              { label: "Name", value: user.name },
              { label: "Email", value: user.email },
            ]}
          />
          <Link
            href="/account/details"
            className="mt-auto flex items-center gap-1.5 self-start text-sm font-bold underline underline-offset-3"
          >
            View account details
            <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
          </Link>
        </Card>

        <Card
          title="Keep shopping"
          className="border-transparent bg-surface-warm"
        >
          <p className="text-base">
            See what&apos;s just arrived, or shop this season&apos;s best
            sellers.
          </p>
          <ul className="flex flex-col gap-1 text-sm text-muted">
            <li>{siteConfig.service.shipping}</li>
            <li>{siteConfig.service.returns}</li>
          </ul>
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Link href="/collections/new" className={buttonVariants()}>
              Shop New In
            </Link>
            <Link
              href="/collections/best-sellers"
              className={buttonVariants({ variant: "secondary" })}
            >
              Best sellers
            </Link>
          </div>
        </Card>

        {user.role === "admin" && (
          <Card title="Store admin" className="lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p>You have admin access to this store.</p>
              <Link
                href="/admin"
                className={buttonVariants({ variant: "outline" })}
              >
                Open store admin
              </Link>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
