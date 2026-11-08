import Link from "next/link";

import { requireAdmin } from "@/lib/session";

import { AdminPageHeader } from "./_components/admin-page-header";
import { adminSections } from "./_components/admin-sections";
import { adminMetadata } from "./_components/admin-metadata";

export const generateMetadata = adminMetadata("Overview");

export default async function AdminOverviewPage() {
  const { user } = await requireAdmin();

  return (
    <>
      <AdminPageHeader
        title="Store admin"
        description={`Signed in as ${user.email}.`}
      />
      <ul className="grid gap-px border bg-line sm:grid-cols-2">
        {adminSections
          .filter((section) => section.href !== "/admin")
          .map((section) => (
            <li key={section.href} className="bg-background">
              <Link
                href={section.href}
                className="flex h-full flex-col gap-1 p-5 transition-colors hover:bg-surface md:p-6"
              >
                <span className="font-bold">{section.label}</span>
                <span className="text-muted">{section.description}</span>
              </Link>
            </li>
          ))}
      </ul>
    </>
  );
}
