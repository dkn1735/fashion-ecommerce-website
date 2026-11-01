/**
 * Sample catalogue data for building the storefront UI.
 * Replace with a real data source later. Prices are in minor units (cents).
 * Photos: Unsplash (https://unsplash.com/license).
 */

export type ImageAsset = { src: string; alt: string };

export type Swatch = { name: string; hex: string };

export type Department = "women" | "men" | "unisex";

export type Product = {
  id: string;
  slug: string;
  name: string;
  /** Product type, used for the category filter. */
  category: string;
  department: Department;
  price: number;
  compareAt?: number;
  badge?: "New" | "Bestseller";
  colors: Swatch[];
  /** Sizes in the order they should be shown. */
  sizes: string[];
  /** Sizes listed but currently unavailable. */
  soldOutSizes?: string[];
  /** Units available across all sizes; 0 means sold out. */
  stock: number;
  description: string;
  material: string;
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

export function getColorFamilies(product: Product): ColorFamily[] {
  const families = product.colors
    .map((color) => swatchFamily[color.name])
    .filter((family): family is ColorFamily => family !== undefined);
  return [...new Set(families)];
}

const LETTER = ["XS", "S", "M", "L", "XL"];
const WAIST = ["24", "26", "28", "30", "32"];
const ONE_SIZE = ["One size"];

/** Product page copy and stock, keyed by product id. */
const productInfo: Record<
  string,
  Pick<Product, "description" | "material" | "stock" | "soldOutSizes">
> = {
  p01: {
    description:
      "An open-knit crochet poncho with a deep V-neck and a swingy fringe hem. Throw it over a tee or a slip dress.",
    material: "100% cotton",
    stock: 14,
  },
  p02: {
    description:
      "A fluttery midi with cap sleeves, a cinched waist and a woven belt that pulls the shape together.",
    material: "100% viscose",
    stock: 4,
    soldOutSizes: ["XS"],
  },
  p03: {
    description:
      "A heavyweight cotton tee with a clean crew neck and a straight, easy fit. The one you'll reach for first.",
    material: "100% organic cotton",
    stock: 120,
  },
  p04: {
    description:
      "A classic bomber in a soft, brushed suede-effect fabric with ribbed trims and a two-way zip.",
    material: "100% polyester with a suede-effect finish",
    stock: 9,
  },
  p05: {
    description:
      "A timeless biker in supple lambskin with an asymmetric zip, notched lapels and silver-tone hardware.",
    material: "100% lambskin leather. Lining: 100% viscose",
    stock: 3,
    soldOutSizes: ["XS", "XL"],
  },
  p06: {
    description:
      "Relaxed joggers with patch cargo pockets, an elasticated waist and gathered cuffs.",
    material: "98% cotton, 2% elastane",
    stock: 0,
  },
  p07: {
    description:
      "Round metal frames with tinted UV400 lenses and adjustable nose pads.",
    material: "Metal frame, polycarbonate lenses",
    stock: 40,
  },
  p08: {
    description:
      "A structured top-handle bag in high-shine patent with a polished turn-lock and a detachable strap.",
    material: "Patent-finish leather",
    stock: 6,
  },
  p09: {
    description:
      "A hard-wearing canvas backpack with a padded laptop sleeve and a quick-access front pocket.",
    material: "Cotton canvas with a water-repellent coating",
    stock: 22,
  },
  p10: {
    description:
      "A dropped-shoulder sweatshirt in brushed-back fleece, cut generously for layering.",
    material: "80% cotton, 20% recycled polyester",
    stock: 35,
  },
  p11: {
    description:
      "A clean, numberless dial on a soft silicone strap. Water resistant to 30 metres.",
    material: "Stainless steel case, silicone strap",
    stock: 18,
  },
  p12: {
    description:
      "Statement drops with a deep blue centre stone framed in clear crystals.",
    material: "Silver-tone brass, glass crystals",
    stock: 2,
  },
  p13: {
    description:
      "A straight-leg jean in rigid denim with ripped knees and playful patch details.",
    material: "100% cotton denim",
    stock: 11,
    soldOutSizes: ["24"],
  },
  p14: {
    description:
      "A slim two-piece in a smooth wool blend: a single-breasted jacket and flat-front trousers.",
    material: "70% wool, 30% polyester",
    stock: 7,
  },
  p15: {
    description:
      "A true wrap dress with a soft V-neck, short sleeves and a fluid midi skirt.",
    material: "100% viscose",
    stock: 16,
  },
  p16: {
    description:
      "A boxy cotton tee with a hand-drawn graphic printed on the front.",
    material: "100% cotton",
    stock: 28,
  },
  p17: {
    description:
      "Soft wide-leg trousers with an elasticated waist and deep side pockets. Smart enough for the office.",
    material: "65% lyocell, 35% cotton",
    stock: 5,
    soldOutSizes: ["L"],
  },
  p18: {
    description:
      "A workwear chore jacket with three patch pockets and corozo buttons.",
    material: "100% cotton twill",
    stock: 13,
  },
  p19: {
    description:
      "High-rise wide-leg pants in a bold vertical stripe that lengthens the leg.",
    material: "100% polyester crepe",
    stock: 8,
  },
  p20: {
    description:
      "A garment-washed sweatshirt with a lived-in feel and a softly faded colour.",
    material: "100% cotton",
    stock: 24,
  },
  p21: {
    description:
      "A fine mesh top with long sleeves and a close fit. Layer it over a bralette or a slip.",
    material: "92% polyamide, 8% elastane",
    stock: 10,
  },
  p22: {
    description:
      "A roomy cotton utility jacket with four flap pockets, a drawcord waist and a stand collar.",
    material: "100% cotton",
    stock: 19,
  },
  p23: {
    description:
      "A full, floor-sweeping maxi with a tiered skirt that moves beautifully.",
    material: "100% polyester chiffon. Lining: 100% polyester",
    stock: 4,
  },
  p24: {
    description:
      "A dense 240gsm cotton tee with a small chest print and a slightly boxy fit.",
    material: "100% cotton",
    stock: 50,
  },
  p25: {
    description:
      "A cognac leather moto jacket with a tailored body, zip cuffs and a snap-down collar.",
    material: "100% cowhide leather. Lining: 100% cotton",
    stock: 1,
  },
};

const p = (
  id: string,
  name: string,
  category: string,
  department: Department,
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
  department,
  price,
  colors,
  sizes: LETTER,
  // Large source: the product page shows this image at up to ~1100px wide.
  image: img(photo, alt, 1800),
  ...productInfo[id],
  ...extra,
});

