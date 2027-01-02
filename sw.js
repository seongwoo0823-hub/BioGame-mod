/* BIO ARCADE 서비스 워커: 처음 접속할 때 전체 게임을 저장해 두고, 이후에는 오프라인에서도 실행. */
const VERSION = 'biogame-hub-v242-bio-strike';
const FONT_CACHE = 'bio-arcade-fonts';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './games/bio-beat.html', './games/bio-kart.html',
  './games/bio-kart-x/style.css', './games/bio-kart-x/js/assets.js', './games/bio-kart-x/js/audio.js', './games/bio-kart-x/js/data.js', './games/bio-kart-x/js/brain.js', './games/bio-kart-x/js/lab.js', './games/bio-kart-x/js/lab-worker.js', './games/bio-kart-x/js/fx.js', './games/bio-kart-x/js/toon.js', './games/bio-kart-x/js/lod.js', './games/bio-kart-x/js/chars.js', './games/bio-kart-x/js/kartkit.js', './games/bio-kart-x/js/post.js', './games/bio-kart-x/js/scenery.js', './games/bio-kart-x/js/synth.js', './games/bio-kart-x/js/themes.js', './games/bio-kart-x/thumb/c01.webp', './games/bio-kart-x/thumb/c02.webp', './games/bio-kart-x/thumb/c03.webp', './games/bio-kart-x/thumb/c04.webp', './games/bio-kart-x/thumb/c05.webp', './games/bio-kart-x/thumb/c06.webp', './games/bio-kart-x/thumb/c07.webp', './games/bio-kart-x/thumb/c08.webp', './games/bio-kart-x/thumb/k01.webp', './games/bio-kart-x/thumb/k02.webp', './games/bio-kart-x/thumb/k03.webp', './games/bio-kart-x/thumb/k04.webp', './games/bio-kart-x/thumb/k05.webp', './games/bio-kart-x/thumb/k06.webp', './games/bio-kart-x/thumb/k07.webp', './games/bio-kart-x/thumb/k08.webp', './games/bio-kart-x/thumb/k09.webp', './games/bio-kart-x/thumb/k10.webp', './games/bio-kart-x/thumb/k11.webp', './games/bio-kart-x/thumb/k12.webp', './games/bio-kart-x/thumb/k13.webp', './games/bio-kart-x/thumb/k14.webp', './games/bio-kart-x/thumb/k15.webp', './games/bio-kart-x/thumb/k16.webp', './games/bio-kart-x/thumb/k17.webp', './games/bio-kart-x/thumb/k18.webp', './games/bio-kart-x/thumb/k19.webp', './games/bio-kart-x/thumb/k20.webp', './games/bio-kart-x/sfx/sfx.mp3', './games/bio-kart-x/js/icons.js', './games/bio-kart-x/js/input.js', './games/bio-kart-x/js/kartmeta.js', './games/bio-kart-x/js/look.js', './games/bio-kart-x/js/main.js', './games/bio-kart-x/js/maps.js', './games/bio-kart-x/js/online.js', './games/bio-kart-x/js/path.js', './games/bio-kart-x/js/physics.js', './games/bio-kart-x/js/race.js', './games/bio-kart-x/js/racing.js', './games/bio-kart-x/js/rider.js', './games/bio-kart-x/js/track.js', './games/bio-kart-x/js/shopdata.js', './games/bio-kart-x/js/kartmodels.js', './games/bio-kart-x/js/gear3d.js', './games/bio-kart-x/js/shop.js', './games/bio-kart-x/js/boxfx.js', './games/bio-kart-x/js/layout.js', './games/bio-kart-x/js/movers3d.js', './games/bio-kart-x/js/landmarks.js', './games/bio-kart-x/thumb/items.webp', './games/bio-kart-x/thumb/k21.webp', './games/bio-kart-x/thumb/k22.webp', './games/bio-kart-x/thumb/k23.webp', './games/bio-kart-x/thumb/k24.webp', './games/bio-kart-x/thumb/k25.webp', './games/bio-kart-x/thumb/k26.webp', './games/bio-kart-x/thumb/k27.webp', './games/bio-kart-x/thumb/k28.webp', './games/bio-kart-x/thumb/box-basic.webp', './games/bio-kart-x/thumb/box-gold.webp', './games/bio-kart-x/thumb/box-fuse.webp', './vendor/three-r187/addons/loaders/GLTFLoader.js', './vendor/three-r187/addons/libs/meshopt_decoder.module.js', './vendor/three-r187/addons/libs/meshopt_simplifier.module.js', './vendor/three-r187/addons/utils/BufferGeometryUtils.js',
  './games/biotro.html',
  './games/biotro-art.js',
  './games/bio-sketch.html', './games/bio-sketch/art.js', './games/bio-sketch/art2.js', './games/bio-sketch/rig.js', './games/bio-sketch/gl.js', './games/bio-sketch/sound.js', './games/bio-sketch/fight.js', './games/bio-sketch/net.js', './games/bio-sketch/duel.js', './games/bio-sketch/main.js', './assets/bio-sketch.jpg',
  './games/bio-claw.html', './games/bio-claw/data.js', './games/bio-claw/dolls3d.js', './games/bio-claw/phys.js', './games/bio-claw/view.js', './games/bio-claw/sound.js', './games/bio-claw/net.js', './games/bio-claw/main.js', './games/bio-claw/dolls.bin', './vendor/rapier3d.min.js', './assets/bio-claw.jpg',
  './games/bio-gate.html', './games/bio-gate/sim.js', './games/bio-gate/levels.js', './games/bio-gate/story.js', './games/bio-gate/models.js', './games/bio-gate/world.js', './games/bio-gate/view.js', './games/bio-gate/cine.js', './games/bio-gate/audio.js', './games/bio-gate/main.js', './assets/bio-gate.jpg',
  './games/bio-fighters.html', './games/bio-fighters/moves.js', './games/bio-fighters/sim.js', './games/bio-fighters/anims.js', './games/bio-fighters/rig.js', './games/bio-fighters/stage3d.js', './games/bio-fighters/fx3d.js', './games/bio-fighters/sound.js', './games/bio-fighters/fightnet.js', './games/bio-fighters/main.js', './games/bio-fighters/drill.js',
  './games/cell-ten.html', './games/biogenesis.html', './games/biogenesis/js/engine.js', './games/biogenesis/js/sprites.js', './games/biogenesis/js/data.js', './games/biogenesis/js/ch2.js', './games/biogenesis/js/ch3.js', './games/biogenesis/js/ch4.js', './games/biogenesis/js/ch5.js', './games/biogenesis/js/extra.js','./games/biogenesis/js/bosses.js', './games/biogenesis/js/world.js', './games/biogenesis/js/game.js', './games/biogenesis/js/ui.js', './games/cell-brawl.html', './games/only-up.html', './games/immune-line.html', './games/bio-synth.html', './games/bio-stack.html', './games/love-lab.html', './games/love-lab/engine.js', './games/love-lab/data.js', './games/love-lab/audio.js', './games/love-lab/story.js', './games/love-lab/story/common.js', './games/love-lab/story/chars_a.js', './games/love-lab/story/chars_b.js', './games/love-lab/story/chars_c.js', './games/love-lab/story/endings.js', './games/cell-factory.html', './games/cell-factory/main.js', './games/cell-factory/game.js', './games/cell-factory/data.js', './games/cell-factory/models.js', './games/cell-factory/fx.js', './games/cell-factory/online.js', './games/bio-orbit.html', './games/bio-orbit/main.js', './games/bio-orbit/physics.js', './games/bio-orbit/cells.js', './games/bio-egg.html', './games/bio-egg/main.js', './games/bio-egg/world.js', './games/bio-egg/models.js', './games/bio-egg/data.js', './games/immune-line/art.js', './games/paperkit/paperkit-2d.js', './games/paperkit/paperkit-3d.js', './games/paperkit/paper-motion.js', './games/paperkit/bake.js', './games/bio-bowling.html', './games/bio-omok.html', './games/bio-barrage.html', './vendor/three-r187/three.module.js', './vendor/three-r187/three.core.js',  './games/bio-strike.html', './games/bio-strike/arena.js', './games/bio-strike/audio.js', './games/bio-strike/boot.js', './games/bio-strike/core.js', './games/bio-strike/data.js', './games/bio-strike/fight.js', './games/bio-strike/fx.js', './games/bio-strike/germ.js', './games/bio-strike/gfx.js', './games/bio-strike/guns/poses.json', './games/bio-strike/main.js', './games/bio-strike/maps.js', './games/bio-strike/maps/plant.js', './games/bio-strike/maps/plant.json', './games/bio-strike/maps/rail.js', './games/bio-strike/maps/rail.json', './games/bio-strike/maps/ruin.js', './games/bio-strike/maps/ruin.json', './games/bio-strike/maps/seoul.js', './games/bio-strike/maps/seoul.json', './games/bio-strike/maps/ward.js', './games/bio-strike/maps/ward.json', './games/bio-strike/men/gear.js', './games/bio-strike/mobs.js', './games/bio-strike/mods.js', './games/bio-strike/mon/values.json', './games/bio-strike/phys.js', './games/bio-strike/post.js', './games/bio-strike/rig.js', './games/bio-strike/room.js', './games/bio-strike/shop.js', './games/bio-strike/snd/snd.json', './games/bio-strike/snd/voice.json', './games/bio-strike/story.js', './games/bio-strike/style.css', './games/bio-strike/tex/tex.json', './games/bio-strike/tools.js', './games/bio-strike/ui.js', './games/bio-strike/util.js', './games/bio-strike/view.js', './assets/bio-strike-pic.webp', './ilog.js', './goal.js', './tour.js', './icons.js', './batch3.js', './device.js', './rank.js', './net.js', './lyric-audio.js', './games/cell-frontier.html', './games/bio-tower.html', './games/bio-pyramid.html', './games/bio-pyramid/tw.css', './games/cell-raid.html', './games/bio-aram.html', './games/bio-aram/data.js', './games/bio-aram/game.js', './games/bio-aram/aram.css', './games/bio-aram/hero.js', './games/bio-aram/anim.js', './games/bio-aram/fx.js', './games/bio-aram/skills.js', './games/bio-aram/world.js', './games/bio-aram/cards.js', './games/bio-aram/audio.js', './games/bio-aram/skills.jpg', './games/misfold.html', './games/misfold/data.js', './games/misfold/levels.js', './games/misfold/rig.js', './games/misfold/world.js', './games/misfold/fx.js', './games/misfold/sound.js', './games/misfold/mobs.js', './games/misfold/motion.js', './games/misfold/arms.js', './games/misfold/ui.js', './games/misfold/game.js', './games/misfold/model/bb.bin', './games/misfold/model/bb.jpg', './games/misfold/model/br.bin', './games/misfold/model/br.jpg', './games/misfold/model/gd.bin', './games/misfold/model/gd.jpg', './games/misfold/model/hn.bin', './games/misfold/model/hn.jpg', './games/misfold/model/hz.bin', './games/misfold/model/hz.jpg', './games/misfold/model/ln.bin', './games/misfold/model/ln.jpg', './games/misfold/model/sl.bin', './games/misfold/model/sl.jpg', './games/misfold/model/sp.bin', './games/misfold/model/sp.jpg', './assets/misfold-title.jpg', './assets/misfold.jpg', './games/lab-forge.html', './games/potato-climb.html', './games/potato-climb/main.js', './games/potato-climb/physics.js', './games/potato-climb/level.js', './games/potato-climb/props.js', './games/potato-climb/player.js', './games/potato-climb/gamja.glb', './games/bio-hop.html', './games/virus-climb.html', './games/bio-world.html', './games/bio-world/blocks.js', './games/bio-world/circuit.js', './games/bio-world/net.js', './games/bio-world/online.js', './games/bio-world/avatar.js', './games/bio-world/inv.js', './games/bio-world/items.js', './games/bio-world/main.js', './games/bio-world/mobs.js', './games/bio-world/structures.js', './games/bio-world/world.js', './games/cell-raid/engine.js', './games/cell-raid/relief.js', './games/cell-raid/atlas.js', './games/cell-raid/art/atlas.js', './games/cell-raid/art/common.webp', './games/cell-raid/art/z1.webp', './games/cell-raid/data.js', './games/cell-raid/world.js', './games/cell-raid/art.js', './games/cell-raid/art2.js', './games/cell-raid/anim.js', './games/cell-raid/fx.js', './games/cell-raid/props.js', './games/cell-raid/chars.js', './games/cell-raid/game.js', './games/cell-raid/ui.js', './vendor/matter.min.js',
  './assets/bio-beat.jpg', './assets/bio-kart.jpg',
  './assets/biotro.jpg',
  './assets/bio-fighters.jpg', './assets/cell-ten.jpg', './assets/biogenesis.jpg', './assets/cell-brawl.jpg', './assets/only-up.jpg', './assets/lab-forge.jpg', './assets/potato-climb.jpg', './assets/bio-hop.jpg', './assets/virus-climb.jpg', './assets/bio-world.jpg', './assets/immune-line.jpg', './assets/bio-synth.jpg', './assets/bio-stack.jpg', './assets/love-lab.jpg', './assets/cell-factory.jpg', './assets/bio-orbit.jpg', './assets/bio-egg.jpg', './assets/bio-bowling.jpg', './assets/bio-omok.jpg', './assets/bio-barrage.jpg', './assets/bio-strike.jpg', './assets/cell-frontier.jpg', './assets/bio-tower.jpg', './assets/bio-pyramid.jpg', './assets/cell-raid.jpg', './assets/bio-aram.jpg', './icons/icon-online-192.png', './icons/icon-online-512.png', './icons/icon-lan-192.png', './icons/icon-wifi-192.png',
  './icons/icon-v2-192.png', './icons/icon-v2-512.png', './icons/icon-v2-maskable-512.png',
  './icons/apple-touch-icon-v2.png', './icons/favicon-v2-32.png',
  './vendor/three.min.js', './vendor/peerjs.min.js',
  './assets/hanseo-sim.jpg', './maps/hanseo/index.html', './maps/hanseo/app.js', './maps/hanseo/bake.js', './maps/hanseo/buildings.js', './maps/hanseo/campus.js', './maps/hanseo/detail.js', './maps/hanseo/inside.js', './maps/hanseo/kit.js', './maps/hanseo/plants.js', './maps/hanseo/site.js', './maps/hanseo/tex.js', './maps/hanseo/yard.js', './maps/hanseo/inside.webp', './maps/hanseo/signs.webp',
  './vendor/three-r187/addons/math/SimplexNoise.js', './vendor/three-r187/addons/postprocessing/GTAOPass.js', './vendor/three-r187/addons/postprocessing/MaskPass.js', './vendor/three-r187/addons/postprocessing/OutputPass.js', './vendor/three-r187/addons/postprocessing/Pass.js', './vendor/three-r187/addons/postprocessing/ShaderPass.js', './vendor/three-r187/addons/postprocessing/UnrealBloomPass.js', './vendor/three-r187/addons/shaders/CopyShader.js', './vendor/three-r187/addons/shaders/GTAOShader.js', './vendor/three-r187/addons/shaders/LuminosityHighPassShader.js', './vendor/three-r187/addons/shaders/OutputShader.js', './vendor/three-r187/addons/shaders/PoissonDenoiseShader.js',
];

