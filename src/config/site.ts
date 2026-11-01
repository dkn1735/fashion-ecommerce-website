const shipping = "Free shipping on orders over $50";
const returns = "Free 30-day returns";

export const siteConfig = {
  name: "Fashion Store",
  description:
    "Modern wardrobe essentials and seasonal edits, delivered to your door.",
  announcement: `${shipping} · ${returns}`,
  /** Service promises repeated on product pages. */
  service: { shipping, returns },
  nav: [
    { label: "New In", href: "/collections/new" },
    { label: "Women", href: "/collections/women" },
    { label: "Men", href: "/collections/men" },
    { label: "Outerwear", href: "/collections/outerwear" },
    { label: "Accessories", href: "/collections/accessories" },
    { label: "Sale", href: "/collections/sale", sale: true },
  ],
} as const;
