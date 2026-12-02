const cacheName = "palimpsest-walks-v27";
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

async function cacheWalkPack(cache, urls) {
  const options = { cache: "reload", redirect: "error" };
  const shell = self.registration.scope;
  let page;
  if (urls.includes(shell)) {
    page = await fetch(shell, { ...options, redirect: "manual" });
    if (
      page.type === "opaqueredirect" ||
      page.status === 403 ||
      page.status === 404
    ) {
      page = await fetch("./index.html", options);
    }
    if (!page.ok) throw new Error("Offline page unavailable");
  }
  const assets = urls.filter((url) => url !== shell);
  await cache.addAll(assets.map((url) => new Request(url, options)));
  if (page) await cache.put(shell, page);
}

async function missingFiles(cache) {
  const stored = new Set((await cache.keys()).map((request) => request.url));
  return [...fileUrls].filter((url) => !stored.has(url));
}

async function ensureWalkPack() {
  const cache = await caches.open(cacheName);
  const missing = await missingFiles(cache);
  if (!missing.length) return true;
  await cacheWalkPack(cache, missing);
  return (await missingFiles(cache)).length === 0;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cacheWalkPack(cache, [...fileUrls]))
      .then(() => self.skipWaiting()),
  );
});
function packVersion(name) {
  return Number(/^palimpsest-walks-v(\d+)$/.exec(name)?.[1]);
}
async function retireOldPacks() {
  for (const key of await caches.keys()) {
    if (!(packVersion(key) < packVersion(cacheName))) continue;
    const old = await caches.open(key);
    const requests = await old.keys();
    // Legacy version names are shared by all registrations on this origin.
    if (
      requests.length &&
      requests.every(
        (request) => new URL(".", request.url).href === self.registration.scope,
      )
    )
      await caches.delete(key);
  }
}
self.addEventListener("activate", (event) => {
  event.waitUntil(retireOldPacks().then(() => self.clients.claim()));
});
let pendingCheck;
self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (event.data !== "check-walk-pack" || !port) return;
  pendingCheck ??= ensureWalkPack().finally(() => {
    pendingCheck = undefined;
  });
  event.waitUntil(
    pendingCheck.then(
      (complete) => port.postMessage(complete),
      () => port.postMessage(false),
    ),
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
