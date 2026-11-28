import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { stripe } from "@/lib/stripe";
import { sanityWriteClient } from "@/lib/sanity";
import { syncOrdersToSheet } from "@/lib/order-sheet";

const resend = new Resend(process.env.RESEND_API_KEY);

// The server runs in UTC; pickup times are Brooklyn wall-clock times.
const SHOP_TZ = "America/New_York";

// Minutes the shop's timezone is offset from UTC at a given instant (e.g. -300 for EST).
function shopOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SHOP_TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

// The instant a Brooklyn date ("YYYY-MM-DD") + time happens. Minutes may exceed 59.
function shopTime(dateStr: string, hours: number, minutes: number): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const asIfUtc = new Date(Date.UTC(y, m - 1, d, hours, minutes));
  return new Date(asIfUtc.getTime() - shopOffsetMinutes(asIfUtc) * 60000);
}

// Flexible pickups are due by closing (5:30pm) on the coming Sunday, Brooklyn time.
function getWeekendDeadline(): string {
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ }).format(new Date());
  const [y, m, d] = todayStr.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const daysUntilSunday = weekday === 0 ? 7 : 7 - weekday;
  const sunday = new Date(Date.UTC(y, m - 1, d + daysUntilSunday)).toISOString().slice(0, 10);
  return shopTime(sunday, 17, 30).toISOString();
}

function formatSlot(slot: string): string {
  const [h, m] = slot.split(":").map(Number);
  const period = h < 12 ? "AM" : "PM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

function formatDate(dateStr: string): string {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const date = new Date(y, mo - 1, d);
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function formatDeadline(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: SHOP_TZ });
}

