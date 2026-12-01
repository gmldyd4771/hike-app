// 산에서 신호가 약해도 앱 화면은 열리게(앱 파일만 저장, 날씨는 앱이 따로 보관)
const CACHE = "hike-app-v8";  // 파일이 바뀌면 숫자를 올려 휴대폰의 옛 화면을 바꾼다
const FILES = ["./", "index.html", "css/app.css", "js/app.js", "js/geo.js", "js/weather.js", "js/store.js", "js/card.js",
  "data/peaks.js", "data/korea.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) =>
  Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;  // 날씨 API는 그대로 네트워크
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
