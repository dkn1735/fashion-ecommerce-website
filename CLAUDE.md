# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

This project uses Next.js 16.4, React 19.3 and Tailwind CSS v4, which are newer than much training data. Check `node_modules/next/dist/docs/` before using any Next.js API or file convention.

## Commands

```bash
npm run dev            # dev server (Turbopack) at http://localhost:3000
npm run build          # production build
npm run lint           # ESLint (next core-web-vitals + typescript configs)
npm run typecheck      # next typegen && tsc --noEmit
npm test               # unit tests (node:test via tsx), src/**/*.test.ts
npm run format         # Prettier write (with Tailwind class sorting)
npm run format:check

npm run db:generate    # drizzle-kit generate: new SQL migration from src/db/schema.ts
npm run db:migrate     # apply pending migrations
npm run db:seed        # reset products/categories/stock to the sample catalogue (idempotent)
npm run db:studio      # browse/edit data in Drizzle Studio

npm run auth:make-admin -- <email> [--revoke]   # grant/revoke the admin role (user must sign up first)
npm run orders:reconcile                        # catch up orders whose Stripe webhook never arrived
```

Auth also needs `BETTER_AUTH_SECRET` (≥32 chars, e.g. `openssl rand -base64 32`) and `BETTER_AUTH_URL` (`http://localhost:3000` locally) in `.env`.

Checkout also needs `STRIPE_SECRET_KEY` (a restricted `rk_test_` key with Checkout Sessions write, PaymentIntents read and Charges read) and `STRIPE_WEBHOOK_SECRET` in `.env`. Stripe's return URLs are built from `BETTER_AUTH_URL`. Locally, forward events with `stripe listen --events v1.checkout.session.completed,v1.checkout.session.async_payment_succeeded,v1.checkout.session.async_payment_failed,v1.checkout.session.expired,v1.charge.refunded --forward-to localhost:3000/api/webhooks/stripe`, which prints the `whsec_` secret to use.

The database is hosted on Supabase (project `tguyakqcniglxafacrrs`, region `eu-central-1`). First-time setup: set `DATABASE_URL` in `.env` (format in `.env.example`), then run `npm run db:migrate` and `npm run db:seed`. `DATABASE_URL` must point at a migrated, seeded database for `dev` **and** `build` (the homepage and product pages prerender from it).

- Use the **session pooler** URL (`postgresql://postgres.tguyakqcniglxafacrrs:<password>@aws-1-eu-central-1.pooler.supabase.com:5432/postgres?uselibpqcompat=true&sslmode=require`), not the direct `db.<ref>.supabase.co` host. The direct host is IPv6-only and fails with `getaddrinfo ENOTFOUND` on IPv4-only networks.
- Keep `uselibpqcompat=true&sslmode=require`. A plain `sslmode=require` makes `pg` 8.x verify Supabase's private CA and fail with "self-signed certificate in certificate chain".
- The pool in `src/db/client.ts` is capped at 3 connections because the session pooler has a low connection limit and `next build` opens one pool per worker.

Tests use Node's built-in runner, with no test framework dependency. They cover pure logic (`cart.ts`, `checkout.ts`, `order-status.ts` and `admin/product-input.ts` in `src/lib/`), plus `admin-guard.test.ts`, which reads the admin source files.

`typecheck` runs `next typegen` first because the route types in `.next/types` go stale when pages are added or removed. Plain `tsc` then fails with errors like `Cannot find module '../../src/app/page.js'`.

## Architecture

App Router app in `src/` with `@/*` → `src/*`.

