import { defineField, defineType } from "sanity";
import { CATEGORY_OPTIONS } from "./categories";

export default defineType({
  name: "shopCategory",
  title: "Shop Category",
  type: "document",
  fields: [
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: { list: CATEGORY_OPTIONS },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "cover",
      title: "Cover Photo",
      type: "image",
      description:
        "Shown on this category's tile on the Shop page. If empty, the newest item's photo is used.",
      options: { hotspot: true },
    }),
    defineField({
      name: "comingSoon",
      title: "Coming Soon",
      type: "boolean",
      description:
        "Shows this category on the Shop page as a faded photo with a “Coming soon” overlay. It can't be clicked, even if it has items. Turn off to open it.",
      initialValue: false,
    }),
  ],
  preview: {
    select: { category: "category", media: "cover", comingSoon: "comingSoon" },
    prepare({ category, media, comingSoon }) {
      const title = CATEGORY_OPTIONS.find((o) => o.value === category)?.title ?? "Untitled";
      return { title, media, subtitle: comingSoon ? "Coming soon" : undefined };
    },
  },
});
