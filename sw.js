/* BIO ARCADE 서비스 워커: 처음 접속할 때 전체 게임을 저장해 두고, 이후에는 오프라인에서도 실행. */
const VERSION = 'biogame-hub-v146-kartx';
const FONT_CACHE = 'bio-arcade-fonts';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './games/bio-beat.html', './games/bio-kart.html',
  './games/bio-kart-x/style.css', './games/bio-kart-x/js/assets.js', './games/bio-kart-x/js/audio.js', './games/bio-kart-x/js/data.js', './games/bio-kart-x/js/fx.js', './games/bio-kart-x/js/icons.js', './games/bio-kart-x/js/input.js', './games/bio-kart-x/js/kartmeta.js', './games/bio-kart-x/js/main.js', './games/bio-kart-x/js/maps.js', './games/bio-kart-x/js/online.js', './games/bio-kart-x/js/path.js', './games/bio-kart-x/js/physics.js', './games/bio-kart-x/js/race.js', './games/bio-kart-x/js/racing.js', './games/bio-kart-x/js/rider.js', './games/bio-kart-x/js/track.js', './vendor/three-r187/addons/loaders/GLTFLoader.js', './vendor/three-r187/addons/libs/meshopt_decoder.module.js', './vendor/three-r187/addons/utils/BufferGeometryUtils.js',
  './games/biotro.html',
  './games/cell-brawl.html', './games/only-up.html', './games/immune-line.html', './games/bio-synth.html', './games/bio-stack.html', './games/bio-well.html', './games/bio-well/core.js', './games/bio-well/art.js', './games/bio-well/dig.js', './games/bio-well/digui.js', './games/bio-well/meta.js', './games/bio-well/icons.js', './games/cube-galaxy.html', './games/cube-galaxy/main.js', './games/cube-galaxy/data.js', './games/cube-galaxy/voxel.js', './games/cube-galaxy/planet.js', './games/cube-galaxy/ui.js', './games/cube-galaxy/audio.js', './games/cube-galaxy/fx.js', './games/bio-egg.html', './games/bio-egg/main.js', './games/bio-egg/world.js', './games/bio-egg/models.js', './games/bio-egg/data.js', './games/immune-line/art.js', './games/paperkit/paperkit-2d.js', './games/paperkit/paperkit-3d.js', './games/paperkit/paper-motion.js', './games/paperkit/bake.js', './games/bio-bowling.html', './games/bio-omok.html', './games/bio-barrage.html', './vendor/three-r187/three.module.js', './vendor/three-r187/three.core.js',  './games/bio-strike.html', './ilog.js', './goal.js', './icons.js', './device.js', './rank.js', './net.js', './lyric-audio.js', './games/cell-frontier.html', './games/bio-tower.html', './games/bio-pyramid.html', './games/bio-pyramid/tw.css', './games/cell-raid.html', './games/lab-forge.html', './vendor/peerjs.min.js', './games/cell-raid/engine.js', './games/cell-raid/data.js', './games/cell-raid/world.js', './games/cell-raid/art.js', './games/cell-raid/props.js', './games/cell-raid/chars.js', './games/cell-raid/game.js', './games/cell-raid/ui.js', './vendor/matter.min.js',
  './assets/bio-beat.jpg', './assets/bio-kart.jpg',
  './assets/biotro.jpg',
  './assets/cell-brawl.jpg', './assets/only-up.jpg', './assets/lab-forge.jpg', './assets/immune-line.jpg', './assets/bio-synth.jpg', './assets/bio-stack.jpg', './assets/bio-well.jpg', './assets/cube-galaxy.jpg', './assets/bio-egg.jpg', './assets/bio-bowling.jpg', './assets/bio-omok.jpg', './assets/bio-barrage.jpg', './assets/bio-strike.jpg', './assets/cell-frontier.jpg', './assets/bio-tower.jpg', './assets/bio-pyramid.jpg', './assets/cell-raid.jpg', './icons/icon-online-192.png', './icons/icon-online-512.png', './icons/icon-lan-192.png', './icons/icon-wifi-192.png',
  './icons/icon-v2-192.png', './icons/icon-v2-512.png', './icons/icon-v2-maskable-512.png',
  './icons/apple-touch-icon-v2.png', './icons/favicon-v2-32.png',
  './vendor/three.min.js', './vendor/peerjs.min.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }
      catch (err) { return Response.error(); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // 교실 서버의 실시간 주소(서버 상태·방 목록·방 만들기 등)는 절대 저장본을 쓰지 않음
  if (url.pathname.includes('/__') || url.pathname.startsWith('/api/') || url.pathname === '/health' || url.pathname === '/ping' || url.pathname === '/hello') return;

  // manifest 및 아이콘 파일은 항상 네트워크 우선(Network-First)으로 최신 아이콘 보장
  if (url.pathname.endsWith('.webmanifest') || url.pathname.includes('/icons/')) {
    e.respondWith(caches.open(VERSION).then(async c => {
      try {
        const res = await fetch(req, {cache: 'reload'});
        if (res && res.ok) c.put(req, res.clone());
        return res;
      } catch (_) {
        return (await c.match(req, {ignoreSearch: true})) || Response.error();
      }
    }));
    return;
  }

  // 게임 페이지·스크립트는 네트워크 우선: 고친 버전이 다음 새로고침에 바로 적용되도록 (오프라인이면 저장본)
  if (req.mode === 'navigate' || /\.(html|js)$/.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then(async c => {
      try { const res = await fetch(req, {cache: 'no-cache'}); if (res && res.ok) c.put(req, res.clone()); return res; }
      catch (_) { return (await c.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? (await c.match('./index.html')) : null) || Response.error(); }
    }));
    return;
  }

  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
    return Response.error();
  }));
});
