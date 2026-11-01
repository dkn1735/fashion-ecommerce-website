/**
 * Sample catalogue data for building the storefront UI.
 * Replace with a real data source later. Prices are in minor units (cents).
 * Photos: Unsplash (https://unsplash.com/license).
 */

export type ImageAsset = { src: string; alt: string };

export type Swatch = { name: string; hex: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  badge?: "New" | "Bestseller";
  colors: Swatch[];
  image: ImageAsset;
};

export type Collection = {
  slug: string;
  title: string;
  description: string;
  image: ImageAsset;
};

export type Category = { slug: string; label: string; image: ImageAsset };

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

export const categories: Category[] = [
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
  /** Product ids shown in the "Shop the look" list. */
  look: ["p04", "p01", "p13"],
};

const p = (
  id: string,
  name: string,
  category: string,
  price: number,
  photo: string,
  alt: string,
  colors: Swatch[],
  extra: Partial<Product> = {},
): Product => ({
  id,
  slug: name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, ""),
  name,
  category,
  price,
  colors,
  image: img(photo, alt, 900),
  ...extra,
});

export const products: Product[] = [
  p(
    "p01",
    "Fringe Crochet Poncho",
    "Knitwear",
    4800,
    "1434389677669-e08b4cac3105",
    "Cream crochet poncho with fringe on a hanger",
    [
      { name: "Cream", hex: "#efe6d6" },
      { name: "Black", hex: "#1c1c1c" },
    ],
    { badge: "New" },
  ),
  p(
    "p02",
    "Belted Floral Midi Dress",
    "Dresses",
    6900,
    "1572804013309-59a88b7e92f1",
    "Woman in a red floral midi dress with a woven belt",
    [
      { name: "Red", hex: "#c8322a" },
      { name: "Navy", hex: "#1f2d4d" },
    ],
    { compareAt: 8900 },
  ),
  p(
    "p03",
    "Essential Crew Tee",
    "Tops",
    1800,
    "1521572163474-6864f9cf17ab",
    "Man wearing a plain white crew-neck t-shirt",
    [
      { name: "White", hex: "#ffffff" },
      { name: "Black", hex: "#1c1c1c" },
      { name: "Sage", hex: "#8a9a8b" },
    ],
    { badge: "Bestseller" },
  ),
  p(
    "p04",
    "Suede-Touch Bomber",
    "Outerwear",
    8900,
    "1591047139829-d91aecb6caea",
    "Tan bomber jacket held up on a hanger",
    [
      { name: "Tan", hex: "#b06a44" },
      { name: "Charcoal", hex: "#3b3b3b" },
    ],
    { badge: "New" },
  ),
  p(
    "p05",
    "Classic Leather Biker",
    "Outerwear",
    18900,
    "1551028719-00167b16eac5",
    "Black leather biker jacket on a hanger",
    [{ name: "Black", hex: "#151515" }],
    { compareAt: 22900 },
  ),
  p(
    "p06",
    "Utility Cargo Jogger",
    "Bottoms",
    3900,
    "1594633312681-425c7b97ccd1",
    "Pink cargo joggers with elasticated cuffs",
    [
      { name: "Blush", hex: "#e3b2a4" },
      { name: "Olive", hex: "#6b705c" },
    ],
  ),
  p(
    "p07",
    "Round Wire Sunglasses",
    "Accessories",
    2900,
    "1511499767150-a48a237f0083",
    "Round gold wire sunglasses with dark lenses",
    [
      { name: "Gold", hex: "#c9a86a" },
      { name: "Black", hex: "#1c1c1c" },
    ],
  ),
  p(
    "p08",
    "Patent Top-Handle Bag",
    "Bags",
    12900,
    "1584917865442-de89df76afd3",
    "Glossy red top-handle bag",
    [
      { name: "Red", hex: "#c41e1e" },
      { name: "Black", hex: "#151515" },
    ],
    { badge: "New" },
  ),
  p(
    "p09",
    "Everyday Canvas Backpack",
    "Bags",
    5400,
    "1553062407-98eeb64c6a62",
    "Navy canvas backpack on a white floor",
    [
      { name: "Navy", hex: "#2a3346" },
      { name: "Grey", hex: "#5b5b5b" },
    ],
    { compareAt: 6900 },
  ),
  p(
    "p10",
    "Oversized Crew Sweatshirt",
    "Knitwear",
    4200,
    "1620799140408-edc6dcb6d633",
    "White oversized sweatshirt styled flat with sneakers",
    [
      { name: "White", hex: "#f4f4f2" },
      { name: "Stone", hex: "#b8b2a7" },
    ],
  ),
  p(
    "p11",
    "Minimal Silicone Watch",
    "Accessories",
    7500,
    "1523275335684-37898b6baf30",
    "White minimalist watch with a silicone strap",
    [
      { name: "White", hex: "#f2f2f2" },
      { name: "Black", hex: "#1c1c1c" },
    ],
  ),
  p(
    "p12",
    "Crystal Drop Earrings",
    "Jewellery",
    3400,
    "1535632066927-ab7c9ab60908",
    "Crystal and sapphire drop earrings on a green leaf",
    [{ name: "Silver", hex: "#c0c0c0" }],
    { badge: "New" },
  ),
  p(
    "p13",
    "Distressed Straight Jean",
    "Denim",
    5900,
    "1541099649105-f69ad21f3246",
    "Ripped straight-leg jeans with patches",
    [
      { name: "Mid Blue", hex: "#4a6283" },
      { name: "Dark Blue", hex: "#2b3646" },
    ],
    { compareAt: 7900 },
  ),
  p(
    "p14",
    "Tailored Two-Piece Suit",
    "Menswear",
    24900,
    "1617137968427-85924c800a22",
    "Man in a navy two-piece suit with a white shirt",
    [
      { name: "Navy", hex: "#1f2d4d" },
      { name: "Charcoal", hex: "#3b3b3b" },
    ],
    { badge: "Bestseller" },
  ),
];

export const newArrivals = products.slice(0, 12);

export const bestSellers = [
  "p03",
  "p14",
  "p05",
  "p08",
  "p13",
  "p02",
  "p10",
  "p11",
].map(getProduct);

export function getProduct(id: string): Product {
  const product = products.find((item) => item.id === id);
  if (!product) throw new Error(`Unknown sample product: ${id}`);
  return product;
}
