// 한서고 3D 캠퍼스 보기: 둘러보기 · 걷기 · 드론, 낮/노을/밤, 장소 이동
import * as THREE from 'three';
import { buildCampus } from './campus.js'; import { RIM, FIELD, TOP } from './site.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), touch = matchMedia('(pointer:coarse)').matches || Q.has('touch'), V = THREE.Vector3;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const hi = (Q.get('q') || store.get('hanseo-q') || (touch ? 'low' : 'hi')) === 'hi';
const bar = v => { $('#bar i').style.width = v * 100 + '%'; }, fail = m => { $('#load p').textContent = m; $('#bar').style.display = 'none'; };

const TIMES = {
  day: { sun: [-.52, .78, .56], sc: 0xfff1dc, si: 3.9, env: .86, top: [.13, .34, .74], mid: [.45, .64, .88], hor: [.86, .89, .93], gnd: [.36, .35, .32], cloud: .56, cc: [1, 1, 1], cs: [.7, .75, .83], fog: 0xcfdce8, fd: .00125, ex: .82, night: 0, star: 0, bloom: .1 },
  dusk: { sun: [-.86, .3, .36], sc: 0xffa45e, si: 4.4, env: .6, top: [.16, .22, .48], mid: [.62, .44, .55], hor: [1.25, .66, .36], gnd: [.3, .25, .23], cloud: .62, cc: [1.25, .74, .56], cs: [.42, .34, .48], fog: 0xdca58a, fd: .0017, ex: .84, night: .55, star: .1, bloom: .22 },
  night: { sun: [.42, .72, .5], sc: 0x9fb8ff, si: .85, env: .5, top: [.012, .02, .055], mid: [.03, .05, .11], hor: [.12, .13, .2], gnd: [.04, .045, .06], cloud: .4, cc: [.11, .13, .2], cs: [.03, .04, .07], fog: 0x1a2136, fd: .0021, ex: 1.05, night: 1, star: 1, bloom: .42 }
};
// 장소: [이름, 카메라, 바라보는 곳, 걸을 때 서는 곳(x, z)]
const PLACES = [
  ['정문', [92.5, 2.3, -15.6], [87.6, 4.4, 2], [88, -11]], ['지산관', [83, 1.8, -5.6], [90, 6.4, 6], [86, -3]], ['체육관', [60.5, 8, 26], [88, 7, 34], [67, 24]], ['농구장', [52, 9, 63], [67, 0, 42], [65, 55]],
  ['운동장', [12, 1.9, 62], [4, 9, 0], [12, 60]], ['스탠드', [28, 1.7, 26], [2, 6, 6], [28, 24]], ['화단과 단풍', [36, 2, 24], [20, 5, 9], [33, 20]], ['본관 현관', [-5.6, 6.4, 13], [-5.8, 7.6, -2], [-7.6, 7.8]], ['동쪽 마당', [62, 6.2, -9.4], [44, 3.6, 34], [61, -8]], ['꽃밭과 계단', [74.4, 1.7, 13], [69, 3, -6], [73.6, 11]], ['텃밭', [118, 1.8, 30], [102, 5.4, 22], [113.7, 29]], ['데크 쉼터', [122.6, 3.2, 14.2], [129, 1.6, 30], [122.8, 17]], ['별관', [-16, 6, 40], [-41, 8, 22], [-24, 36]],
  ['후문', [-55.4, 1.3, 55.6], [-47.6, 2.6, 44], [-52, 53]], ['서쪽 건물', [-78, 2, 53], [-65, 8.6, 30], [-76, 47]], ['해바라기 벽화', [-20, 7.3, -33], [-38, 5.6, -25], [-26, -31.4]], ['하늘에서', [30, 118, 128], [4, 0, 14], null]
];
const PHOTO = [[[58, 31, 92], [2, 4, 16], 50], [[94.4, 1.8, -12.6], [87, 4.4, 4], 62], [[104, 2.4, -1.6], [84, 5, -7], 66], [[14, 92, 128], [6, 0, 14], 44], [[-108, 88, -36], [6, -6, 24], 44], [[128, 92, -78], [4, -8, 18], 44]];

