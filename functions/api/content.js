// GET: public content overrides. PUT: admin only (Bearer ADMIN_PASSWORD).
export async function onRequestGet({ env }) {
  const data = env.CONTENT ? await env.CONTENT.get("content") : null;
  return new Response(data || "{}", { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
export async function onRequestPut({ request, env }) {
  const auth = request.headers.get("authorization") || "";
  if (!env.ADMIN_PASSWORD || auth !== "Bearer " + env.ADMIN_PASSWORD) return new Response("unauthorized", { status: 401 });
  if (!env.CONTENT) return new Response("KV not bound", { status: 500 });
  const body = await request.text();
  if (body.length > 500000) return new Response("too large", { status: 413 });
  JSON.parse(body);
  await env.CONTENT.put("content", body);
  return new Response("ok");
}
