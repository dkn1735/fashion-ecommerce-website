import Link from "next/link";

import { siteConfig } from "@/config/site";

/**
 * Admin shell. This layout is NOT an auth boundary (layouts don't re-run on
 * client navigation): every admin page and server action calls
 * `requireAdmin()` from `@/lib/session` itself.
 */
export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b bg-surface">
        <div className="container-wide flex h-(--header-height) items-center justify-between gap-6">
          <Link href="/admin" className="flex items-baseline gap-3">
            <span className="text-lg font-bold tracking-tight">
              {siteConfig.name}
            </span>
            <span className="text-label text-subtle">Admin</span>
          </Link>
          <Link href="/" className="text-sm link">
            Back to store
          </Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}
