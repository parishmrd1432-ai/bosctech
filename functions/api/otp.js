import { J, rand, newSession } from "./_auth.js";
// POST {action:"send"} -> emails a 6-digit code to ADMIN_EMAIL via EmailJS REST API (server side).
// POST {action:"verify", code} -> {ok, token}
export async function onRequestPost({ request, env }) {
  if (!env.CONTENT) return J({ ok: false, msg: "KV CONTENT not bound" }, 500);
  const b = await request.json().catch(() => ({}));
  if (b.action === "send") {
    if (!env.EMAILJS_SERVICE_ID || !env.EMAILJS_TEMPLATE_ID || !env.EMAILJS_PUBLIC_KEY || !env.EMAILJS_PRIVATE_KEY || !env.ADMIN_EMAIL) return J({ ok: false, msg: "Email setup pending (EmailJS keys / ADMIN_EMAIL)" }, 500);
    if (await env.CONTENT.get("otp_wait")) return J({ ok: false, msg: "1 minute baad dobara bhejein" }, 429);
    const code = String(parseInt(rand(4), 16) % 1000000).padStart(6, "0");
    await env.CONTENT.put("otp", JSON.stringify({ code, tries: 0 }), { expirationTtl: 600 });
    await env.CONTENT.put("otp_wait", "1", { expirationTtl: 60 });
    const r = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        service_id: env.EMAILJS_SERVICE_ID,
        template_id: env.EMAILJS_TEMPLATE_ID,
        user_id: env.EMAILJS_PUBLIC_KEY,
        accessToken: env.EMAILJS_PRIVATE_KEY,
        template_params: { to_email: env.ADMIN_EMAIL, passcode: code, otp: code, time: "10 मिनट" }
      })
    });
    if (!r.ok) return J({ ok: false, msg: "Email nahi gaya (" + r.status + ")" }, 502);
    const e = env.ADMIN_EMAIL; return J({ ok: true, to: e.replace(/^(.{2}).*(@.*)$/, "$1***$2") });
  }
  if (b.action === "verify") {
    const raw = await env.CONTENT.get("otp"); if (!raw) return J({ ok: false, msg: "OTP expire ho gaya, naya mangayein" }, 400);
    const o = JSON.parse(raw);
    if (o.tries >= 5) { await env.CONTENT.delete("otp"); return J({ ok: false, msg: "Bahut galat koshish, naya OTP mangayein" }, 429); }
    if (String(b.code || "").trim() !== o.code) { o.tries++; await env.CONTENT.put("otp", JSON.stringify(o), { expirationTtl: 600 }); return J({ ok: false, msg: "Galat OTP" }, 401); }
    await env.CONTENT.delete("otp");
    return J({ ok: true, token: await newSession(env) });
  }
  return J({ ok: false }, 400);
}
