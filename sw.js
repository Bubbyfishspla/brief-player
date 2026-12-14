// Keeps the app itself available offline. Brief data is never fetched through here: the page
// talks to api.github.com directly and keeps its own saved copy.
const SHELL = "brief-shell-v6";
const ICONS = ["scout", "sunrise", "waves", "night", "ocean", "mono", "play"];
const FONTS = ["atkinson-hyperlegible-next-latin-400-normal", "atkinson-hyperlegible-next-latin-700-normal",
  "newsreader-latin-400-normal", "newsreader-latin-500-normal"];
const FILES = ["./", "index.html", "style.css?v=6", "app.js?v=6", "manifest.webmanifest",
  ...FONTS.map((n) => `fonts/${n}.woff2`),
  ...ICONS.filter((n) => n !== "scout").map((n) => `manifest-${n}.webmanifest`),
  ...ICONS.flatMap((n) => [`icons/${n}-180.png`, `icons/${n}-192.png`, `icons/${n}-512.png`])];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("brief-shell-") && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (always checking with the server) so updates show up, with the cached copy when
// there's no signal. index.html loads app.js and style.css with ?v=N: bump N with every release.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.includes("/__brief/")) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
