import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { ProductCard } from "@/components/product/product-card";
import { buttonVariants } from "@/components/ui/button";
import {
  activeFilterCount,
  applyFilters,
  clearHref,
  getFacets,
  groupByArrivalWeek,
  parseFilters,
  sortOptions,
  toggleHref,
  toQueryString,
  type Listing,
} from "@/lib/listing";
import { cn } from "@/lib/utils";

import { CategoryNav } from "./category-nav";
import { FilterDrawer } from "./filter-drawer";
import { FilterGroups } from "./filter-groups";
import { SortSelect } from "./sort-select";

/**
 * Larger tiles than the homepage rails so the photography leads:
 * 2 → 3 → 4 → 5 columns (vs 6 on the homepage at the widest size).
 */
const LISTING_GRID =
  "grid grid-cols-2 gap-x-2 gap-y-8 sm:grid-cols-3 sm:gap-x-3 md:grid-cols-4 md:gap-x-4 md:gap-y-12 2xl:grid-cols-5";
const LISTING_SIZES =
  "(min-width: 1800px) 20vw, (min-width: 992px) 25vw, (min-width: 768px) 33vw, 50vw";

const linkProps = { scroll: false, replace: true, prefetch: false } as const;

type ProductListingProps = {
  listing: Listing;
  pathname: string;
  searchParams: Record<string, string | string[] | undefined>;
  /** Replaces the default title block (e.g. the search box on /search). */
  intro?: ReactNode;
};

