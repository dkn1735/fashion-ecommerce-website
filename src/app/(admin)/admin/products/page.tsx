import Image from "next/image";
import Link from "next/link";
import { Plus, Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { getAdminProducts } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/session";
import { getStockState } from "@/lib/types";
import { cn } from "@/lib/utils";

import { AdminPageHeader } from "../_components/admin-page-header";
import { controlClass } from "../_components/form-field";
import { ProductStatusBadge } from "./_components/product-status-badge";
import { adminMetadata } from "../_components/admin-metadata";

export const generateMetadata = adminMetadata("Products");

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Draft" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

const first = (value: string | string[] | undefined) => [value].flat()[0] ?? "";

const STOCK_LABEL = {
  "sold-out": "Sold out",
  "low-stock": "Low",
  "in-stock": "",
} as const;

export default async function AdminProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  await requireAdmin();

  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 80);
  const requested = first(params.status);
  const filter: Filter = FILTERS.some((f) => f.value === requested)
    ? (requested as Filter)
    : "all";

  const all = await getAdminProducts();
  const counts = {
    all: all.length,
    active: all.filter((p) => p.status === "active").length,
    draft: all.filter((p) => p.status === "draft").length,
  };
  const needle = query.toLowerCase();
  const products = all.filter(
    (product) =>
      (filter === "all" || product.status === filter) &&
      (!needle ||
        product.name.toLowerCase().includes(needle) ||
        product.code.toLowerCase().includes(needle)),
  );

  const href = (next: { status?: Filter; q?: string }) => {
    const search = new URLSearchParams();
    const status = next.status ?? filter;
    const q = next.q ?? query;
    if (status !== "all") search.set("status", status);
    if (q) search.set("q", q);
    const string = search.toString();
    return string ? `/admin/products?${string}` : "/admin/products";
  };

  return (
    <>
      <AdminPageHeader
        title="Products"
        description="Everything in the catalogue, including drafts the store doesn't show."
        actions={
          <Link href="/admin/products/new" className={buttonVariants()}>
            <Plus aria-hidden />
            New product
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filter by status">
          <ul className="flex gap-1">
            {FILTERS.map((option) => (
              <li key={option.value}>
                <Link
                  href={href({ status: option.value })}
                  aria-current={filter === option.value ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "min-w-0 font-normal",
                    filter === option.value && "border-ink font-bold",
                  )}
                >
                  {option.label}
                  <span className="text-subtle">{counts[option.value]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <form
          action="/admin/products"
          role="search"
          className="relative w-full sm:w-72"
        >
          {filter !== "all" && (
            <input type="hidden" name="status" value={filter} />
          )}
          <label htmlFor="product-search" className="sr-only">
            Search products by name or code
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <input
            id="product-search"
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Name or code"
            maxLength={80}
            className={cn(controlClass, "h-9 pl-9")}
          />
        </form>
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-start gap-3 border p-5">
          <p className="text-muted">
            {all.length === 0
              ? "There are no products yet."
              : "No products match."}
          </p>
          {(query || filter !== "all") && (
            <Link href="/admin/products" className="text-sm link">
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border-y">
          <table className="w-full min-w-[44rem] text-left">
            <caption className="sr-only">
              Products, {products.length} shown
            </caption>
            <thead className="text-label text-subtle">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-4 font-normal">
                  Product
                </th>
                <th scope="col" className="py-2 pr-4 font-normal">
                  Category
                </th>
                <th scope="col" className="py-2 pr-4 font-normal">
                  Price
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">
                  Stock
                </th>
                <th scope="col" className="py-2 pr-4 font-normal">
                  Status
                </th>
                <th scope="col" className="py-2 font-normal">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((product) => {
                const stockState = getStockState(product);
                return (
                  <tr key={product.id} className="align-middle">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="relative aspect-product w-10 shrink-0 bg-surface">
                          <Image
                            src={product.imageUrl}
                            alt=""
                            fill
                            sizes="2.5rem"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-col">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="truncate font-bold hover:underline"
                          >
                            {product.name}
                          </Link>
                          <span className="text-xs text-subtle">
                            {product.code}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">{product.category.name}</td>
                    <td className="py-3 pr-4">
                      <Price
                        amount={product.priceCents}
                        compareAt={product.compareAtCents ?? undefined}
                        size="sm"
                      />
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums">
                      {product.stock}
                      {STOCK_LABEL[stockState] && (
                        <span className="block text-xs font-bold">
                          {STOCK_LABEL[stockState]}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <ProductStatusBadge status={product.status} />
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-sm link"
                      >
                        Edit
                        <span className="sr-only"> {product.name}</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
