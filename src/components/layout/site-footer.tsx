import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t bg-surface">
      <div className="container-wide py-8 text-xs text-muted">
        &copy; {new Date().getFullYear()} {siteConfig.name}
      </div>
    </footer>
  );
}