- **Layout nesting:** `src/app/layout.tsx` owns `<html>`/`<body>`, the fonts and default metadata. Storefront pages live in the `(shop)` route group, where `src/app/(shop)/layout.tsx` adds `SiteHeader`, `<main>` and `SiteFooter`. Pages that need a different shell (checkout, admin) should go in a sibling route group with its own layout rather than in `(shop)`.
- **Typed layout/page props:** use Next's global generated helpers (`LayoutProps<"/route">`, `PageProps<"/route">`), not hand-written prop types.
- **`src/config/site.ts`** holds the store name, description and nav links. The root metadata (title template `%s | <name>`), header, footer and home page all read from it, so put site-wide copy there instead of hard-coding it.
- **Design system:** Tailwind v4 is configured in CSS. There is no `tailwind.config.js`. Tailwind is wired into Turbopack through a loader rule in `next.config.ts`. All tokens and custom utilities live in `src/app/globals.css`:
  - Tailwind's default colour palette and breakpoints are **reset**, so classes like `text-gray-500` or `bg-red-600` don't exist. Use the tokens instead: `ink`, `muted`, `subtle`, `disabled`, `background`, `surface`, `surface-warm`, `line`, `line-strong`, `sale`, `sale-soft`, `success`, `success-soft` and `info`.
  - `sale` is the only accent colour. Reserve it for prices and promotions, never for general UI.
  - The breakpoints are `sm` 768px, `md` 992px, `lg` 1200px, `xl` 1440px and `2xl` 1800px.
  - Body text is `text-sm` (14px). The scale adds `text-2xs` (10px).
  - Light theme only.
  - The custom utilities are `container-page` / `container-wide` / `container-prose` (responsive gutters built in), `grid-products`, `text-label`, `link` and `scrollbar-none`, plus `aspect-product` (3:4), `rounded-xs` (2px) and `h-(--header-height)`.
  - The base layer sets the default border colour (a bare `border` uses `line`) and a global `:focus-visible` outline.
- **UI primitives** live in `src/components/ui/`: `Button`, `Badge` and `Price`. Use `buttonVariants()` to style a `next/link` `<Link>` as a button. Buttons are square (`rounded-none`). `Price` takes amounts in minor units (cents).
- **Database (PostgreSQL + Drizzle ORM 0.45, `pg` driver):**
  - Schema in `src/db/schema.ts` with `casing: "snake_case"`: `categories`, `products` (FK `category_id`, `ON DELETE RESTRICT`) and `product_stock` (one row per product and size, composite PK, `ON DELETE CASCADE`). Prices are integer cents (`price_cents`, nullable `compare_at_cents`) with CHECK constraints. There are no variants: colours are a display-only `jsonb` swatch list. `products.status` is `active` | `draft` (default `active`).
  - Migrations are generated SQL in `drizzle/`. Change the schema, run `db:generate`, review the SQL, then commit it. Don't use `drizzle-kit push`.
  - `src/db/index.ts` is the app's `server-only` client. In development it keeps only the pool on `globalThis`, never the Drizzle client, which holds the schema it was created with: a cached client breaks `db.query.<newTable>` after a schema change. Scripts use `createDb()` from `src/db/client.ts`. The seed data lives in `src/db/seed-data.ts`.
  - `src/lib/catalog.ts` is the server-only query layer (`getProducts`, `getProductBySlug`, `getNewArrivals`, `getBestSellers`, `getProductsBySlugs`), wrapped in React `cache()`. It only ever returns `active` products (drafts exist only in the admin), and `getCategories()` only lists categories with an active product. It maps rows to `Product` from `src/lib/types.ts`: `sizes`, `soldOutSizes` (quantity 0) and `stock` (the sum) are derived from `product_stock`. Client components import types from `@/lib/types`, never from `catalog`.
  - Merchandising copy that isn't in the DB (hero, editorial, collections, the homepage `categoryTiles` rail, `authImagery` for the sign-in/up pages, colour filter groups) lives in `src/lib/content.ts`. Curated lists reference products by **slug**.
