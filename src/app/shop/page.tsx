import type { Metadata } from "next";
import Image from "next/image";
import Footer from "@/components/Footer";
import FadeIn from "@/components/FadeIn";
import ShopCard from "@/components/ShopCard";
import ProductCard from "@/components/ProductCard";
import WaitlistForm from "@/components/WaitlistForm";
import { urlFor } from "@/lib/sanity";
import type { SanityImageSource } from "@sanity/image-url";
import {
  CATEGORIES,
  getCategorySettings,
  getShopProducts,
  isSoldOut,
  type CategorySettings,
  type ShopProduct,
} from "@/lib/shop";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Hats, totes, and vintage finds from Yesterday's News. Pickup only at 428 Court Street in Carroll Gardens.",
};

export const revalidate = 60;

type Entry =
  | { kind: "product"; product: ShopProduct }
  | { kind: "category"; slug: string; products: ShopProduct[] }
  | { kind: "comingSoon"; slug: string };

// Products arrive newest first. Each category becomes one tile, placed where
// its newest item would have appeared; uncategorized items show on their own.
// "Coming soon" categories go last and hide any items already in them.
function buildEntries(
  products: ShopProduct[],
  settings: Record<string, CategorySettings>
): Entry[] {
  const entries: Entry[] = [];
  const categoryEntries = new Map<string, Extract<Entry, { kind: "category" }>>();
  const comingSoon = Object.keys(CATEGORIES).filter((slug) => settings[slug]?.comingSoon);

  for (const product of products) {
    const slug = product.category;
    if (slug && comingSoon.includes(slug)) continue;
    if (slug && CATEGORIES[slug]) {
      const existing = categoryEntries.get(slug);
      if (existing) {
        existing.products.push(product);
      } else {
        const entry = { kind: "category" as const, slug, products: [product] };
        categoryEntries.set(slug, entry);
        entries.push(entry);
      }
    } else {
      entries.push({ kind: "product", product });
    }
  }

  for (const slug of comingSoon) entries.push({ kind: "comingSoon", slug });

  // Category tiles lead, in the order listed in sanity/schemas/categories.ts
  // (Caps, Totes, T-Shirts); single items keep their newest-first order after them.
  const categoryOrder = Object.keys(CATEGORIES);
  const tiles = [...categoryEntries.values()].sort(
    (a, b) => categoryOrder.indexOf(a.slug) - categoryOrder.indexOf(b.slug)
  );
  return [...tiles, ...entries.filter((e) => e.kind !== "category")];
}

function ComingSoonCard({ slug, cover }: { slug: string; cover?: SanityImageSource }) {
  return (
    <div className="flex flex-col gap-4" aria-label={`${CATEGORIES[slug]}, coming soon`}>
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: "4/5", backgroundColor: "#e8d9be" }}
      >
        {cover && (
          <Image
            src={urlFor(cover).width(900).height(1125).fit("crop").url()}
            alt=""
            fill
            className="object-cover grayscale opacity-60"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        )}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
        >
          <span className="text-white text-sm md:text-base font-bold tracking-[0.3em] uppercase">
            Coming soon
          </span>
        </div>
      </div>
      <WaitlistForm category={slug} name={CATEGORIES[slug]} />
    </div>
  );
}

function CategoryCard({
  slug,
  products,
  coverOverride,
}: {
  slug: string;
  products: ShopProduct[];
  coverOverride?: SanityImageSource;
}) {
  const cover =
    coverOverride ??
    products.find((p) => !isSoldOut(p))?.photos?.[0] ??
    products[0].photos?.[0];
  const allSoldOut = products.every(isSoldOut);
  const name = CATEGORIES[slug];

  return (
    <ShopCard
      href={`/shop/category/${slug}`}
      imageSrc={cover ? urlFor(cover).width(900).height(1125).fit("crop").url() : null}
      title={name}
      subtitle={`${products.length} ${products.length === 1 ? "style" : "styles"}`}
      badge={allSoldOut ? "Sold out" : null}
      soldOut={allSoldOut}
      cta={`Shop ${name}`}
      inline
    />
  );
}

export default async function Shop() {
  const [products, settings] = await Promise.all([getShopProducts(), getCategorySettings()]);
  const entries = buildEntries(products, settings);

  return (
    <main className="flex flex-col" style={{ backgroundColor: "#f6e6c9" }}>
      <FadeIn>
        <section className="px-6 md:px-14 pt-6 pb-20 md:pt-8 md:pb-28 mt-[100px] md:mt-[130px]">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col items-center text-center gap-3 mb-6 md:mb-8 max-w-xl mx-auto">
              <h1
                className="font-serif text-4xl md:text-5xl leading-tight"
                style={{ color: "#1a0a0e" }}
              >
                Shop
              </h1>
              <p className="font-serif text-base leading-relaxed" style={{ color: "#3a2010" }}>
                Pick-up only at 428 Court Street (for now).
              </p>
            </div>

            {entries.length === 0 ? (
              <p className="font-serif text-lg" style={{ color: "#3a2010" }}>
                Nothing on the shelf just now. Check back soon.
              </p>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
                {entries.map((entry) =>
                  entry.kind === "comingSoon" ? (
                    <li key={`soon-${entry.slug}`}>
                      <ComingSoonCard slug={entry.slug} cover={settings[entry.slug]?.cover} />
                    </li>
                  ) : entry.kind === "category" ? (
                    <li key={`category-${entry.slug}`}>
                      <CategoryCard
                        slug={entry.slug}
                        products={entry.products}
                        coverOverride={settings[entry.slug]?.cover}
                      />
                    </li>
                  ) : (
                    <li key={entry.product._id}>
                      <ProductCard product={entry.product} />
                    </li>
                  )
                )}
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
