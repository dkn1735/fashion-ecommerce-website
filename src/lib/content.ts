/**
 * Merchandising copy that isn't product data: hero, editorial, collections,
 * the homepage category rail and the colour filter groups.
 * Photos: Unsplash (https://unsplash.com/license).
 */

import type { ImageAsset, Product } from "@/lib/types";

export type Collection = {
  slug: string;
  title: string;
  description: string;
  image: ImageAsset;
};

/** A homepage rail tile. Links to a collection, so not every tile is a product category. */
export type CategoryTile = { slug: string; label: string; image: ImageAsset };

/** Unsplash CDN URL capped at a sensible source width; next/image resizes from there. */
export function unsplash(id: string, width = 1600) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
}

const img = (id: string, alt: string, width?: number): ImageAsset => ({
  src: unsplash(id, width),
  alt,
});

export const hero = {
  eyebrow: "Autumn / Winter 2026",
  title: "Soft layers, sharp lines",
  description:
    "Relaxed knits, structured outerwear and the pieces in between. The new season, edited.",
  images: [
    img(
      "1581044777550-4cfa60707c03",
      "Woman in a pink ruffled dress standing in a golden field",
      2000,
    ),
    img(
      "1475180098004-ca77a66827be",
      "Woman in a patterned knit sweater and suede boots on a rocky shore",
      2000,
    ),
  ],
};

export const categoryTiles: CategoryTile[] = [
  {
    slug: "dresses",
    label: "Dresses",
    image: img("1572804013309-59a88b7e92f1", "Red floral dress", 400),
  },
  {
    slug: "tops",
    label: "Tops & Tees",
    image: img("1521572163474-6864f9cf17ab", "Plain white t-shirt", 400),
  },
  {
    slug: "outerwear",
    label: "Outerwear",
    image: img(
      "1591047139829-d91aecb6caea",
      "Tan bomber jacket on a hanger",
      400,
    ),
  },
  {
    slug: "denim",
    label: "Denim",
    image: img("1541099649105-f69ad21f3246", "Ripped straight-leg jeans", 400),
  },
  {
    slug: "knitwear",
    label: "Knitwear",
    image: img(
      "1620799140408-edc6dcb6d633",
      "White crew-neck sweatshirt laid flat",
      400,
    ),
  },
  {
    slug: "menswear",
    label: "Menswear",
    image: img(
      "1617137968427-85924c800a22",
      "Man in a navy tailored suit",
      400,
    ),
  },
  {
    slug: "bags",
    label: "Bags",
    image: img("1584917865442-de89df76afd3", "Red patent top-handle bag", 400),
  },
  {
    slug: "accessories",
    label: "Accessories",
    image: img("1511499767150-a48a237f0083", "Round metal sunglasses", 400),
  },
];

export const collections: Collection[] = [
  {
    slug: "city-edit",
    title: "The City Edit",
    description: "Long coats and clean lines for the commute.",
    image: img(
      "1539109136881-3be0616acf4b",
      "Woman in a pale blue coat in a city square",
    ),
  },
  {
    slug: "menswear",
    title: "Menswear",
    description: "Leather, tailoring and weekend staples.",
    image: img(
      "1520975954732-35dd22299614",
      "Man in a black leather jacket and sunglasses",
    ),
  },
  {
    slug: "off-duty",
    title: "Off Duty",
    description: "Colour-pop loungewear made to move.",
    image: img(
      "1515886657613-9f3515b0c78f",
      "Woman in a yellow hoodie and joggers",
    ),
  },
];

export const editorial = {
  eyebrow: "The Layering Guide",
  title: "Checks, knits and a great coat",
  description:
    "Three pieces, endless combinations. Our stylists on building warmth without bulk this season.",
  image: img(
    "1485968579580-b6d095142e6e",
    "Woman in a plaid coat holding a studded bag on a city street",
  ),
  cta: { label: "Read the guide", href: "/collections/layering" },
  /** Product slugs shown in the "Shop the look" list. */
  look: [
    "suede-touch-bomber",
    "fringe-crochet-poncho",
    "distressed-straight-jean",
  ],
};

/** Campaign photography beside the sign-in and sign-up forms (tablet and up). */
export const authImagery = {
  "sign-in": img(
    "1475180098004-ca77a66827be",
    "Woman in a patterned knit sweater and suede boots on a rocky shore",
  ),
  "sign-up": img(
    "1539109136881-3be0616acf4b",
    "Woman in a pale blue coat in a city square",
  ),
} as const;

/** Shopper-facing colour groups for the colour filter. */
export const colorFamilies = [
  { value: "black", label: "Black", hex: "#1c1c1c" },
  { value: "white", label: "White", hex: "#ffffff" },
  { value: "neutral", label: "Neutral", hex: "#d9cbb5" },
  { value: "brown", label: "Brown", hex: "#8b5a3c" },
  { value: "grey", label: "Grey", hex: "#8d8d8d" },
  { value: "blue", label: "Blue", hex: "#2f4a78" },
  { value: "red", label: "Red", hex: "#c8322a" },
  { value: "pink", label: "Pink", hex: "#e8b4b0" },
  { value: "green", label: "Green", hex: "#6f7d5e" },
  { value: "metallic", label: "Metallic", hex: "#c9b37e" },
] as const;

export type ColorFamily = (typeof colorFamilies)[number]["value"];

/** Maps each swatch name used below to its filter group. */
const swatchFamily: Record<string, ColorFamily> = {
  Black: "black",
  White: "white",
  Ivory: "white",
  Cream: "neutral",
  Stone: "neutral",
  Tan: "brown",
  Cognac: "brown",
  Charcoal: "grey",
  Grey: "grey",
  Navy: "blue",
  "Mid Blue": "blue",
  "Dark Blue": "blue",
  Sky: "blue",
  Red: "red",
  Blush: "pink",
  Pink: "pink",
  Sage: "green",
  Olive: "green",
  Gold: "metallic",
  Silver: "metallic",
};

export function getColorFamilies(
  product: Pick<Product, "colors">,
): ColorFamily[] {
  const families = product.colors
    .map((color) => swatchFamily[color.name])
    .filter((family): family is ColorFamily => family !== undefined);
  return [...new Set(families)];
}