function buyerEmailHtml({
  buyerName,
  productTitle,
  quantity,
  pricePaid,
  pickupType,
  pickupDate,
  pickupSlot,
  pickupDeadline,
  orderId,
}: {
  buyerName: string;
  productTitle: string;
  quantity: number;
  pricePaid: number;
  pickupType: string;
  pickupDate?: string;
  pickupSlot?: string;
  pickupDeadline: string;
  orderId: string;
}): string {
  const pickupLine =
    pickupType === "scheduled" && pickupDate && pickupSlot
      ? `${formatDate(pickupDate)} at ${formatSlot(pickupSlot)}`
      : `Anytime through ${formatDeadline(pickupDeadline)}`;

  const firstName = buyerName.split(" ")[0];

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f6e6c9;font-family:Georgia,'Times New Roman',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6e6c9;padding:40px 20px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">

        <!-- Header -->
        <tr><td style="padding-bottom:32px;">
          <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#971B2E;">Yesterday's News</p>
        </td></tr>

        <!-- Heading -->
        <tr><td style="padding-bottom:24px;border-bottom:1px solid #c4a882;">
          <h1 style="margin:0 0 8px;font-size:32px;line-height:1.2;color:#1a0a0e;">Thanks, ${firstName}.</h1>
          <p style="margin:0;font-size:15px;line-height:1.6;color:#3a2010;">Your payment was received and <strong>${productTitle}</strong> is reserved for you.</p>
        </td></tr>

        <!-- Order summary -->
        <tr><td style="padding:24px 0;border-bottom:1px solid #c4a882;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#971B2E;padding-bottom:12px;" colspan="2">Your order</td>
            </tr>
            <tr>
              <td style="font-size:14px;color:#1a0a0e;padding-bottom:8px;">${productTitle}${quantity > 1 ? ` × ${quantity}` : ""}</td>
              <td align="right" style="font-size:14px;color:#1a0a0e;padding-bottom:8px;">$${pricePaid.toLocaleString()}</td>
            </tr>
            <tr>
              <td style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#3a2010;padding-top:8px;border-top:1px solid #c4a882;">Total paid</td>
              <td align="right" style="font-size:16px;font-weight:700;color:#1a0a0e;padding-top:8px;border-top:1px solid #c4a882;">$${pricePaid.toLocaleString()}</td>
            </tr>
          </table>
        </td></tr>

        <!-- Pickup -->
        <tr><td style="padding:24px 0 32px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="border-left:4px solid #FFB81C;background:#eddcb8;">
            <tr><td style="padding:20px 20px 4px;">
              <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#971B2E;">${pickupType === "scheduled" ? "Your pickup time" : "Your pickup window"}</p>
              <p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#1a0a0e;">${pickupLine}</p>
              <p style="margin:0;font-size:13px;color:#3a2010;">428 Court Street, Brooklyn, NY 11231</p>
            </td></tr>
            <tr><td style="padding:0 20px 20px;">
              <p style="margin:8px 0 0;font-size:12px;color:#3a2010;line-height:1.6;">Mon closed &nbsp;·&nbsp; Tue–Fri 10am–5:45pm &nbsp;·&nbsp; Sat–Sun 9:30am–5:30pm</p>
            </td></tr>
          </table>
        </td></tr>

        <!-- Footer -->
        <tr><td style="border-top:1px solid #c4a882;padding-top:24px;">
          <p style="margin:0 0 4px;font-size:12px;color:#3a2010;">Questions? Reply to this email or call us.</p>
          <p style="margin:0;font-size:11px;color:#3a2010;opacity:0.6;">Order ref: ${orderId}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function POST(req: NextRequest) {
  try {
    const {
      paymentIntentId,
      productId,
      productTitle,
      quantity,
      pricePaid,
      buyerName,
      buyerEmail,
      buyerPhone,
      pickupType,
      pickupDate,
      pickupSlot,
    } = await req.json();

    if (!paymentIntentId || !productId || !pickupType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (pi.status !== "succeeded") {
      return NextResponse.json({ error: "Payment not confirmed" }, { status: 400 });
    }

    let pickupDeadline: string;
    if (pickupType === "scheduled" && pickupDate && pickupSlot) {
      const [h, m] = pickupSlot.split(":").map(Number);
      pickupDeadline = shopTime(pickupDate, h, m + 30).toISOString();
    } else {
      pickupDeadline = getWeekendDeadline();
    }

    const doc = await sanityWriteClient.create({
      _type: "order",
      stripe_payment_id: paymentIntentId,
      product_id: productId,
      product_title: productTitle ?? "",
      quantity: quantity ?? 1,
      price_paid: pricePaid ?? null,
      buyer_name: buyerName ?? "",
      buyer_email: buyerEmail ?? "",
      buyer_phone: buyerPhone ?? "",
      payment_status: "paid",
      pickup_type: pickupType,
      pickup_date: pickupDate ?? null,
      pickup_slot: pickupSlot ?? null,
      pickup_deadline: pickupDeadline,
      pickup_status: "upcoming",
      prepared: false,
      purchased_at: new Date().toISOString(),
      contacted_at: null,
    });

    // Send emails — don't let failures block the order confirmation
    const emailPromises = [];

    if (buyerEmail) {
      emailPromises.push(
        resend.emails.send({
          from: "orders@yesterdaysnewsbk.com",
          to: buyerEmail,
          subject: `Your reservation at Yesterday's News — ${productTitle}`,
          html: buyerEmailHtml({
            buyerName: buyerName ?? "there",
            productTitle: productTitle ?? "",
            quantity: quantity ?? 1,
            pricePaid: pricePaid ?? 0,
            pickupType,
            pickupDate,
            pickupSlot,
            pickupDeadline,
            orderId: doc._id,
          }),
        })
      );
    }

    const pickupLine =
      pickupType === "scheduled" && pickupDate && pickupSlot
        ? `${formatDate(pickupDate)} at ${formatSlot(pickupSlot)}`
        : `Flexible — anytime through ${formatDeadline(pickupDeadline)}`;

    emailPromises.push(
      resend.emails.send({
        from: "orders@yesterdaysnewsbk.com",
        to: "yesterdaysnews1@gmail.com",
        subject: `New order — ${productTitle}`,
        text: `New order at Yesterday's News\n\nItem: ${productTitle}\nQty: ${quantity ?? 1}\nPrice: $${pricePaid?.toLocaleString()}\n\nBuyer: ${buyerName}\nEmail: ${buyerEmail}\nPhone: ${buyerPhone}\n\nPickup: ${pickupLine}\n\nOrder ID: ${doc._id}\nStripe PI: ${paymentIntentId}`,
      })
    );

    const emailResults = await Promise.allSettled(emailPromises);
    emailResults.forEach((result, i) => {
      if (result.status === "rejected") {
        console.error(`[save-order] Email ${i} failed:`, result.reason);
      } else {
        console.log(`[save-order] Email ${i} sent:`, result.value);
      }
    });

    // Add the new order to the Google Sheet — never block the buyer on this
    try {
      console.log("[save-order] Sheet sync:", await syncOrdersToSheet());
    } catch (err) {
      console.error("[save-order] Sheet sync failed:", err);
    }

    return NextResponse.json({ orderId: doc._id });
  } catch (err) {
    console.error("[save-order]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
