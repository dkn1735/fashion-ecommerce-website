"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

type SortSelectProps = {
  value: string;
  /** Option value → label and the listing URL with that sort applied. */
  options: { value: string; label: string; href: string }[];
};

/** Native select, styled as quiet text, that navigates on change. */
export function SortSelect({ value, options }: SortSelectProps) {
  const router = useRouter();

  return (
    <label className="relative flex items-center gap-1 text-sm">
      <span className="text-muted">Sort by</span>
      <select
        value={value}
        onChange={(event) => {
          const option = options.find(
            (item) => item.value === event.target.value,
          );
          if (option) router.replace(option.href, { scroll: false });
        }}
        className="h-10 cursor-pointer appearance-none bg-transparent pr-6 font-bold focus-visible:outline-offset-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-0 size-4"
        strokeWidth={1.75}
        aria-hidden
      />
    </label>
  );
}
