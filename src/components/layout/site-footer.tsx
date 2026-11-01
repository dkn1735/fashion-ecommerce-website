import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-foreground/10 border-t">
      <div className="text-foreground/60 mx-auto max-w-6xl px-4 py-8 text-sm">
        &copy; {new Date().getFullYear()} {siteConfig.name}
      </div>
    </footer>
  );
}
