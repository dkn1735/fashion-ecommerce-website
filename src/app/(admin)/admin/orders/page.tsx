import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/session";

import { AdminPageHeader } from "../_components/admin-page-header";
import { adminMetadata } from "../_components/admin-metadata";

export const generateMetadata = adminMetadata("Orders");

export default async function AdminOrdersPage() {
  await requireAdmin();

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description="Every customer's orders and their payment status."
      />
      <Notice role="status">The order list arrives in the next step.</Notice>
    </>
  );
}