/** Newest first. */
export const products: Product[] = [
  p(
    "p01",
    "Fringe Crochet Poncho",
    "Knitwear",
    "women",
    4800,
    "1434389677669-e08b4cac3105",
    "Cream crochet poncho with fringe on a hanger",
    [
      { name: "Cream", hex: "#efe6d6" },
      { name: "Black", hex: "#1c1c1c" },
    ],
    { badge: "New", sizes: ["XS", "S", "M", "L"] },
  ),
  p(
    "p02",
    "Belted Floral Midi Dress",
    "Dresses",
    "women",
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
    "men",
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
    "women",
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
    "unisex",
    18900,
    "1551028719-00167b16eac5",
    "Black leather biker jacket on a hanger",
    [{ name: "Black", hex: "#151515" }],
    { compareAt: 22900 },
  ),
  p(
    "p06",
    "Utility Cargo Jogger",
    "Trousers",
    "women",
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
    "unisex",
    2900,
    "1511499767150-a48a237f0083",
    "Round gold wire sunglasses with dark lenses",
    [
      { name: "Gold", hex: "#c9a86a" },
      { name: "Black", hex: "#1c1c1c" },
    ],
    { sizes: ONE_SIZE },
  ),
  p(
    "p08",
    "Patent Top-Handle Bag",
    "Bags",
    "women",
    12900,
    "1584917865442-de89df76afd3",
    "Glossy red top-handle bag",
    [
      { name: "Red", hex: "#c41e1e" },
      { name: "Black", hex: "#151515" },
    ],
    { badge: "New", sizes: ONE_SIZE },
  ),
  p(
    "p09",
    "Everyday Canvas Backpack",
    "Bags",
    "unisex",
    5400,
    "1553062407-98eeb64c6a62",
    "Navy canvas backpack on a white floor",
    [
      { name: "Navy", hex: "#2a3346" },
      { name: "Grey", hex: "#5b5b5b" },
    ],
    { compareAt: 6900, sizes: ONE_SIZE },
  ),
  p(
    "p10",
    "Oversized Crew Sweatshirt",
    "Knitwear",
    "unisex",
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
    "unisex",
    7500,
    "1523275335684-37898b6baf30",
    "White minimalist watch with a silicone strap",
    [
      { name: "White", hex: "#f2f2f2" },
      { name: "Black", hex: "#1c1c1c" },
    ],
    { sizes: ONE_SIZE },
  ),
  p(
    "p12",
    "Crystal Drop Earrings",
    "Jewellery",
    "women",
    3400,
    "1535632066927-ab7c9ab60908",
    "Crystal and sapphire drop earrings on a green leaf",
    [{ name: "Silver", hex: "#c0c0c0" }],
    { badge: "New", sizes: ONE_SIZE },
  ),
  p(
    "p13",
    "Distressed Straight Jean",
    "Denim",
    "women",
    5900,
    "1541099649105-f69ad21f3246",
    "Ripped straight-leg jeans with patches",
    [
      { name: "Mid Blue", hex: "#4a6283" },
      { name: "Dark Blue", hex: "#2b3646" },
    ],
    { compareAt: 7900, sizes: WAIST },
  ),
  p(
    "p14",
    "Tailored Two-Piece Suit",
    "Tailoring",
    "men",
    24900,
    "1617137968427-85924c800a22",
    "Man in a navy two-piece suit with a white shirt",
    [
      { name: "Navy", hex: "#1f2d4d" },
      { name: "Charcoal", hex: "#3b3b3b" },
    ],
    { badge: "Bestseller", sizes: ["S", "M", "L", "XL"] },
  ),
  p(
    "p15",
    "Floral Wrap Midi Dress",
    "Dresses",
    "women",
    5900,
    "1496747611176-843222e1e57c",
    "Woman in an ivory floral wrap dress by the sea",
    [
      { name: "Ivory", hex: "#f1ece2" },
      { name: "Sky", hex: "#a9c3dc" },
    ],
  ),
  p(
    "p16",
    "Hand Graphic Tee",
    "Tops",
    "men",
    2400,
    "1503341455253-b2e723bb3dbb",
    "Man in a black t-shirt with a white hand graphic",
    [
      { name: "Black", hex: "#1c1c1c" },
      { name: "White", hex: "#ffffff" },
    ],
  ),
  p(
    "p17",
    "Pull-On Wide-Leg Trouser",
    "Trousers",
    "women",
    4900,
    "1506629082955-511b1aa562c8",
    "Close-up of grey pull-on wide-leg trousers with a side pocket",
    [
      { name: "Grey", hex: "#8d9196" },
      { name: "Black", hex: "#1c1c1c" },
      { name: "Stone", hex: "#b8b2a7" },
    ],
    { compareAt: 6500 },
  ),
  p(
    "p18",
    "Cotton Chore Jacket",
    "Outerwear",
    "men",
    9900,
    "1507680434567-5739c80be1ac",
    "Man fastening a dark cotton chore jacket over a white tee",
    [
      { name: "Black", hex: "#1c1c1c" },
      { name: "Tan", hex: "#a8774f" },
    ],
  ),
  p(
    "p19",
    "Striped Wide-Leg Pant",
    "Trousers",
    "women",
    4500,
    "1509631179647-0177331693ae",
    "Woman in black and white striped wide-leg trousers against a teal wall",
    [{ name: "Black", hex: "#1c1c1c" }],
  ),
  p(
    "p20",
    "Washed Cotton Sweatshirt",
    "Knitwear",
    "men",
    4400,
    "1516826957135-700dedea698c",
    "Man in a washed pink sweatshirt and ripped jeans",
    [
      { name: "Pink", hex: "#e9c3c0" },
      { name: "Grey", hex: "#8d8d8d" },
      { name: "Stone", hex: "#b8b2a7" },
      { name: "Navy", hex: "#1f2d4d" },
      { name: "Olive", hex: "#6b705c" },
    ],
    { compareAt: 5500 },
  ),
  p(
    "p21",
    "Sheer Mesh Top",
    "Tops",
    "women",
    3200,
    "1524504388940-b1c1722653e1",
    "Woman in a sheer black mesh top",
    [{ name: "Black", hex: "#1c1c1c" }],
    { sizes: ["XS", "S", "M", "L"] },
  ),
  p(
    "p22",
    "Oversized Utility Jacket",
    "Outerwear",
    "women",
    9500,
    "1544022613-e87ca75a784a",
    "Woman in an oversized olive utility jacket and beanie",
    [
      { name: "Olive", hex: "#5f5b3e" },
      { name: "Stone", hex: "#b8b2a7" },
    ],
    { badge: "Bestseller" },
  ),
  p(
    "p23",
    "Tiered Maxi Dress",
    "Dresses",
    "women",
    8900,
    "1595777457583-95e059d581b8",
    "Woman twirling in a flowing red maxi dress",
    [
      { name: "Red", hex: "#c8322a" },
      { name: "Black", hex: "#1c1c1c" },
      { name: "Navy", hex: "#1f2d4d" },
    ],
  ),
  p(
    "p24",
    "Heavyweight Logo Tee",
    "Tops",
    "men",
    2200,
    "1618354691373-d851c5c3a990",
    "Black heavyweight t-shirt with a small chest print on a hanger",
    [
      { name: "Black", hex: "#1c1c1c" },
      { name: "White", hex: "#ffffff" },
      { name: "Olive", hex: "#6b705c" },
    ],
  ),
  p(
    "p25",
    "Leather Moto Jacket",
    "Outerwear",
    "men",
    21900,
    "1487222477894-8943e31ef7b2",
    "Man in a cognac leather moto jacket, shirt and tie",
    [{ name: "Cognac", hex: "#8b4a2b" }],
    { compareAt: 26900 },
  ),
];

export const newArrivals = products.slice(0, 12);

export const bestSellerIds = [
  "p03",
  "p14",
  "p05",
  "p08",
  "p13",
  "p02",
  "p10",
  "p11",
  "p22",
  "p23",
];

export const bestSellers = bestSellerIds.slice(0, 8).map(getProduct);

export function getProduct(id: string): Product {
  const product = products.find((item) => item.id === id);
  if (!product) throw new Error(`Unknown sample product: ${id}`);
  return product;
}

export function getProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug);
}

export type StockState = "in-stock" | "low-stock" | "sold-out";

/** Low stock: 5 or fewer units left. */
export function getStockState(product: Product): StockState {
  if (product.stock <= 0) return "sold-out";
  if (product.stock <= 5) return "low-stock";
  return "in-stock";
}
