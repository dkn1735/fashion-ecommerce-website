import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { getProductsBySlugs } from "@/lib/catalog";
import { editorial } from "@/lib/content";

export async function EditorialBanner() {
  const look = await getProductsBySlugs(editorial.look);

  return (
    <section aria-labelledby="editorial-heading" className="bg-surface-warm">
      {/* Full-bleed band; side by side from tablet up. */}
      <div className="grid sm:grid-cols-2">
        <div className="relative aspect-4/5 sm:aspect-auto sm:min-h-[36rem] md:min-h-[44rem]">
          <Image
            src={editorial.image.src}
            alt={editorial.image.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover object-[50%_35%]"
          />
        </div>

        <div className="flex flex-col justify-center gap-10 gutter-x py-12 sm:px-8 md:px-12 md:py-16 lg:px-20">
          <div className="flex flex-col items-start gap-4">
            <p className="text-label text-subtle">{editorial.eyebrow}</p>
            <h2
              id="editorial-heading"
              className="max-w-md text-3xl leading-[1.05] tracking-tight md:text-5xl"
            >
              {editorial.title}
            </h2>
            <p className="max-w-md text-base text-muted">
              {editorial.description}
            </p>
            <Link
              href={editorial.cta.href}
              className={buttonVariants({ size: "lg", className: "mt-2" })}
            >
              {editorial.cta.label}
            </Link>
          </div>

          <div className="max-w-md">
            <h3 className="mb-1 text-label text-subtle">Shop the look</h3>
            <ul className="divide-y divide-line-strong/60">
              {look.map((product) => (
                <li
                  key={product.id}
                  className="group relative flex items-center gap-4 py-3"
                >
                  <div className="relative aspect-product w-14 shrink-0 overflow-hidden rounded-xs bg-surface">
                    <Image
                      src={product.image.src}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${product.slug}`}
                      className="block truncate text-sm group-hover:underline after:absolute after:inset-0"
                    >
                      {product.name}
                    </Link>
                    <Price
                      amount={product.price}
                      compareAt={product.compareAt}
                      size="sm"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
