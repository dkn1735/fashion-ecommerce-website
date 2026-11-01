import type { Metadata } from "next";

import { getListing } from "@/lib/listing";

import { ProductListing } from "./_components/product-listing";

export async function generateMetadata(): Promise<Metadata> {
  const listing = (await getListing("all"))!;
  return { title: listing.title, description: listing.description };
}

export default async function AllProductsPage({
  searchParams,
}: PageProps<"/collections">) {
  const listing = (await getListing("all"))!;

  return (
    <ProductListing
      listing={listing}
      pathname="/collections"
      searchParams={await searchParams}
    />
  );
}
