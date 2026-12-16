// BOSC PWA: works online and offline.
// Pages/JS/CSS: network first (fresh when online), cache fallback (offline). Images: cache first.
const C = "bosc-v78";
const CORE = ["/", "/index.html", "/theme.css", "/hark.css", "/hark-hero.css", "/hark.js", "/admin.js", "/tools2.js", "/tools3.js", "/tools4.js", "/tools5.js", "/exams.js", "/toolart.js", "/tools6.js", "/tts.js", "/usearch.js", "/tools7.js", "/manifest.json",
  "/icon-192.png", "/icon-512.png", "/logo-96.png", "/favicon-32.png", "/favicon-48.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function put(r, res) { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (u.pathname.startsWith("/api/") || u.pathname === "/deadlines.json" || u.pathname === "/jobs.json") {
    e.respondWith(fetch(r).then(res => put(r, res)).catch(() => caches.match(r).then(m => m || new Response("{}", { headers: { "Content-Type": "application/json" } }))));
    return;
  }
  const fresh = r.mode === "navigate" || /\.(html|js|css|json)$/.test(u.pathname) || u.pathname === "/";
  if (fresh) {
    e.respondWith(fetch(r).then(res => put(r, res)).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("/index.html") || caches.match("/"))));
  } else {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r).then(res => put(r, res)).catch(() => new Response("", { status: 504 }))));
  }
});
