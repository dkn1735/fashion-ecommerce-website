import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RotateCcw, Truck } from "lucide-react";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { notFoundMetadata } from "@/components/layout/not-found-message";
import { SectionHeader } from "@/components/layout/section-header";
import { ProductCard } from "@/components/product/product-card";
import { StockStatus } from "@/components/product/stock-status";
import { Badge } from "@/components/ui/badge";
import { Disclosure } from "@/components/ui/disclosure";
import { Price } from "@/components/ui/price";
import { siteConfig } from "@/config/site";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { categoryHref, getRelatedProducts } from "@/lib/listing";
import type { Product } from "@/lib/types";

import { PurchaseOptions } from "../_components/purchase-options";

/** Refresh prices and stock at most once a minute. */
export const revalidate = 60;

/**
 * Every product in the database is prerendered at build time. Products added
 * later render on first request; unknown slugs 404.
 */
export async function generateStaticParams() {
  return (await getProducts()).map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return notFoundMetadata;
  return { title: product.name, description: product.description };
}

/** Fit and care notes by product type. */
function careNotes(product: Product): string[] {
  switch (product.category.slug) {
    case "bags":
    case "accessories":
    case "jewellery":
      return [
        "Wipe clean with a soft, dry cloth",
        "Store in the dust bag provided",
      ];
    case "outerwear":
      if (product.material.includes("leather")) {
        return ["Specialist leather clean only", "Store on a padded hanger"];
      }
      return ["Machine wash cold, inside out", "Do not tumble dry"];
    case "tailoring":
      return ["Dry clean only", "Steam to refresh between wears"];
    default:
      return ["Machine wash at 30°C", "Reshape and dry flat"];
  }
}

export default async function ProductPage({
  params,
}: PageProps<"/products/[slug]">) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product);
  const soldOut = product.stock <= 0;
  const categoryLink = categoryHref(product);

  return (
    <>
      <div className="container-page">
        <Breadcrumb
          className="pt-4"
          items={[
            { label: "Home", href: "/" },
            { label: product.category.name, href: categoryLink },
            { label: product.name },
          ]}
        />
      </div>

      <div className="container-page grid gap-6 pt-4 pb-12 sm:grid-cols-12 sm:gap-8 md:gap-12 md:pb-20 lg:gap-16">
        {/* Imagery leads: edge to edge on phones, 7 of 12 columns on desktop.
            The page is capped at container-page so the photo stays in view. */}
        <div className="-mx-3 sm:col-span-6 sm:mx-0 md:col-span-7">
          <div className="relative aspect-product overflow-hidden bg-surface sm:rounded-xs">
            <Image
              src={product.image.src}
              alt={product.image.alt}
              fill
              preload
              sizes="(min-width: 1216px) 680px, (min-width: 992px) 56vw, (min-width: 768px) 48vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col sm:col-span-6 md:col-span-5 lg:max-w-md">
          <div className="flex items-center gap-2">
            <Link href={categoryLink} className="text-xs link text-muted">
              {product.category.name}
            </Link>
            {product.badge && !soldOut && (
              <Badge tone={product.badge === "New" ? "ink" : "neutral"}>
                {product.badge}
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl leading-tight tracking-tight md:text-3xl">
            {product.name}
          </h1>
          <Price
            amount={product.price}
            compareAt={product.compareAt}
            size="lg"
            className="mt-3"
          />
          <StockStatus product={product} className="mt-3" />

          <div className="mt-8">
            <PurchaseOptions
              key={product.id}
              code={product.code}
              colors={product.colors}
              sizes={product.sizes}
              soldOutSizes={product.soldOutSizes}
              lowStockSizes={product.lowStockSizes}
              soldOut={soldOut}
            />
          </div>

          <ul className="mt-6 flex flex-col gap-2 text-xs text-muted">
            <li className="flex items-center gap-2">
              <Truck className="size-4" strokeWidth={1.75} aria-hidden />
              {siteConfig.service.shipping}
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden />
              {siteConfig.service.returns}
            </li>
          </ul>

          <p className="mt-8 text-sm leading-relaxed">{product.description}</p>

          <div className="mt-6 border-t">
            <Disclosure label="Details & care">
              <dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted">Material</dt>
                <dd>{product.material}</dd>
                <dt className="text-muted">Care</dt>
                <dd>
                  <ul>
                    {careNotes(product).map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </dd>
                <dt className="text-muted">Product code</dt>
                <dd className="tabular-nums">{product.code}</dd>
              </dl>
            </Disclosure>
            <Disclosure label="Delivery & returns">
              <div className="flex flex-col gap-2 text-sm text-muted">
                <p>
                  Standard delivery in 3–5 working days, free on orders over
                  $50. Express next-day delivery is available at checkout.
                </p>
                <p>
                  Return unworn items within 30 days for a full refund. Returns
                  are free.
                </p>
              </div>
            </Disclosure>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="container-page border-t py-12 md:py-20"
        >
          <SectionHeader
            id="related-heading"
            title="You may also like"
            href={categoryLink}
            linkLabel={`More ${product.category.name.toLowerCase()}`}
          />
          <ul className="grid grid-cols-2 gap-x-2 gap-y-8 sm:gap-x-3 md:grid-cols-4 md:gap-x-4">
            {related.map((item) => (
              <li key={item.id}>
                <ProductCard
                  product={item}
                  sizes="(min-width: 1216px) 290px, (min-width: 992px) 25vw, 50vw"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
