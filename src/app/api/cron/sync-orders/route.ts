import { NextRequest, NextResponse } from "next/server";
import { syncOrdersToSheet } from "@/lib/order-sheet";

export const dynamic = "force-dynamic";

// Nightly full sync of orders to the Google Sheet (see vercel.json).
// Vercel Cron sends "Authorization: Bearer <CRON_SECRET>".
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncOrdersToSheet();
    console.log("[sync-orders]", result);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[sync-orders]", err);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
