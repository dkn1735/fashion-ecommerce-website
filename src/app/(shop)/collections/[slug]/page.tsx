import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { notFoundMetadata } from "@/components/layout/not-found-message";
import { getListing } from "@/lib/listing";

import { ProductListing } from "../_components/product-listing";

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  // Mirrors the page, which 404s on "all" (it lives at /collections).
  const listing = slug === "all" ? undefined : await getListing(slug);
  if (!listing) return notFoundMetadata;
  return { title: listing.title, description: listing.description };
}

export default async function CollectionPage({
  params,
  searchParams,
}: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  // "all" lives at /collections, not /collections/all.
  const listing = slug === "all" ? undefined : await getListing(slug);
  if (!listing) notFound();

  return (
    <ProductListing
      listing={listing}
      pathname={`/collections/${slug}`}
      searchParams={await searchParams}
    />
  );
}
