import type { StructureBuilder, StructureResolver } from "sanity/structure";
import { CATEGORY_OPTIONS } from "./schemas/categories";

const API_VERSION = "2024-01-01";

// "YYYY-MM-DD" for today in the shop's timezone, whatever computer the Studio is open on.
function todayInBrooklyn() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

const emoji = (char: string) => () => char;

type OrderView = {
  id: string;
  title: string;
  icon: string;
  filter: string;
  ordering: { field: string; direction: "asc" | "desc" }[];
};

// Built when the list is opened, so "today" and "now" are always current.
function orderView(S: StructureBuilder, view: OrderView) {
  return S.listItem()
    .id(view.id)
    .title(view.title)
    .icon(emoji(view.icon))
    .child(() =>
      S.documentList()
        .id(view.id)
        .title(view.title)
        .schemaType("order")
        .apiVersion(API_VERSION)
        .filter(`_type == "order" && ${view.filter}`)
        .params({ today: todayInBrooklyn() })
        .defaultOrdering(view.ordering)
    );
}

const OPEN = `pickup_status == "upcoming" && payment_status != "refunded"`;
const NOT_OVERDUE = `dateTime(pickup_deadline) >= dateTime(now())`;
const OVERDUE = `dateTime(pickup_deadline) < dateTime(now())`;

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.documentTypeListItem("product").title("Products"),
      S.documentTypeListItem("shopCategory").title("Shop Categories"),
      S.divider(),
      S.listItem()
        .id("pickups")
        .title("Pickups")
        .icon(emoji("🛍️"))
        .child(
          S.list()
            .id("pickups")
            .title("Pickups")
            .items([
              orderView(S, {
                id: "pickups-to-prepare",
                title: "To prepare",
                icon: "🛍️",
                filter: `${OPEN} && prepared != true`,
                ordering: [{ field: "pickup_deadline", direction: "asc" }],
              }),
              orderView(S, {
                id: "pickups-today",
                title: "Today's pickups",
                icon: "📅",
                filter: `${OPEN} && pickup_type == "scheduled" && pickup_date == $today`,
                ordering: [{ field: "pickup_slot", direction: "asc" }],
              }),
              orderView(S, {
                id: "pickups-anytime",
                title: "Anytime this week",
                icon: "🕰️",
                filter: `${OPEN} && pickup_type == "flexible" && ${NOT_OVERDUE}`,
                ordering: [{ field: "purchased_at", direction: "asc" }],
              }),
              orderView(S, {
                id: "pickups-upcoming",
                title: "All upcoming",
                icon: "📦",
                filter: `${OPEN} && ${NOT_OVERDUE}`,
                ordering: [{ field: "pickup_deadline", direction: "asc" }],
              }),
              orderView(S, {
                id: "pickups-overdue",
                title: "Overdue",
                icon: "⚠️",
                filter: `${OPEN} && ${OVERDUE}`,
                ordering: [{ field: "pickup_deadline", direction: "asc" }],
              }),
              S.divider(),
              orderView(S, {
                id: "pickups-done",
                title: "Picked up",
                icon: "✅",
                filter: `pickup_status == "picked_up"`,
                ordering: [{ field: "picked_up_at", direction: "desc" }],
              }),
              orderView(S, {
                id: "pickups-forfeited",
                title: "Forfeited",
                icon: "❌",
                filter: `pickup_status == "forfeited"`,
                ordering: [{ field: "pickup_deadline", direction: "desc" }],
              }),
            ])
        ),
      S.documentTypeListItem("order").title("All orders"),
      S.divider(),
      S.listItem()
        .id("waitlist")
        .title("Waitlist")
        .icon(emoji("📬"))
        .child(
          S.list()
            .id("waitlist")
            .title("Waitlist")
            .items([
              ...CATEGORY_OPTIONS.map(({ title, value }) =>
                S.listItem()
                  .id(`waitlist-${value}`)
                  .title(title)
                  .child(
                    S.documentList()
                      .id(`waitlist-${value}`)
                      .title(`${title} waitlist`)
                      .schemaType("waitlistSignup")
                      .apiVersion(API_VERSION)
                      .filter(`_type == "waitlistSignup" && category == $category`)
                      .params({ category: value })
                      .defaultOrdering([{ field: "signed_up_at", direction: "desc" }])
                  )
              ),
              S.divider(),
              S.documentTypeListItem("waitlistSignup").title("All signups"),
            ])
        ),
    ]);
