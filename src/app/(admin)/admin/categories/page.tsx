import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/session";

import { AdminPageHeader } from "../_components/admin-page-header";
import { adminMetadata } from "../_components/admin-metadata";

export const generateMetadata = adminMetadata("Categories");

export default async function AdminCategoriesPage() {
  await requireAdmin();

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Create, rename and remove product categories."
      />
      <Notice role="status">
        Category management arrives in the next step.
      </Notice>
    </>
  );
}
