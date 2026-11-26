/* SMF Hírek – service worker: offline indulás, értesítések fogadása és megnyitása */
const VERSION = 'smf-hirek-1.0.0';
const SHELL = ['./', 'index.html', 'app.css?v=1.0.0', 'app.js?v=1.0.0', 'config.js?v=1.0.0', 'supabase.js', 'manifest.webmanifest', 'intro.m4a',
  'img/logo.png', 'img/icon-192.png', 'img/icon-512.png', 'img/apple-touch-icon.png',
  'img/n-breaking.png', 'img/n-high.png', 'img/n-brief.png', 'img/n-event.png', 'img/n-holiday.png', 'img/badge-news.png', 'img/badge-cal.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'smf-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // betűtípusok: gyorsítótárból, háttérben frissítve
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open('smf-fonts').then(async c => { const hit = await c.match(r); const net = fetch(r).then(x => { if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x; }).catch(() => hit); return hit || net; }));
    return;
  }
  if (u.origin !== location.origin) return; // a Supabase-kérések mindig élőben mennek
  // az oldal maga: először hálózat (mindig a legfrissebb változat), offline a tárolt példány
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(x => { caches.open(VERSION).then(c => c.put('index.html', x.clone())); return x; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(x => { if (x.ok) { const cl = x.clone(); caches.open(VERSION).then(c => c.put(r, cl)); } return x; })));
});

/* ---------- értesítések ---------- */
const ICON = { breaking: 'img/n-breaking.png', high: 'img/n-high.png', brief: 'img/n-brief.png', event: 'img/n-event.png', holiday: 'img/n-holiday.png' };
const BADGE = { breaking: 'img/badge-news.png', high: 'img/badge-news.png', brief: 'img/badge-news.png', event: 'img/badge-cal.png', holiday: 'img/badge-cal.png' };

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'SMF Hírek', body: e.data ? e.data.text() : '' }; }
  const kind = d.kind || 'high';
  const opt = {
    body: d.body || '', icon: ICON[kind] || 'img/icon-192.png', badge: BADGE[kind] || 'img/badge-news.png',
    tag: d.tag || undefined, renotify: !!d.tag, silent: !!d.silent, timestamp: d.ts || Date.now(),
    data: { url: d.url || '#/ma' }, lang: 'hu', dir: 'ltr',
    actions: [{ action: 'open', title: 'Elolvasom' }, { action: 'dismiss', title: 'Elvetés' }]
  };
  e.waitUntil((async () => {
    await self.registration.showNotification(d.title || 'SMF Hírek', opt);
    // a megnyitott app azonnal frissít
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    cs.forEach(c => c.postMessage({ type: 'push', kind }));
    if (self.navigator.setAppBadge && (kind === 'breaking' || kind === 'high')) { try { const ns = await self.registration.getNotifications(); await self.navigator.setAppBadge(ns.length || 1); } catch (x) { } }
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  const url = new URL((e.notification.data && e.notification.data.url) || '#/ma', self.registration.scope).href;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); c.postMessage({ type: 'open', url }); return; }
    }
    await self.clients.openWindow(url);
  })());
});