let R, scene, cam, camp, sun, sky, skyScene, pm, env, post, T = 'day', mode = 'orbit', fly = null, scale = 1;
const O = { t: new V(8, 2, 22), yaw: .42, pitch: .62, d: 150, idle: true }, W = { p: new V(0, 0, 40), yaw: 0, pitch: 0, y: 0, bob: 0 }, key = {}, joy = { x: 0, y: 0, up: 0 };

function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { top: { value: new V() }, mid: { value: new V() }, hor: { value: new V() }, gnd: { value: new V() }, cc: { value: new V() }, cs: { value: new V() }, sd: { value: new V() }, sc: { value: new THREE.Color() }, cl: { value: 0 }, st: { value: 0 }, tm: { value: 0 }, disc: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,gnd,cc,cs,sd; uniform vec3 sc; uniform float cl,st,tm,disc;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;mat2 r=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){s+=a*n(p);p=r*p+7.3;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,mid,smoothstep(0.,.24,y));c=mix(c,top,smoothstep(.14,.85,y));float s=max(0.,dot(v,sd));c+=sc*(pow(s,6.)*.1+pow(s,60.)*.22+disc*smoothstep(.9994,.9998,s)*(st>.5?3.:16.));
        if(st>.01&&y>0.){vec2 q=v.xz/(y+.35)*70.;vec2 i=floor(q);float r=h(i);float k=smoothstep(.16,0.,length(fract(q)-.5-.3*(vec2(h(i+3.1),h(i+7.7))-.5)));c+=vec3(.9,.95,1.)*k*step(.965,r)*st*(.4+h(i+1.7))*smoothstep(0.,.25,y);}
        if(y>.01){vec2 q=v.xz/(y+.12)*1.25+vec2(tm*.004,tm*.002);float f=fb(q+vec2(3.7,1.2)+.35*fb(q*2.));float g=fb(q+vec2(3.7,1.2)+sd.xz*.16+.35*fb(q*2.));float e=1.-cl;float a=smoothstep(e,e+.2,f)*smoothstep(.015,.2,y);vec3 k=mix(cc,cs,clamp((f-e)*2.2+(g-f)*3.4,0.,1.));k+=sc*pow(s,8.)*.25*(1.-a*.6);c=mix(c,k,a*.92);}
        c=mix(c,gnd,smoothstep(0.,-.05,y));gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
