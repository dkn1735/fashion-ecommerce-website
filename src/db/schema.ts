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
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { CartLine } from "@/lib/cart";
import type { Swatch } from "@/lib/types";

/*
 * Every table has RLS enabled with no policies, so Supabase's Data API roles
 * (anon, authenticated) can neither read nor write any of them: no password
 * hashes or addresses leak, and nobody can change a price or stock level
 * behind the app's validation. The app connects as the table owner and is
 * unaffected. Give every new table `.enableRLS()` too.
 */

export const department = pgEnum("department", ["women", "men", "unisex"]);
export const productBadge = pgEnum("product_badge", ["new", "bestseller"]);
/** `draft` products are hidden from the storefront and can't be bought. */
export const productStatus = pgEnum("product_status", ["active", "draft"]);

export const categories = pgTable("categories", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  name: text().notNull(),
}).enableRLS();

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
    status: productStatus().notNull().default("active"),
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
).enableRLS();

/**
 * Units available to sell per product and size. Checkout takes units out when
 * an order is created and puts them back if the order never gets paid.
 */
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
).enableRLS();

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

/*
 * Orders. Stripe collects the money; these tables record what was sold. RLS is
 * enabled with no policies, as for the auth tables, because orders hold names
 * and addresses.
 */

export const orderStatus = pgEnum("order_status", [
  /** Stock reserved, waiting for the shopper to pay on Stripe's page. */
  "pending",
  /** Checkout finished but a delayed payment method hasn't settled yet. */
  "processing",
  "paid",
  "payment_failed",
  /** The Checkout Session expired or the shopper backed out of it. */
  "expired",
  /** The Checkout Session could never be created. */
  "cancelled",
  "refunded",
  /** Stripe's data didn't match the order. A person must look at it. */
  "needs_review",
]);

/** Matches Stripe's address shape. */
export type ShippingAddress = {
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
};

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Shopper-facing order number. */
    number: integer().notNull().unique().generatedAlwaysAsIdentity(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: orderStatus().notNull().default("pending"),
    currency: text().notNull().default("usd"),
    /** From the database when the order is created. */
    subtotalCents: integer().notNull(),
    /** Null until Stripe confirms what the shopper chose. */
    shippingCents: integer(),
    taxCents: integer().notNull().default(0),
    /** Null until Stripe confirms the amount. */
    totalCents: integer(),
    refundedCents: integer().notNull().default(0),
    stripeCheckoutSessionId: text().unique(),
    stripePaymentIntentId: text().unique(),
    email: text(),
    shippingName: text(),
    shippingMethod: text(),
    shippingAddress: jsonb().$type<ShippingAddress>(),
    /** When the Checkout Session stops accepting payment. */
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    paidAt: timestamp({ withTimezone: true }),
    /** Set once the ordered lines leave the shopper's cart. */
    cartClearedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index().on(t.userId, t.createdAt.desc()),
    index().on(t.status, t.expiresAt),
    // One reservation per shopper, enforced by the database.
    uniqueIndex("orders_one_pending_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'pending'`),
    check("orders_subtotal_non_negative", sql`${t.subtotalCents} >= 0`),
    check(
      "orders_shipping_non_negative",
      sql`${t.shippingCents} IS NULL OR ${t.shippingCents} >= 0`,
    ),
    check("orders_tax_non_negative", sql`${t.taxCents} >= 0`),
    check(
      "orders_total_non_negative",
      sql`${t.totalCents} IS NULL OR ${t.totalCents} >= 0`,
    ),
    check(
      "orders_refund_within_total",
      sql`${t.refundedCents} >= 0 AND ${t.refundedCents} <= coalesce(${t.totalCents}, 0)`,
    ),
  ],
).enableRLS();

/**
 * A snapshot of what was bought, so later price or name changes can't rewrite
 * history. `productCode` deliberately has no foreign key: `db:seed` truncates
 * `products` with CASCADE, which would erase order history.
 */
export const orderItems = pgTable(
  "order_items",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productCode: text().notNull(),
    productName: text().notNull(),
    imageUrl: text().notNull(),
    size: text().notNull(),
    color: text().notNull(),
    unitPriceCents: integer().notNull(),
    quantity: integer().notNull(),
  },
  (t) => [
    unique().on(t.orderId, t.productCode, t.size, t.color),
    check("order_items_price_non_negative", sql`${t.unitPriceCents} >= 0`),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
).enableRLS();

/** Stripe events already applied, so a redelivered event does nothing. */
export const stripeEvents = pgTable("stripe_events", {
  id: text().primaryKey(),
  type: text().notNull(),
  processedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/**
 * One saved cart per user. It is always read and written whole, and line order
 * decides who gets scarce stock, so the lines stay together in one value. They
 * hold references and quantities only, and product codes have no foreign key
 * because `db:seed` truncates `products` with CASCADE.
 */
export const carts = pgTable("carts", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  lines: jsonb().$type<CartLine[]>().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  orders: many(orders),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));
