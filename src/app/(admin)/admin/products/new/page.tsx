import Link from "next/link";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { Notice } from "@/components/ui/notice";
import { getCategoryOptions } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/session";

import { AdminPageHeader } from "../../_components/admin-page-header";
import { createProduct } from "../actions";
import { ProductForm } from "../_components/product-form";
import { adminMetadata } from "../../_components/admin-metadata";

export const generateMetadata = adminMetadata("New product");

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await getCategoryOptions();

  return (
    <>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Products", href: "/admin/products" },
            { label: "New product" },
          ]}
        />
        <AdminPageHeader
          title="New product"
          description="New products start as drafts, so nothing appears in the store until you make it active."
        />
      </div>

      {categories.length === 0 ? (
        <Notice tone="problem" role="status">
          Add a category before creating products.{" "}
          <Link href="/admin/categories" className="link">
            Go to categories
          </Link>
        </Notice>
      ) : (
        <ProductForm
          mode="create"
          action={createProduct}
          initialValues={{ status: "draft", department: "", categoryId: "" }}
          categories={categories}
        />
      )}
    </>
  );
}
