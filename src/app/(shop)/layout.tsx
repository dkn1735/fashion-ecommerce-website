import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { siteConfig } from "@/config/site";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <p className="bg-ink px-3 py-2 text-center text-xs text-white">
        {siteConfig.announcement}
      </p>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
