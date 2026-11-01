import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getListing } from "@/lib/listing";

import { ProductListing } from "../_components/product-listing";

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const listing = await getListing((await params).slug);
  if (!listing) return {};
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
