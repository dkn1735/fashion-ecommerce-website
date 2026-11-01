import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { SectionHeader } from "@/components/layout/section-header";
import { ProductCard } from "@/components/product/product-card";
import { getBestSellers } from "@/lib/catalog";
import { getPopularSearches, parseQuery, searchProducts } from "@/lib/search";

import { ProductListing } from "../collections/_components/product-listing";
import { SearchForm } from "./_components/search-form";

export async function generateMetadata({
  searchParams,
}: PageProps<"/search">): Promise<Metadata> {
  const query = parseQuery(await searchParams);
  return {
    title: query ? `Results for “${query}”` : "Search",
    // Result pages are endless permutations; keep them out of search engines.
    robots: { index: false },
  };
}

export default async function SearchPage({
  searchParams,
}: PageProps<"/search">) {
  const params = await searchParams;
  const query = parseQuery(params);
  const results = query ? await searchProducts(query) : [];

  if (results.length > 0) {
    return (
      <ProductListing
        listing={{ slug: "search", title: "Search", products: results }}
        pathname="/search"
        searchParams={params}
        intro={
          // Wide screens: title left, search box right, on one line.
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-10">
            <h1 className="min-w-0 text-2xl tracking-tight break-words md:text-3xl">
              Results for “{query}”
            </h1>
            <SearchForm query={query} className="md:max-w-md lg:max-w-lg" />
          </div>
        }
      />
    );
  }

  const [suggestions, bestSellers] = await Promise.all([
    getPopularSearches(),
    getBestSellers(6),
  ]);

  return (
    <>
      <div className="container-wide">
        <Breadcrumb
          className="pt-4"
          items={[{ label: "Home", href: "/" }, { label: "Search" }]}
        />
      </div>

      {/* A centred search block, so wide screens don't leave an empty right side. */}
      <div className="container-wide flex flex-col items-center gap-6 pt-8 pb-14 text-center md:pt-12 md:pb-20">
        <div className="flex flex-col items-center gap-2" aria-live="polite">
          <h1 className="text-2xl tracking-tight break-words md:text-4xl">
            {query ? (
              <>No results for “{query}”</>
            ) : (
              "What are you looking for?"
            )}
          </h1>
          <p className="max-w-md text-muted">
            {query
              ? "Check the spelling, or try a broader word like a category or colour."
              : "Search by product name, category, colour or material."}
          </p>
        </div>

        <SearchForm
          query={query}
          autoFocus={!query}
          className="max-w-2xl text-left"
        />

        <div className="flex flex-col items-center gap-3">
          <h2 className="text-label text-subtle">Popular searches</h2>
          <ul className="flex flex-wrap justify-center gap-2">
            {suggestions.map((term) => (
              <li key={term}>
                <Link
                  href={`/search?q=${encodeURIComponent(term.toLowerCase())}`}
                  className="flex h-8 items-center border border-line-strong bg-background px-3 text-xs transition-colors hover:border-ink"
                >
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {bestSellers.length > 0 && (
        <section
          aria-labelledby="search-best-sellers"
          className="container-wide pb-16 md:pb-24"
        >
          <SectionHeader
            id="search-best-sellers"
            title="Popular right now"
            href="/collections/best-sellers"
          />
          {/* Keep rows full: 6 at 2/3/6 columns, 4 at 4, 5 at 5. */}
          <ul className="grid-products md:max-xl:[&>li:nth-child(n+5)]:hidden xl:max-2xl:[&>li:nth-child(n+6)]:hidden">
            {bestSellers.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
