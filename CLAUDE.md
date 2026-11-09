# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

This project uses Next.js 16.4, React 19.3 and Tailwind CSS v4, which are newer than much training data. Check `node_modules/next/dist/docs/` before using any Next.js API or file convention.

## Commands

```bash
npm run dev            # dev server (Turbopack) at http://localhost:3000
npm run build
npm run lint
npm run typecheck      # next typegen && tsc --noEmit
npm test               # node:test via tsx, src/**/*.test.ts
npm run format         # Prettier (with Tailwind class sorting)

npm run db:generate    # new SQL migration from src/db/schema.ts
npm run db:migrate
npm run db:seed        # reset products/categories/stock to the sample catalogue
npm run db:studio

npm run auth:make-admin -- <email> [--revoke]   # user must sign up first
npm run orders:reconcile                        # catch up orders whose Stripe webhook never arrived
```

- `typecheck` runs `next typegen` first because the route types in `.next/types` go stale when pages are added or removed. Plain `tsc` then fails with `Cannot find module '../../src/app/page.js'`.
- Tests use Node's built-in runner, with no framework. They cover pure logic only, plus `src/lib/admin-guard.test.ts`, which scans admin source files (see Admin).

## Environment

- `.env` needs `DATABASE_URL`, `BETTER_AUTH_SECRET` (≥32 chars), `BETTER_AUTH_URL` (`http://localhost:3000` locally; Stripe's return URLs are built from it), `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
- `STRIPE_SECRET_KEY` is a restricted `rk_test_` key with Checkout Sessions write, PaymentIntents read and Charges read.
- Locally, forward webhooks with `stripe listen --events v1.checkout.session.completed,v1.checkout.session.async_payment_succeeded,v1.checkout.session.async_payment_failed,v1.checkout.session.expired,v1.charge.refunded --forward-to localhost:3000/api/webhooks/stripe`, which prints the `whsec_` secret.
- The database is on Supabase (project `tguyakqcniglxafacrrs`, `eu-central-1`). It must be migrated and seeded for `dev` **and** `build`, because the homepage and product pages prerender from it.
  - Use the **session pooler** URL (`postgresql://postgres.tguyakqcniglxafacrrs:<password>@aws-1-eu-central-1.pooler.supabase.com:5432/postgres?uselibpqcompat=true&sslmode=require`). The direct `db.<ref>.supabase.co` host is IPv6-only and fails with `getaddrinfo ENOTFOUND` on IPv4 networks.
  - Keep `uselibpqcompat=true&sslmode=require`. A plain `sslmode=require` makes `pg` 8.x verify Supabase's private CA and fail with "self-signed certificate in certificate chain".
  - The pool (`src/db/client.ts`) is capped at 3 connections, because the session pooler has a low limit and `next build` opens one pool per worker. It's shared with auth.

## Conventions

- App Router in `src/`, `@/*` → `src/*`. Storefront pages live in the `(shop)` route group. Pages that need a different shell go in a sibling route group with its own layout, like `(admin)`.
- Use Next's generated `LayoutProps<"/route">` / `PageProps<"/route">`, not hand-written prop types.
- Site-wide copy (store name, nav, service copy) lives in `src/config/site.ts`. Merchandising copy that isn't in the DB (hero, editorial, collections imagery, colour families) lives in `src/lib/content.ts`, and curated lists reference products by **slug**.
- Server Components by default. Add `"use client"` only where interactivity needs it.
- Combine conditional Tailwind classes with `cn()` from `@/lib/utils`. Every untrusted order id goes through `isUuid()` before a query, because a malformed value in a `uuid` column is a 500.
- Next 16 uses `preload`, not `priority`, on `next/image`. Remote images are allowed only from `images.unsplash.com/photo-…`.
- Horizontal rails that bleed to the screen edge (`-mx-*` + `px-*`) also need matching `scroll-px-*`, or scroll snapping pulls the first item flush to the edge.

### Design system

- Tailwind v4 is configured in CSS only (`src/app/globals.css`; no `tailwind.config.js`), and wired into Turbopack through a loader rule in `next.config.ts`.
- Tailwind's default colour palette and breakpoints are **reset**, so `text-gray-500`, `bg-red-600` etc. don't exist. Use the tokens and breakpoints defined in `globals.css`.
- `sale` is the only accent colour. Reserve it for prices and promotions, never general UI.
- Body text is `text-sm`. Light theme only. Buttons are square (`rounded-none`).
- Use the `container-*` utilities for page width and gutters, and `buttonVariants()` to style a `<Link>` as a button. `Price` takes cents.
- The collections toolbar is intentionally not sticky (cards scrolling under it looked clipped). The listing grid is deliberately larger than `grid-products` so photography leads. Product pages use `container-page` (not `container-wide`) so the photo stays in view on wide screens.

## Data

- Drizzle ORM with `casing: "snake_case"`. Prices are integer cents with CHECK constraints. There are no product variants: colours are a display-only `jsonb` swatch list, and stock is per size in `product_stock`. A size's stock is shared by all its colours.
- **Every table has RLS enabled with no policies** (`.enableRLS()`), so Supabase's Data API can't read or write anything. The app connects as the table owner and is unaffected. Give every new table `.enableRLS()`, and check Supabase's security advisor after a migration.
- Migrations: change the schema, run `db:generate`, review the SQL in `drizzle/`, commit it. Never use `drizzle-kit push`.
- `src/db/index.ts` is the app's `server-only` client. In development it keeps only the **pool** on `globalThis`, never the Drizzle client, which holds the schema it was created with: a cached client breaks `db.query.<newTable>` after a schema change. Scripts use `createDb()` from `src/db/client.ts`.
- `src/lib/catalog.ts` is the storefront query layer. It only returns `active` products (drafts exist only in the admin). Client components import types from `@/lib/types`, never from `catalog`.
- Listings, search and filtering load all products and filter in memory, which is fine at this catalogue size. Filters and sort live in the URL so views are shareable.
- Carts and order history reference products by `code`, not `id`, because `db:seed` restarts identity values. `order_items` are immutable snapshots, and `product_code` deliberately has no FK because `db:seed` truncates `products` with CASCADE.
- Don't run `db:seed` while orders are `pending`. It resets stock, so their later release would add units back on top.
- `product_stock.quantity` means units **available to sell**. Units held by unpaid checkouts have already been taken off.

## Cart

- Each signed-in user has one `carts` row with `lines` as jsonb, read and written whole, because line order decides who gets scarce stock. It holds no prices. The user id must come from `requireUser()`, never from the client.
- **Never accept a price from the client.** All cart money is calculated in `src/lib/cart.ts` (`priceCart()`) from `products.price_cents`.
- The cart is signed-in only. Shopper-facing copy says "bag".
- `getCartProducts()` is deliberately uncached, so stock checks see the database rather than a page that can be 60s stale. It adds back units held by the shopper's own `pending` order: otherwise a shopper who leaves Stripe with Back would see their own items as sold out, and the next cart action would save lowered quantities. Drafts are excluded, so they behave like deleted products.
- `writeCart()` calls `revalidatePath("/cart")`, because a DB write doesn't refresh the page the way setting a cookie does. `/cart` shows corrections while rendering without saving them, and the next action persists them.
- The header's `CartLink` fetches the count from `/api/cart/count` in the browser to keep storefront pages static. Client code calls `notifyCartChanged()` after a cart action.

## Checkout and orders (Stripe hosted Checkout, thin events)

- **Our DB owns what's sold and for how much; Stripe owns payment.** No Stripe Products, Prices or Customers. `startCheckout()` takes no arguments, and every amount is built server-side in `src/lib/checkout.ts`.
- **Tax is off** (`AUTOMATIC_TAX_ENABLED`). Stripe Tax has no head office or registrations yet, and turning it on without them silently collects nothing.
- Adding to the bag doesn't reserve stock. `reserveOrder()` creates a `pending` order and takes its stock in one transaction with a guarded decrement, before the shopper reaches Stripe. `stockDemand()` sums demand per size and sorts rows into a fixed lock order to prevent deadlocks. One `pending` order per user (partial unique index).
- **`syncOrderFromSession()` (`src/lib/orders.ts`) is the only way an order learns about a payment.** It reads the session from Stripe's API and applies the pure `nextOrderState()`. Never mark an order paid from a redirect or from event contents. Amounts that don't match go to `needs_review`.
- **Stripe events can repeat and arrive in any order.** Events are only a signal to fetch current state. `stripe_events` dedupes by event ID in the same transaction as the order change, and the status check under `SELECT ... FOR UPDATE` covers duplicates with different IDs. Stock only moves when the call changed the status.
- **Never make a Stripe call inside a transaction** (3-connection pool).
- **Stock from an order with a session is only released after Stripe confirms the session can't be paid** (`expireOrderSession()`), never on a local timeout. Sessions last 31 minutes (Stripe's minimum is 30).
- After payment, `removeOrderFromCart()` subtracts the ordered lines from the cart once (`cart_cleared_at`, in the same transaction), so items added in another tab survive. It runs only on return or on the confirmation page, so a shopper who pays but never returns keeps those lines. `processing` orders clear the bag too.
- The confirmation page re-syncs unsettled orders through a Server Action (`PaymentWatcher`). `pending` copy must never say the shopper hasn't been charged.
- Every order query in `src/lib/order-queries.ts` is scoped to a user id. The shopper's order list hides `pending`, `expired` and `cancelled` checkouts.
- Refunds are made in the Stripe Dashboard and don't restock, because returned goods may not be resellable. A part refund leaves an order `paid`.
- Pages that only act and redirect (`/checkout/complete`, `/checkout/cancel`) are route handlers, not pages. Query-string values are mapped to copy, never shown as URL text.

