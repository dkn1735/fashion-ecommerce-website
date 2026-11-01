import type { ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";

import type { Facet, FacetOption, Filters } from "@/lib/listing";
import { toggleHref } from "@/lib/listing";
import { cn } from "@/lib/utils";

type FilterGroupsProps = {
  pathname: string;
  filters: Filters;
  facets: Facet[];
  /** Sort links, shown in the panel on phones only. */
  sort: { value: string; label: string; href: string; active: boolean }[];
};

/** Filter links share these props: no scroll jump, no history spam, no prefetch storm. */
const linkProps = { scroll: false, replace: true, prefetch: false } as const;

function Group({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details
      open
      className={cn("group/details border-b py-1 last:border-b-0", className)}
    >
      <summary className="flex h-12 cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown
          className="size-4 transition-transform group-open/details:rotate-180"
          strokeWidth={1.75}
          aria-hidden
        />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/** A selectable option: a link while it can change the results, inert text when it can't. */
function OptionLink({
  href,
  option,
  className,
  children,
}: {
  href: string;
  option: FacetOption;
  className: string;
  children: ReactNode;
}) {
  const disabled = option.count === 0 && !option.active;
  const content = (
    <>
      {children}
      {option.active && <span className="sr-only">, selected</span>}
    </>
  );
  if (disabled) {
    return (
      <span
        aria-disabled
        className={cn(className, "cursor-default text-disabled")}
      >
        {content}
      </span>
    );
  }
  return (
    <Link href={href} {...linkProps} className={className}>
      {content}
    </Link>
  );
}

export function FilterGroups({
  pathname,
  filters,
  facets,
  sort,
}: FilterGroupsProps) {
  return (
    <>
      <Group label="Sort by" className="sm:hidden">
        <ul>
          {sort.map((option) => (
            <li key={option.value}>
              <Link
                href={option.href}
                {...linkProps}
                aria-current={option.active ? "true" : undefined}
                className="flex h-10 items-center justify-between hover:underline"
              >
                <span className={cn(option.active && "font-bold")}>
                  {option.label}
                </span>
                {option.active && <Check className="size-4" aria-hidden />}
              </Link>
            </li>
          ))}
        </ul>
      </Group>

      {facets.map((facet) => {
        const href = (option: FacetOption) =>
          toggleHref(
            pathname,
            filters,
            facet.key,
            option.value,
            facet.multiple,
          );

        if (facet.key === "size") {
          return (
            <Group key={facet.key} label={facet.label}>
              <ul className="grid grid-cols-4 gap-2">
                {facet.options.map((option) => (
                  <li key={option.value}>
                    <OptionLink
                      href={href(option)}
                      option={option}
                      className={cn(
                        "flex h-10 items-center justify-center border px-1 text-center text-xs leading-tight",
                        option.active
                          ? "border-ink bg-ink font-bold text-white"
                          : "border-line-strong hover:border-ink",
                        option.count === 0 &&
                          !option.active &&
                          "border-line hover:border-line",
                      )}
                    >
                      {option.label}
                    </OptionLink>
                  </li>
                ))}
              </ul>
            </Group>
          );
        }

        return (
          <Group key={facet.key} label={facet.label}>
            <ul
              className={cn(
                facet.key === "color" && "grid grid-cols-2 gap-x-4",
              )}
            >
              {facet.options.map((option) => (
                <li key={option.value}>
                  <OptionLink
                    href={href(option)}
                    option={option}
                    className="group/option flex h-10 items-center gap-3"
                  >
                    {facet.key === "color" ? (
                      <span
                        className={cn(
                          "size-5 shrink-0 rounded-full ring-1 ring-line-strong ring-offset-2",
                          option.active && "ring-2 ring-ink",
                        )}
                        style={{ backgroundColor: option.hex }}
                        aria-hidden
                      />
                    ) : (
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center border border-line-strong",
                          facet.multiple ? "rounded-none" : "rounded-full",
                          option.active && "border-ink bg-ink text-white",
                        )}
                        aria-hidden
                      >
                        {option.active && (
                          <Check className="size-3" strokeWidth={3} />
                        )}
                      </span>
                    )}
                    <span
                      className={cn(
                        "flex-1 truncate group-hover/option:underline",
                        option.active && "font-bold",
                      )}
                    >
                      {option.label}
                    </span>
                    <span className="text-xs text-subtle tabular-nums">
                      <span className="sr-only">(</span>
                      {option.count}
                      <span className="sr-only"> items)</span>
                    </span>
                  </OptionLink>
                </li>
              ))}
            </ul>
          </Group>
        );
      })}
    </>
  );
}
