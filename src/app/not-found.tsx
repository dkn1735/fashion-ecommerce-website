import {
  NotFoundMessage,
  notFoundMetadata,
} from "@/components/layout/not-found-message";

export const metadata = notFoundMetadata;

/**
 * Unmatched URLs and `notFound()` outside `(shop)` (the admin area). These
 * render under the root layout alone, so this page owns the `<main>`.
 */
export default function NotFound() {
  return (
    <main className="container-prose flex flex-1 flex-col items-center justify-center gap-4 py-24 text-center">
      <NotFoundMessage className="contents" />
    </main>
  );
}
