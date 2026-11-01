/**
 * Product listing logic: which products a collection page shows, and the
 * URL-driven filters and sort applied on top. Pure functions so the page can
 * stay a Server Component and every filtered view is a shareable link.
 */

import {
  bestSellerIds,
  collections,
  colorFamilies,
  editorial,
  getColorFamilies,
  newArrivals,
  products,
  type ImageAsset,
  type Product,
} from "@/lib/catalog";

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export type Listing = {
  slug: string;
  title: string;
  description?: string;
  /** Campaign image shown above the grid (editorial edits only). */
  image?: ImageAsset;
  products: Product[];
};

/** Default order for generated listings: best sellers first, then newest. */
const featured = (items: Product[]) => {
  const rank = (product: Product) => {
    const index = bestSellerIds.indexOf(product.id);
    return index === -1 ? Infinity : index;
  };
  // Infinity - Infinity is NaN, so fall back to the incoming (newest) order.
  return [...items].sort((a, b) => rank(a) - rank(b) || 0);
};

const byCategory = (...names: string[]) =>
  featured(products.filter((product) => names.includes(product.category)));

const byIds = (ids: string[]) =>
  ids.map((id) => products.find((product) => product.id === id)!);

const collection = (slug: string) =>
  collections.find((item) => item.slug === slug)!;

const forWomen = featured(products.filter((item) => item.department !== "men"));
const forMen = featured(products.filter((item) => item.department !== "women"));

const listings: Listing[] = [
  {
    slug: "all",
    title: "Shop all",
    description:
      "Every piece in the store, from first layers to finishing touches.",
    products: featured(products),
  },
  {
    slug: "new",
    title: "New in",
    description: "The latest arrivals, added every week.",
    products: newArrivals,
  },
  {
    slug: "best-sellers",
    title: "Best sellers",
    description: "The pieces our customers come back for.",
    products: byIds(bestSellerIds),
  },
  {
    slug: "sale",
    title: "Sale",
    description: "Reduced prices on selected styles, while sizes last.",
    products: featured(products.filter((item) => item.compareAt !== undefined)),
  },
  { slug: "women", title: "Women", products: forWomen },
  { slug: "men", title: "Men", products: forMen },
  { slug: "dresses", title: "Dresses", products: byCategory("Dresses") },
  { slug: "tops", title: "Tops & tees", products: byCategory("Tops") },
  { slug: "outerwear", title: "Outerwear", products: byCategory("Outerwear") },
  { slug: "denim", title: "Denim", products: byCategory("Denim") },
  { slug: "knitwear", title: "Knitwear", products: byCategory("Knitwear") },
  { slug: "bags", title: "Bags", products: byCategory("Bags") },
  {
    slug: "accessories",
    title: "Accessories",
    products: byCategory("Accessories", "Bags", "Jewellery"),
  },
  {
    ...collection("menswear"),
    products: forMen,
  },
  {
    ...collection("city-edit"),
    products: byIds([
      "p22",
      "p04",
      "p17",
      "p13",
      "p08",
      "p25",
      "p21",
      "p11",
      "p14",
    ]),
  },
  {
    ...collection("off-duty"),
    products: byIds(["p06", "p10", "p20", "p16", "p03", "p09", "p19", "p24"]),
  },
  {
    slug: "layering",
    title: editorial.eyebrow,
    description: editorial.description,
    image: editorial.image,
    products: byIds(["p04", "p01", "p13", "p10", "p22", "p20", "p18", "p05"]),
  },
];

export function getListing(slug: string) {
  return listings.find((listing) => listing.slug === slug);
}

/* ------------------------------------------------------------------ */
/* Filters and sort                                                    */
/* ------------------------------------------------------------------ */