function setTime(k) {
  T = k; const t = TIMES[k], u = sky.material.uniforms, d = new V(...t.sun).normalize(); for (const q of ['top', 'mid', 'hor', 'gnd', 'cc', 'cs']) u[q].value.set(...t[q]); u.sd.value.copy(d); u.sc.value.set(t.sc); u.cl.value = t.cloud; u.st.value = t.star;
  sun.color.set(t.sc); sun.intensity = t.si; sun.target.position.set(14, 0, 26); sun.position.copy(sun.target.position).addScaledVector(d, 330); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); scene.fog.color.set(t.fog); scene.fog.density = t.fd; R.toneMappingExposure = t.ex; camp.night(t.night); lamps.visible = t.night > .3; glow.visible = t.night > .3; pools.visible = t.night > .8;
  u.disc.value = 0; skyScene.add(sky); const e = pm.fromScene(skyScene, .02, .1, 10); scene.environment = e.texture; scene.environmentIntensity = t.env * (k === 'night' ? 1.6 : 1); if (env) env.dispose(); env = e; u.disc.value = 1; scene.add(sky); R.shadowMap.needsUpdate = true; if (post) post.set(t);
  document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === k)); document.body.dataset.time = k;
}
// 밤에 켜지는 등: 진짜 빛 몇 개 + 바닥에 번지는 빛
const lamps = new THREE.Group(), glow = new THREE.Group(), pools = new THREE.Group();
function makeLamps() {
  for (const [x, y, z, i, d] of [[-5.8, 8, 4, 60, 26], [91.6, 4.4, 1.4, 50, 24], [58, 9, 20, 160, 46], [-24, 8, 34, 120, 44]]) { const l = new THREE.PointLight(0xffd6a0, i, d, 1.8); l.position.set(x, y, z); lamps.add(l); }
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,220,170,1)'); q.addColorStop(.25, 'rgba(255,196,120,.42)'); q.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const L = camp.lights, sp = new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 }); for (const [x, y, z] of L) { const s = new THREE.Sprite(sp); s.position.set(x, y, z); s.scale.setScalar(2.6); glow.add(s); }
  const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), im = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), L.length), m = new THREE.Matrix4(); L.forEach(([x, y, z], i) => { m.compose(new V(x, camp.floor(x, z) + .12, z), new THREE.Quaternion(), new V(17, 1, 17)); im.setMatrixAt(i, m); }); im.frustumCulled = false; pools.add(im); scene.add(lamps, glow, pools);
}
async function makePost() {
  const P = './../../vendor/three-r187/addons/postprocessing/', [{ GTAOPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all(['GTAOPass', 'UnrealBloomPass', 'OutputPass'].map(n => import(P + n + '.js')));
  const o = { type: THREE.HalfFloatType }, A = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), B = new THREE.WebGLRenderTarget(4, 4, o), ao = new GTAOPass(scene, cam, 4, 4, {}, { radius: 1.5, distanceExponent: 1.6, thickness: 2.2, scale: 1.25, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }, { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1.4, rings: 2, samples: 10 }), bl = new UnrealBloomPass(new THREE.Vector2(4, 4), .1, .5, 1), out = new OutputPass(); ao.setGBuffer(A.depthTexture, undefined); out.renderToScreen = true;
  return { set(t) { bl.strength = t.bloom; bl.threshold = t.night > .8 ? .8 : 1.1; ao.blendIntensity = t.night > .8 ? .8 : .95; }, size(w, h) { A.setSize(w, h); B.setSize(w, h); ao.setSize(w, h); bl.setSize(w, h); out.setSize(w, h); }, render() { R.setRenderTarget(A); R.render(scene, cam); ao.render(R, B, A); bl.render(R, null, B, 0, false); out.render(R, null, B, 0, false); R.setRenderTarget(null); } };
}
let ratio = 1; function size() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = cam.userData.f || (w < h ? 68 : 55); cam.updateProjectionMatrix(); ratio = Math.min(devicePixelRatio || 1, hi ? 1.5 : 1.25) * scale; R.setPixelRatio(ratio); R.setSize(w, h); post && post.size(Math.round(w * ratio), Math.round(h * ratio)); }

