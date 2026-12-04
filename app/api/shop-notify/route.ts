import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

// The shared Admin SDK handle, like every other server file here.
import { adminDb as db } from "@/lib/firebase-admin";

/**
 * POST /api/shop-notify
 *
 * Stores an email address against the apparel launch. Address and
 * timestamp only, as promised on the form.
 *
 * Firestore rules deny all client writes, so this runs with the Admin SDK,
 * which bypasses them. That means this route is the only thing standing
 * between a public POST and the database, hence the honeypot and the rate
 * limit below. When the reCAPTCHA Enterprise key finally allows
 * repflow.fitness, App Check is the better guard and these stay as backup.
 */

const COLLECTION = "shop_notify";
const RATE_COLLECTION = "shop_notify_rate_limits";

/** Per IP, per hour. */
const MAX_PER_WINDOW = 5;
const WINDOW_MS = 60 * 60 * 1000;

/** Deliberately loose: the point is to catch typos, not to police addresses. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/** The IP is hashed, so the stored rate-limit doc isn't a log of visitors. */
function ipKey(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

async function overLimit(ip: string): Promise<boolean> {
  const ref = db.collection(RATE_COLLECTION).doc(ipKey(ip));
  const now = Date.now();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() : undefined;
    const started = typeof data?.windowStart === "number" ? data.windowStart : 0;
    const count = typeof data?.count === "number" ? data.count : 0;

    if (now - started > WINDOW_MS) {
      tx.set(ref, { windowStart: now, count: 1 });
      return false;
    }
    if (count >= MAX_PER_WINDOW) return true;

    tx.set(ref, { windowStart: started, count: count + 1 });
    return false;
  });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const { email, website } = (body ?? {}) as {
    email?: unknown;
    website?: unknown;
  };

  // Honeypot. Answer as though it worked: a bot that sees an error just
  // tries again with the field left blank.
  if (typeof website === "string" && website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  if (typeof email !== "string") {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const clean = email.trim().toLowerCase();
  if (clean.length > 254 || !EMAIL.test(clean)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    if (await overLimit(clientIp(req))) {
      return NextResponse.json({ error: "rate" }, { status: 429 });
    }

    // Doc id is the address, so signing up twice updates one row instead of
    // making a second. createdAt is only set the first time.
    const ref = db.collection(COLLECTION).doc(clean);
    const existing = await ref.get();
    if (existing.exists) {
      return NextResponse.json({ ok: true });
    }

    await ref.set({ email: clean, createdAt: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("shop-notify failed", err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
