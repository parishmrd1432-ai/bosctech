import { isAdmin } from "./_auth.js";
// GET: public content overrides. PUT: admin session only.
export async function onRequestGet({ env }) {
  const data = env.CONTENT ? await env.CONTENT.get("content") : null;
  return new Response(data || "{}", { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
export async function onRequestPut({ request, env }) {
  if (!(await isAdmin(env, request))) return new Response("unauthorized", { status: 401 });
  const body = await request.text();
  if (body.length > 500000) return new Response("too large", { status: 413 });
  try { JSON.parse(body); } catch (e) { return new Response("bad json", { status: 400 }); }
  await env.CONTENT.put("content", body);
  return new Response("ok");
}
