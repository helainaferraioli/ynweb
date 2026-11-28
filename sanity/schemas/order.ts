import { defineField, defineType } from "sanity";

export default defineType({
  name: "order",
  title: "Order",
  type: "document",
  fields: [
    defineField({ name: "stripe_payment_id", title: "Stripe Payment ID", type: "string", validation: (r) => r.required() }),
    defineField({ name: "product_id",        title: "Product ID",        type: "string", validation: (r) => r.required() }),
    defineField({ name: "product_title",     title: "Product Title",     type: "string" }),
    defineField({ name: "quantity",          title: "Quantity",          type: "number", initialValue: 1 }),
    defineField({ name: "price_paid",        title: "Price Paid (USD)",  type: "number" }),
    defineField({ name: "buyer_name",        title: "Buyer Name",        type: "string" }),
    defineField({ name: "buyer_email",       title: "Buyer Email",       type: "string" }),
    defineField({ name: "buyer_phone",       title: "Buyer Phone",       type: "string" }),
    defineField({
      name: "payment_status",
      title: "Payment Status",
      type: "string",
      options: { list: ["pending","paid","refunded"].map(v => ({ title: v, value: v })), layout: "radio" },
      initialValue: "paid",
    }),
    defineField({
      name: "pickup_type",
      title: "Pickup Type",
      type: "string",
      options: { list: [{ title: "Scheduled", value: "scheduled" }, { title: "Flexible (anytime this week)", value: "flexible" }], layout: "radio" },
    }),
    defineField({ name: "pickup_date",     title: "Pickup Date",     type: "date" }),
    defineField({ name: "pickup_slot",     title: "Pickup Slot",     type: "string", description: 'e.g. "10:00" or "14:30"' }),
    defineField({ name: "pickup_deadline", title: "Pickup Deadline", type: "datetime" }),
    defineField({
      name: "prepared",
      title: "Order Prepared?",
      type: "boolean",
      description: "Tick once the item is pulled, bagged and ready at the counter.",
      initialValue: false,
    }),
    defineField({
      name: "pickup_status",
      title: "Pickup Status",
      type: "string",
      options: { list: [{ title: "Upcoming", value: "upcoming" }, { title: "Picked Up", value: "picked_up" }, { title: "Forfeited", value: "forfeited" }], layout: "radio" },
      initialValue: "upcoming",
    }),
    defineField({ name: "picked_up_at",  title: "Picked Up At",  type: "datetime", readOnly: true, description: "Set by the “Mark picked up” button" }),
    defineField({ name: "in_tracker",    title: "Added to Pickup Tracker sheet", type: "boolean", hidden: true, readOnly: true }),
    defineField({ name: "purchased_at",  title: "Purchased At",  type: "datetime" }),
    defineField({ name: "contacted_at",  title: "Contacted At",  type: "datetime", description: "Set when you reach out about a no-show" }),
  ],
  preview: {
    select: {
      buyer: "buyer_name",
      product: "product_title",
      quantity: "quantity",
      status: "pickup_status",
      prepared: "prepared",
      type: "pickup_type",
      date: "pickup_date",
      slot: "pickup_slot",
      deadline: "pickup_deadline",
    },
    prepare({ buyer, product, quantity, status, prepared, type, date, slot, deadline }) {
      const tz = { timeZone: "America/New_York" } as const;
      let when = "";
      if (type === "scheduled" && date && slot) {
        const [y, m, d] = String(date).split("-").map(Number);
        const [h, min] = String(slot).split(":").map(Number);
        const day = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
          weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
        });
        when = `${day}, ${h % 12 || 12}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
      } else if (deadline) {
        when = `Anytime thru ${new Date(deadline).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...tz })}`;
      }
      // 🛍️ to prepare · 📦 prepared, waiting · ✅ picked up · ❌ forfeited
      const badge =
        status === "picked_up" ? "✅" : status === "forfeited" ? "❌" : prepared ? "📦" : "🛍️";
      const item = `${product ?? "Unknown product"}${quantity > 1 ? ` ×${quantity}` : ""}`;
      return {
        title: `${badge} ${buyer || "Unknown buyer"}`,
        subtitle: [item, when].filter(Boolean).join(" · "),
      };
    },
  },
  orderings: [
    { title: "Newest First", name: "purchasedAtDesc", by: [{ field: "purchased_at", direction: "desc" }] },
  ],
});
