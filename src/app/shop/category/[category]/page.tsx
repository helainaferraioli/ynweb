import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import FadeIn from "@/components/FadeIn";
import ProductCard from "@/components/ProductCard";
import { CATEGORIES, getShopProducts } from "@/lib/shop";

export const revalidate = 60;

type Params = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category } = await params;
  const name = CATEGORIES[category];
  if (!name) return {};
  return {
    title: `${name} — Shop`,
    description: `${name} from Yesterday's News. Pickup only at 428 Court Street in Carroll Gardens.`,
  };
}

export default async function CategoryPage({ params }: Params) {
  const { category } = await params;
  const name = CATEGORIES[category];
  if (!name) notFound();

  const products = await getShopProducts(category);

  return (
    <main className="flex flex-col" style={{ backgroundColor: "#f6e6c9" }}>
      <FadeIn>
        <section className="px-6 md:px-14 pt-6 pb-20 md:pt-8 md:pb-28 mt-[100px] md:mt-[130px]">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col items-center text-center gap-3 mb-6 md:mb-8 max-w-xl mx-auto">
              <Link
                href="/shop"
                className="text-xs font-bold tracking-widest uppercase w-fit hover:opacity-70 transition-opacity"
                style={{ color: "#971B2E" }}
              >
                ← All Shop
              </Link>
              <h1
                className="font-serif text-4xl md:text-5xl leading-tight"
                style={{ color: "#1a0a0e" }}
              >
                {name}
              </h1>
              <p className="font-serif text-base leading-relaxed" style={{ color: "#3a2010" }}>
                Pick-up only at 428 Court Street (for now).
              </p>
            </div>

            {products.length === 0 ? (
              <p className="font-serif text-lg" style={{ color: "#3a2010" }}>
                Nothing here just now. Check back soon.
              </p>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
                {products.map((product) => (
                  <li key={product._id}>
                    <ProductCard product={product} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </FadeIn>

      <FadeIn>
        <Footer />
      </FadeIn>
    </main>
  );
}
