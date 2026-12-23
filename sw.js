// オフライン対応。ファイルを追加・削除したら FILES も更新する(テストで照合している)。
// VERSION は scripts/bump-version.mjs が version.json と同時に書き換える。
const VERSION = "1.1.0";
const PREFIX = "todofuken-quiz-v";
const CACHE = PREFIX + VERSION;
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./version.json",
  "./css/style.css",
  "./js/app.js",
  "./js/store.js",
  "./js/update.js",
  "./js/lib/choices.js",
  "./js/lib/geometry.js",
  "./js/lib/map.js",
  "./js/lib/regions.js",
  "./js/lib/ruby.js",
  "./js/lib/shuffle.js",
  "./js/lib/sound.js",
  "./js/quizzes/feature-match.js",
  "./js/quizzes/map-locate.js",
  "./js/quizzes/registry.js",
  "./js/ui/common.js",
  "./js/ui/home.js",
  "./js/ui/install.js",
  "./js/ui/quiz.js",
  "./js/ui/records.js",
  "./js/ui/result.js",
  "./js/ui/settings.js",
  "./js/ui/setup.js",
  "./data/features.json",
  "./data/japan-map.svg",
  "./data/prefectures.json",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
];

self.addEventListener("install", (event) => {
  // HTTPキャッシュの古いファイルが混ざらないよう、必ず取り直す
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(FILES.map((url) => new Request(url, { cache: "reload" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
  )));
});

self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  const cached = () => caches.open(CACHE).then((cache) => cache.match(request, { ignoreSearch: true }));
  // version.json はネットワーク優先(最新版の確認用)。version.json?running は動作中の版なのでキャッシュ優先。
  if (url.pathname.endsWith("/version.json") && url.search === "") {
    event.respondWith(fetch(request).catch(cached));
    return;
  }
  event.respondWith(cached().then((response) => response ?? fetch(request)));
});
