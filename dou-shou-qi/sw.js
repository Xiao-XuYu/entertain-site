const CACHE = "forest-chess-v1";

const VOICE_KEYS = [
  "home_welcome", "rule_1", "rule_2", "rule_3", "rule_4",
  "turn_blue", "turn_red", "turn_blue_solo", "turn_ai",
  "select", "invalid", "not_your_piece", "need_select",
  "capture", "jump", "trap",
  "win_blue", "win_red", "win_solo", "lose_solo", "draw",
  "animal_rat", "animal_cat", "animal_dog", "animal_wolf",
  "animal_leopard", "animal_tiger", "animal_lion", "animal_elephant",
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

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  const isMedia = e.request.destination === "audio" || url.pathname.endsWith(".mp3");
  if (isMedia) {
    // 语音优先缓存、兜底网络，离线也能播放
    e.respondWith(
      caches.match(e.request).then((hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
      )
    );
    return;
  }

  // 页面与脚本优先网络（保证更新）、兜底缓存；图标优先缓存
  const isIcon = url.pathname.endsWith(".png");
  e.respondWith(
    (isIcon ? caches.match(e.request) : Promise.resolve(null)).then((cached) => {
      if (cached) return cached;
      return fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((hit) => hit || caches.match("./index.html"))
        );
    })
  );
});