## Authentication (Better Auth, email/password)

- Auth tables are hand-written in `src/db/schema.ts` and mapped in `src/lib/auth.ts`. Don't use `npx auth generate`: it can't import the `server-only` config.
- DB sessions with no cookie cache, so sign-out and role changes apply immediately. `role` is an `additionalField` with `input: false`, so sign-up can't set it. `nextCookies()` stays last.
- **Sign-in, sign-up and sign-out go through `authClient`** (HTTP), never `auth.api.*`, because rate limiting and origin checks apply only to HTTP requests.
- After sign-in, sign-up or sign-out, do a full page load (`window.location.replace`), **not** `router.replace`/`refresh`. The client router remembers that `/account` redirected to `/sign-in`, so a soft navigation lands back on sign-in.
- **Protect every page and Server Action with `requireUser()` / `requireAdmin()`** from `src/lib/session.ts`. Never protect in a layout, because layouts don't re-run on client navigation. The proxy's `/account` redirect is a UX shortcut, not security.
- **Keep routes that host Server Actions out of the proxy matcher** (`/cart`, `/admin`, the confirmation page). Actions POST to the current URL, and a proxy redirect reaches the action client as an unreadable response ("An unexpected response was received from the server").
- **The shared header must not read the session on the server**, or every static storefront page becomes dynamic. The header reads it in the browser, for display only.
- Untrusted `?next=` values go through `safeRedirect()`. The proxy and `requireUser()` deliberately send people to a plain `/sign-in`, so signing in lands on the homepage.
- Non-admins get `notFound()` on admin routes (`forbidden()` is still experimental in Next 16).

