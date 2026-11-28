import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import product from "./sanity/schemas/product";
import order from "./sanity/schemas/order";
import shopCategory from "./sanity/schemas/shopCategory";
import waitlistSignup from "./sanity/schemas/waitlistSignup";
import { structure } from "./sanity/structure";
import { MarkPickedUpAction, MarkPreparedAction } from "./sanity/actions";

export default defineConfig({
  name: "yesterdays-news",
  title: "Yesterday's News",
  projectId: "v2qh74v1",
  dataset: "production",
  basePath: "/studio",
  plugins: [structureTool({ structure })],
  schema: {
    types: [product, shopCategory, order, waitlistSignup],
  },
  document: {
    actions: (prev, context) =>
      context.schemaType === "order"
        ? [MarkPickedUpAction, MarkPreparedAction, ...prev]
        : prev,
  },
});
