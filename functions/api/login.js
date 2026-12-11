export async function onRequestPost({ request, env }) {
  const { password } = await request.json().catch(() => ({}));
  const ok = !!env.ADMIN_PASSWORD && password === env.ADMIN_PASSWORD;
  return new Response(JSON.stringify({ ok, kv: !!env.CONTENT }), { status: ok ? 200 : 401, headers: { "content-type": "application/json" } });
}
