import { J, rand, newSession } from "./_auth.js";
// POST {action:"send"} -> emails a 6-digit code to ADMIN_EMAIL via Resend.
// POST {action:"verify", code} -> {ok, token}
export async function onRequestPost({ request, env }) {
  if (!env.CONTENT) return J({ ok: false, msg: "KV CONTENT not bound" }, 500);
  const b = await request.json().catch(() => ({}));
  if (b.action === "send") {
    if (!env.RESEND_API_KEY || !env.ADMIN_EMAIL) return J({ ok: false, msg: "Email setup pending (RESEND_API_KEY / ADMIN_EMAIL)" }, 500);
    if (await env.CONTENT.get("otp_wait")) return J({ ok: false, msg: "1 minute baad dobara bhejein" }, 429);
    const code = String(parseInt(rand(4), 16) % 1000000).padStart(6, "0");
    await env.CONTENT.put("otp", JSON.stringify({ code, tries: 0 }), { expirationTtl: 600 });
    await env.CONTENT.put("otp_wait", "1", { expirationTtl: 60 });
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM || "BOSC Admin <onboarding@resend.dev>",
        to: [env.ADMIN_EMAIL],
        subject: "BOSC Admin OTP: " + code,
        html: `<div style="font-family:sans-serif"><h2>BOSC Admin</h2><p>आपका OTP:</p><p style="font-size:32px;letter-spacing:6px;font-weight:700">${code}</p><p>यह 10 मिनट तक मान्य है। किसी को न बताएं।</p></div>`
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
