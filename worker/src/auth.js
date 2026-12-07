/** Merchant auth for the app: emailed 6-digit code -> signed session (HMAC-SHA256, 12h). */
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function hmacKey(secret) { return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
export async function sha256(s) { return b64u(await crypto.subtle.digest("SHA-256", enc.encode(s))); }

export async function issueSession(env, merchantId, userEmail, ttlSec = 12 * 3600) {
  const payload = b64u(enc.encode(JSON.stringify({ m: merchantId, u: userEmail, exp: Math.floor(Date.now() / 1000) + ttlSec })));
  const sig = b64u(await crypto.subtle.sign("HMAC", await hmacKey(env.SESSION_SECRET), enc.encode(payload)));
  return `${payload}.${sig}`;
}

export async function readSession(env, token) {
  if (!token || !env.SESSION_SECRET) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const ok = await crypto.subtle.verify("HMAC", await hmacKey(env.SESSION_SECRET), fromB64u(sig), enc.encode(payload)).catch(() => false);
  if (!ok) return null;
  const claims = JSON.parse(new TextDecoder().decode(fromB64u(payload)));
  return claims.exp > Date.now() / 1000 ? claims : null;
}

export function newCode() { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(a[0] % 1000000).padStart(6, "0"); }
