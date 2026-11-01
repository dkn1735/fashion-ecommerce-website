import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { hero } from "@/lib/content";

export function Hero() {
  const [primary, secondary] = hero.images;

  return (
    // Asymmetric split: the lead image carries the copy, the second is a supporting frame.
    <section className="relative isolate grid h-[min(80svh,50rem)] min-h-[34rem] grid-cols-1 gap-px overflow-hidden bg-ink sm:grid-cols-[3fr_2fr]">
      <div className="relative">
        <Image
          src={primary.src}
          alt={primary.alt}
          fill
          preload
          sizes="(min-width: 768px) 60vw, 100vw"
          className="object-cover object-[50%_25%]"
        />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-black/15 to-transparent sm:bg-linear-to-tr sm:from-black/60 sm:via-black/10" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-4 p-5 text-white sm:p-8 lg:p-12">
          <p className="text-label">{hero.eyebrow}</p>
          <h1 className="max-w-[12ch] text-4xl leading-[0.95] tracking-tight sm:text-5xl lg:text-6xl">
            {hero.title}
          </h1>
          <p className="max-w-sm text-sm text-white/90 md:text-base">
            {hero.description}
          </p>
          <div className="mt-2 grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Link
              href="/collections/women"
              className={buttonVariants({
                variant: "secondary",
                size: "lg",
                className: "min-w-0 border-white sm:min-w-36",
              })}
            >
              Shop women
            </Link>
            <Link
              href="/collections/men"
              className={buttonVariants({
                size: "lg",
                className:
                  "min-w-0 border-white bg-transparent hover:border-white hover:bg-white hover:text-ink sm:min-w-36",
              })}
            >
              Shop men
            </Link>
          </div>
        </div>
      </div>

      <div className="relative hidden sm:block">
        <Image
          src={secondary.src}
          alt={secondary.alt}
          fill
          sizes="40vw"
          className="object-cover object-[60%_25%]"
        />
      </div>
    </section>
  );
}
