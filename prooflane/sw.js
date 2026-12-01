const cacheName='prooflane-public-1';
const files=['./','index.html','study.js','style.css','sample.html','sat.json','ucat.json','usmle.json','privacy.html','support.html'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(cacheName);await cache.addAll(files);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('prooflane-public-')&&k!==cacheName)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;event.respondWith((async()=>{const store=await caches.open(cacheName);return (await store.match(event.request))||fetch(event.request)})())});
