import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { sanityWriteClient } from "@/lib/sanity";
import { CATEGORIES } from "@/lib/shop";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  try {
    const { email, category, website } = await req.json();

    // Honeypot: real people never see or fill the "website" field
    if (website) return NextResponse.json({ ok: true });

    const clean = String(email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(clean) || clean.length > 254) {
      return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
    }
    if (typeof category !== "string" || !CATEGORIES[category]) {
      return NextResponse.json({ error: "Unknown category." }, { status: 400 });
    }

    // One document per email + category, so signing up twice is harmless
    const hash = createHash("sha256").update(clean).digest("hex").slice(0, 24);
    await sanityWriteClient.createIfNotExists({
      _id: `waitlist.${category}.${hash}`,
      _type: "waitlistSignup",
      email: clean,
      category,
      signed_up_at: new Date().toISOString(),
      notified: false,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[waitlist]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
