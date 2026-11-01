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
npm run format         # Prettier write (with Tailwind class sorting)
npm run format:check
```

There is no test framework yet.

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
- **Homepage and data:**
  - Homepage sections live in `src/app/(shop)/_components/`, a private folder so they aren't routes.
  - `ProductCard` (in `src/components/product/`) is shared between sections.
  - All content comes from sample data in `src/lib/catalog.ts` (products, collections, categories, hero/editorial copy) until a real data source exists.
  - Remote images are allowed only from `images.unsplash.com` (`images.remotePatterns` in `next.config.ts`).
  - Next 16 uses `preload`, not `priority`, on `next/image`.
  - Horizontal rails that bleed to the screen edge (`-mx-*` + `px-*`) also need matching `scroll-px-*`, or scroll snapping pulls the first item flush to the edge.
- **Product listings:** `/collections` (all products) and `/collections/[slug]` share `ProductListing` in `src/app/(shop)/collections/_components/`.
  - The collections themselves (titles, which products, campaign images) are defined in `src/lib/listing.ts`. An unknown slug returns 404.
  - Filters and sort live in the URL (`?color=black,blue&size=m&sort=price-asc`), so filtered views are shareable. Both routes read `searchParams` and render dynamically.
  - Filter options are plain server-rendered links (`scroll={false}`, `replace`, `prefetch={false}`) inside the `FilterDrawer` client dialog, which stays open while filters change.
  - The toolbar is intentionally not sticky (cards scrolling under it looked clipped).
  - The listing grid is deliberately larger than `grid-products` (2/3/4/4/5 columns) so photography leads.
- **Product pages:** `/products/[slug]` is prerendered for every sample product (`generateStaticParams`, `dynamicParams = false`).
  - It sits in `container-page` (not `container-wide`) so the photo stays in view on wide screens.
  - `PurchaseOptions` (colour/size radios, add to bag) is the only client component. The bag doesn't exist yet, so adding only shows a confirmation.
  - Stock is `product.stock` plus optional `soldOutSizes`. `getStockState()` in the catalog treats 5 or fewer as low stock. `ProductCard` shows a "Sold out" badge.
  - `categoryHref()` in `src/lib/listing.ts` links a product's category to its collection, or to a filtered department listing when no collection exists.
- **Shared building blocks:** `Breadcrumb` and `SectionHeader` (`src/components/layout/`) and `Disclosure` (`src/components/ui/`, a native `<details>`) are used across the homepage, listings and product pages. Service copy (shipping, returns) lives in `siteConfig.service`.
- **Class names:** combine conditional or conflicting Tailwind classes with `cn()` from `@/lib/utils` (clsx + tailwind-merge).
- Components are Server Components unless they need interactivity (currently `FilterDrawer`, `SortSelect` and `PurchaseOptions`). Add `"use client"` only where needed.

## Scope

The project is intentionally minimal. Authentication, database schemas, payments and admin features have not been built yet. Don't add them unless asked. The nav links and cart icon are placeholders.
