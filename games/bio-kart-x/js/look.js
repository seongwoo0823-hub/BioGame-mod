// 보기 좋게: 반사용 환경 · 하늘 · 구름 · 먼 언덕 · 바닥/도로/벽 무늬 (모두 코드로 그림)
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const tex = (w, h, draw, opt = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opt.aniso || 8;
  t.wrapS = opt.clampX ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = opt.clampY ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  return t;
};
const css = (c, k = 0) => { const o = new THREE.Color(c); if (k > 0) o.lerp(new THREE.Color('#fff'), k); else if (k < 0) o.lerp(new THREE.Color('#000'), -k); return '#' + o.getHexString(); };

// ---------- 반사용 환경: 하늘색 방 + 밝은 조명판 → 차체가 반짝임
const envCache = new Map();
export function envFor(renderer, sky, ground, key) {
  if (envCache.has(key)) return envCache.get(key);
  const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(sky[0]) }, b: { value: new THREE.Color(sky[1]) }, g: { value: new THREE.Color(ground) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 a,b,g; varying vec3 p; void main(){ vec3 c = mix(b, a, smoothstep(0.,.7,p.y)); c = mix(g*.75, c, smoothstep(-.06,.05,p.y)); gl_FragColor = vec4(c*1.05,1.); }' })));
  const panel = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 0.96), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  panel(6, 9, 4, 7, 4, 7); panel(-8, 6, -3, 3, 6, 3.5); panel(0, 11, -6, 9, 2, 4);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, 0.02).texture; pm.dispose();
  sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  envCache.set(key, t); return t;
}

// ---------- 도로: 두 칸 연석 · 흰 줄 · 점선 · 고운 알갱이 (세로 18m 한 장)
export function roadTex(th) {
  return tex(512, 1024, (g, w, h) => {
    g.fillStyle = th.road; g.fillRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, 'rgba(0,0,0,.16)'); lg.addColorStop(0.2, 'rgba(255,255,255,.05)'); lg.addColorStop(0.5, 'rgba(255,255,255,.11)'); lg.addColorStop(0.8, 'rgba(255,255,255,.05)'); lg.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = lg; g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 5200; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.05})`; const s = 1 + r() * 2.6; g.fillRect(r() * w, r() * h, s, s); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.03})`; g.fillRect(r() < 0.5 ? 120 + r() * 60 : 330 + r() * 60, r() * h, 5 + r() * 9, 90 + r() * 260); }
    const K = 34;
    for (let k = 0; k < 8; k++) for (const x of [0, w - K]) {
      g.fillStyle = th.curb[k % 2]; g.fillRect(x, k * h / 8, K, h / 8);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + (x ? 4 : K - 9), k * h / 8, 5, h / 8); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + (x ? K - 6 : 0), k * h / 8, 6, h / 8);
    }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(K, 0, 4, h); g.fillRect(w - K - 4, 0, 4, h);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(K + 8, 0, 8, h); g.fillRect(w - K - 16, 0, 8, h);
    g.fillStyle = 'rgba(255,255,255,.72)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.roundRect(w / 2 - 6, k * h / 4 + 40, 12, 130, 6); g.fill(); }
  }, { clampX: true, aniso: 16 });
}
// ---------- 벽: 통통한 안전벽 (두 색 번갈아 + 흰 화살 무늬)
export function wallTex(th) {
  return tex(512, 128, (g, w, h) => {
    for (let k = 0; k < 2; k++) {
      const x = k * w / 2, c = k ? css(th.wall, 0.45) : css(th.glow, -0.02); g.fillStyle = c; g.fillRect(x, 0, w / 2, h);
      g.fillStyle = k ? css(th.glow, 0.05) : 'rgba(255,255,255,.95)';
      for (const q of [0.34, 0.6]) { const a = x + q * w / 2; g.beginPath(); g.moveTo(a - 22, 30); g.lineTo(a + 2, 30); g.lineTo(a + 24, 64); g.lineTo(a + 2, 98); g.lineTo(a - 22, 98); g.lineTo(a, 64); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, 0, 3, h);
    }
    const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(255,255,255,.45)'); v.addColorStop(0.18, 'rgba(255,255,255,.08)'); v.addColorStop(0.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.30)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }, { clampY: true });
}
// ---------- 땅: 붓으로 칠한 듯한 얼룩과 풀잎 (꼭짓점 색에 곱함)
export function groundTex(th) {
  return tex(512, 512, (g, w) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, w, w); const r = rng(11);
    const wrap = (x, y, s, f) => { for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) if (x + dx > -s && x + dx < w + s && y + dy > -s && y + dy < w + s) f(x + dx, y + dy); };
    for (let i = 0; i < 46; i++) { const s = 24 + r() * 60, x = r() * w, y = r() * w, v = r() > 0.5; wrap(x, y, s, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, s); q.addColorStop(0, v ? 'rgba(255,255,255,.55)' : 'rgba(150,150,160,.30)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(a - s, b - s, s * 2, s * 2); }); }
    g.lineCap = 'round';
    for (let i = 0; i < 620; i++) { const x = r() * w, y = r() * w, k = r() > 0.45; g.strokeStyle = k ? 'rgba(255,255,255,.55)' : 'rgba(110,120,120,.28)'; g.lineWidth = 2 + r() * 2; wrap(x, y, 14, (a, b) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 1, b - 6, a + 4 - r() * 8, b - 9 - r() * 5); g.stroke(); }); }
  });
}

