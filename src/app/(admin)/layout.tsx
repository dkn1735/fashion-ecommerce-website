import Link from "next/link";

import { siteConfig } from "@/config/site";
import { requireAdmin } from "@/lib/session";

import { adminLayoutMetadata } from "./admin/_components/admin-metadata";
import { AdminNav } from "./admin/_components/admin-nav";

export const generateMetadata = adminLayoutMetadata;

/**
 * Admin shell. The `requireAdmin()` here only keeps the admin chrome (and the
 * shape of the admin area) from rendering for non-admins: customers get the
 * plain site 404, signed-out visitors go to sign-in.
 *
 * It is NOT the auth boundary. Layouts don't re-run on client navigation and
 * Server Actions don't pass through them, so every admin page, route handler
 * and Server Action calls `requireAdmin()` itself. `src/lib/admin-guard.test.ts`
 * enforces that.
 */
export default async function AdminLayout({ children }: LayoutProps<"/">) {
  const { user } = await requireAdmin();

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
          <div className="flex items-center gap-6">
            <span className="hidden text-xs text-subtle sm:inline">
              {user.email}
            </span>
            <Link href="/" className="text-sm link">
              Back to store
            </Link>
          </div>
        </div>
      </header>
      <main className="container-wide flex-1 pt-6 pb-16 md:pt-10 md:pb-24">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
          <aside className="md:sticky md:top-6 md:self-start">
            <AdminNav />
          </aside>
          <div className="flex min-w-0 flex-col gap-8">{children}</div>
        </div>
      </main>
    </>
  );
}
