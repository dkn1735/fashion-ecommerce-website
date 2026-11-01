import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import type { Swatch } from "@/lib/types";

export const department = pgEnum("department", ["women", "men", "unisex"]);
export const productBadge = pgEnum("product_badge", ["new", "bestseller"]);

export const categories = pgTable("categories", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  name: text().notNull(),
});

export const products = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** Shopper-facing product code, e.g. "P01". */
    code: text().notNull().unique(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull(),
    material: text().notNull(),
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    department: department().notNull(),
    /** Minor units (cents). */
    priceCents: integer().notNull(),
    /** Original price in cents; null when not on sale. */
    compareAtCents: integer(),
    badge: productBadge(),
    /** 1 is the top seller; null when not ranked. */
    bestSellerRank: integer(),
    /** Display swatches. Colours carry no stock (no variants). */
    colors: jsonb().$type<Swatch[]>().notNull().default([]),
    imageUrl: text().notNull(),
    imageAlt: text().notNull(),
    /** Drives "newest" ordering. */
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index().on(t.categoryId),
    check("products_price_non_negative", sql`${t.priceCents} >= 0`),
    check(
      "products_compare_at_above_price",
      sql`${t.compareAtCents} IS NULL OR ${t.compareAtCents} > ${t.priceCents}`,
    ),
  ],
);

/** Units on hand per product and size. */
export const productStock = pgTable(
  "product_stock",
  {
    productId: integer()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text().notNull(),
    /** Display order of sizes within a product. */
    position: integer().notNull(),
    quantity: integer().notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.size] }),
    check("product_stock_quantity_non_negative", sql`${t.quantity} >= 0`),
  ],
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  stock: many(productStock),
}));

export const productStockRelations = relations(productStock, ({ one }) => ({
  product: one(products, {
    fields: [productStock.productId],
    references: [products.id],
  }),
}));
