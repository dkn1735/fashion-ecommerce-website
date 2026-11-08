/**
 * Storefront domain types and pure helpers. Safe to import from client
 * components (no database access here).
 */

export type ImageAsset = { src: string; alt: string };

export type Swatch = { name: string; hex: string };

export type Department = "women" | "men" | "unisex";

export type Category = { slug: string; name: string };

export type Product = {
  id: number;
  /** Shopper-facing product code, e.g. "P01". */
  code: string;
  slug: string;
  name: string;
  /** Product type, used for the category filter. */
  category: Category;
  department: Department;
  /** Minor units (cents). */
  price: number;
  /** Original price in minor units when on sale. */
  compareAt?: number;
  badge?: "New" | "Bestseller";
  /** 1 is the top seller; undefined when not ranked. */
  bestSellerRank?: number;
  colors: Swatch[];
  /** Sizes in the order they should be shown. */
  sizes: string[];
  /** Sizes listed but currently unavailable (0 units). */
  soldOutSizes: string[];
  /** Units left, only for sizes that are low on stock (1 to 5). */
  lowStockSizes: Record<string, number>;
  /** Units available across all sizes; 0 means sold out. */
  stock: number;
  description: string;
  material: string;
  image: ImageAsset;
  createdAt: Date;
};

export type StockState = "in-stock" | "low-stock" | "sold-out";

/** Low stock: 5 or fewer units left. */
export function getStockState(product: Pick<Product, "stock">): StockState {
  if (product.stock <= 0) return "sold-out";
  if (product.stock <= 5) return "low-stock";
  return "in-stock";
}
