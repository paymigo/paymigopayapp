/**
 * paymigo-pay-api (DRAFT, not deployed). Backend for the Paymigo Pay merchant app.
 * - Holds platform keys server-side; the app only holds a merchant session.
 * - The merchant's upstream account id comes from the server-side merchant record, never from the client.
 * - Surcharge and totals are computed here from merchant settings; client totals are ignored.
 * - Rejects any request body that looks like raw card or bank data (keyed entry uses hosted-field tokens).
 * - Sign-in codes and receipts are NOT sent while MESSAGES_MODE = "off".
 * - Merchant-facing error text never names a processor.
 */
import { platform, platformMode, PATHS } from "./platform.js";
import { issueSession, readSession, newCode, sha256 } from "./auth.js";

const LONG_DIGITS = /\d(?:[\s-]?\d){12,}/;
const SENSITIVE_KEY = /(^|_)(pan|card_?number|cardnumber|cvv|cvc|routing|routing_?number|account_?number|bank_?account|ssn|dob|ein)($|_)/i;
export function findSensitive(o, path = "") {
  if (!o || typeof o !== "object") return null;
  for (const [k, v] of Object.entries(o)) {
    if (SENSITIVE_KEY.test(k)) return path + k;
    if (typeof v === "string" && LONG_DIGITS.test(v)) return path + k;
    const r = findSensitive(v, path + k + ".");
    if (r) return r;
  }
  return null;
}

