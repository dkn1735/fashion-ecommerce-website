import { BestSellers } from "./_components/best-sellers";
import { CategoryRail } from "./_components/category-rail";
import { EditorialBanner } from "./_components/editorial-banner";
import { FeaturedCollections } from "./_components/featured-collections";
import { Hero } from "./_components/hero";
import { NewArrivals } from "./_components/new-arrivals";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryRail />
      <NewArrivals />
      <EditorialBanner />
      <FeaturedCollections />
      <BestSellers />
    </>
  );
}
