const cacheName = "palimpsest-walks-v21";
const files = [
  "./",
  "./style.css",
  "./language.js",
  "./app.js",
  "./routes.js",
  "./discovery.js",
  "./discovery-places.js",
];
const fileUrls = new Set(
  files.map((path) => new URL(path, self.registration.scope).href),
);

async function cacheWalkPack() {
  const cache = await caches.open(cacheName);
  const options = { cache: "reload", redirect: "error" };
  let page = await fetch("./", { ...options, redirect: "manual" });
  if (
    page.type === "opaqueredirect" ||
    page.status === 403 ||
    page.status === 404
  ) {
    page = await fetch("./index.html", options);
  }
  if (!page.ok) throw new Error("Offline page unavailable");
  await cache.addAll(files.slice(1).map((path) => new Request(path, options)));
  await cache.put("./", page);
}

self.addEventListener("install", (event) => {
  event.waitUntil(cacheWalkPack().then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("palimpsest-walks-") && key !== cacheName,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (event.data !== "check-walk-pack" || !port) return;
  event.waitUntil(
    caches
      .open(cacheName)
      .then(async (cache) => {
        const stored = new Set(
          (await cache.keys()).map((request) => request.url),
        );
        port.postMessage([...fileUrls].every((url) => stored.has(url)));
      })
      .catch(() => port.postMessage(false)),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  if (
    event.request.mode === "navigate" &&
    [
      self.registration.scope,
      new URL("./index.html", self.registration.scope).href,
    ].includes(url.origin + url.pathname)
  ) {
    event.respondWith(
      caches
        .open(cacheName)
        .then((cache) => cache.match("./"))
        .then((response) => response ?? fetch(event.request)),
    );
  } else if (fileUrls.has(url.href)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then((cache) => cache.match(event.request))
        .then((response) => response ?? fetch(event.request)),
    );
  }
});
