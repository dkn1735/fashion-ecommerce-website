import type { Metadata } from "next";

import { requireUser } from "@/lib/session";

import { DetailList, formatDate } from "../_components/detail-list";

export const metadata: Metadata = {
  title: "Account details",
  robots: { index: false },
};

/** Read-only for now: editing details isn't built yet. */
export default async function AccountDetailsPage() {
  const { user } = await requireUser("/account/details");

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl tracking-tight md:text-2xl">Account details</h2>
        <p className="text-muted">The information saved to your account.</p>
      </header>

      <section
        aria-labelledby="details-personal"
        className="flex flex-col gap-3"
      >
        <h3 id="details-personal" className="text-label text-subtle">
          Personal information
        </h3>
        <DetailList
          items={[
            { label: "Full name", value: user.name },
            { label: "Email", value: user.email },
          ]}
        />
      </section>

      <section
        aria-labelledby="details-sign-in"
        className="flex flex-col gap-3"
      >
        <h3 id="details-sign-in" className="text-label text-subtle">
          Sign-in
        </h3>
        <DetailList
          items={[
            // Email and password is the only sign-in method that exists.
            { label: "Sign-in method", value: "Email and password" },
            { label: "Member since", value: formatDate(user.createdAt) },
          ]}
        />
      </section>
    </div>
  );
}
