/** The admin areas, in nav order. Shared by `AdminNav` and the overview page. */
export const adminSections = [
  {
    label: "Overview",
    href: "/admin",
    description: "Where each admin task lives.",
  },
  {
    label: "Products",
    href: "/admin/products",
    description: "View, create and edit products.",
  },
  {
    label: "Stock",
    href: "/admin/stock",
    description: "Units available to sell, per product and size.",
  },
  {
    label: "Categories",
    href: "/admin/categories",
    description: "Create, rename and remove product categories.",
  },
  {
    label: "Orders",
    href: "/admin/orders",
    description: "Every customer's orders and their payment status.",
  },
] as const;
