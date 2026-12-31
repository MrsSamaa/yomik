// يشتغل بدون نت بعد أول فتحة، ويجيب التعديلات الجديدة لما يكون فيه نت.
const CACHE = "yomik-v1";
const FILES = ["./", "index.html", "style.css", "config.js", "music.js", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;700&family=Rakkas&display=swap";

async function fonts(cache) {
  const res = await fetch(FONT_CSS), css = await res.clone().text();
  await cache.put(FONT_CSS, res);
  const urls = [...css.matchAll(/\/\*\s*(arabic|latin)\s*\*\/[^}]*?url\(([^)]+)\)/g)].map(m => m[2]);
  await cache.addAll([...new Set(urls)]);
}
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(FILES); await fonts(c).catch(() => {}); }));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("yomik-") && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith("http")) return;
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(e.request, { ignoreSearch: own });
    if (!own && hit) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch (err) { if (hit) return hit; throw err; }
  })());
});
