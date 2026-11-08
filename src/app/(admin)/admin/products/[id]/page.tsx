import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { Notice } from "@/components/ui/notice";
import { productToFormValues } from "@/lib/admin/product-input";
import { getAdminProduct, getCategoryOptions } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/session";

import { AdminPageHeader } from "../../_components/admin-page-header";
import { editProduct } from "../actions";
import { ProductForm } from "../_components/product-form";
import { ProductStatusBadge } from "../_components/product-status-badge";
import { adminMetadata } from "../../_components/admin-metadata";

export const generateMetadata = adminMetadata("Edit product");

const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default async function EditProductPage({
  params,
  searchParams,
}: PageProps<"/admin/products/[id]">) {
  await requireAdmin();

  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const [product, categories] = await Promise.all([
    getAdminProduct(Number(id)),
    getCategoryOptions(),
  ]);
  if (!product) notFound();

  const created = (await searchParams).created === "1";

  return (
    <>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Products", href: "/admin/products" },
            { label: product.name },
          ]}
        />
        <AdminPageHeader
          title={product.name}
          description={`Code ${product.code} · Last updated ${dateTime.format(product.updatedAt)}`}
          actions={<ProductStatusBadge status={product.status} />}
        />
      </div>

      {created && (
        <Notice tone="success" role="status">
          Product created.{" "}
          {product.status === "draft"
            ? "It's a draft, so shoppers can't see it yet."
            : "It's live in the store."}
        </Notice>
      )}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12">
        <ProductForm
          mode="edit"
          action={editProduct.bind(null, product.id)}
          initialValues={productToFormValues(product)}
          categories={categories}
        />

        <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
          <div className="relative aspect-product w-40 bg-surface lg:w-full">
            <Image
              src={product.imageUrl}
              alt={product.imageAlt}
              fill
              sizes="(min-width: 1200px) 16rem, 10rem"
              className="object-cover"
            />
          </div>

          {product.status === "active" ? (
            <Link
              href={`/products/${product.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm link"
            >
              View in store
              <ExternalLink className="size-3.5" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </Link>
          ) : (
            <p className="text-xs text-muted">
              Drafts aren&apos;t in the store, so there&apos;s no page to view
              yet.
            </p>
          )}

          <section
            aria-labelledby="product-stock"
            className="flex flex-col gap-2"
          >
            <h2 id="product-stock" className="text-label text-subtle">
              Units available
            </h2>
            <dl className="divide-y border-y">
              {product.stock.map((item) => (
                <div
                  key={item.size}
                  className="flex justify-between gap-4 py-2"
                >
                  <dt>{item.size}</dt>
                  <dd className="tabular-nums">
                    {item.quantity === 0 ? (
                      <span className="font-bold">Sold out</span>
                    ) : (
                      item.quantity
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted">
              Units in open checkouts are already taken off.{" "}
              <Link
                href={`/admin/stock?q=${encodeURIComponent(product.code)}`}
                className="link"
              >
                Manage stock
              </Link>
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
