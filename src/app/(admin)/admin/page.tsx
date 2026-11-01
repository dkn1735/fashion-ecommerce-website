import type { Metadata } from "next";

import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

/** Placeholder until admin features (products, orders) are built. */
export default async function AdminPage() {
  const { user } = await requireAdmin();

  return (
    <div className="container-wide flex flex-col gap-2 py-10 md:py-14">
      <h1 className="text-2xl tracking-tight md:text-3xl">Store admin</h1>
      <p className="text-muted">
        Signed in as {user.email}. Admin tools will appear here.
      </p>
    </div>
  );
}
