const CACHE = "gongben-math-v6";

const VOICE_KEYS = [
  "home_welcome", "rule_1", "rule_2", "rule_3", "rule_4",
  "mode_count", "mode_pattern", "mode_compare", "mode_calc", "mode_odd", "mode_match",
  "mode_shape", "mode_size", "mode_make", "mode_pos", "mode_seq", "mode_rank",
  "q_count", "q_pattern", "q_compare", "q_add", "q_sub", "q_odd", "q_match",
  "q_shape_circle", "q_shape_triangle", "q_shape_square", "q_shape_star", "q_shape_heart", "q_shape_diamond",
  "q_big", "q_small", "q_make", "q_pos_up", "q_pos_down", "q_pos_left", "q_pos_right",
  "q_seq", "q_rank_fruit_1", "q_rank_fruit_2", "q_rank_fruit_3", "q_rank_fruit_4",
  "q_rank_animal_1", "q_rank_animal_2", "q_rank_animal_3", "q_rank_animal_4",
  "mode_color",
  "mode_shadow",
  "mode_common",
  "mode_riddle",
  "q_color_red",
  "q_color_orange",
  "q_color_yellow",
  "q_color_green",
  "q_color_blue",
  "q_color_purple",
  "q_shadow",
  "q_common_1",
  "q_common_2",
  "q_common_3",
  "q_common_4",
  "q_common_5",
  "q_common_6",
  "q_common_7",
  "q_common_8",
  "q_common_9",
  "q_common_10",
  "q_riddle_1",
  "q_riddle_2",
  "q_riddle_3",
  "q_riddle_4",
  "q_riddle_5",
  "q_riddle_6",
  "q_riddle_7",
  "q_riddle_8",
  "q_riddle_9",
  "q_riddle_10",
  "q_rank_vehicle_1",
  "q_rank_vehicle_2",
  "q_rank_vehicle_3",
  "q_rank_vehicle_4",
  "q_shape_rectangle",
  "q_shape_oval",
  "praise_1", "praise_2", "praise_3", "wrong_1", "wrong_2", "round_done",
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
