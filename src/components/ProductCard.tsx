import ShopCard from "@/components/ShopCard";
import { urlFor } from "@/lib/sanity";
import { isSoldOut, type ShopProduct } from "@/lib/shop";

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function isNew(product: ShopProduct) {
  const stamp = product.posted_at ?? product._createdAt;
  return Date.now() - new Date(stamp).getTime() < NEW_WINDOW_MS;
}

export default function ProductCard({ product }: { product: ShopProduct }) {
  const soldOut = isSoldOut(product);
  const photo = product.photos?.[0];
  const badge = soldOut
    ? "Sold out"
    : product.quantity_available === 1
      ? "Last one"
      : isNew(product)
        ? "New"
        : null;

  return (
    <ShopCard
      href={`/shop/${product._id}`}
      imageSrc={photo ? urlFor(photo).width(900).height(1125).fit("crop").url() : null}
      title={product.title}
      subtitle={`$${product.price.toLocaleString()}`}
      badge={badge}
      soldOut={soldOut}
      cta={soldOut ? "Sold out" : "Reserve & Pay"}
    />
  );
}
