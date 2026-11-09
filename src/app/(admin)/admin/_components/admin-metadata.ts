import type { Metadata } from "next";

import { notFoundMetadata } from "@/components/layout/not-found-message";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/session";

/*
 * Admin titles, only for admins. Static `metadata` exports are still rendered
 * when the layout calls `notFound()` for a non-admin, so a customer's 404 tab
 * would read "Products · Admin". For non-admins the layout gives the 404 title
 * instead, and pages return nothing so it stands. `getSession()` is cached per request, so this
 * reuses the layout's session check.
 */

const isAdmin = async () => (await getSession())?.user.role === "admin";

/** For the admin layout: the title template. */
export async function adminLayoutMetadata(): Promise<Metadata> {
  const robots = { index: false, follow: false };
  if (!(await isAdmin())) return { ...notFoundMetadata, robots };
  return {
    title: { default: "Admin", template: `%s · Admin | ${siteConfig.name}` },
    robots,
  };
}

/** For an admin page: `export const generateMetadata = adminMetadata("Products")`. */
export function adminMetadata(title: string) {
  return async (): Promise<Metadata> => ((await isAdmin()) ? { title } : {});
}
