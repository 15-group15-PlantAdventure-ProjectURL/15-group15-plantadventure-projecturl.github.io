"use strict";
// 關閉離線快取：首次開啟不再於背景下載整個網站，並移除舊的 service worker 與快取
window.C3_RegisterSW = async function ()
{
	try {
		if (navigator.serviceWorker)
			for (const r of await navigator.serviceWorker.getRegistrations())
				await r.unregister();
		if (self.caches)
			for (const k of await caches.keys())
				if (k.startsWith("c3offline")) await caches.delete(k);
	} catch (e) { console.warn("SW cleanup failed", e); }
};