## Admin

- **Every admin page, layout, route handler and exported Server Action calls `await requireAdmin()` itself**, as does every export of `src/lib/admin/*` (it sees drafts). `admin-guard.test.ts` enforces this and rejects inline `"use server"`, so actions live in `actions.ts` files.
- Admin pages use `export const generateMetadata = adminMetadata("Title")`, never static `metadata`: static metadata still renders when the layout 404s, so a customer's tab would read "Products · Admin".
- All form validation is server-side, in pure tested modules in `src/lib/admin/`.
- A product's code and sizes are set once at creation. New products default to draft. Products can't be deleted. Every write calls `revalidatePath("/", "layout")`, because the whole storefront is built from products.
- **Stock saves are compare-and-swap** (`SET quantity = target WHERE quantity = expected`, all sizes in one transaction, in `stockDemand()`'s lock order). Never write an absolute quantity without that guard, because it would overwrite a checkout's reservation. Each form snapshots its values when it mounts, so a refresh can't change what it sends as `expected`.

## 404s

- `src/app/not-found.tsx` (owns a `<main>`) handles unmatched URLs and the admin area. `src/app/(shop)/not-found.tsx` renders inside the shop layout's `<main>` and must not add another.
- When a page calls `notFound()`, the page's own metadata still sets the title. So a page that can 404 uses `generateMetadata` and returns `notFoundMetadata` when its resource is missing.

## Scope

The project is intentionally minimal. Admin categories and orders are still placeholder pages. Not built yet: social login, password reset, email verification, 2FA, account editing, order emails, dispute handling, promo codes, saved cards, wishlists, reviews, warehouses, product variants, stock history, adding or removing a product's sizes. Don't add them unless asked.
