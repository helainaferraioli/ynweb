import { createClient } from "@sanity/client";
import { createImageUrlBuilder } from "@sanity/image-url";
import type { SanityImageSource } from "@sanity/image-url";

// Server-only — the dataset is private, so reads need a token. Never import
// this client into a "use client" component (the token isn't exposed to the
// browser, so reads there would fail rather than leak, but keep it server-side).
// Image URLs from urlFor() stay public, so they're fine to send to the browser.
export const sanityClient = createClient({
  projectId: "v2qh74v1",
  dataset: "production",
  apiVersion: "2024-01-01",
  useCdn: process.env.NODE_ENV === "production",
  token: process.env.SANITY_API_READ_TOKEN ?? process.env.SANITY_API_TOKEN,
  perspective: "published",
});

// Server-only — never import in client components
export const sanityWriteClient = createClient({
  projectId: "v2qh74v1",
  dataset: "production",
  apiVersion: "2024-01-01",
  useCdn: false,
  token: process.env.SANITY_API_TOKEN,
});

const builder = createImageUrlBuilder(sanityClient);

export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}
