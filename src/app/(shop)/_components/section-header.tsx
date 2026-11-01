import Link from "next/link";
import { ArrowRight } from "lucide-react";

type SectionHeaderProps = {
  id?: string;
  title: string;
  /** One supporting line under the title. */
  description?: string;
  href?: string;
  linkLabel?: string;
};

export function SectionHeader({
  id,
  title,
  description,
  href,
  linkLabel = "View all",
}: SectionHeaderProps) {
  return (
    <div className="mb-6 flex items-end justify-between gap-6 border-b pb-4 md:mb-8">
      <div className="flex flex-col gap-1.5">
        <h2 id={id} className="text-2xl tracking-tight md:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="max-w-lg text-sm text-muted">{description}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1.5 text-sm font-bold link"
        >
          {linkLabel}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