- **Homepage:**
  - Homepage sections live in `src/app/(shop)/_components/`, a private folder so they aren't routes. `NewArrivals`, `BestSellers` and `EditorialBanner` are async Server Components that query the DB. The page uses `revalidate = 60`.
  - `ProductCard` (in `src/components/product/`) is shared between sections.
  - Remote images are allowed only from `images.unsplash.com` (`images.remotePatterns` in `next.config.ts`).
  - Next 16 uses `preload`, not `priority`, on `next/image`.
  - Horizontal rails that bleed to the screen edge (`-mx-*` + `px-*`) also need matching `scroll-px-*`, or scroll snapping pulls the first item flush to the edge.
- **Product listings:** `/collections` (all products) and `/collections/[slug]` share `ProductListing` in `src/app/(shop)/collections/_components/`.
  - The collections themselves (titles, campaign images, and a `select(products)` function choosing which products) are defined in `src/lib/listing.ts`. `getListing()` is async: it loads all products and filters, facets and sorts them in memory, which is fine at this catalogue size. An unknown slug returns 404.
  - Filters and sort live in the URL (`?color=black,blue&size=m&sort=price-asc`), so filtered views are shareable. Both routes read `searchParams` and render dynamically.
  - Filter options are plain server-rendered links (`scroll={false}`, `replace`, `prefetch={false}`) inside the `FilterDrawer` client dialog, which stays open while filters change.
  - The toolbar is intentionally not sticky (cards scrolling under it looked clipped).
  - The listing grid is deliberately larger than `grid-products` (2/3/4/4/5 columns) so photography leads.
- **Product pages:** `/products/[slug]` is prerendered for every product in the DB at build time (`generateStaticParams`) with `revalidate = 60`. Products added later render on first request, and unknown slugs 404.
  - It sits in `container-page` (not `container-wide`) so the photo stays in view on wide screens.
  - `PurchaseOptions` (colour/size radios, add to bag) is the only client component. It calls `addToCart` and shows the server's message when an add is refused.
  - Stock is `product.stock` plus `soldOutSizes`, both derived from `product_stock`, where `quantity` means units available to sell (see Checkout). `getStockState()` in `src/lib/types.ts` treats 5 or fewer as low stock. `ProductCard` shows a "Sold out" badge.
  - `categoryHref()` in `src/lib/listing.ts` links a product's category to its collection, or to a filtered department listing when no collection exists.
- **Cart (`/cart`, shopper-facing copy says "bag"):**
  - **Each user has their own cart in the database:** one `carts` row per user, with `lines` as jsonb (`{ code, size, color, quantity }`), capped at 30 lines. It's read and written whole, because line order decides who gets scarce stock. It holds no prices. `readCart()` and `writeCart()` take a user id, which must come from `requireUser()`, never from the client.
  - Lines reference `products.code`, not `id`: `db:seed` restarts identity values.
  - `src/lib/cart.ts` holds the pure rules (`addLine`, `setLineQuantity`, `removeLine`, `reconcileCart`, `priceCart`) and is the only place cart money is calculated. `src/lib/cart-server.ts` reads and writes the `carts` row and loads products. Actions are in `src/app/(shop)/cart/actions.ts`.
  - **The cart is for signed-in shoppers only:** `/cart` and all three actions call `requireUser()`. Keep `/cart` out of the proxy matcher: Server Actions POST to the current URL, so the proxy would answer them with a redirect the action client can't read, and a shopper whose session expired would get "An unexpected response was received from the server" instead of being sent to sign-in. The same applies to any proxied route that gains a Server Action. `CartLink` renders nothing without a confirmed session (display only). `PurchaseOptions` shows "Sign in to add to bag" to guests, reading the session only for that label.
  - **Never accept a price from the client.** Actions take references and a quantity; `priceCart()` uses `products.price_cents`.
  - `getCartProducts()` leaves out draft products, so cart rules treat a draft like a deleted product: it can't be added, `reconcileCart()` drops it from bags, and checkout can't include it.
  - `getCartProducts()` is deliberately uncached, so stock checks see the database rather than a page that can be 60 seconds stale.
  - Colours carry no stock, so a size's quantity is shared across its colours (lines of one size draw from one pool in cart order).
  - Each action reconciles the cart, applies the change and saves it. `writeCart()` calls `revalidatePath("/cart")`, because a database write doesn't refresh the page the way setting a cookie does. `/cart` shows corrections while rendering without saving them, so the next action persists them and the header count can lag until then.
  - Adding to the bag doesn't reserve stock. Checkout does (see Checkout).
  - `CartLink` fetches the count from `/api/cart/count` in the browser to keep storefront pages static. Client code calls `notifyCartChanged()` after a cart action.
  - `/cart` is `CartLine` plus `CartSummary`, and the empty state reuses `BestSellers`. Stock messages come from `cartStockNote()`, which uses the same 5-or-fewer threshold as `getStockState()`. Sold-out lines show no price and stay removable. Every stock state can be reproduced by editing a `carts` row, without touching stock.
  - `QuantityControl` shows the quantity optimistically and falls back to the server's answer. Removing a line moves focus to the `BAG_HEADING_ID` heading.
