import { Badge } from "@/components/ui/badge";
import type { ProductStatus } from "@/lib/admin/product-input";

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return status === "active" ? (
    <Badge tone="success">Active</Badge>
  ) : (
    <Badge>Draft</Badge>
  );
}
