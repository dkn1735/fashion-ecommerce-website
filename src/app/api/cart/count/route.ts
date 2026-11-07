import { countItems } from "@/lib/cart";
import { readCart } from "@/lib/cart-server";
import { getSession } from "@/lib/session";

/**
 * The signed-in shopper's item count for the header, which reads it in the
 * browser so storefront pages can stay static.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });

  return Response.json(
    { count: countItems(await readCart(session.user.id)) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
