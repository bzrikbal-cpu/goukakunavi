// Service Worker: cache aset statis saja. API GAS tidak pernah di-cache oleh SW.
var CACHE_NAME = 'goukakunavi-v2.1.0';
var ASSETS = [
  './',
  './index.html',
  './css/style.css?v=2.1.0',
  './js/config.js?v=2.1.0',
  './js/ikon.js?v=2.1.0',
  './js/demo.js?v=2.1.0',
  './js/api.js?v=2.1.0',
  './js/charts.js?v=2.1.0',
  './js/export.js?v=2.1.0',
  './js/app.js?v=2.1.0'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.addAll(ASSETS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var url = e.request.url;
  if (e.request.method !== 'GET' || url.indexOf('script.google.com') > -1) return;
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      var net = fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(e.request, clone); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});
