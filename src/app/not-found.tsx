import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container-prose flex flex-1 flex-col items-center justify-center gap-4 py-24 text-center">
      <h1 className="text-2xl">Page not found</h1>
      <Link href="/" className={buttonVariants({ variant: "secondary" })}>
        Back to home
      </Link>
    </main>
  );
}
