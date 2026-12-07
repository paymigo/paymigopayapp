/**
 * Payments platform adapter (server-side only). Upstream is the white-labeled One API
 * (same base and header scheme as the CRM's lease_payments.js). The app never sees keys or upstream ids.
 * Mock mode is the default and makes no network calls.
 */
export const LIVE_BASE = "https://api.gettrx.com/payments/v1";

// Upstream paths. Payment requests + payment links match what the CRM already uses; the rest are
// marked VERIFY and must be checked against the platform docs before live.
export const PATHS = {
  charge: "/payment-requests",
  paymentLink: "/payment-links",
  invoice: "/invoices",                 // VERIFY
  refund: (id) => `/payment-requests/${id}/refunds`, // VERIFY
  void: (id) => `/payment-requests/${id}/void`,      // VERIFY
  transactions: "/payment-requests",    // VERIFY list filters
  deposits: "/payouts",                 // VERIFY
  customerCards: (c) => `/customers/${c}/payment-methods`, // VERIFY
};

export function platformMode(env) {
  const live = String(env.PLATFORM_MODE || "mock") === "live" && !!env.PLATFORM_SECRET_KEY && env.LIVE_UNLOCKED === "yes";
  return live ? "live" : "mock";
}

const uid = (p) => `${p}_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;

export async function platform(env, merchant, method, path, body, idempotencyKey) {
  if (platformMode(env) !== "live") return mock(method, path, body);
  const headers = { secretKey: env.PLATFORM_SECRET_KEY, onBehalfOf: merchant.accountId, "content-type": "application/json", accept: "application/json" };
  if (idempotencyKey) headers.idempotencyKey = idempotencyKey;
  const r = await fetch(LIVE_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data: data && data.data ? data.data : data };
}

function mock(method, path, body) {
  if (path === PATHS.paymentLink) { const id = uid("pl"); return { ok: true, data: { id, url: `https://pay.getpaymigo.com/l/${id.slice(3, 13)}`, mock: true } }; }
  if (path === PATHS.invoice) { const id = uid("in"); return { ok: true, data: { id, url: `https://pay.getpaymigo.com/i/${id.slice(3, 13)}`, mock: true } }; }
  if (path === PATHS.charge && method === "POST") {
    const fail = body && body.amount && String(body.amount).endsWith("13");
    return { ok: !fail, data: { id: uid("pr"), status: fail ? "failed" : "succeeded", failureReason: fail ? "card_declined" : undefined, mock: true } };
  }
  if (/\/refunds$/.test(path)) return { ok: true, data: { id: uid("re"), status: "succeeded", mock: true } };
  if (/\/void$/.test(path)) return { ok: true, data: { status: "voided", mock: true } };
  return { ok: true, data: { mock: true } };
}
