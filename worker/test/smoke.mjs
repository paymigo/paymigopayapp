// Local smoke test of the draft Worker (Node 24, in-memory KV, mock platform). No network, no deploy.
import worker, { priceSale, findSensitive } from "../src/index.js";
import { newCode } from "../src/auth.js";
import assert from "node:assert/strict";
const store = new Map();
const PAY_KV = { get: async (k, t) => (store.has(k) ? (t === "json" ? JSON.parse(store.get(k)) : store.get(k)) : null), put: async (k, v) => void store.set(k, v), delete: async (k) => void store.delete(k) };
const env = { PAY_KV, SESSION_SECRET: "test-only-not-a-secret", PLATFORM_MODE: "mock", MESSAGES_MODE: "off", APP_ORIGINS: "capacitor://localhost" };
const merchant = { id: "m_zz", accountId: "acct_ZZTEST", dba: "ZZ TEST Motors", city: "Peoria, AZ", settings: { surcharge: { enabled: true, pct: 3 }, tipping: { enabled: true, presets: [15, 18, 20] } } };
store.set("merchant:m_zz", JSON.stringify(merchant)); store.set("user:ira@getpaymigo.com", JSON.stringify({ merchantId: "m_zz", name: "Ira" }));
const call = (path, method = "GET", body, session) => worker.fetch(new Request("https://api.test" + path, { method, headers: { "content-type": "application/json", ...(session ? { authorization: "Bearer " + session } : {}) }, body: body ? JSON.stringify(body) : undefined }), env).then(async (r) => ({ s: r.status, j: await r.json() }));

assert.equal((await call("/v1/merchant")).s, 401);
assert.equal((await call("/v1/auth/start", "POST", { email: "ira@getpaymigo.com" })).j.sent, true);
// read the stored code hash and brute-check isn't possible; instead inject a known code the way the Worker stores it
const { sha256 } = await import("../src/auth.js");
store.set("code:ira@getpaymigo.com", JSON.stringify({ h: await sha256("123456" + env.SESSION_SECRET), tries: 0 }));
assert.equal((await call("/v1/auth/verify", "POST", { email: "ira@getpaymigo.com", code: "000000" })).s, 401);
const v = await call("/v1/auth/verify", "POST", { email: "ira@getpaymigo.com", code: "123456" });
assert.equal(v.s, 200); const S = v.j.session;
assert.deepEqual(priceSale(merchant, { amountCents: 4500 }), { amountCents: 4500, tipCents: 0, surchargeCents: 135, totalCents: 4635 });
assert.equal(priceSale(merchant, { amountCents: 4500, funding: "debit" }).surchargeCents, 0);
assert.equal((await call("/v1/charges/keyed", "POST", { amountCents: 4500, cardNumber: "4242424242424242" }, S)).s, 422);
assert.equal((await call("/v1/charges/keyed", "POST", { amountCents: 4500, note: "4242 4242 4242 4242" }, S)).s, 422);
const k = await call("/v1/charges/keyed", "POST", { amountCents: 4500, hostedFieldsToken: "tok_test" }, S);
assert.equal(k.s, 200); assert.equal(k.j.amount + k.j.surcharge, 4635); assert.ok(!("upstreamId" in k.j));
const tap = await call("/v1/charges/tap-result", "POST", { approved: true, amountCents: 10000, tipCents: 1500, brand: "Visa", last4: "4242", totalCents: 1 }, S);
assert.equal(tap.j.surcharge, 345); // server ignores client total
const link = await call("/v1/payment-links", "POST", { amountCents: 18900, memo: "ZZ TEST" }, S); assert.match(link.j.url, /^https:\/\/pay\.getpaymigo\.com\/l\//);
const list = await call("/v1/transactions?filter=tap", "GET", null, S); assert.equal(list.j.length, 1);
const ref = await call(`/v1/transactions/${tap.j.id}/refund`, "POST", {}, S); assert.equal(ref.j.status, "refunded");
assert.equal((await call(`/v1/transactions/${tap.j.id}/refund`, "POST", {}, S)).s, 400);
const rc = await call(`/v1/transactions/${k.j.id}/receipt`, "POST", { sms: "6025550142" }, S); assert.equal(rc.j.queued, false);
const sum = await call("/v1/summary/today", "GET", null, S); assert.equal(sum.j.count, 1);
assert.match(newCode(), /^\d{6}$/);
const bodyText = JSON.stringify([k.j, tap.j, link.j, list.j, sum.j]);
assert.ok(!/gettrx|tsys|acct_ZZTEST/i.test(bodyText), "no processor names or upstream ids in app responses");
console.log("worker smoke: all checks passed (mock platform, nothing sent, nothing deployed)");
