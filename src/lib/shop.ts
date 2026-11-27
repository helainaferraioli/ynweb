import type { SanityImageSource } from "@sanity/image-url";
import { sanityClient } from "@/lib/sanity";
import { CATEGORY_OPTIONS } from "../../sanity/schemas/categories";

export type ShopProduct = {
  _id: string;
  title: string;
  price: number;
  category?: string;
  photos?: { asset: { _ref: string } }[];
  quantity_available: number;
  status: string;
  posted_at?: string;
  _createdAt: string;
};

export const CATEGORIES: Record<string, string> = Object.fromEntries(
  CATEGORY_OPTIONS.map((o) => [o.value, o.title])
);

export type CategorySettings = {
  category: string;
  cover?: SanityImageSource;
  comingSoon?: boolean;
};

// Settings from the Studio's "Shop Category" documents, keyed by category value.
export async function getCategorySettings(): Promise<Record<string, CategorySettings>> {
  const docs: CategorySettings[] = await sanityClient.fetch(
    `*[_type == "shopCategory" && defined(category) && !(_id in path("drafts.**"))]{
      category,
      "cover": select(defined(cover.asset) => cover),
      comingSoon
    }`
  );
  return Object.fromEntries(docs.map((d) => [d.category, d]));
}

const PRODUCT_FIELDS = `_id, title, price, category, "photos": photos[defined(asset)], quantity_available, status, posted_at, _createdAt`;

export async function getShopProducts(category?: string): Promise<ShopProduct[]> {
  const filter = category ? ` && category == $category` : "";
  return sanityClient.fetch(
    `*[_type == "product" && status in ["live", "sold_out"]${filter}] | order(coalesce(posted_at, _createdAt) desc) {
      ${PRODUCT_FIELDS}
    }`,
    category ? { category } : {}
  );
}

export function isSoldOut(product: ShopProduct) {
  return product.status === "sold_out" || product.quantity_available <= 0;
}
