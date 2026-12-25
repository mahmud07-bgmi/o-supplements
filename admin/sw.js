const CACHE = 'o-supplement-shell-v23';
const SHELL = ['./', './index.html', './manifest.webmanifest', './pwa.js', './manual-credit.js', './billing-ui.js', './credit-share.js', './contact-picker.js', './app-design.css', './app-design.js', './customer-phone.js', './udhaar-phone.js', './supplier-order.js', './catalog-export.js', './balance-edit.js', './sale-dates.js', './purchase-reversal.js', './upi-qr.jpeg', './supabase-init.js', './icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('o-supplement-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put('./index.html', copy));
      return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(fetch(request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
    return response;
  }).catch(() => caches.match(request)));
});