// ── 조작 ──
const look = (dx, dy) => { fly = null; if (mode === 'orbit') { O.idle = false; O.yaw -= dx * .0052; O.pitch = Math.min(1.5, Math.max(.06, O.pitch + dy * .0045)); } else { W.yaw -= dx * .0042; W.pitch = Math.min(1.45, Math.max(-1.45, W.pitch - dy * .0038)); } };
const pan = (dx, dy) => { fly = null; O.idle = false; const s = O.d * .0013, c = Math.cos(O.yaw), n = Math.sin(O.yaw); O.t.x = Math.min(140, Math.max(-110, O.t.x - (dx * c + dy * n) * s)); O.t.z = Math.min(115, Math.max(-75, O.t.z + (dx * n - dy * c) * s)); };
const zoom = f => { if (mode === 'orbit') { fly = null; O.idle = false; O.d = Math.min(260, Math.max(7, O.d * f)); } else { cam.userData.f = Math.min(75, Math.max(22, cam.fov * f)); size(); } };
function controls(el) {
  const P = new Map(); let pd = 0; el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button || e.shiftKey ? 1 : 0 }); pd = 0; closeAll(); });
  el.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (P.size === 1) p.b && mode === 'orbit' ? pan(dx, dy) : look(dx, dy); else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pd) zoom(pd / d); pd = d; if (mode === 'orbit') pan(dx / 2, dy / 2); } });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { P.delete(e.pointerId); pd = 0; });
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0016)); }, { passive: false });
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; key[e.code] = 1; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Digit1') setMode('orbit'); if (e.code === 'Digit2') setMode('walk'); if (e.code === 'Digit3') setMode('drone'); if (e.code === 'KeyT') setTime({ day: 'dusk', dusk: 'night', night: 'day' }[T]); if (e.code === 'KeyH') document.body.classList.toggle('bare'); if (e.code === 'Escape') { closeAll(); document.body.classList.remove('bare'); } }); addEventListener('keyup', e => { key[e.code] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
  const J = $('#joy'), K = $('#joy i'); let id = null; const mv = e => { const r = J.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * 2 - 1, b = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(a, b)); joy.x = a / l; joy.y = b / l; K.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; }; J.addEventListener('pointerdown', e => { id = e.pointerId; J.setPointerCapture(id); mv(e); }); J.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); for (const n of ['pointerup', 'pointercancel']) J.addEventListener(n, () => { id = null; joy.x = joy.y = 0; K.style.transform = ''; });
  for (const [s, v] of [['#up', 1], ['#dn', -1]]) { const b = $(s); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); joy.up = v; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { joy.up = 0; }); }
}
const dirOf = (yaw, pitch) => new V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
const fromLook = (p, t) => { const d = t.clone().sub(p).normalize(); W.yaw = Math.atan2(-d.x, -d.z); W.pitch = Math.asin(d.y); }, fromOrbit = (p, t) => { O.t.copy(t); const d = p.clone().sub(t); O.d = d.length(); O.yaw = Math.atan2(d.x, d.z); O.pitch = Math.asin(d.y / O.d); };
function orbitPos() { const p = new V(Math.sin(O.yaw) * Math.cos(O.pitch), Math.sin(O.pitch), Math.cos(O.yaw) * Math.cos(O.pitch)).multiplyScalar(O.d).add(O.t); p.y = Math.max(p.y, camp.floor(p.x, p.z) + 1.4); return p; }
function setMode(m, keep) {
  if (m === mode && !keep) return; const old = mode; mode = m; O.idle = false; if (cam.userData.f && !keep) { cam.userData.f = 0; size(); }
  if (!keep) { fly = null; if (m === 'walk') { if (old === 'orbit') { W.p.set(O.t.x, 0, O.t.z); W.yaw = O.yaw; } else W.p.copy(cam.position); W.pitch = 0; land(); } else if (m === 'drone') { W.p.copy(cam.position); const d = cam.getWorldDirection(new V()); W.yaw = Math.atan2(-d.x, -d.z); W.pitch = Math.asin(d.y); if (old === 'walk') W.p.y += 6; } else { const d = cam.getWorldDirection(new V()), p = cam.position.clone(); if (d.y > -.12) d.y = -.12; d.normalize(); fromOrbit(p.clone().add(new V(0, old === 'walk' ? 14 : 0, 0)), p.clone().addScaledVector(d, 42)); O.t.y = Math.max(O.t.y, 1); } }
  document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === m)); document.body.dataset.mode = m; hint();
}
const land = () => { camp.push(W.p, .4, camp.floor(W.p.x, W.p.z)); W.p.y = W.y = camp.floor(W.p.x, W.p.z); };
let ht; function hint() { const h = $('#hint'), pc = { orbit: '끌기: 돌리기 · 오른쪽 끌기: 옮기기 · 휠: 확대', walk: 'WASD: 걷기 · Shift: 뛰기 · 끌기: 둘러보기 · 휠: 확대', drone: 'WASD: 날기 · E/Q: 위/아래 · Shift: 빠르게 · 끌기: 방향' }, mb = { orbit: '한 손가락: 돌리기 · 두 손가락: 확대·옮기기', walk: '왼쪽 스틱: 걷기 · 화면 끌기: 둘러보기', drone: '왼쪽 스틱: 날기 · 화면 끌기: 방향' }; h.textContent = (touch ? mb : pc)[mode]; h.classList.add('on'); clearTimeout(ht); ht = setTimeout(() => h.classList.remove('on'), 5200); }
function go(i) {
  const [name, p, t, w] = PLACES[i], P = new V(...p), G = new V(...t); if (!w && mode === 'walk') setMode('orbit', true); O.idle = false; cam.userData.f = 0; size(); if (mode === 'walk') { W.p.set(w[0], 0, w[1]); land(); const e = W.p.clone(); e.y += 1.62; const f = cam.position.clone(), q0 = cam.quaternion.clone(); fromLook(e, G); W.pitch = Math.max(-.2, Math.min(.35, W.pitch)); fly = { f, q0, t: 0 }; } else { const f = cam.position.clone(), q0 = cam.quaternion.clone(); if (mode === 'orbit') fromOrbit(P, G); else { W.p.copy(P); fromLook(P, G); } fly = { f, q0, t: 0 }; } toast(name); closeAll();
}
let tt; const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1700); }, closeAll = () => document.querySelectorAll('.sheet.on').forEach(e => { e.classList.remove('on'); });

