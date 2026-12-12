// Network first for pages and API, cache fallback for offline. Static files cache first.
const C = "bosc-v11";
const CORE = ["/", "/index.html", "/theme.css", "/hark.css", "/hark-hero.css", "/hark.js", "/admin.js", "/bosc-hero.jpg", "/icon-192.png", "/logo-96.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const html = r.mode === "navigate" || u.pathname.startsWith("/api/") || u.pathname.endsWith(".html") || u.pathname.endsWith(".js") || u.pathname.endsWith(".css");
  if (html) e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(m => m || caches.match("/"))));
  else e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })));
});