export function skyMat(th) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(th.sky[0]) }, bot: { value: new THREE.Color(th.sky[1]) }, night: { value: th.night ? 1 : 0 }, sun: { value: new THREE.Vector3(80, 95, 60).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, bot, sun; uniform float night; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ vec3 d = normalize(vP); float t = smoothstep(-0.02, 0.62, d.y); vec3 c = mix(bot, top, pow(t, 0.75));
        float s = max(0.0, dot(d, sun)); c += (1.0 - night) * (vec3(1.0,0.95,0.8) * (smoothstep(0.9985, 0.9992, s) + pow(s, 90.0) * 0.45 + pow(s, 8.0) * 0.12));
        if (night > 0.5) { vec3 q = floor(d * 260.0); float st = step(0.9975, h(q)) * smoothstep(0.0, 0.3, d.y); c += vec3(st); }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
// ---------- 뭉게구름 그림 3장
let cloudT = null;
export function cloudTextures() {
  if (cloudT) return cloudT;
  return cloudT = [3, 17, 29].map(seed => { const t = tex(512, 256, (g, w, h) => {
    const r = rng(seed), P = []; for (let i = 0; i < 11; i++) { const u = (i + 0.5) / 11; P.push([60 + u * 392, 178 - Math.sin(u * Math.PI) * (48 + r() * 44), 30 + Math.sin(u * Math.PI) * 40 + r() * 10]); }
    const blob = (dy, k, col) => { g.fillStyle = col; g.beginPath(); for (const [x, y, s] of P) { g.moveTo(x + s * k, y + dy); g.arc(x, y + dy, s * k, 0, 7); } g.fill(); };
    blob(8, 1, '#b9d9f5'); blob(0, 0.98, '#e3f2ff'); blob(-7, 0.88, '#ffffff');
    g.globalCompositeOperation = 'destination-out'; const q = g.createLinearGradient(0, 186, 0, 222); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = q; g.fillRect(0, 186, w, h - 186);
  }, { clampX: true, clampY: true }); t.userData = { keep: true }; return t; });
}
export function addClouds(group, cx, cz, rad, y, low) {
  const T = cloudTextures(), r = rng(41), n = low ? 14 : 26;
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: T[i % 3], transparent: true, depthWrite: false, fog: false, name: 'keepmap' }), s = new THREE.Sprite(m), a = (i + r() * 0.7) / n * 6.283, d = rad + 420 + r() * 420, z = 150 + r() * 190;
    s.scale.set(z, z * 0.5, 1); s.position.set(cx + Math.cos(a) * d, y + 45 + r() * 210, cz + Math.sin(a) * d); s.renderOrder = -0.5; group.add(s);
  }
}
// ---------- 먼 언덕 두 겹
export function addHills(group, th, cx, cz, rad, y) {
  const r = rng(23);
  for (const [k, d, h, mix] of [[0, 90, 34, 0.25], [1, 210, 74, 0.55]]) {
    const n = 26, g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(k ? th.ground2 : th.ground).lerp(new THREE.Color(th.fog), mix), roughness: 1, fog: false, envMapIntensity: 0.6 });
    const im = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = (i + r() * 0.8) / n * 6.283, q = rad + d + r() * 60, w = 60 + r() * 70 + k * 50; o.position.set(cx + Math.cos(a) * q, y - 4, cz + Math.sin(a) * q); o.scale.set(w, h * (0.6 + r() * 0.7), w); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.computeBoundingSphere(); group.add(im);
  }
}
// ---------- 해 (그림자는 따라다니는 카메라 앞쪽만)
export function makeSun(th, quality) {
  const sun = new THREE.DirectionalLight(th.night ? '#c9d4ff' : '#fff1d6', (th.night ? 1.5 : 2.9) * th.light); sun.position.set(80, 95, 60);
  if (quality !== 'low') { sun.castShadow = true; const R = quality === 'mid' ? 34 : 46; sun.shadow.mapSize.setScalar(quality === 'mid' ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 20, far: 260 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.userData.texel = 2 * R / sun.shadow.mapSize.x; }
  return sun;
}
const _d = new THREE.Vector3(80, 95, 60).normalize(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3();
export function followSun(sun, x, y, z) {
  if (!sun || !sun.castShadow) return;
  const k = sun.userData.texel; _r.set(0, 1, 0).cross(_d).normalize(); _u.copy(_d).cross(_r); _p.set(x, y, z);
  const a = Math.round(_p.dot(_r) / k) * k, b = Math.round(_p.dot(_u) / k) * k, c = _p.dot(_d); _p.set(0, 0, 0).addScaledVector(_r, a).addScaledVector(_u, b).addScaledVector(_d, c);   // 그림자 떨림 방지
  sun.target.position.copy(_p); sun.position.copy(_p).addScaledVector(_d, 130); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}