- **Checkout and orders (Stripe hosted Checkout, thin events):**
  - **Our database owns what's sold and for how much; Stripe owns payment.** There are no Stripe Products, Prices or Customers. `startCheckout()` (in the cart actions) takes no arguments, and `buildCheckoutSession()` in `src/lib/checkout.ts` builds every amount from server data. Never accept a price or payment status from the client.
  - `src/lib/checkout.ts` also holds the shipping rates, free-shipping threshold, US-only shipping and the `AUTOMATIC_TAX_ENABLED` switch. **Tax is off.** Stripe Tax has no head office or registrations yet, and turning the switch on without them silently collects nothing.
  - **Stock is reserved before the shopper reaches Stripe:** `reserveOrder()` creates a `pending` order and takes its stock in one transaction, with a guarded decrement. Colours share a size's stock, so demand is summed per size by `stockDemand()`, which also sorts rows to prevent deadlocks. A partial unique index allows one `pending` order per user.
  - **`syncOrderFromSession()` in `src/lib/orders.ts` is the only way an order learns about a payment.** It reads the session from Stripe's API and applies `nextOrderState()`, a pure function in `src/lib/order-status.ts`. The webhook (`src/app/api/webhooks/stripe/route.ts`), the return route and `orders:reconcile` all use it. Never mark an order paid from a redirect or from event contents. Amounts that don't match the order go to `needs_review`.
  - **Stripe events can repeat and arrive in any order.** Thin events are only a signal to fetch current state. `stripe_events` dedupes by event ID inside the same transaction as the order change, and the status check under `SELECT ... FOR UPDATE` covers duplicates that have different IDs. Stock only moves when that call changed the status.
  - **Never make a Stripe call inside a transaction.** The pool has 3 connections, shared with auth.
  - **Stock from an order with a session is only released after Stripe confirms the session can't be paid.** Use `expireOrderSession()`, never a local timeout. Sessions last 31 minutes (Stripe's minimum is 30).
  - `/checkout/complete` and `/checkout/cancel` are route handlers, not pages, because they only act and redirect. `confirmOrderPayment()` in `src/lib/order-confirmation.ts` syncs the order and subtracts the ordered lines from the cart once (`cart_cleared_at`), so items added in another tab survive. Only the return route and the confirmation page call it, so a shopper who pays but never returns keeps those lines in their bag.
  - `order_items` are immutable snapshots. `product_code` deliberately has no foreign key, because `db:seed` truncates `products` with CASCADE. Don't run `db:seed` while orders are `pending`: it resets stock, so their later release would add units back on top.
  - Coming back from Stripe without paying lands on `/cart?checkout=cancelled|expired|unfinished`, and `checkoutNotice()` turns that value into copy, so URL text is never shown. `CartSummary` shows an estimate from `checkoutEstimate()` using standard delivery; Stripe's page has the final total. `CheckoutButton` resets on `pageshow`, because the browser's Back button can restore the page from its cache mid-redirect. `Notice` (`src/components/ui/`) is the shared status panel.
  - After paying, shoppers land on `/checkout/confirmation/[id]`, in `(shop)`. It shows `pending`, `processing`, `paid` and `needs_review` from the database and redirects every other status to the order page. If the sync fails on return, the shopper still lands there, because they may have paid. While an order is unsettled, `PaymentWatcher` calls a Server Action that re-syncs it, slowing down and stopping after about two minutes, so the page must stay out of the proxy matcher. `pending` copy must never say the shopper hasn't been charged. Order pages are `/account/orders` and `/account/orders/[id]`, and they share `order-details.tsx` with the confirmation page. A part refund leaves an order `paid`, so `orderStatusNotice()` takes `refundedCents` to describe it. Read through `src/lib/order-queries.ts`, where every query is scoped to a user id. The order list selects only the columns it shows, and leaves out `pending`, `expired` and `cancelled` checkouts, which were never orders from the shopper's view. Refunds are made in the Stripe Dashboard and don't restock, because returned goods may not be resellable.