export const sortOptions = [
  { value: "recommended", label: "Recommended" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export type SortKey = (typeof sortOptions)[number]["value"];

const priceRanges = [
  { value: "under-50", label: "Under $50", min: 0, max: 5000 },
  { value: "50-100", label: "$50 – $100", min: 5000, max: 10000 },
  { value: "100-200", label: "$100 – $200", min: 10000, max: 20000 },
  { value: "200-plus", label: "$200 and over", min: 20000, max: Infinity },
] as const;

const SIZE_ORDER = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "24",
  "26",
  "28",
  "30",
  "32",
  "One size",
];

export type FacetKey = "category" | "color" | "size" | "price";

/** Active filter values, keyed like the URL params. */
export type Filters = Record<FacetKey, string[]> & { sort: SortKey };

type SearchParams = Record<string, string | string[] | undefined>;

const slugify = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Read filters from the query string, e.g. `?color=black,blue&sort=newest`. */
export function parseFilters(params: SearchParams): Filters {
  const list = (key: string) =>
    [params[key]]
      .flat()
      .flatMap((value) => value?.split(",") ?? [])
      .filter(Boolean);
  const sort = sortOptions.some((option) => option.value === params.sort)
    ? (params.sort as SortKey)
    : "recommended";
  return {
    category: list("category"),
    color: list("color"),
    size: list("size"),
    // Price is single-select.
    price: list("price").slice(0, 1),
    sort,
  };
}

/** Facet values a product has, in URL form. */
function valuesFor(product: Product, facet: FacetKey): string[] {
  switch (facet) {
    case "category":
      return [slugify(product.category)];
    case "color":
      return getColorFamilies(product);
    case "size":
      return product.sizes.map(slugify);
    case "price":
      return priceRanges
        .filter(
          (range) => product.price >= range.min && product.price < range.max,
        )
        .map((range) => range.value);
  }
}

const FACETS: FacetKey[] = ["category", "color", "size", "price"];

/** OR within a facet, AND across facets. `except` skips one facet (for counts). */
function matches(product: Product, filters: Filters, except?: FacetKey) {
  return FACETS.every((facet) => {
    if (facet === except || filters[facet].length === 0) return true;
    const values = valuesFor(product, facet);
    return filters[facet].some((value) => values.includes(value));
  });
}

function sortProducts(items: Product[], sort: SortKey) {
  const order = (product: Product) => products.indexOf(product);
  const sorted = [...items];
  switch (sort) {
    case "newest":
      return sorted.sort((a, b) => order(a) - order(b));
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    default:
      // Recommended: the listing's own order (curated for edits, featured otherwise).
      return sorted;
  }
}

export function applyFilters(items: Product[], filters: Filters) {
  return sortProducts(
    items.filter((product) => matches(product, filters)),
    filters.sort,
  );
}

/* ------------------------------------------------------------------ */
/* Facets for the filter panel                                         */
/* ------------------------------------------------------------------ */

export type FacetOption = {
  value: string;
  label: string;
  /** Results if this option were toggled on, given the other facets. */
  count: number;
  active: boolean;
  hex?: string;
};

export type Facet = {
  key: FacetKey;
  label: string;
  options: FacetOption[];
  multiple: boolean;
};

/**
 * Build the filter groups for a listing. Options that never occur in the
 * listing are dropped; options ruled out by other filters stay with a 0 count.
 */
export function getFacets(items: Product[], filters: Filters): Facet[] {
  const option = (
    facet: FacetKey,
    value: string,
    label: string,
    hex?: string,
  ): FacetOption => ({
    value,
    label,
    hex,
    active: filters[facet].includes(value),
    count: items.filter(
      (product) =>
        matches(product, filters, facet) &&
        valuesFor(product, facet).includes(value),
    ).length,
  });

  const present = (facet: FacetKey) =>
    new Set(items.flatMap((product) => valuesFor(product, facet)));

  const categories = [...new Set(items.map((product) => product.category))]
    .sort()
    .map((name) => option("category", slugify(name), name));

  const colors = colorFamilies
    .filter((family) => present("color").has(family.value))
    .map((family) => option("color", family.value, family.label, family.hex));

  const sizes = SIZE_ORDER.filter((size) =>
    present("size").has(slugify(size)),
  ).map((size) => option("size", slugify(size), size));

  const prices = priceRanges
    .filter((range) => present("price").has(range.value))
    .map((range) => option("price", range.value, range.label));

  return [
    {
      key: "category" as const,
      label: "Category",
      options: categories,
      multiple: true,
    },
    { key: "color" as const, label: "Colour", options: colors, multiple: true },
    { key: "size" as const, label: "Size", options: sizes, multiple: true },
    { key: "price" as const, label: "Price", options: prices, multiple: false },
  ].filter(
    (facet) => facet.options.length > 1 || facet.options.some((o) => o.active),
  );
}

/* ------------------------------------------------------------------ */
/* URLs                                                                */
/* ------------------------------------------------------------------ */

export function toQueryString(filters: Filters) {
  const params = new URLSearchParams();
  for (const facet of FACETS) {
    if (filters[facet].length) params.set(facet, filters[facet].join(","));
  }
  if (filters.sort !== "recommended") params.set("sort", filters.sort);
  const query = params.toString();
  // Keep commas readable in the address bar.
  return query ? `?${query.replaceAll("%2C", ",")}` : "";
}

/** Link target that toggles one filter value on or off. */
export function toggleHref(
  pathname: string,
  filters: Filters,
  facet: FacetKey,
  value: string,
  multiple: boolean,
) {
  const current = filters[facet];
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : multiple
      ? [...current, value]
      : [value];
  return pathname + toQueryString({ ...filters, [facet]: next });
}

export function clearHref(pathname: string, filters: Filters) {
  return (
    pathname +
    toQueryString({
      category: [],
      color: [],
      size: [],
      price: [],
      sort: filters.sort,
    })
  );
}

export function activeFilterCount(filters: Filters) {
  return FACETS.reduce((total, facet) => total + filters[facet].length, 0);
}

/* ------------------------------------------------------------------ */
/* Product page helpers                                                */
/* ------------------------------------------------------------------ */

/**
 * Where a product's category lives: its own collection when one exists
 * (e.g. /collections/dresses), otherwise the department listing filtered
 * to that category (e.g. /collections/women?category=trousers).
 */
export function categoryHref(product: Product) {
  const category = slugify(product.category);
  if (getListing(category)) return `/collections/${category}`;
  const base =
    product.department === "unisex"
      ? "/collections"
      : `/collections/${product.department}`;
  return `${base}?category=${category}`;
}

/** Same category first, then the same department; never the product itself. */
export function getRelatedProducts(product: Product, limit = 4) {
  const others = products.filter((item) => item.id !== product.id);
  const sameCategory = others.filter(
    (item) => item.category === product.category,
  );
  const sameDepartment = others.filter(
    (item) =>
      item.category !== product.category &&
      (item.department === product.department ||
        item.department === "unisex" ||
        product.department === "unisex"),
  );
  return [...sameCategory, ...sameDepartment].slice(0, limit);
}
