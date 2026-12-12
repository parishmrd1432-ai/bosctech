import { J, sha, isAdmin } from "./_auth.js";
// POST {password} with Bearer session -> sets new admin password (stored hashed in KV).
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(env, request))) return J({ ok: false }, 401);
  const { password } = await request.json().catch(() => ({}));
  if (!password || password.length < 8) return J({ ok: false, msg: "Kam se kam 8 akshar" }, 400);
  await env.CONTENT.put("admin_pw", await sha("bosc:" + password));
  return J({ ok: true });
}