const D = new V(); let vel = new V();
function move(dt) {
  let x = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + joy.x, y = (key.KeyS || key.ArrowDown ? 1 : 0) - (key.KeyW || key.ArrowUp ? 1 : 0) + joy.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const run = key.ShiftLeft || key.ShiftRight || Math.hypot(joy.x, joy.y) > .96;
  if (mode === 'orbit') { if (l > .05) pan(-x * dt * 460, -y * dt * 460); return; } if (l > .05) fly = null; const s = Math.sin(W.yaw), c = Math.cos(W.yaw);
  if (mode === 'walk') {
    const sp = run ? 7.6 : 3.6; D.set((x * c + y * s) * sp, 0, (-x * s + y * c) * sp); vel.lerp(D, 1 - Math.exp(-dt * 11)); const n = Math.max(1, Math.ceil(vel.length() * dt / .12)); for (let i = 0; i < n; i++) { const st = dt / n, ok = (a, b) => { const L = Math.hypot(a, b); if (L < 1e-6) return true; const f = camp.floor(W.p.x + a / L * .5, W.p.z + b / L * .5) - W.y; return f < .82; }; const a = vel.x * st, b = vel.z * st; if (ok(a, b)) { W.p.x += a; W.p.z += b; } else if (ok(a, 0)) W.p.x += a; else if (ok(0, b)) W.p.z += b; camp.push(W.p, .34, W.y); }
    const f = camp.floor(W.p.x, W.p.z); W.y += (f - W.y) * (1 - Math.exp(-dt * (f > W.y ? 14 : 10))); W.p.y = W.y; W.bob += vel.length() * dt * 1.9; return;
  }
  const sp = run ? 42 : 15, d = dirOf(W.yaw, W.pitch), up = (key.KeyE || key.Space ? 1 : 0) - (key.KeyQ ? 1 : 0) + joy.up; D.set(x * c, 0, -x * s).addScaledVector(d, -y); D.y += up; if (Math.abs(up)) fly = null; vel.lerp(D.multiplyScalar(sp), 1 - Math.exp(-dt * 4)); W.p.addScaledVector(vel, dt); W.p.x = Math.min(170, Math.max(-140, W.p.x)); W.p.z = Math.min(150, Math.max(-105, W.p.z)); W.p.y = Math.min(170, Math.max(camp.floor(W.p.x, W.p.z) + 1.2, W.p.y));
}
const qa = new THREE.Quaternion(), pa = new V(), mx = new THREE.Matrix4(), UP = new V(0, 1, 0);
function place(dt) {
  if (O.idle && mode === 'orbit') O.yaw += dt * .035; if (mode === 'orbit') { pa.copy(orbitPos()); mx.lookAt(pa, O.t, UP); } else { pa.copy(W.p); if (mode === 'walk') pa.y += 1.62 + Math.sin(W.bob * 2) * .025 * Math.min(1, vel.length() / 3); mx.lookAt(pa, D.copy(pa).add(dirOf(W.yaw, W.pitch)), UP); } qa.setFromRotationMatrix(mx);
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.7); const k = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2, far = Math.min(26, fly.f.distanceTo(pa) * .2); cam.position.lerpVectors(fly.f, pa, k); cam.position.y += Math.sin(k * Math.PI) * far; cam.quaternion.slerpQuaternions(fly.q0, qa, k); if (fly.t >= 1) fly = null; } else { cam.position.copy(pa); cam.quaternion.copy(qa); }
}
// ── 작은 지도: 위에서 찍은 실제 모습 ──
const MAP = { x: 24, z: 24, w: 190 }; function snapMap() {
  const s = 380, c = new THREE.OrthographicCamera(-MAP.w / 2, MAP.w / 2, MAP.w / 2, -MAP.w / 2, 1, 400), rt = new THREE.WebGLRenderTarget(s, s, { samples: 4, colorSpace: THREE.SRGBColorSpace }); c.position.set(MAP.x, 200, MAP.z); c.up.set(0, 0, -1); c.lookAt(MAP.x, 0, MAP.z); const f = scene.fog; scene.fog = null; sky.visible = false; const e = R.toneMapping; R.setRenderTarget(rt); R.render(scene, c); const b = new Uint8Array(s * s * 4); R.readRenderTargetPixels(rt, 0, 0, s, s, b); R.setRenderTarget(null); R.toneMapping = e; scene.fog = f; sky.visible = true; rt.dispose();
  const k = $('#map canvas.bg'); k.width = k.height = s; const g = k.getContext('2d'), im = g.createImageData(s, s), sr = v => { v = v / 255 * .8; return 255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); }; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4, j = ((s - 1 - y) * s + x) * 4; for (let q = 0; q < 3; q++) im.data[i + q] = sr(b[j + q]); im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
}
function drawPin() { const m = $('#pin'), x = (cam.position.x - MAP.x) / MAP.w + .5, z = (cam.position.z - MAP.z) / MAP.w + .5, d = cam.getWorldDirection(D); m.style.left = Math.min(96, Math.max(4, x * 100)) + '%'; m.style.top = Math.min(96, Math.max(4, z * 100)) + '%'; m.style.transform = `rotate(${Math.atan2(d.x, -d.z)}rad)`; }
function ui() {
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m)); document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTime(b.dataset.t)); const L = $('#places .list'); PLACES.forEach((p, i) => { const b = document.createElement('button'); b.textContent = p[0]; b.onclick = () => go(i); L.append(b); });
  $('#bplace').onclick = () => { const s = $('#places'), o = !s.classList.contains('on'); closeAll(); s.classList.toggle('on', o); }; $('#bset').onclick = () => { const s = $('#set'), o = !s.classList.contains('on'); closeAll(); s.classList.toggle('on', o); };
  document.querySelectorAll('[data-q]').forEach(b => { b.classList.toggle('on', (b.dataset.q === 'hi') === hi); b.onclick = () => { if ((b.dataset.q === 'hi') === hi) return; store.set('hanseo-q', b.dataset.q); if (!Q.has('q')) return location.reload(); const u = new URL(location.href); u.searchParams.set('q', b.dataset.q); location.replace(u); }; });
  if (self !== top) $('#shot').hidden = true; // 다른 페이지 안에 끼워 넣은 화면에서는 내려받기가 막힘
  $('#hide').onclick = () => { closeAll(); document.body.classList.add('bare'); }; $('#show').onclick = () => document.body.classList.remove('bare'); $('#shot').onclick = () => { closeAll(); frame(0, true); R.domElement.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'hanseo-3d.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); toast('사진을 저장했어요'); }); };
  $('#map').onclick = e => { const r = $('#map').getBoundingClientRect(), x = MAP.x + ((e.clientX - r.left) / r.width - .5) * MAP.w, z = MAP.z + ((e.clientY - r.top) / r.height - .5) * MAP.w; O.idle = false; const f = cam.position.clone(), q0 = cam.quaternion.clone(); if (mode === 'orbit') { O.t.set(x, camp.floor(x, z) + 1, z); O.d = Math.min(O.d, 90); } else if (mode === 'walk') { W.p.set(x, 0, z); land(); } else { W.p.x = x; W.p.z = z; } fly = { f, q0, t: 0 }; };
}
let last = 0, acc = 0, cnt = 0, warm = 0;
function frame(now, once) {
  if (!once) requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); if (!once) { last = now; move(dt); place(dt); } camp.update(now / 1000); sky.material.uniforms.tm.value = now / 1000; if (post) post.render(); else R.render(scene, cam); drawPin();
  // 느리면 해상도를 조금씩 낮춤
  if (!once && !Q.has('fix') && warm++ > 40 && document.visibilityState === 'visible') { acc += dt; cnt++; if (acc > 1.6) { const f = cnt / acc; if (f < 33 && scale > .55) { scale = Math.max(.55, scale * .86); size(); } else if (f > 57 && scale < 1) { scale = Math.min(1, scale * 1.06); size(); } acc = cnt = 0; } }
}
(async () => {
  try { R = new THREE.WebGLRenderer({ antialias: !hi, powerPreference: 'high-performance' }); } catch { return fail('이 기기에서는 3D 화면을 열 수 없어요.'); }
  $('#view').append(R.domElement); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, .001); cam = new THREE.PerspectiveCamera(55, 1, .25, 1600); scene.add(cam);
  bar(.08); camp = await buildCampus({ hi, step: v => bar(v * .86) }); scene.add(camp.group); sky = makeSky(); skyScene = new THREE.Scene(); pm = new THREE.PMREMGenerator(R);
  sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; const s = sun.shadow, m = Math.min(hi ? 4096 : 2048, R.capabilities.maxTextureSize); s.mapSize.set(m, m); Object.assign(s.camera, { left: -152, right: 152, top: 122, bottom: -122, near: 60, far: 640 }); s.bias = -.00035; s.normalBias = .07; s.radius = 1.6; scene.add(sun, sun.target);
  makeLamps(); if (hi) post = await makePost(); size(); addEventListener('resize', size); setTime(TIMES[Q.get('t')] ? Q.get('t') : 'day'); camp.M.onload = () => { }; bar(.94); place(0); await new Promise(r => setTimeout(r)); try { await R.compileAsync(scene, cam); } catch { } snapMap(); ui(); controls(R.domElement); setMode('orbit', true); bar(1); document.body.classList.add('ready'); setTimeout(() => $('#load').remove(), 900); requestAnimationFrame(t => { last = t; frame(t); });
  window.H = { cam, O, W, camp, R, scene, go, setMode, setTime, photo(i) { const [p, t, f] = PHOTO[i]; this.view(p, t, f); }, view(p, t, f) { fly = null; mode = 'drone'; O.idle = false; W.p.set(...p); fromLook(W.p, new V(...t)); cam.userData.f = f || 55; size(); }, sim(x, z, tx, tz, sec, y) { mode = 'walk'; fly = null; W.p.set(x, 0, z); W.y = W.p.y = y ?? camp.floor(x, z); W.yaw = Math.atan2(x - tx, z - tz); vel.set(0, 0, 0); key.KeyW = 1; for (let i = 0; i < sec * 60; i++) move(1 / 60); key.KeyW = 0; vel.set(0, 0, 0); return [W.p.x, W.y, W.p.z].map(v => +v.toFixed(1)); }, get mode() { return mode; }, get vel() { return vel; } };
})().catch(e => { console.error(e); fail('맵을 불러오지 못했어요. 새로 고침해 주세요.'); });
