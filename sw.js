"use strict";
// 舊訪客的 service worker 更新到這版後會清掉快取並自我移除
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
	for (const k of await caches.keys()) await caches.delete(k);
	await self.registration.unregister();
})()));
