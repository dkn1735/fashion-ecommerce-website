import Form from "next/form";
import Link from "next/link";
import { Search, X } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { MAX_QUERY_LENGTH } from "@/lib/search";
import { cn } from "@/lib/utils";

type SearchFormProps = {
  query: string;
  /** Focus the field on arrival (empty search page only). */
  autoFocus?: boolean;
  className?: string;
};

/** GET form to /search?q=…: works without JavaScript, navigates client-side with it. */
export function SearchForm({
  query,
  autoFocus = false,
  className,
}: SearchFormProps) {
  return (
    <Form
      action="/search"
      role="search"
      className={cn("flex w-full", className)}
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-subtle"
          strokeWidth={1.75}
          aria-hidden
        />
        <label htmlFor="search-query" className="sr-only">
          Search products
        </label>
        <input
          // Remount on a new query so the field shows what was searched.
          key={query}
          id="search-query"
          type="search"
          name="q"
          defaultValue={query}
          autoFocus={autoFocus}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search products, colours, materials…"
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 w-full rounded-none border border-line-strong bg-white pr-11 pl-11 text-base transition-colors placeholder:text-subtle hover:border-ink focus-visible:border-ink [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query && (
          <Link
            href="/search"
            className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center text-muted transition-colors hover:text-ink"
          >
            <X className="size-4" strokeWidth={2} aria-hidden />
            <span className="sr-only">Clear search</span>
          </Link>
        )}
      </div>
      <button
        type="submit"
        className={buttonVariants({
          size: "lg",
          className: "h-12 min-w-0 px-5 sm:min-w-28",
        })}
      >
        Search
      </button>
    </Form>
  );
}
