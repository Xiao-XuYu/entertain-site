const CACHE = "mu-tou-ren-v2";
const VOICE_KEYS = [
  "home_welcome",
  "howto_1",
  "howto_2",
  "howto_3",
  "howto_4",
  "start_1p",
  "start_2p",
  "ready",
  "count_1",
  "count_2",
  "count_3",
  "statue",
  "go_tip",
  "caught_1",
  "caught_2",
  "caught_3",
  "safe_1",
  "safe_2",
  "p1_caught",
  "p2_caught",
  "p1_out",
  "p2_out",
  "p1_win",
  "p2_win",
  "win_1p",
  "lose_1p",
  "almost",
  "again",
];
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./styles/style.css",
  "./scripts/game.js",
  "./scripts/sw-register.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-icon-180.png",
  ...VOICE_KEYS.map((k) => `./voice/${k}.mp3`),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith(".mp3")) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
    return;
  }

  if (url.pathname.endsWith(".png") || url.pathname.endsWith(".webmanifest")) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || caches.match("./index.html"))
      )
  );
});
