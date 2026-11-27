import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import FadeIn from "@/components/FadeIn";
import { sanityClient, urlFor } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Hats, totes, and vintage finds from Yesterday's News. Pickup only at 428 Court Street in Carroll Gardens.",
};

export const revalidate = 60;

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

type ShopProduct = {
  _id: string;
  title: string;
  price: number;
  photos?: { asset: { _ref: string } }[];
  quantity_available: number;
  status: string;
  posted_at?: string;
  _createdAt: string;
};

async function getProducts(): Promise<ShopProduct[]> {
  return sanityClient.fetch(
    `*[_type == "product" && status in ["live", "sold_out"]] | order(coalesce(posted_at, _createdAt) desc) {
      _id, title, price, photos, quantity_available, status, posted_at, _createdAt
    }`
  );
}

function isNew(product: ShopProduct) {
  const stamp = product.posted_at ?? product._createdAt;
  return Date.now() - new Date(stamp).getTime() < NEW_WINDOW_MS;
}

export default async function Shop() {
  const products = await getProducts();

  return (
    <main className="flex flex-col" style={{ backgroundColor: "#f6e6c9" }}>
      <FadeIn>
        <section className="px-6 md:px-14 pt-14 pb-20 md:pt-20 md:pb-28 mt-[100px] md:mt-[130px]">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col gap-3 mb-12 md:mb-16 max-w-xl">
              <h1
                className="font-serif text-4xl md:text-5xl leading-tight"
                style={{ color: "#1a0a0e" }}
              >
                Shop
              </h1>
              <p className="font-serif text-base leading-relaxed" style={{ color: "#3a2010" }}>
                Pickup only at 428 Court Street. No shipping. When it&apos;s gone, it&apos;s gone.
              </p>
            </div>

            {products.length === 0 ? (
              <p className="font-serif text-lg" style={{ color: "#3a2010" }}>
                Nothing on the shelf just now. Check back soon.
              </p>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
                {products.map((product) => {
                  const soldOut =
                    product.status === "sold_out" || product.quantity_available <= 0;
                  const photo = product.photos?.[0];
                  const src = photo
                    ? urlFor(photo).width(900).height(1125).fit("crop").url()
                    : null;
                  const badge = soldOut
                    ? "Sold out"
                    : product.quantity_available === 1
                      ? "Last one"
                      : isNew(product)
                        ? "New"
                        : null;

                  return (
                    <li key={product._id}>
                      <Link href={`/shop/${product._id}`} className="group flex flex-col gap-4">
                        <div className="relative w-full overflow-hidden" style={{ aspectRatio: "4/5" }}>
                          {src ? (
                            <Image
                              src={src}
                              alt={product.title}
                              fill
                              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            />
                          ) : (
                            <div className="w-full h-full" style={{ backgroundColor: "#e8d9be" }} />
                          )}
                          {badge && (
                            <span
                              className="absolute top-3 left-3 text-[10px] font-bold tracking-[0.2em] uppercase px-2.5 py-1.5"
                              style={{
                                backgroundColor: soldOut ? "#1a0a0e" : "#971B2E",
                                color: "#fff",
                              }}
                            >
                              {badge}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <h2
                            className="font-serif text-2xl leading-tight group-hover:opacity-70 transition-opacity"
                            style={{ color: "#1a0a0e" }}
                          >
                            {product.title}
                          </h2>
                          <p className="font-serif text-lg" style={{ color: "#971B2E" }}>
                            ${product.price.toLocaleString()}
                          </p>
                        </div>
                        <span
                          className="inline-flex w-fit text-xs font-bold tracking-widest uppercase px-5 py-3 text-white"
                          style={{
                            backgroundColor: soldOut ? "#c4a882" : "#971B2E",
                          }}
                        >
                          {soldOut ? "Sold out" : "Reserve & Pay"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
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
