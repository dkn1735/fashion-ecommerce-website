import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/session";

import { AdminPageHeader } from "../_components/admin-page-header";
import { adminMetadata } from "../_components/admin-metadata";

export const generateMetadata = adminMetadata("Stock");

export default async function AdminStockPage() {
  await requireAdmin();

  return (
    <>
      <AdminPageHeader
        title="Stock"
        description="Units available to sell, per product and size."
      />
      <Notice role="status">Stock levels arrive in the next step.</Notice>
    </>
  );
}
