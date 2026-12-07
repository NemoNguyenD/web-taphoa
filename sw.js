// Bộ nhớ đệm để mở app khi mất mạng. Đổi PHIEN_BAN mỗi lần cập nhật giao diện.
const PHIEN_BAN = 'taphoa-997e03ef';
const LOI = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const THU_VIEN = [
  'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(PHIEN_BAN).then(c => c.addAll(LOI).then(() => Promise.all(THU_VIEN.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== PHIEN_BAN).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.hostname.endsWith('google.com') || u.hostname.endsWith('googleusercontent.com')) return; // dữ liệu: luôn qua mạng
  if (u.hostname === 'cdn.jsdelivr.net') { // thư viện: lấy bộ nhớ trước
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(PHIEN_BAN).then(x => x.put(r, c)); return res; })));
    return;
  }
  if (u.origin === location.origin) { // giao diện: mạng trước (có bản mới), mất mạng thì lấy bộ nhớ
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(PHIEN_BAN).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
  }
});
