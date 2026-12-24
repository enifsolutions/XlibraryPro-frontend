/* XlibraryPro service worker. The computer may be shared, so nothing personal is ever stored:
 * only the hashed build files, the icons and the offline page. Pages, RSC payloads, API
 * answers, sign-in calls and images of members or covers always go to the network. */
const CACHE = 'xlib-static-v1'
const OFFLINE_URL = '/offline.html'
const PRECACHE = [OFFLINE_URL, '/icons/icon-192.png', '/icons/icon-512.png']
/* Old builds leave their files behind; the oldest are dropped beyond this. */
const MAX_ENTRIES = 250

const isStatic = (url) =>
    url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => cache.addAll(PRECACHE))
            .then(() => self.skipWaiting()),
    )
})

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
            .then(() => self.clients.claim()),
    )
})

const fromCacheFirst = async (request) => {
    const cache = await caches.open(CACHE)
    const hit = await cache.match(request)
    if (hit) return hit
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone())
        const keys = await cache.keys()
        const spare = keys.filter((k) => !PRECACHE.includes(new URL(k.url).pathname))
        await Promise.all(spare.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((k) => cache.delete(k)))
    }
    return response
}

self.addEventListener('fetch', (event) => {
    const { request } = event
    if (request.method !== 'GET') return
    const url = new URL(request.url)
    if (url.origin !== self.location.origin) return

    if (request.mode === 'navigate') {
        /* Never stored: without a network the offline page is shown instead. */
        event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)))
        return
    }

    if (isStatic(url)) event.respondWith(fromCacheFirst(request))
})
