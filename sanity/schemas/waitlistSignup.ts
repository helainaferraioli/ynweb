import { defineField, defineType } from "sanity";
import { CATEGORY_OPTIONS } from "./categories";

// Created by the "Join the waitlist" form on Coming Soon category tiles.
export default defineType({
  name: "waitlistSignup",
  title: "Waitlist Signup",
  type: "document",
  fields: [
    defineField({ name: "email", title: "Email", type: "string", readOnly: true }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: { list: CATEGORY_OPTIONS },
      readOnly: true,
    }),
    defineField({ name: "signed_up_at", title: "Signed Up At", type: "datetime", readOnly: true }),
    defineField({
      name: "notified",
      title: "Notified",
      type: "boolean",
      description: "Check once you've emailed them that it's available.",
      initialValue: false,
    }),
  ],
  preview: {
    select: { email: "email", category: "category", at: "signed_up_at", notified: "notified" },
    prepare({ email, category, at, notified }) {
      const name = CATEGORY_OPTIONS.find((o) => o.value === category)?.title ?? category;
      const date = at
        ? new Date(at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "America/New_York",
          })
        : "";
      return {
        title: `${notified ? "✅" : "📬"} ${email ?? "No email"}`,
        subtitle: [name, date].filter(Boolean).join(" · "),
      };
    },
  },
  orderings: [
    { title: "Newest First", name: "signedUpDesc", by: [{ field: "signed_up_at", direction: "desc" }] },
  ],
});