- **Shared building blocks:** `Breadcrumb` and `SectionHeader` (`src/components/layout/`) and `Disclosure` (`src/components/ui/`, a native `<details>`) are used across the homepage, listings and product pages. Service copy (shipping, returns) lives in `siteConfig.service`.
- **Class names:** combine conditional or conflicting Tailwind classes with `cn()` from `@/lib/utils` (clsx + tailwind-merge).
- **Authentication (Better Auth 1.7, email/password only):**
  - Tables `users` (with `role`: `customer` | `admin`, CHECK-constrained, default `customer`), `sessions`, `accounts` (holds the password hash) and `verifications` are hand-written in `src/db/schema.ts` to Better Auth's core schema, and mapped to its models in `src/lib/auth.ts`. They have RLS enabled with no policies, so Supabase's Data API can't read them. The app connects as the owner and is unaffected. Don't use `npx auth generate`, because it can't import the `server-only` config.
  - `src/lib/auth.ts` (server-only) is the Better Auth instance. It shares the app's Drizzle pool, uses rolling 30-day DB sessions with no cookie cache (so sign-out and role changes apply immediately), and puts `nextCookies()` last. `role` is an `additionalField` with `input: false`, so sign-up can't set it.
  - The handler is `src/app/api/auth/[...all]/route.ts`.
  - After a successful sign-in or sign-up, `AuthForm` does a full page load (`window.location.replace(redirectTo)`), **not** `router.replace`/`router.refresh`. The client router remembers that `/account` redirected to `/sign-in` while signed out, so a soft navigation lands back on the sign-in page ("Signed in" never leaves, and the server logs 307s). The auth-page switch links use `replace` so only one auth page is ever in history.
  - **Sign-in, sign-up and sign-out must go through `authClient` (`src/lib/auth-client.ts`)**, which posts to `/api/auth`. Better Auth applies rate limiting and origin checks only to HTTP requests, not to server-side `auth.api.*` calls. Going through the client also keeps the header's `useSession` state correct, and sign-out ends with a full page load (`SignOutButton`), like sign-in.
  - **Protect every page and server action with `requireUser()` / `requireAdmin()` from `src/lib/session.ts`** (the DAL, which validates against the DB once per request via `cache()`). Never protect in a layout, because layouts don't re-run on client navigation. `src/proxy.ts` only redirects requests to `/account` that have no session cookie. That redirect is a UX shortcut, not security. `/admin` is deliberately not in the matcher, because admin pages host Server Actions (see the cart note on proxied actions).
  - Non-admins get `notFound()` on admin routes (`forbidden()` is still experimental in Next 16).
  - Untrusted `?next=` values go through `safeRedirect()` (`src/lib/redirect.ts`). After auth, people go to `next` when it's a valid same-site path, otherwise to the homepage. The proxy and `requireUser()` deliberately send people to a plain `/sign-in` (no `next`), so signing in always lands on the homepage.
  - **The shared header must not read the session on the server.** Doing so would make every static storefront page dynamic. `AccountLink` shows the signed-in state with `authClient.useSession()` in the browser: a filled initial and first name when signed in, "Sign in" when signed out, and a neutral icon while unknown. This is display only, never access control.
  - Routes: `/sign-in` and `/sign-up` (`(shop)/(auth)/`, sharing `AuthPage` and `AuthForm`), `/account` and `/account/details` (`(shop)/account/`) and `/admin` (the `(admin)` route group, with its own shell).
