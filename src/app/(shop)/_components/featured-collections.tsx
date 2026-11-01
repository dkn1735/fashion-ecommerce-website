import Image from "next/image";
import Link from "next/link";

import { collections } from "@/lib/content";
import { cn } from "@/lib/utils";

import { SectionHeader } from "@/components/layout/section-header";

export function FeaturedCollections() {
  return (
    <section
      aria-labelledby="collections-heading"
      className="container-wide py-12 md:py-20"
    >
      <SectionHeader
        id="collections-heading"
        title="Shop the edits"
        description="Three ways to wear the season, styled by our team."
        href="/collections"
        linkLabel="All edits"
      />
      {/* Phones: swipeable cards. Tablet up: one lead tile and two supporting tiles. */}
      <ul className="-mx-3 scrollbar-none flex snap-x snap-mandatory scroll-px-3 gap-2 overflow-x-auto px-3 sm:mx-0 sm:grid sm:grid-cols-12 sm:gap-3 sm:overflow-visible sm:px-0 md:gap-4">
        {collections.map((collection, index) => {
          const lead = index === 0;
          return (
            <li
              key={collection.slug}
              className={cn(
                "w-[82%] shrink-0 snap-start sm:w-auto",
                lead
                  ? "sm:col-span-12 md:col-span-6"
                  : "sm:col-span-6 md:col-span-3",
              )}
            >
              <Link
                href={`/collections/${collection.slug}`}
                className="group relative block aspect-4/5 overflow-hidden rounded-xs bg-surface sm:aspect-auto sm:h-[26rem] md:h-[32rem] lg:h-[38rem]"
              >
                <Image
                  src={collection.image.src}
                  alt={collection.image.alt}
                  fill
                  sizes={
                    lead
                      ? "(min-width: 992px) 50vw, (min-width: 768px) 100vw, 82vw"
                      : "(min-width: 992px) 25vw, (min-width: 768px) 50vw, 82vw"
                  }
                  className="object-cover object-[50%_20%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/5 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-1.5 p-5 text-white md:p-6 lg:p-8">
                  <h3
                    className={cn(
                      "leading-tight tracking-tight",
                      lead ? "text-2xl md:text-4xl" : "text-2xl",
                    )}
                  >
                    {collection.title}
                  </h3>
                  <p className="max-w-xs text-sm text-white/90">
                    {collection.description}
                  </p>
                  <span className="mt-3 border-b border-white pb-0.5 text-sm font-bold">
                    Shop the edit
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