const cors = (env, req) => {
  const o = req.headers.get("origin") || "";
  const allow = String(env.APP_ORIGINS || "").split(",").map((s) => s.trim());
  return allow.includes(o) ? { "access-control-allow-origin": o, "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "GET,POST,OPTIONS", vary: "origin" } : {};
};
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
const fail = (message, status = 400) => json({ ok: false, message }, status);
const kv = {
  get: (env, k) => env.PAY_KV.get(k, "json"),
  put: (env, k, v, ttl) => env.PAY_KV.put(k, JSON.stringify(v), ttl ? { expirationTtl: ttl } : undefined),
};
const nowIso = () => new Date().toISOString();
const cents = (v) => (Number.isInteger(v) && v >= 0 && v <= 10_000_000 ? v : null); // max $100k per sale

/** Totals are always computed server-side. */
export function priceSale(merchant, { amountCents, tipCents = 0, funding = "credit" }) {
  const a = cents(amountCents), t = cents(tipCents);
  if (!a || t === null) return null;
  const s = merchant.settings && merchant.settings.surcharge;
  const surchargeCents = s && s.enabled && funding === "credit" ? Math.round(((a + t) * s.pct) / 100) : 0;
  return { amountCents: a, tipCents: t, surchargeCents, totalCents: a + t + surchargeCents };
}

/** Strip upstream ids / raw processor payloads before anything goes to the app. */
const publicTx = (t) => ({ id: t.id, amount: t.amountCents, tip: t.tipCents, surcharge: t.surchargeCents, method: t.method, brand: t.brand, last4: t.last4,
  customer: t.customer || "Customer", memo: t.memo || "", status: t.status, at: t.at });

async function merchantFor(env, req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const claims = await readSession(env, token);
  if (!claims) return null;
  return kv.get(env, `merchant:${claims.m}`);
}

async function saveTx(env, merchant, tx) {
  await kv.put(env, `tx:${merchant.id}:${tx.id}`, tx);
  const idx = (await kv.get(env, `txidx:${merchant.id}`)) || [];
  idx.unshift(tx.id); await kv.put(env, `txidx:${merchant.id}`, idx.slice(0, 2000));
}
async function listTx(env, merchant) {
  const idx = (await kv.get(env, `txidx:${merchant.id}`)) || [];
  return (await Promise.all(idx.slice(0, 200).map((id) => kv.get(env, `tx:${merchant.id}:${id}`)))).filter(Boolean);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, m = req.method, h = cors(env, req);
    if (m === "OPTIONS") return new Response(null, { status: 204, headers: h });
    const out = (r) => { for (const [k, v] of Object.entries(h)) r.headers.set(k, v); return r; };
    let body = {};
    if (m === "POST") { body = await req.json().catch(() => ({})); const bad = findSensitive(body); if (bad) return out(fail("Card and bank numbers can't be sent here. Use the secure card field.", 422)); }

    // ---------- public ----------
    if (p === "/v1/health") return out(json({ ok: true, mode: platformMode(env) }));
    if (p === "/v1/auth/start" && m === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const user = email && (await kv.get(env, `user:${email}`));
      if (user) {
        const code = newCode();
        await kv.put(env, `code:${email}`, { h: await sha256(code + env.SESSION_SECRET), tries: 0 }, 600);
        if (env.MESSAGES_MODE === "live" && env.SEND_CODE) await env.SEND_CODE.send({ to: email, code }); // not wired in the draft
      }
      return out(json({ ok: true, sent: true })); // same answer either way (no account probing)
    }
    if (p === "/v1/auth/verify" && m === "POST") {
      const email = String(body.email || "").trim().toLowerCase(), rec = await kv.get(env, `code:${email}`);
      if (!rec || rec.tries >= 5) return out(fail("That code expired. Request a new one.", 401));
      if (rec.h !== (await sha256(String(body.code || "") + env.SESSION_SECRET))) { rec.tries++; await kv.put(env, `code:${email}`, rec, 600); return out(fail("That code isn't right.", 401)); }
      await env.PAY_KV.delete(`code:${email}`);
      const user = await kv.get(env, `user:${email}`), merchant = await kv.get(env, `merchant:${user.merchantId}`);
      return out(json({ ok: true, session: await issueSession(env, merchant.id, email), merchant: { name: merchant.dba, dba: merchant.dba, owner: user.name, email, city: merchant.city, settings: merchant.settings } }));
    }

    // ---------- merchant session required ----------
    const merchant = await merchantFor(env, req);
    if (!merchant) return out(fail("Please sign in again.", 401));
    const idem = req.headers.get("idempotency-key") || crypto.randomUUID();

    if (p === "/v1/merchant" && m === "GET") return out(json({ name: merchant.dba, dba: merchant.dba, city: merchant.city, settings: merchant.settings }));

    if (p === "/v1/summary/today" && m === "GET") {
      const off = 7 * 3600e3, start = new Date(Math.floor((Date.now() - off) / 864e5) * 864e5 + off); // Phoenix midnight (no DST); TODO merchant.tz
      const t = (await listTx(env, merchant)).filter((x) => new Date(x.at) >= start && x.status === "approved");
      const total = t.reduce((s, x) => s + x.totalCents, 0);
      return out(json({ todayCents: total, count: t.length, avgCents: t.length ? Math.round(total / t.length) : 0, nextDeposit: (await kv.get(env, `deposits:${merchant.id}`) || [])[0] || null }));
    }

    if (p === "/v1/transactions" && m === "GET") {
      const f = url.searchParams.get("filter") || "all";
      const map = { tap: ["tap"], card: ["keyed", "card_on_file", "link"], link: ["link"], ach: ["ach"] };
      const all = (await listTx(env, merchant)).filter((x) => f === "all" || (f === "refunds" ? x.status === "refunded" : (map[f] || []).includes(x.method)));
      return out(json(all.map(publicTx)));
    }
    let mm;
    if ((mm = p.match(/^\/v1\/transactions\/([\w-]+)$/)) && m === "GET") {
      const t = await kv.get(env, `tx:${merchant.id}:${mm[1]}`);
      return out(t ? json(publicTx(t)) : fail("Payment not found.", 404));
    }

    if (p === "/v1/payment-links" && m === "POST") {
      const price = priceSale(merchant, { amountCents: body.amountCents, tipCents: 0 });
      if (!price) return out(fail("Enter an amount."));
      const r = await platform(env, merchant, "POST", PATHS.paymentLink, { amount: price.amountCents, description: String(body.memo || "").slice(0, 140), surcharge: merchant.settings.surcharge }, idem);
      return out(r.ok ? json({ id: r.data.id, url: r.data.url, amountCents: price.amountCents, memo: body.memo || "" }) : fail("Couldn't create the link. Nothing was charged.", 502));
    }

    if (p === "/v1/invoices" && m === "POST") {
      const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
      const sub = items.reduce((s, i) => s + (cents(i.unitCents) || 0) * Math.max(1, Math.min(999, i.qty | 0)), 0);
      if (!sub) return out(fail("Add at least one item."));
      const r = await platform(env, merchant, "POST", PATHS.invoice, { customer: body.customer, items, dueDate: body.dueDate, allowAch: !!body.allowAch }, idem);
      // Sending the invoice to the customer is a separate, explicit step (not in the draft).
      return out(r.ok ? json({ id: r.data.id, url: r.data.url, subtotalCents: sub, sent: false }) : fail("Couldn't create the invoice.", 502));
    }

    if ((p === "/v1/charges/keyed" || p === "/v1/charges/card-on-file") && m === "POST") {
      const price = priceSale(merchant, { amountCents: body.amountCents, tipCents: body.tipCents || 0, funding: body.funding || "credit" });
      if (!price) return out(fail("Enter an amount."));
      const source = p.endsWith("keyed") ? { paymentToken: body.hostedFieldsToken } : { customerId: body.customerId, paymentMethodId: body.paymentMethodId };
      if (!source.paymentToken && !source.paymentMethodId) return out(fail("Add a card first."));
      const r = await platform(env, merchant, "POST", PATHS.charge, { amount: price.totalCents, currency: "usd", ...source, metadata: { tip: price.tipCents, surcharge: price.surchargeCents } }, idem);
      if (!r.ok) return out(fail("The card was declined. Nothing was charged.", 402));
      const tx = { id: "tx_" + crypto.randomUUID().slice(0, 8), upstreamId: r.data.id, method: p.endsWith("keyed") ? "keyed" : "card_on_file", brand: r.data.brand || "Card", last4: r.data.last4 || "", status: "approved", at: nowIso(), ...price };
      await saveTx(env, merchant, tx);
      return out(json(publicTx(tx)));
    }

    if (p === "/v1/tap/session" && m === "POST") {
      // TODO(sdk): mint a short-lived reader/session token for the Tap to Pay SDK for this merchant's terminal profile.
      return out(json({ ok: true, mock: platformMode(env) !== "live", token: null }));
    }

    if (p === "/v1/charges/tap-result" && m === "POST") {
      // The SDK authorizes on-device; we record the result (and later reconcile against the platform's transaction list).
      const price = priceSale(merchant, { amountCents: body.amountCents, tipCents: body.tipCents || 0, funding: body.funding || "credit" });
      if (!price || !body.approved) return out(fail("Payment wasn't approved."));
      const tx = { id: "tx_" + crypto.randomUUID().slice(0, 8), method: "tap", brand: String(body.brand || "Card").slice(0, 20), last4: String(body.last4 || "").replace(/\D/g, "").slice(-4), status: "approved", at: nowIso(), ...price };
      await saveTx(env, merchant, tx);
      return out(json(publicTx(tx)));
    }

    if ((mm = p.match(/^\/v1\/transactions\/([\w-]+)\/(refund|void|receipt)$/)) && m === "POST") {
      const t = await kv.get(env, `tx:${merchant.id}:${mm[1]}`);
      if (!t) return out(fail("Payment not found.", 404));
      if (mm[2] === "receipt") return out(json({ ok: true, queued: env.MESSAGES_MODE === "live", mock: env.MESSAGES_MODE !== "live" })); // nothing sent in draft
      if (t.status !== "approved") return out(fail("This payment can't be changed."));
      const amt = mm[2] === "refund" ? cents(body.amountCents ?? t.totalCents) : t.totalCents;
      if (!amt || amt > t.totalCents) return out(fail("Refund can't be more than the payment."));
      const r = await platform(env, merchant, "POST", mm[2] === "refund" ? PATHS.refund(t.upstreamId || t.id) : PATHS.void(t.upstreamId || t.id), mm[2] === "refund" ? { amount: amt } : null, idem);
      if (!r.ok) return out(fail(mm[2] === "refund" ? "Couldn't refund right now. Nothing changed." : "Couldn't void right now. Try a refund instead.", 502));
      t.status = mm[2] === "refund" ? "refunded" : "voided"; t.refundCents = amt; await kv.put(env, `tx:${merchant.id}:${t.id}`, t);
      return out(json(publicTx(t)));
    }

    if (p === "/v1/deposits" && m === "GET") return out(json((await kv.get(env, `deposits:${merchant.id}`)) || []));

    return out(fail("Not found.", 404));
  },
};