export function ProductListing({
  listing,
  pathname,
  searchParams,
  intro,
}: ProductListingProps) {
  const filters = parseFilters(searchParams);
  const results = applyFilters(listing.products, filters);
  const facets = getFacets(listing.products, filters);
  const activeCount = activeFilterCount(filters);
  const resetHref = clearHref(pathname, filters);

  const sort = sortOptions.map((option) => ({
    ...option,
    href: pathname + toQueryString({ ...filters, sort: option.value }),
    active: option.value === filters.sort,
  }));

  const chips = facets.flatMap((facet) =>
    facet.options
      .filter((option) => option.active)
      .map((option) => ({
        key: `${facet.key}-${option.value}`,
        label: option.label,
        hex: option.hex,
        href: toggleHref(
          pathname,
          filters,
          facet.key,
          option.value,
          facet.multiple,
        ),
      })),
  );

  const countLabel = (count: number) =>
    `${count} ${count === 1 ? "item" : "items"}`;
  const itemCount = countLabel(results.length);
  const groups = listing.groupByArrival
    ? groupByArrivalWeek(results, filters.sort)
    : undefined;

  const grid = (products: typeof results, preloadFirstRow: boolean) => (
    <ul className={LISTING_GRID}>
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            sizes={LISTING_SIZES}
            preload={preloadFirstRow && index < 2}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="container-wide">
        <Breadcrumb
          className="pt-4"
          items={[{ label: "Home", href: "/" }, { label: listing.title }]}
        />
      </div>

      {intro ? (
        <div className="container-wide pt-3 pb-5 md:pt-4 md:pb-8">{intro}</div>
      ) : listing.image ? (
        // Edits get a campaign image; the products still start within the first screen.
        <div className="container-wide pt-4">
          <div className="relative flex h-[22rem] items-end overflow-hidden rounded-xs bg-surface sm:h-[24rem] md:h-[28rem]">
            <Image
              src={listing.image.src}
              alt={listing.image.alt}
              fill
              preload
              sizes="(min-width: 1888px) 1792px, 100vw"
              className="object-cover object-[50%_25%]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent" />
            <div className="relative flex flex-col gap-2 p-5 text-white md:p-8 lg:p-10">
              <h1 className="text-3xl leading-tight tracking-tight md:text-4xl">
                {listing.title}
              </h1>
              {listing.description && (
                <p className="max-w-md text-sm text-white/90 md:text-base">
                  {listing.description}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="container-wide flex flex-col gap-1.5 pt-3 pb-5 md:pt-4 md:pb-8">
          <h1 className="text-2xl tracking-tight md:text-3xl">
            {listing.title}
          </h1>
          {listing.description && (
            <p className="max-w-lg text-muted">{listing.description}</p>
          )}
        </div>
      )}

      {listing.categories && (
        <CategoryNav categories={listing.categories} active={listing.slug} />
      )}

      {/* Toolbar: one quiet row in normal flow above the grid. Deliberately
          not sticky: product cards sliding under it got cut mid-image. */}
      <div className={cn(listing.image && "mt-4 md:mt-6")}>
        <div className="container-wide">
          <div className="flex h-12 items-center justify-between gap-4 border-y">
            <FilterDrawer
              activeCount={activeCount}
              resultCount={results.length}
              clearAction={
                activeCount > 0 && (
                  <Link
                    href={resetHref}
                    {...linkProps}
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                      className: "min-w-0",
                    })}
                  >
                    Clear all
                  </Link>
                )
              }
            >
              <FilterGroups
                pathname={pathname}
                filters={filters}
                facets={facets}
                sort={sort}
              />
            </FilterDrawer>

            <div className="flex items-center gap-6">
              <p
                className="text-sm text-subtle tabular-nums"
                aria-live="polite"
              >
                {itemCount}
              </p>
              <div className="hidden sm:block">
                <SortSelect value={filters.sort} options={sort} />
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <ul
              className="flex flex-wrap items-center gap-2 py-3"
              aria-label="Active filters"
            >
              {chips.map((chip) => (
                <li key={chip.key}>
                  <Link
                    href={chip.href}
                    {...linkProps}
                    className="flex h-8 items-center gap-2 border border-line-strong bg-background px-3 text-xs transition-colors hover:border-ink"
                  >
                    {chip.hex && (
                      <span
                        className="size-3 rounded-full ring-1 ring-line-strong"
                        style={{ backgroundColor: chip.hex }}
                        aria-hidden
                      />
                    )}
                    {chip.label}
                    <X className="size-3.5" strokeWidth={2} aria-hidden />
                    <span className="sr-only">Remove filter</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={resetHref}
                  {...linkProps}
                  className="ml-1 text-xs font-bold underline underline-offset-3"
                >
                  Clear all
                </Link>
              </li>
            </ul>
          )}
        </div>
      </div>

      <section
        aria-label="Products"
        className="container-wide pt-5 pb-16 md:pt-8 md:pb-24"
      >
        {results.length > 0 ? (
          <>
            {groups ? (
              <div className="flex flex-col gap-12 md:gap-16">
                {groups.map((group, index) => (
                  <section
                    key={group.key}
                    aria-labelledby={`arrivals-${group.key}`}
                  >
                    <div className="mb-4 flex items-baseline justify-between gap-4 border-b pb-3 md:mb-6">
                      <h2
                        id={`arrivals-${group.key}`}
                        className="text-lg tracking-tight md:text-xl"
                      >
                        {group.label}
                      </h2>
                      <p className="text-xs text-subtle tabular-nums">
                        {countLabel(group.products.length)}
                      </p>
                    </div>
                    {grid(group.products, !listing.image && index === 0)}
                  </section>
                ))}
              </div>
            ) : (
              grid(results, !listing.image)
            )}
            <p className="mt-14 text-center text-xs text-subtle md:mt-20">
              You&apos;ve seen all {itemCount}
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 py-20 text-center md:py-28">
            <h2 className="text-xl">No matches</h2>
            <p className="max-w-xs text-muted">
              Nothing fits all of those filters. Try removing one or two.
            </p>
            <Link
              href={resetHref}
              {...linkProps}
              className={buttonVariants({
                variant: "secondary",
                className: "mt-3",
              })}
            >
              Clear all filters
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
