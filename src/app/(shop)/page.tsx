import { siteConfig } from "@/config/site";

export default function HomePage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-24">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        {siteConfig.name}
      </h1>
      <p className="text-foreground/70 max-w-xl text-lg">
        {siteConfig.description}
      </p>
    </section>
  );
}
