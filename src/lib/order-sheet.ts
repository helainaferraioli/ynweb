import { createSign } from "node:crypto";
import { sanityWriteClient } from "@/lib/sanity";

// Mirrors every order into the "Orders" tab of a Google Sheet. The tab is
// rebuilt from Sanity each time, so it always matches the Studio (pickup
// status changes, deleted test orders). Don't hand-edit that tab; use another
// tab for notes.
//
// Needs (in Vercel): GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL,
// GOOGLE_PRIVATE_KEY. If any are missing, syncing is skipped silently.

const TAB = "Orders";
const SHOP_TZ = "America/New_York";

const HEADERS = [
  "Purchased",
  "Item",
  "Qty",
  "Paid ($)",
  "Buyer",
  "Email",
  "Phone",
  "Pickup type",
  "Pickup time",
  "Pickup status",
  "Picked up at",
  "Payment",
  "Order ID",
];

type Order = {
  _id: string;
  product_title?: string;
  quantity?: number;
  price_paid?: number;
  buyer_name?: string;
  buyer_email?: string;
  buyer_phone?: string;
  payment_status?: string;
  pickup_type?: string;
  pickup_date?: string;
  pickup_slot?: string;
  pickup_deadline?: string;
  pickup_status?: string;
  picked_up_at?: string;
  purchased_at?: string;
  _createdAt: string;
};

function config() {
  const sheetId = process.env.GOOGLE_SHEET_ID;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return sheetId && email && key ? { sheetId, email, key } : null;
}

const base64url = (input: string | Buffer) => Buffer.from(input).toString("base64url");

async function getAccessToken(email: string, key: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const jwt = `${header}.${claims}.${base64url(signer.sign(key))}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) throw new Error(`Google auth failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

async function sheets(token: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Sheets API ${res.status}: ${await res.text()}`);
  return res.json();
}

const fmtDateTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-US", {
        timeZone: SHOP_TZ,
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

function pickupTime(o: Order) {
  if (o.pickup_type === "scheduled" && o.pickup_date && o.pickup_slot) {
    const [y, m, d] = o.pickup_date.split("-").map(Number);
    const [h, min] = o.pickup_slot.split(":").map(Number);
    const day = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    return `${day}, ${h % 12 || 12}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }
  if (o.pickup_deadline) {
    return `Anytime thru ${new Date(o.pickup_deadline).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: SHOP_TZ,
    })}`;
  }
  return "";
}

const STATUS_LABELS: Record<string, string> = {
  upcoming: "Upcoming",
  picked_up: "Picked up",
  forfeited: "Forfeited",
  scheduled: "Scheduled",
  flexible: "Flexible",
};

function toRow(o: Order) {
  return [
    fmtDateTime(o.purchased_at ?? o._createdAt),
    o.product_title ?? "",
    o.quantity ?? 1,
    o.price_paid ?? "",
    o.buyer_name ?? "",
    o.buyer_email ?? "",
    o.buyer_phone ?? "",
    STATUS_LABELS[o.pickup_type ?? ""] ?? o.pickup_type ?? "",
    pickupTime(o),
    STATUS_LABELS[o.pickup_status ?? ""] ?? o.pickup_status ?? "",
    fmtDateTime(o.picked_up_at),
    o.payment_status ?? "",
    o._id,
  ];
}

async function ensureTab(token: string, sheetId: string) {
  const meta = await sheets(token, `${sheetId}?fields=sheets.properties.title`);
  const exists = meta.sheets?.some((s: { properties: { title: string } }) => s.properties.title === TAB);
  if (!exists) {
    await sheets(token, `${sheetId}:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title: TAB } } }] }),
    });
  }
}

export async function syncOrdersToSheet(): Promise<{ skipped: true } | { rows: number }> {
  const cfg = config();
  if (!cfg) return { skipped: true };

  const orders: Order[] = await sanityWriteClient.fetch(
    `*[_type == "order" && !(_id in path("drafts.**"))] | order(coalesce(purchased_at, _createdAt) desc) {
      _id, product_title, quantity, price_paid, buyer_name, buyer_email, buyer_phone,
      payment_status, pickup_type, pickup_date, pickup_slot, pickup_deadline,
      pickup_status, picked_up_at, purchased_at, _createdAt
    }`
  );

  const token = await getAccessToken(cfg.email, cfg.key);
  await ensureTab(token, cfg.sheetId);
  const range = encodeURIComponent(`${TAB}!A:Z`);
  await sheets(token, `${cfg.sheetId}/values/${range}:clear`, { method: "POST", body: "{}" });
  await sheets(token, `${cfg.sheetId}/values/${encodeURIComponent(`${TAB}!A1`)}?valueInputOption=RAW`, {
    method: "PUT",
    body: JSON.stringify({ values: [HEADERS, ...orders.map(toRow)] }),
  });

  return { rows: orders.length };
}
