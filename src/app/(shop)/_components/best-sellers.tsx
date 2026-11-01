import { ProductCard } from "@/components/product/product-card";
import { getBestSellers } from "@/lib/catalog";

import { SectionHeader } from "@/components/layout/section-header";

export async function BestSellers() {
  const bestSellers = await getBestSellers(8);

  return (
    <section
      aria-labelledby="best-sellers-heading"
      className="container-wide py-12 md:py-20"
    >
      <SectionHeader
        id="best-sellers-heading"
        title="Best sellers"
        description="The pieces customers come back for, ranked."
        href="/collections/best-sellers"
      />
      {/* Phones/tablets: swipeable ranked rail (touch scrolls naturally).
          Desktop: the top four as larger cards, since a mouse can't easily
          scroll a horizontal rail. */}
      <ol className="-mx-3 scrollbar-none flex snap-x snap-mandatory scroll-px-3 gap-2 overflow-x-auto px-3 sm:-mx-6 sm:scroll-px-6 sm:gap-3 sm:px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
        {bestSellers.map((product, index) => (
          <li
            key={product.id}
            className="w-[44%] shrink-0 snap-start sm:w-[30%] md:w-auto md:[&:nth-child(n+5)]:hidden"
          >
            <ProductCard
              product={product}
              rank={index + 1}
              sizes="(min-width: 992px) 25vw, (min-width: 768px) 30vw, 44vw"
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
