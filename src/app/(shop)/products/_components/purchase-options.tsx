"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Swatch } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type PurchaseOptionsProps = {
  colors: Swatch[];
  sizes: string[];
  soldOutSizes?: string[];
  soldOut: boolean;
};

/**
 * Colour and size pickers (native radio groups) plus the add-to-bag action.
 * The bag itself isn't built yet, so adding only confirms the selection.
 */
export function PurchaseOptions({
  colors,
  sizes,
  soldOutSizes = [],
  soldOut,
}: PurchaseOptionsProps) {
  const oneSize = sizes.length === 1;
  const [color, setColor] = useState(colors[0]?.name);
  const [size, setSize] = useState<string | undefined>(
    oneSize ? sizes[0] : undefined,
  );
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);

  // Let the confirmation fade back to the normal button.
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2500);
    return () => clearTimeout(timer);
  }, [added]);

  function addToBag() {
    if (!size) {
      setError(true);
      return;
    }
    setAdded(true);
  }

  return (
    <div className="flex flex-col gap-6">
      {colors.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm">
            <span className="font-bold">Colour:</span> {color}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((swatch) => (
              <label
                key={swatch.name}
                title={swatch.name}
                className="relative cursor-pointer"
              >
                <input
                  type="radio"
                  name="color"
                  value={swatch.name}
                  checked={color === swatch.name}
                  onChange={() => setColor(swatch.name)}
                  className="peer sr-only"
                />
                <span
                  className="block size-8 rounded-full ring-1 ring-line-strong ring-offset-2 transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink hover:ring-ink"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span className="sr-only">{swatch.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-3 text-sm">
          <span className="font-bold">Size:</span>{" "}
          {size ??
            (oneSize ? sizes[0] : soldOut ? "Unavailable" : "Select a size")}
        </legend>
        {!oneSize && (
          <div className="grid grid-cols-5 gap-2">
            {sizes.map((value) => {
              const unavailable = soldOut || soldOutSizes.includes(value);
              return (
                <label
                  key={value}
                  className={cn(!unavailable && "cursor-pointer")}
                >
                  <input
                    type="radio"
                    name="size"
                    value={value}
                    disabled={unavailable}
                    checked={size === value}
                    onChange={() => {
                      setSize(value);
                      setError(false);
                    }}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "flex h-11 items-center justify-center border text-sm transition-colors",
                      "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                      unavailable
                        ? "border-line text-disabled line-through"
                        : "border-line-strong peer-checked:border-ink peer-checked:bg-ink peer-checked:font-bold peer-checked:text-white hover:border-ink",
                      error && !unavailable && "border-ink",
                    )}
                  >
                    {value}
                  </span>
                  {unavailable && <span className="sr-only"> (sold out)</span>}
                </label>
              );
            })}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs font-bold">
            Please select a size.
          </p>
        )}
      </fieldset>

      <div>
        <Button
          size="xl"
          fullWidth
          disabled={soldOut}
          onClick={addToBag}
          className="text-base"
        >
          {soldOut ? (
            "Sold out"
          ) : added ? (
            <>
              <Check aria-hidden /> Added to bag
            </>
          ) : (
            "Add to bag"
          )}
        </Button>
        <p aria-live="polite" className="sr-only">
          {added ? `Added to bag: ${color}, size ${size}` : ""}
        </p>
      </div>
    </div>
  );
}
