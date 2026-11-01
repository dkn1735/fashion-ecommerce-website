import Image from "next/image";
import Link from "next/link";

import { categoryTiles } from "@/lib/content";

export function CategoryRail() {
  return (
    <section
      aria-labelledby="categories-heading"
      className="container-wide border-b py-6 md:py-10"
    >
      <h2 id="categories-heading" className="sr-only">
        Shop by category
      </h2>
      {/* Swipeable rail on small screens; a capped, centred row on desktop so
          the circles don't balloon on wide screens. */}
      <ul className="-mx-3 scrollbar-none flex snap-x scroll-px-3 gap-4 overflow-x-auto px-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-auto md:grid md:max-w-5xl md:grid-cols-8 md:gap-6 md:px-0">
        {categoryTiles.map((category) => (
          <li
            key={category.slug}
            className="w-20 shrink-0 snap-start sm:w-24 md:w-auto"
          >
            <Link
              href={`/collections/${category.slug}`}
              className="group flex flex-col items-center gap-2"
            >
              <span className="relative aspect-square w-full overflow-hidden rounded-full bg-surface ring-1 ring-line transition group-hover:ring-ink">
                <Image
                  src={category.image.src}
                  alt=""
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </span>
              <span className="text-center text-xs group-hover:underline">
                {category.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
