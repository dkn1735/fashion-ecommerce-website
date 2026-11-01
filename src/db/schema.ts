import { relations, sql } from "drizzle-orm";
import {
  boolean,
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

/*
 * Authentication (Better Auth core schema). Written by hand to match the
 * fields Better Auth expects; `src/lib/auth.ts` maps its models to these
 * tables. IDs are text because Better Auth generates them.
 *
 * RLS is enabled with no policies: Supabase's Data API roles (anon,
 * authenticated) can't read password hashes or session tokens, while the
 * app connects as the table owner and is unaffected.
 */

export const userRoles = ["customer", "admin"] as const;
export type UserRole = (typeof userRoles)[number];

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const users = pgTable(
  "users",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    /** Never set from sign-up input; promote with `npm run auth:make-admin`. */
    role: text().$type<UserRole>().notNull().default("customer"),
    ...timestamps,
  },
  (t) => [check("users_role_valid", sql`${t.role} IN ('customer', 'admin')`)],
).enableRLS();

export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ipAddress: text(),
    userAgent: text(),
    ...timestamps,
  },
  (t) => [index().on(t.userId)],
).enableRLS();

/** One row per sign-in method; the email/password row holds the hash. */
export const accounts = pgTable(
  "accounts",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    password: text(),
    // OAuth columns: unused until social login exists, but part of the core schema.
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    ...timestamps,
  },
  (t) => [index().on(t.userId)],
).enableRLS();

/** Short-lived tokens Better Auth uses internally. */
export const verifications = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index().on(t.identifier)],
).enableRLS();

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));
