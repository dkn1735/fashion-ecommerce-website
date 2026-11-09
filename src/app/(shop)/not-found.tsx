import { NotFoundMessage } from "@/components/layout/not-found-message";

/**
 * `notFound()` inside the storefront. This renders inside the shop layout's
 * `<main>`, so it must not add another one. Its title comes from the page that
 * called `notFound()` (see `notFoundMetadata`).
 */
export default function ShopNotFound() {
  return (
    <NotFoundMessage className="container-prose flex flex-col items-center justify-center gap-4 py-24 text-center" />
  );
}
