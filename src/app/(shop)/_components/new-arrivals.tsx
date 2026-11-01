import Link from "next/link";

import { ProductCard } from "@/components/product/product-card";
import { buttonVariants } from "@/components/ui/button";
import { getNewArrivals } from "@/lib/catalog";

import { SectionHeader } from "@/components/layout/section-header";

export async function NewArrivals() {
  const newArrivals = await getNewArrivals();

  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="container-wide py-12 md:py-20"
    >
      <SectionHeader
        id="new-arrivals-heading"
        title="New arrivals"
        description="Fresh drops across knitwear, outerwear and accessories."
        href="/collections/new"
      />
      {/* Keep rows full: 6 on phones (3 rows), 12 at 3/4/6 columns, 10 at 5. */}
      <ul className="grid-products xl:max-2xl:[&>li:nth-child(n+11)]:hidden max-sm:[&>li:nth-child(n+7)]:hidden">
        {newArrivals.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      <div className="mt-10 flex justify-center md:mt-14">
        <Link
          href="/collections/new"
          className={buttonVariants({
            variant: "secondary",
            size: "lg",
            className: "w-full sm:w-auto",
          })}
        >
          Shop all new arrivals
        </Link>
      </div>
    </section>
  );
}