self.addEventListener('install', e => {
  // 목록에 같은 주소가 두 번 있으면 addAll 전체가 실패해 설치가 매번 깨지므로 중복을 없애고,
  // 파일 하나가 실패해도 나머지는 저장되도록 하나씩 담음 (실패한 것은 처음 열 때 다시 저장됨)
  const list = [...new Set(CORE)];
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(list.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE && k !== 'bio-tour-cfg').map(k => caches.delete(k))))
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

  // 부분 요청(음원 재생 등 Range)은 저장본으로 답하면 재생이 끊길 수 있어 그대로 네트워크로
  if (req.headers.has('range')) return;
  // 그림·음원·데이터는 저장본이 있으면 그대로 씀 (VERSION이 바뀌면 저장소가 새로 만들어져 다시 받음)
  //  → 들어올 때마다 큰 파일을 뒤에서 다시 받던 일을 없애 교실 와이파이 부담·끊김을 줄임
  if (/\.(png|jpe?g|webp|gif|svg|mp3|ogg|wav|m4a|glb|gltf|bin|json|woff2?)$/i.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req, {ignoreSearch: true});
      if (hit) return hit;
      try { const res = await fetch(req); if (res && res.ok && res.status === 200) c.put(req, res.clone()).catch(() => {}); return res; }
      catch (_) { return Response.error(); }
    }));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req).then(res => { if (res.ok && res.status === 200) c.put(req, res.clone()).catch(() => {}); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
    return Response.error();
  }));
});

