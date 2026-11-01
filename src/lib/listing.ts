/**
 * Product listing logic: which products a collection page shows, and the
 * URL-driven filters and sort applied on top. Listings select from the
 * products loaded by `getProducts()`; filtering and sort are pure functions
 * so every filtered view is a shareable link.
 */

import { getCategories, getProducts } from "@/lib/catalog";
import {
  collections,
  colorFamilies,
  editorial,
  getColorFamilies,
} from "@/lib/content";
import type { Category, ImageAsset, Product } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export type Listing = {
  slug: string;
  title: string;
  description?: string;
  /** Campaign image shown above the grid (editorial edits only). */
  image?: ImageAsset;
  /** Split the grid into arrival weeks when sorted by date. */
  groupByArrival?: boolean;
  /** Category pages: every category, for switching between them. */
  categories?: Category[];
  products: Product[];
};

type ListingDefinition = Omit<Listing, "products" | "categories"> & {
  /** Picks this listing's products, in "recommended" order, from all products (newest first). */
  select: (products: Product[]) => Product[];
};

/** Default order for generated listings: best sellers first, then newest. */
const featured = (items: Product[]) =>
  // Stable sort: unranked products keep the incoming (newest) order.
  [...items].sort(
    (a, b) =>
      (a.bestSellerRank ?? Infinity) - (b.bestSellerRank ?? Infinity) || 0,
  );

const byCategory =
  (...slugs: string[]) =>
  (products: Product[]) =>
    featured(
      products.filter((product) => slugs.includes(product.category.slug)),
    );

/** Curated order; slugs missing from the database are skipped. */
const bySlugs = (slugs: string[]) => (products: Product[]) =>
  slugs.flatMap((slug) => products.filter((product) => product.slug === slug));

const collection = (slug: string) => {
  const { title, description, image } = collections.find(
    (item) => item.slug === slug,
  )!;
  return { slug, title, description, image };
};

const forWomen = (products: Product[]) =>
  featured(products.filter((item) => item.department !== "men"));
const forMen = (products: Product[]) =>
  featured(products.filter((item) => item.department !== "women"));

/** The New arrivals page: the newest products, a few weeks deep. */
const NEW_ARRIVALS_COUNT = 16;

const listingDefinitions: ListingDefinition[] = [
  {
    slug: "all",
    title: "Shop all",
    description:
      "Every piece in the store, from first layers to finishing touches.",
    select: featured,
  },
  {
    slug: "new",
    title: "New arrivals",
    description:
      "The latest pieces to land, newest first. New styles every week.",
    groupByArrival: true,
    select: (products) => products.slice(0, NEW_ARRIVALS_COUNT),
  },
  {
    slug: "best-sellers",
    title: "Best sellers",
    description: "The pieces our customers come back for.",
    select: (products) =>
      products
        .filter((item) => item.bestSellerRank !== undefined)
        .sort((a, b) => a.bestSellerRank! - b.bestSellerRank!),
  },
  {
    slug: "sale",
    title: "Sale",
    description: "Reduced prices on selected styles, while sizes last.",
    select: (products) =>
      featured(products.filter((item) => item.compareAt !== undefined)),
  },
  { slug: "women", title: "Women", select: forWomen },
  { slug: "men", title: "Men", select: forMen },
  // Single categories (dresses, denim, …) come from the database; see
  // getListing(). Accessories is wider than its category, for the nav link.
  {
    slug: "accessories",
    title: "Accessories",
    select: byCategory("accessories", "bags", "jewellery"),
  },
  { ...collection("menswear"), select: forMen },
  {
    ...collection("city-edit"),
    select: bySlugs([
      "oversized-utility-jacket",
      "suede-touch-bomber",
      "pull-on-wide-leg-trouser",
      "distressed-straight-jean",
      "patent-top-handle-bag",
      "leather-moto-jacket",
      "sheer-mesh-top",
      "minimal-silicone-watch",
      "tailored-two-piece-suit",
    ]),
  },
  {
    ...collection("off-duty"),
    select: bySlugs([
      "utility-cargo-jogger",
      "oversized-crew-sweatshirt",
      "washed-cotton-sweatshirt",
      "hand-graphic-tee",
      "essential-crew-tee",
      "everyday-canvas-backpack",
      "striped-wide-leg-pant",
      "heavyweight-logo-tee",
    ]),
  },
  {
    slug: "layering",
    title: editorial.eyebrow,
    description: editorial.description,
    image: editorial.image,
    select: bySlugs([
      "suede-touch-bomber",
      "fringe-crochet-poncho",
      "distressed-straight-jean",
      "oversized-crew-sweatshirt",
      "oversized-utility-jacket",
      "washed-cotton-sweatshirt",
      "cotton-chore-jacket",
      "classic-leather-biker",
    ]),
  },
];

