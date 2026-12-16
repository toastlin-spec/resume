// 改內容時把版本號加 1，舊快取會自動清掉
const VERSION = "resume-v15";
const SHELL = [
  "./", "index.html", "css/style.css", "css/print.css", "js/app.js", "js/pwa.js",
  "data/resume.json", "img/photo.webp", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", e => {
  // cache:"reload" 略過瀏覽器 HTTP 快取，確保新版本抓到的是伺服器上的最新檔
  // 新版裝好就直接接手，不必等所有分頁關閉
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isData = url.pathname.endsWith("/data/resume.json");
  const isFont = url.host === "fonts.googleapis.com" || url.host === "fonts.gstatic.com";
  if (url.origin !== location.origin && !isFont) return;

  if (isData) {
    // 履歷資料：先抓網路最新版，離線才用快取
    e.respondWith(caches.open(VERSION).then(c =>
      fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) c.put(req, r.clone()); return r; })
        .catch(() => c.match(req, { ignoreSearch: true }))));
    return;
  }
  if (isFont) {
    // 字型：先給快取，背景更新
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // 頁面框架：快取優先
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() =>
      req.mode === "navigate" ? caches.match("index.html") : undefined))
  );
});