- **Admin area (`(admin)`):** sections are `/admin` (overview), `/admin/products`, `/admin/stock`, `/admin/categories` and `/admin/orders`, listed once in `adminSections` (`admin/_components/admin-sections.ts`) and shared by `AdminNav` and the overview. The layout owns the header and nav. Each page owns its `<h1>` through `AdminPageHeader`. The layout calls `requireAdmin()` only so that non-admins never see the admin chrome: customers get the plain site 404 and signed-out visitors go to sign-in. **Every admin page, layout, route handler and exported Server Action calls `await requireAdmin()` itself.** `src/lib/admin-guard.test.ts` scans `src/app/(admin)` and `src/lib/admin` and fails when one doesn't. It also rejects inline `"use server"`, so actions live in `actions.ts` files. Admin pages use `export const generateMetadata = adminMetadata("Title")` (`admin/_components/admin-metadata.ts`), never a static `metadata` export: static metadata still renders when the layout 404s, so a customer's tab would read "Products · Admin".
  - **Products (`/admin/products`, `/new`, `/[id]`):** the list shows drafts too, with `?status=active|draft` and `?q=` (name or code) filtered in memory. `ProductForm` (client, `useActionState`, `noValidate`) is shared by create and edit, and the actions are in `products/actions.ts`. **All validation is server-side** in `src/lib/admin/product-input.ts` (pure, tested): dollar strings become integer cents, compare-at must be above price, slugs default from the name, colours are `Name #hex` lines, and image URLs must be `https://images.unsplash.com/photo-…`. A rejected form returns the typed values, and the form remounts per submission (`key`) to show them. `src/lib/admin/products.ts` (server-only) is the admin query layer. Unlike `catalog.ts` it sees drafts, so every export calls `requireAdmin()` too, which the guard test enforces. Unique code/slug and category FK violations become field errors. The code and the sizes are set once at creation (carts and order history reference codes; stock is per size). New products default to draft. Every write calls `revalidatePath("/", "layout")`, because the whole storefront is built from products. Products can't be deleted.
  - **Account area:** `account/layout.tsx` owns the "My account" `<h1>`, the breadcrumb and `AccountNav`. `AccountNav` is underlined tabs on phones and a sticky sidebar from `md` up, with sign-out last. To add a section, add it to `accountNav` in `account/_components/account-nav.tsx`, start the page at `<h2>`, and call `requireUser()` in it. `DetailList` (with `formatDate`) renders label/value rows. Account details are read-only.
- Components are Server Components unless they need interactivity (currently `FilterDrawer`, `SortSelect`, `PurchaseOptions`, `QuantityControl`, `CheckoutButton`, `PaymentWatcher`, `CartLink`, `AccountLink`, `SignOutButton`, `AuthForm`, `AdminNav` and `ProductForm`). Add `"use client"` only where needed.

## Scope

The project is intentionally minimal. The database covers products, categories, per-size stock, carts, orders and email/password auth (sign up, sign in, sign out, a customer `/account` page and an `/admin` area with product management, where stock, categories and orders are still placeholders). The cart is saved per user and requires signing in, and checkout uses Stripe's hosted page. Social login, password reset, email verification, 2FA, account editing, order emails, dispute handling, admin stock, category and order screens, promo codes, saved cards, wishlists, reviews, warehouses, product variants and real admin features have not been built yet. Don't add them unless asked. The nav links are placeholders.
