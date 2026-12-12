// Shared helpers for admin auth (sessions + password + OTP) stored in KV "CONTENT".
export const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export async function sha(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export function rand(n = 32) { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, "0")).join(""); }
export async function checkPassword(env, p) {
  if (!p) return false;
  const stored = env.CONTENT ? await env.CONTENT.get("admin_pw") : null;
  if (stored) return stored === await sha("bosc:" + p);
  return !!env.ADMIN_PASSWORD && p === env.ADMIN_PASSWORD;
}
export async function newSession(env) {
  const t = rand(); await env.CONTENT.put("sess:" + t, "1", { expirationTtl: 60 * 60 * 8 }); return t;
}
export async function isAdmin(env, request) {
  const a = request.headers.get("authorization") || "";
  const t = a.startsWith("Bearer ") ? a.slice(7) : "";
  if (!t || !env.CONTENT || !/^[0-9a-f]{64}$/.test(t)) return false;
  return !!(await env.CONTENT.get("sess:" + t));
}