// ---------- 토너먼트 알림 (설치된 앱 · 브라우저가 주기적 백그라운드 동기화를 허락할 때)
function tourSlot(t) { const d = new Date(t); d.setHours(Math.floor(d.getHours() / 4) * 4, 0, 0, 0); return d.getTime(); }
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'bio-tour') return;
  e.waitUntil(caches.open('bio-tour-cfg').then(async c => {
    const r = await c.match('cfg'); if (!r) return;
    const cfg = await r.json().catch(() => null);
    if (!cfg || !cfg.on) return;
    const cur = tourSlot(Date.now());
    if (cfg.last && cfg.last >= cur) return;            // 이번 회차는 이미 알림
    cfg.last = cur;
    await c.put('cfg', new Response(JSON.stringify(cfg), {headers: {'Content-Type': 'application/json'}}));
    const d = new Date(cur), hh = String(d.getHours()).padStart(2, '0');
    if (Date.now() - cur > 3 * 3600e3) return;          // 너무 늦게 깨어났으면 조용히 넘어감
    await self.registration.showNotification('🏆 토너먼트가 열렸어요', {
      body: hh + ':00 회차 · 먼저 참여하면 15분 뒤 시작해요', tag: 'bio-tour-' + cur,
      icon: './icons/icon-v2-192.png', badge: './icons/icon-v2-192.png', data: {url: './?tour=1'}});
  }).catch(() => {}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './?tour=1', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    for (const w of list) if (w.url.startsWith(self.registration.scope) && 'focus' in w) { if ('navigate' in w && w.url !== url) w.navigate(url).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
