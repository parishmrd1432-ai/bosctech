import { J, checkPassword, newSession } from "./_auth.js";
export async function onRequestPost({ request, env }) {
  if (!env.CONTENT) return J({ ok: false, kv: false, msg: "KV CONTENT not bound" }, 500);
  const { password } = await request.json().catch(() => ({}));
  if (!(await checkPassword(env, password))) return J({ ok: false, kv: true }, 401);
  return J({ ok: true, kv: true, token: await newSession(env) });
}