/**
 * A listing by slug: a defined listing (new, sale, edits, …) first, otherwise
 * a category from the database. Unknown slugs return undefined (404).
 */
export async function getListing(slug: string): Promise<Listing | undefined> {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);
  const isCategory = categories.some((category) => category.slug === slug);
  const categoryNav = isCategory ? { categories } : {};

  const definition = listingDefinitions.find(
    (listing) => listing.slug === slug,
  );
  if (definition) {
    const { select, ...listing } = definition;
    return { ...listing, ...categoryNav, products: select(products) };
  }

  const category = categories.find((item) => item.slug === slug);
  if (!category) return undefined;
  return {
    slug,
    title: category.name,
    ...categoryNav,
    products: byCategory(slug)(products),
  };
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
export type Filters = Record<FacetKey, string[]> & {
  sort: SortKey;
  /** Search query; carried through filter links on the search page. */
  q?: string;
};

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
    q: [params.q].flat()[0]?.trim() || undefined,
  };
}

/** Facet values a product has, in URL form. */
function valuesFor(product: Product, facet: FacetKey): string[] {
  switch (facet) {
    case "category":
      return [product.category.slug];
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
  const sorted = [...items];
  switch (sort) {
    case "newest":
      return sorted.sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || a.id - b.id,
      );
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
/* Arrival weeks                                                       */
/* ------------------------------------------------------------------ */

export type ArrivalGroup = { key: string; label: string; products: Product[] };

const weekLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** Monday (UTC) of the week a product arrived. */
function weekStart(date: Date) {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day;
}

/**
 * Group date-sorted products by arrival week, keeping their order.
 * Returns undefined for other sorts, where week headings would be misleading.
 */
export function groupByArrivalWeek(
  items: Product[],
  sort: SortKey,
): ArrivalGroup[] | undefined {
  if (sort !== "recommended" && sort !== "newest") return undefined;
  const groups = new Map<string, ArrivalGroup>();
  for (const product of items) {
    const start = weekStart(product.createdAt);
    const key = start.toISOString().slice(0, 10);
    const group = groups.get(key) ?? {
      key,
      label: `Week of ${weekLabel.format(start)}`,
      products: [],
    };
    group.products.push(product);
    groups.set(key, group);
  }
  return [...groups.values()];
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

  const categories = [
    ...new Map(
      items.map((product) => [product.category.slug, product.category]),
    ).values(),
  ]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((category) => option("category", category.slug, category.name));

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
  if (filters.q) params.set("q", filters.q);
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
      q: filters.q,
    })
  );
}

export function activeFilterCount(filters: Filters) {
  return FACETS.reduce((total, facet) => total + filters[facet].length, 0);
}

/* ------------------------------------------------------------------ */
/* Product page helpers                                                */
/* ------------------------------------------------------------------ */

/** Every category with products has its own page, e.g. /collections/dresses. */
export function categoryHref(product: Product) {
  return `/collections/${product.category.slug}`;
}

/** Same category first, then the same department; never the product itself. */
export async function getRelatedProducts(product: Product, limit = 4) {
  const others = (await getProducts()).filter((item) => item.id !== product.id);
  const sameCategory = others.filter(
    (item) => item.category.slug === product.category.slug,
  );
  const sameDepartment = others.filter(
    (item) =>
      item.category.slug !== product.category.slug &&
      (item.department === product.department ||
        item.department === "unisex" ||
        product.department === "unisex"),
  );
  return [...sameCategory, ...sameDepartment].slice(0, limit);
}
