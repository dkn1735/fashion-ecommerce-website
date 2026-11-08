import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getAdminStock } from "@/lib/admin/stock";
import { requireAdmin } from "@/lib/session";
import { getStockState } from "@/lib/types";
import { cn } from "@/lib/utils";

import { AdminPageHeader } from "../_components/admin-page-header";
import { adminMetadata } from "../_components/admin-metadata";
import { controlClass } from "../_components/form-field";
import { ProductStatusBadge } from "../products/_components/product-status-badge";
import { updateProductStock } from "./actions";
import { StockForm } from "./_components/stock-form";

export const generateMetadata = adminMetadata("Stock");

const VIEWS = [
  { value: "all", label: "All" },
  { value: "low", label: "Low" },
  { value: "sold-out", label: "Sold out" },
] as const;

type View = (typeof VIEWS)[number]["value"];

const first = (value: string | string[] | undefined) => [value].flat()[0] ?? "";

/** Per size, so a product with one sold-out size shows under "Sold out". */
const sizeState = (quantity: number) => getStockState({ stock: quantity });

export default async function AdminStockPage({
  searchParams,
}: PageProps<"/admin/stock">) {
  await requireAdmin();

  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 80);
  const requested = first(params.view);
  const view: View = VIEWS.some((v) => v.value === requested)
    ? (requested as View)
    : "all";

  const all = await getAdminStock();
  const matches = {
    all: () => true,
    low: (product: (typeof all)[number]) =>
      product.stock.some((row) => sizeState(row.quantity) === "low-stock"),
    "sold-out": (product: (typeof all)[number]) =>
      product.stock.some((row) => sizeState(row.quantity) === "sold-out"),
  } satisfies Record<View, (product: (typeof all)[number]) => boolean>;

  const needle = query.toLowerCase();
  const searched = all.filter(
    (product) =>
      !needle ||
      product.name.toLowerCase().includes(needle) ||
      product.code.toLowerCase().includes(needle),
  );
  const counts = Object.fromEntries(
    VIEWS.map((v) => [v.value, searched.filter(matches[v.value]).length]),
  ) as Record<View, number>;
  const products = searched.filter(matches[view]);

  const href = (next: { view?: View; q?: string }) => {
    const search = new URLSearchParams();
    const v = next.view ?? view;
    const q = next.q ?? query;
    if (v !== "all") search.set("view", v);
    if (q) search.set("q", q);
    const string = search.toString();
    return string ? `/admin/stock?${string}` : "/admin/stock";
  };

  return (
    <>
      <AdminPageHeader
        title="Stock"
        description="Units available to sell, per product and size. Units in unpaid checkouts are already taken off and come back if the checkout isn't paid, so count them out: 10 on the shelf with 2 in checkout means 8."
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filter by stock">
          <ul className="flex gap-1">
            {VIEWS.map((option) => (
              <li key={option.value}>
                <Link
                  href={href({ view: option.value })}
                  aria-current={view === option.value ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "min-w-0 font-normal",
                    view === option.value && "border-ink font-bold",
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
          action="/admin/stock"
          role="search"
          className="relative w-full sm:w-72"
        >
          {view !== "all" && <input type="hidden" name="view" value={view} />}
          <label htmlFor="stock-search" className="sr-only">
            Search products by name or code
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <input
            id="stock-search"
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
          {(query || view !== "all") && (
            <Link href="/admin/stock" className="text-sm link">
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <ul className="flex flex-col divide-y border-y">
          {products.map((product) => {
            const headingId = `stock-product-${product.id}`;
            return (
              <li key={product.id}>
                <section
                  aria-labelledby={headingId}
                  className="grid gap-4 py-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative aspect-product w-12 shrink-0 bg-surface">
                      <Image
                        src={product.imageUrl}
                        alt=""
                        fill
                        sizes="3rem"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex min-w-0 flex-col items-start gap-1">
                      <h2 id={headingId} className="font-bold">
                        {product.name}
                      </h2>
                      <span className="text-xs text-subtle">
                        {product.code}
                      </span>
                      {product.status === "draft" && (
                        <ProductStatusBadge status={product.status} />
                      )}
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-xs link"
                      >
                        Edit product
                        <span className="sr-only"> {product.name}</span>
                      </Link>
                    </div>
                  </div>

                  <StockForm
                    productId={product.id}
                    productName={product.name}
                    rows={product.stock}
                    action={updateProductStock.bind(null, product.id)}
                  />
                </section>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
