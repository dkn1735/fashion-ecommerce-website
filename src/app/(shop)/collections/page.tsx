import type { Metadata } from "next";

import { getListing } from "@/lib/listing";

import { ProductListing } from "./_components/product-listing";

const listing = getListing("all")!;

export const metadata: Metadata = {
  title: listing.title,
  description: listing.description,
};

export default async function AllProductsPage({
  searchParams,
}: PageProps<"/collections">) {
  return (
    <ProductListing
      listing={listing}
      pathname="/collections"
      searchParams={await searchParams}
    />
  );
}
