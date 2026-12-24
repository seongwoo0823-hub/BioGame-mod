/* 비커 감자 탈출기 · 실험실 3D 소품. level.js의 v.t에 맞춰 그림 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const FONT = '"Noto Sans KR",system-ui,sans-serif';
const M = (color, roughness = .6, metalness = 0, o = {}) => new T.MeshStandardMaterial({color, roughness, metalness, ...o});
function woodTex(base, dark, rep) {
  const t = cv(1024, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const y = R() * h, a = 2 + R() * 7; g.strokeStyle = dark; g.globalAlpha = .04 + R() * .13; g.lineWidth = .5 + R() * 2; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 + i) * a); g.stroke(); }
    g.globalAlpha = 1;
  }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); return t;
}
export function glassMat(color, o = {}) {
  const m = new T.MeshPhysicalMaterial({color, transparent: true, opacity: .12, roughness: .04, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, ...o});
  const lo = o.lo ?? .08, hi = o.hi ?? .85;
  m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `float fz=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.4);diffuseColor.a=mix(${lo.toFixed(3)},${hi.toFixed(3)},fz);outgoingLight+=vec3(.6,.7,.74)*fz*.5;\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'gl' + lo + '_' + hi; return m;
}
// 그림이 없는 불투명 소품을 구역(가로세로 5m)별 한 덩어리로 합침: 색·거칠기·금속 정도는 꼭짓점에 저장
function fuse(root, fan) {
  const bins = new Map();
  for (const o of [...root.children]) {
    const m = o.material; if (o === fan || !o.isMesh || o.children.length || m.type !== 'MeshStandardMaterial' || m.map || m.transparent || m.side !== T.FrontSide) continue;
    o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrix); g.computeBoundingSphere();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.clearGroups(); const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { a[i * 3] = m.color.r; a[i * 3 + 1] = m.color.g; a[i * 3 + 2] = m.color.b; b[i * 2] = m.roughness; b[i * 2 + 1] = m.metalness; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.setAttribute('rm', new T.BufferAttribute(b, 2));
    const c = g.boundingSphere.center, key = [Math.floor(c.x / 5), Math.floor(c.y / 5), +o.castShadow, +o.receiveShadow].join(); (bins.get(key) || bins.set(key, []).get(key)).push(g);
    root.remove(o); o.geometry.dispose();
  }
  const mat = new T.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 1});
  mat.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm; varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
  };
  for (const [k, gs] of bins) { const g = mergeGeometries(gs, false), o = new T.Mesh(g, mat), [, , c, r] = k.split(','); o.castShadow = !!+c; o.receiveShadow = !!+r; root.add(o); gs.forEach(x => x.dispose()); }
}
export function buildLevel(scene, S, GOAL, LEVERS = [], FIELDS = [], CUTS = []) {
  const root = new T.Group(); scene.add(root); let into = root; const gates = {}, levers = {};
  const mesh = (g, m, x = 0, y = 0, z = 0, sh = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (sh) { o.castShadow = o.receiveShadow = true; } into.add(o); return o; };
  // 모서리를 살짝 깎은 상자
  const rb = (w, h, d, r = .02) => { r = Math.min(r, w / 3, h / 3, d / 3); const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.quadraticCurveTo(a + r, -b - r, a + r, -b); s.lineTo(a + r, b); s.quadraticCurveTo(a + r, b + r, a, b + r); s.lineTo(-a, b + r); s.quadraticCurveTo(-a - r, b + r, -a - r, b); s.lineTo(-a - r, -b); s.quadraticCurveTo(-a - r, -b - r, -a, -b - r); const g = new T.ExtrudeGeometry(s, {depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * .6, bevelOffset: -r * .6, bevelSegments: 2, curveSegments: 3}); g.translate(0, 0, -(d - r * 2) / 2); return g; };
  const bx = (v, d, m, z = 0, r) => mesh(rb(v.w, v.h, d, r), m, v.x + v.w / 2, v.y + v.h / 2, z);
  const ext = (poly, d, m, z = 0, bev = .02) => { const s = new T.Shape(poly.map(p => new T.Vector2(p[0], p[1]))), g = new T.ExtrudeGeometry(s, {depth: d - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2}); g.translate(0, 0, z - d / 2 + bev); return mesh(g, m); };
  const lathe = (pr, m, x, y, seg = 48) => mesh(new T.LatheGeometry(pr.map(p => new T.Vector2(Math.max(p[0], .0001), p[1])), seg), m, x, y);
  const label = (txt, w, h, bg, fg, sz, extra) => new T.MeshStandardMaterial({roughness: .7, map: cv(512, Math.round(512 * h / w), (g, W, HH) => { g.fillStyle = bg; g.fillRect(0, 0, W, HH); g.fillStyle = fg; g.font = `900 ${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, HH / 2); extra && extra(g, W, HH); })});
  const plane = (w, h, m, x, y, z) => { const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z, 0); o.receiveShadow = true; return o; };

  const steel = M(0xb9c0c6, .28, .95), dark = M(0x22272b, .5, .3), enamel = M(0xe9e6dc, .32, .05), black = M(0x17191b, .45, .1), white = M(0xf1f3f3, .5), alu = M(0xaeb7bd, .4, .8), amber = M(0xf0a61e, .45, .1), copper = M(0xb8683c, .34, .85), brass = M(0xc9a24a, .3, .9), woodR = M(0xb98a55, .7), glow = new T.MeshBasicMaterial({color: 0xf6fbff});
  const desk = M(0xffffff, .5, 0, {map: woodTex('#a87a4d', '#4c2c12', [5, 1])}), shelfM = M(0xffffff, .55, 0, {map: woodTex('#c79f6d', '#6b431d', [2, .4])});
  const liquids = [0x36c5a2, 0xf0609a, 0x5aa9ff, 0xffb02e, 0x9b6bff, 0x7bd44b];
  for (const s of S) {
    const v = s.v, x = v.x, y = v.y; into = v.gate ? gates[v.gate] || (gates[v.gate] = root.clone(false), root.add(gates[v.gate]), gates[v.gate]) : root;
    switch (v.t) {
      case 'desk': mesh(rb(v.w, v.h, 4.4, .04), desk, x + v.w / 2, y + v.h / 2, -.75); mesh(rb(v.w, .1, .05, .01), dark, x + v.w / 2, y + v.h - .16, 1.47); break;
      case 'wall': mesh(rb(v.w, v.h, 4.2, .02), M(0xaeb9bd, .85), x + v.w / 2, y + v.h / 2, -.8); break;
      case 'eraser': bx(v, .8, M(0xf4f4f0, .8), 0, .05); mesh(rb(v.w * .56, v.h + .012, .815, .03), M(0x2563a8, .6), x + v.w * .62, y + v.h / 2); plane(.5, .2, label('지우개', .5, .2, '#2563a8', '#fff', 120), x + v.w * .62, y + v.h / 2, .412); break;
      case 'book': {
        const d = 1.3, m = M(v.c, .65), cx = x + v.w / 2, cy = y + v.h / 2;
        mesh(rb(v.w, .035, d, .01), m, cx, y + .0175); mesh(rb(v.w, .035, d, .01), m, cx, y + v.h - .0175); mesh(rb(v.w, v.h, .05, .02), m, cx, cy, d / 2 - .02);
        mesh(new T.BoxGeometry(v.w - .06, v.h - .07, d - .1), M(0xefe6d0, .95), cx, cy, -.03);
        const hx = '#' + v.c.toString(16).padStart(6, '0'); plane(v.w * .8, v.h * .74, label(v.n, v.w * .8, v.h * .74, hx, '#fff3d6', Math.min(110, 512 * v.h / v.w * .62), (g, W, HH) => { g.fillStyle = '#fff3d6'; g.fillRect(14, 0, 6, HH); g.fillRect(W - 20, 0, 6, HH); }), cx, cy, d / 2 + .008); break;
      }
      case 'flask': case 'bottle': case 'cyl': {
        const pr = s.poly.filter(p => p[0] >= x - 1e-6).map(p => [p[0] - x, p[1] - y]).sort((a, b) => a[1] - b[1]);
        const brown = v.t === 'bottle';
        if (brown) {
          lathe([[0, 0], ...pr, [0, pr.at(-1)[1]]], new T.MeshPhysicalMaterial({color: v.c, roughness: .08, transparent: true, opacity: .93, envMapIntensity: 1.5}), x, y);
          const g = new T.CylinderGeometry(.426, .426, .4, 40, 1, true, -.95, 1.9); mesh(g, label(v.n, .9, .5, '#f6f3ea', '#1d3c5a', 150, (c, W, HH) => { c.fillStyle = '#c23b3b'; c.fillRect(0, 0, W, 34); c.fillStyle = '#51606b'; c.font = `700 40px ${FONT}`; c.fillText('C₂H₅OH · 인화성', W / 2, HH - 44); }), x, y + .32);
        } else {
          const k = v.t === 'flask' ? .62 : .8, lv = pr.at(-1)[1] * k * (v.t === 'flask' ? .6 : 1), inn = []; for (const [r, z] of pr) { if (v.t === 'cyl' && z < .1) continue; if (z <= lv) inn.push([r - .035, Math.max(z, .02)]); else { const a = inn.at(-1), b = pr.find(p => p[1] > lv), t = (lv - a[1]) / (b[1] - a[1]); inn.push([a[0] + (b[0] - .035 - a[0]) * t, lv]); break; } }
          const lq = lathe([[0, inn[0][1]], ...inn, [0, lv]], new T.MeshPhysicalMaterial({color: v.c, roughness: .1, transparent: true, opacity: .62, depthWrite: false}), x, y); lq.renderOrder = 1; lq.castShadow = false;
          if (v.t === 'cyl') mesh(new T.CylinderGeometry(.35, .35, .08, 6), glassMat(0xbfe6ee, {lo: .3}), x, y + .04);
          const gl = lathe(pr, glassMat(0xcfeef2, {lo: .1}), x, y); gl.renderOrder = 3; gl.castShadow = false;
          const mk = M(0xffffff, .6); for (let i = 1; i < 9; i++) { const tp = pr.at(-1)[1], yy = v.t === 'cyl' ? .16 + i * (tp - .28) / 9 : tp * (.13 + i * .055), a_ = pr.findIndex(p => p[1] > yy), p0 = pr[a_ - 1], p1 = pr[a_], rr = p0[0] + (p1[0] - p0[0]) * (yy - p0[1]) / (p1[1] - p0[1]) + .002; mesh(new T.TorusGeometry(rr, .004, 4, 12, i % 2 ? .35 : .6), mk, x, y + yy, 0, 0).rotation.set(Math.PI / 2, 0, -1.9 + Math.PI * .97); }
        } break;
      }
      case 'cork': lathe([[0, 0], [.2, 0], [.23, v.h - .02], [.215, v.h], [0, v.h]], M(0x2b2f33, .8), x + v.w / 2, y); break;
      case 'cap': lathe([[0, 0], [v.w / 2, 0], [v.w / 2, v.h - .03], [v.w / 2 - .03, v.h], [0, v.h]], black, x + v.w / 2, y, 28); break;
      case 'ms': bx(v, s.id === 'msStage' ? 1 : s.id === 'msBase' ? 1.1 : .5, s.id === 'msStage' ? black : enamel, s.id === 'msArm' ? -.05 : 0, .05);
        if (s.id === 'msArm') for (const z of [-.42, .3]) { const k = mesh(new T.CylinderGeometry(.2, .2, .12, 28), black, x + .2, y + .75, z); k.rotation.x = Math.PI / 2; const k2 = mesh(new T.CylinderGeometry(.11, .11, .1, 24), steel, x + .2, y + .75, z + (z > 0 ? .08 : -.08)); k2.rotation.x = Math.PI / 2; }
        if (s.id === 'msStage') { mesh(new T.BoxGeometry(.7, .015, .24), glassMat(0xdff6ff, {lo: .35}), x + 1.35, y + v.h + .006, .1); mesh(new T.CylinderGeometry(.17, .2, .3, 24), black, x + 1.35, .62, 0); const l = mesh(new T.CylinderGeometry(.12, .12, .03, 24), new T.MeshBasicMaterial({color: 0xfff2c4}), x + 1.35, .78, 0, 0); l.userData.lamp = 1; }
        if (s.id === 'msBase') plane(.8, .16, label('BIO SCOPE', .8, .16, '#e9e6dc', '#3a4850', 62), x + .75, y + .15, .556); break;
      case 'msTube': ext(s.poly, .46, enamel); { const o = mesh(new T.CylinderGeometry(.17, .17, .1, 28), black, 13.46, 2.0, 0); mesh(new T.CylinderGeometry(.07, .05, .3, 20), steel, 13.46, 1.82, 0); } break;
      case 'msEye': ext(s.poly, .28, black, 0, .03); break;
      case 'shelf': bx(v, 1.5, shelfM, -.3, .02); for (const q of [.12, .88]) { const g = ext([[0, 0], [0, -.4], [.05, -.4], [.09, -.06], [.09, 0]], .06, dark, -.4, .008); g.position.set(x + v.w * q, y, 0); } mesh(rb(v.w, .05, .03, .01), alu, x + v.w / 2, y + v.h / 2, .455); break;
      case 'petri': { const c = liquids[Math.round(y * 5) % 6]; const w = v.w / 2; const ag = mesh(new T.CylinderGeometry(w - .03, w - .03, v.h * .4, 40), M(c, .5), x + w, y + v.h * .32); lathe([[0, 0], [w, 0], [w, v.h - .01], [0, v.h - .01]], glassMat(0xeef8fa, {lo: .22}), x + w, y).renderOrder = 3; for (let i = 0; i < 9; i++) mesh(new T.SphereGeometry(.03 + R() * .03, 10, 6), M(0xfff1c9, .6), x + w + (R() - .5) * v.w * .7, y + v.h * .53, (R() - .2) * .5, 0).scale.y = .3; break; }
      case 'rack': bx(v, .62, M(0xe8eef2, .5), 0, .012); if (v.top || s.id === 'rackB') { }
        if (s.id === 'rackA') for (let i = 0; i < 4; i++) { const tx = x + .18 + i * .215, c = liquids[i + 1]; const q = .14 + R() * .1, l = lathe([[0, 0], [.04, .015], [.062, .06], [.062, q], [0, q]], M(c, .3), tx, y + .12, 16); l.position.z = .1; const g = lathe([[0, 0], [.05, .015], [.075, .06], [.075, .37]], glassMat(0xdff3f7, {lo: .16}), tx, y + .11, 18); g.position.z = .1; g.renderOrder = 3; } break;
      case 'tipbox': bx(v, .75, M(0x2f86c9, .4), 0, .04); mesh(rb(v.w * 1.0, .05, .76, .01), M(0x1f5f94, .5), x + v.w / 2, y + v.h * .62); plane(.5, .16, label('200 μL', .5, .16, '#ffffff', '#1f5f94', 100), x + v.w / 2, y + v.h * .3, .377); break;
      case 'peg': {
        const c = x + v.w / 2, sm = v.cut ? amber : steel; bx(v, .42, sm, .02, .03); const rod = mesh(new T.CylinderGeometry(.05, .05, 2.2, 14), steel, c, y + .065, -1.25); rod.rotation.x = Math.PI / 2; mesh(rb(.2, .28, .16, .03), v.cut ? black : M(0xc23b3b, .5), c, y + .06, -.25); mesh(new T.CylinderGeometry(.045, .045, .16, 12), black, c, y - .12, -.25);
        if (v.cut) for (const q of [-.09, .09]) mesh(new T.BoxGeometry(.05, .134, .425), black, c + q, y + .066, .02).rotation.z = -.35; break; }
      case 'hot': { bx(v, 1.05, enamel, 0, .05); mesh(rb(v.w * .86, .05, .8, .015), black, x + v.w / 2, y + v.h - .012); for (const q of [.24, .5]) { const k = mesh(new T.CylinderGeometry(.07, .08, .06, 20), black, x + v.w * q, y + v.h * .42, .55); k.rotation.x = Math.PI / 2; } plane(.3, .11, label(v.w > 1.2 ? '180℃' : '60℃', .3, .11, '#1a2226', '#ff8a5c', 130), x + v.w * .77, y + v.h * .45, .531); break; }
      case 'tray': bx(v, 1.5, M(0xdfe7e8, .5), -.3, .03); mesh(rb(v.w, .1, .04, .01), M(0x4d8f8a, .5), x + v.w / 2, y + .1, .47); { const bd = M(0xf0f3f2, .6); mesh(rb(5.2, 4.3, .08, .03), bd, x + v.w / 2 - .1, y + 2.45, -2.3); for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const px = x + .55 + a * .87, py = y + .8 + b * .8; const k = mesh(new T.CylinderGeometry(.035, .05, .34, 8), M(0xb9c6c8, .5), px, py, -2.1, 0); k.rotation.x = 1.25; if ((a * 7 + b * 3) % 4 === 1) { const t = lathe([[.13, 0], [.14, .02], [.13, .3], [.05, .42], [.05, .5]], glassMat(0xdff3f7, {lo: .2}), px, py - .32, 14); t.position.z = -1.95; t.castShadow = false; } } } break;
      case 'lamp': { bx(v, .62, white, 0, .03); mesh(new T.BoxGeometry(v.w - .16, .03, .4), glow, x + v.w / 2, y - .006, 0, 0); for (const q of [.14, .86]) { const h = v.top - y - v.h; mesh(new T.CylinderGeometry(.013, .013, h, 6), dark, x + v.w * q, y + v.h + h / 2, -.22, 0); mesh(rb(.09, .07, .12, .01), steel, x + v.w * q, y + v.h + .03, -.22); } break; }
      case 'pipe': { const L = v.w, c = x + L / 2; const p = mesh(new T.CylinderGeometry(.11, .11, L - .12, 20), copper, c, y + .11, 0); p.rotation.z = Math.PI / 2; for (const q of [x + .07, x + L - .07]) { const k = mesh(new T.CylinderGeometry(.145, .145, .13, 20), brass, q, y + .11, 0); k.rotation.z = Math.PI / 2; } bx(v, .16, copper, 0, .06); const b = mesh(new T.CylinderGeometry(.11, .11, 2.5, 18), copper, c, y + .11, -1.3); b.rotation.x = Math.PI / 2; const w = mesh(new T.TorusGeometry(.19, .03, 8, 24), M(0xb23a3a, .5), c, y + .11, -.75); w.rotation.set(0, 0, 0); break; }
      case 'cond': { const [a, b] = s.poly, an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + .135; const tube = (r, l, m, seg = 28) => { const o = mesh(new T.CylinderGeometry(r, r, l, seg, 1, true), m, mx, my, 0); o.rotation.z = an + Math.PI / 2; o.castShadow = false; return o; }; tube(.135, L, glassMat(0xbfe9f2, {lo: .3, hi: .95})).renderOrder = 3; tube(.055, L + .5, new T.MeshPhysicalMaterial({color: 0xe59a2e, roughness: .15, transparent: true, opacity: .75, depthWrite: false})).renderOrder = 1; for (let i = 0; i < 26; i++) { const t = i / 25, k = mesh(new T.TorusGeometry(.082, .012, 6, 16), M(0x5fb8d8, .2), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .135, 0, 0); k.rotation.set(0, Math.PI / 2, 0); k.rotation.order = 'ZYX'; k.rotation.z = an; }
        for (const t of [.02, .98]) { const k = mesh(new T.CylinderGeometry(.15, .15, .14, 24), M(0x2f86c9, .5), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .13, 0); k.rotation.z = an + Math.PI / 2; } const st = mesh(new T.CylinderGeometry(.05, .05, 6, 12), steel, mx, my - .4, -1.5); break; }
      case 'duct': { const L = v.slope ? Math.hypot(2.2, .45) : v.w, g = v.slope ? ext(s.poly, 1.7, alu, -.2, .015) : bx(v, 1.7, alu, -.2, .015); const n = Math.max(2, Math.round(v.w / .8)); for (let i = 0; i <= n; i++) { const t = i / n, px = x + .04 + (v.w - .08) * t, py = v.slope ? 23.85 - .45 * t : y; mesh(rb(.06, .2, 1.76, .01), steel, px, py + .07, -.2); mesh(rb(.06, 1.75, .06, .01), steel, px, py + .95, -1.05); mesh(rb(.06, .06, 1.1, .01), steel, px, py + 1.85, -.55); } if (v.slope) { const w = mesh(new T.BoxGeometry(L, 1.7, .04), M(0x7f8b91, .55, .5), x + v.w / 2, 23.625 + .95, -1.08); w.rotation.z = -.2; } else mesh(new T.BoxGeometry(v.w, 1.75, .04), M(0x7f8b91, .55, .5), x + v.w / 2, y + .95, -1.08); break; }
      case 'rung': { bx(v, .5, woodR, 0, .02); const c = x + v.w / 2; for (const q of [-.22, .22]) mesh(new T.CylinderGeometry(.018, .018, 1.1, 8), amber, c + q, y + .6, -.2); mesh(rb(v.w + .01, .03, .51, .008), amber, c, y + .06); break; }
      case 'fanbox': { const c = 21.05; mesh(rb(1.5, .5, 1.1, .05), dark, c, y - .32, -1.35); for (let i = 0; i < 7; i++) mesh(rb(.04, .06, .9, .01), steel, c - .6 + i * .2, y - .05, -1.35); bx(v, .9, dark, 0, .03); break; }
      case 'hood': { const g = ext(s.poly, 1.1, glassMat(0xa9e4ee, {lo: .28, hi: .9}), 0, .01); g.castShadow = false; g.renderOrder = 3; const [a, b] = s.poly, an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const z of [-.56, .56]) { const f = mesh(rb(L, .1, .05, .01), alu, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .06, z); f.rotation.z = an; } break; }
      case 'clip': bx(v, .5, black, 0, .03); break;
      case 'sponge': bx(v, .9, M(0xf2c63d, .95), 0, .06); mesh(rb(v.w + .005, v.h * .24, .905, .02), M(0x3f8f55, 1), x + v.w / 2, y + .06); for (let i = 0; i < 26; i++) mesh(new T.SphereGeometry(.02 + R() * .025, 8, 6), M(0xb98d1d, 1), x + .08 + R() * (v.w - .16), y + .16 + R() * (v.h - .2), .44, 0).scale.z = .3; break;
      case 'ledge': bx(v, 1.5, alu, -.3, .02); break;
      default: bx(v, .8, M(0x999999));
    }
  }
  // ---- 뒷벽과 멀리 있는 장식 (부딪히지 않음)
  const tile = cv(512, 512, (g, w) => { g.fillStyle = '#8fa3a8'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 146 + R() * 12 | 0; g.fillStyle = `rgb(${k - 14},${k + 6},${k + 11})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } }); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.repeat.set(11, 12);
  const back = plane(29, 32, M(0xffffff, .55, 0, {map: tile}), 8.5, 14.5, -2.95); back.receiveShadow = false;
  { // 높이마다 벽 색이 달라짐: 청록 → 크림 → 살구 → 남색
    const g = new T.PlaneGeometry(29, 32, 1, 64), p = g.attributes.position, c = new Float32Array(p.count * 3), k = [[-2, 0xe6f4f2], [3.6, 0xe6f4f2], [4.6, 0xfff0d2], [7.4, 0xfff0d2], [8.4, 0xd5e6ff], [11.4, 0xd5e6ff], [12.4, 0xffdcc6], [15.6, 0xffdcc6], [16.6, 0xb6b7e0], [22.4, 0x8f95c8], [23.4, 0x6f7a99], [32, 0x5d6784]].map(q => [q[0], new T.Color(q[1])]), t = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 14.5; let j = 0; while (j < k.length - 2 && y > k[j + 1][0]) j++; t.lerpColors(k[j][1], k[j + 1][1], Math.min(1, Math.max(0, (y - k[j][0]) / (k[j + 1][0] - k[j][0])))); c.set([t.r, t.g, t.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); back.geometry.dispose(); back.geometry = g; back.material.vertexColors = true; back.material.color.set(0xffffff);
    // 벽에 칠한 구역 번호와 이름
    [['1', '실험대', 3.6, 1.35], ['2', '현미경', 11.7, 3.1], ['3', '시약 선반', 9.1, 6.6, 1], ['4', '건조대', 3.3, 6.55], ['5', '위 선반', 3.1, 10.2], ['6', '후드', 17.6, 8], ['7', '클램프 다리', 11.9, 11.2, 1], ['8', '증류 장치', 4.6, 15.2, 1], ['9', '형광등', 14.4, 18.9], ['10', '배관', 20, 20.1], ['11', '환풍 덕트', 11.2, 22.2, 1]].forEach(([n, t, x, y]) => { const w = 2.7, o = plane(w, 1.05, new T.MeshBasicMaterial({transparent: true, opacity: .5, depthWrite: false, map: cv(540, 210, (g, W, H) => { g.fillStyle = '#23424a'; g.textBaseline = 'middle'; g.font = `400 190px Jua,${FONT}`; g.fillText(n, 6, 112); const q = g.measureText(n).width + 26; g.font = `900 62px ${FONT}`; g.fillText(t, q, 128); g.fillRect(q, 70, W - q - 16, 9); })}), x, y, -2.93); o.receiveShadow = false; });
  }
  // 실험대 아래 서랍장
  const low = M(0x5d737a, .65); for (let i = 0; i < 12; i++) { const a = -3.4 + i * 2.36; mesh(rb(2.3, 1.1, .1, .02), low, a, -1.24, 1.25); mesh(rb(2.3, 5, .1, .02), low, a, -4.35, 1.25); mesh(rb(.7, .06, .07, .02), steel, a, -1.02, 1.33); mesh(rb(.7, .06, .07, .02), steel, a, -2.1, 1.33); } mesh(new T.BoxGeometry(27, 6.4, .1), dark, 8.8, -3.8, 1.18);
  const winM = new T.MeshBasicMaterial({map: cv(256, 320, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#9fd0ef'); q.addColorStop(.62, '#e9f4f2'); q.addColorStop(.63, '#8fb98a'); q.addColorStop(1, '#5d8f62'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(R() * w, 30 + R() * 120, 30 + R() * 30, 9 + R() * 9, 0, 0, 7); g.fill(); } })});
  for (const [wx, wy] of [[18, 4.6], [1.6, 17.6], [8.3, 20.3]]) { plane(3.4, 4, winM, wx, wy, -2.9).receiveShadow = false; for (const [a, b, w, h] of [[0, -2.05, 3.7, .16], [0, 2.05, 3.7, .16], [-1.75, 0, .16, 4.2], [1.75, 0, .16, 4.2], [0, 0, .1, 4]]) mesh(rb(w, h, .16, .02), white, wx + a, wy + b, -2.84); }
  const poster = (t, sub, c, x, y, draw) => plane(1.7, 2.2, new T.MeshStandardMaterial({roughness: .8, map: cv(512, 662, (g, w, h) => { g.fillStyle = '#f4f0e3'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, 110); g.fillStyle = '#fff'; g.font = `900 62px ${FONT}`; g.textAlign = 'center'; g.fillText(t, w / 2, 78); draw(g, w, h); g.fillStyle = '#333'; g.font = `700 32px ${FONT}`; g.fillText(sub, w / 2, h - 34); })}), x, y, -2.9).receiveShadow = false;
  poster('감자의 구조', '감자는 뿌리가 아니라 줄기예요', '#8a5a2b', 1.2, 2.3, (g, w) => { g.fillStyle = '#c99a58'; g.strokeStyle = '#6b431d'; g.lineWidth = 8; g.beginPath(); g.ellipse(w / 2, 350, 190, 130, .2, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#6b431d'; for (const [a, b] of [[170, 320], [280, 280], [350, 370], [230, 420], [400, 330]]) { g.beginPath(); g.ellipse(a, b, 16, 8, .3, 0, 7); g.fill(); } g.font = `700 34px ${FONT}`; g.fillText('눈(싹이 나는 곳)', w / 2, 540); g.lineWidth = 4; g.beginPath(); g.moveTo(230, 430); g.lineTo(250, 505); g.stroke(); });
  poster('실험실 안전', '실험 중에는 뛰지 않기', '#b23a3a', 9.4, 10.4, (g, w) => { ['보안경 쓰기', '장갑 끼기', '음식 먹지 않기', '유리 조심'].forEach((t, i) => { g.fillStyle = '#b23a3a'; g.beginPath(); g.arc(90, 190 + i * 92, 26, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 34px ${FONT}`; g.fillText(i + 1, 90, 202 + i * 92); g.fillStyle = '#333'; g.textAlign = 'left'; g.font = `700 44px ${FONT}`; g.fillText(t, 140, 205 + i * 92); g.textAlign = 'center'; }); });
  const cab = M(0x6f858c, .6); for (const [a, b, w, h] of [[-2.9, 1.7, 2.2, 3], [6.3, 2.1, 2.6, 2.6], [10.2, 6.2, 2.4, 2.4], [15.2, 10.3, 2.6, 2.2], [15.6, 14.6, 3, 2.2], [15.2, 21, 2.8, 2.6]]) { mesh(rb(w, h, .5, .03), cab, a, b, -2.7); mesh(rb(.03, h - .1, .02, .005), dark, a, b, -2.44); for (const q of [-.12, .12]) mesh(rb(.04, .4, .05, .01), steel, a + q, b, -2.42); }
  // 지름길 쇠기둥: 노란 말뚝을 잇는 세로 봉과 화살표 표지
  const rodV = (x, a, b) => mesh(new T.CylinderGeometry(.05, .05, b - a, 12), steel, x, (a + b) / 2, -1.9);
  rodV(2, 0, 4.2); rodV(6.45, 1, 7.9); rodV(-.4, 8, 13.6); rodV(12.13, 16, 23.4); rodV(-2, 4.2, 8.6); rodV(8.9, 11.6, 13.6);
  const sign = (t, x, y, up = 1) => { plane(.94, .3, new T.MeshBasicMaterial({map: cv(376, 120, (g, w, h) => { g.fillStyle = '#f0a61e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d2b30'; g.beginPath(); g.moveTo(44, up ? 24 : 96); g.lineTo(76, 66); g.lineTo(12, 66); g.fill(); g.fillRect(34, 60, 20, 38); g.font = `900 52px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, 92, h / 2 + 3); })}), x, y, -1.7); };
  sign('지름길', 2, .62); sign('지름길', 6.45, 1.95); sign('지름길', 6.45, 5.2); sign('지름길', .5, 8.95); sign('지름길', 11.55, 16.75); sign('지름길', 20.4, .5); sign('지름길', 20.95, 10.45);
  // 형광등
  for (const [a, b] of [[4, 7.3], [16.6, 7.4], [9.6, 3.5]]) { mesh(rb(2.6, .1, .3, .03), white, a, b, -2.4); mesh(new T.BoxGeometry(2.4, .04, .18), new T.MeshBasicMaterial({color: 0xf6fbff}), a, b - .07, -2.36, 0); }
  // ---- 도착: 환풍구
  const gx = GOAL.x + GOAL.w / 2, gy = GOAL.y;
  mesh(rb(2.1, .16, .3, .02), alu, gx, gy + 1.85, -.75); mesh(rb(.16, 1.9, .3, .02), alu, gx - .98, gy + .9, -.75); mesh(rb(.16, 1.9, .3, .02), alu, gx + .98, gy + .9, -.75);
  plane(1.85, 1.8, new T.MeshBasicMaterial({color: 0x0b1416}), gx, gy + .9, -.86);
  const fan = new T.Group(); fan.position.set(gx, gy + .9, -.8); for (let i = 0; i < 5; i++) { const b = new T.Mesh(rb(.26, .72, .03, .01), steel); b.position.y = .42; b.rotation.y = .5; const q = new T.Group(); q.rotation.z = i * 1.2566; q.add(b); fan.add(q); } fan.add(new T.Mesh(new T.SphereGeometry(.13, 16, 12), dark)); root.add(fan);
  plane(1.5, .36, new T.MeshBasicMaterial({map: cv(512, 124, (g, w, h) => { g.fillStyle = '#0f8a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `900 78px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('탈출구', w / 2, h / 2 + 4); })}), gx, gy + 2.18, -.6);
  // ---- 레버: 집게로 건드리면 지름길이 열림
  for (const l of LEVERS) { const g = new T.Group(); g.position.set(l.x, l.y, -.62); const b = new T.Mesh(rb(.34, .3, .22, .04), dark); b.position.y = .15; const st = new T.Mesh(rb(.35, .07, .225, .01), amber); st.position.y = .07; const arm = new T.Group(); arm.position.y = .28; const a1 = new T.Mesh(new T.CylinderGeometry(.03, .03, .5, 10), steel); a1.position.y = .25; const k = new T.Mesh(new T.SphereGeometry(.085, 18, 12), M(0xd43c33, .3)); k.position.y = .52; arm.add(a1, k); arm.rotation.z = .6; g.add(b, st, arm); g.traverse(o => { o.castShadow = true; }); root.add(g); levers[l.id] = arm; const c = label(l.n + ' 레버', .8, .2, '#1d2b30', '#ffd27a', 92); const pl = plane(.8, .2, c, l.x, l.y + 1.08, -.75); }
  // ---- 바람: 위로 흐르는 줄무늬
  const winds = {}; for (const f of FIELDS) { const n = 40, g = new T.InstancedMesh(new T.PlaneGeometry(.022, 1), new T.MeshBasicMaterial({color: 0xe9fbff, transparent: true, opacity: .38, depthWrite: false}), n); g.frustumCulled = false; g.visible = false; g.userData = {f, p: Array.from({length: n}, () => [R(), R(), R() * 1.4 - 1, .5 + R() * .8])}; root.add(g); winds[f.gate] = g; }
  fuse(root, fan); for (const k in gates) fuse(gates[k], null);
  const moving = new Set(); for (const k in gates) moving.add(gates[k]); for (const k in levers) moving.add(levers[k]);
  // 움직이지 않으므로 행렬 고정
  root.traverse(o => { if (o !== fan && !moving.has(o)) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); fan.traverse(o => { o.matrixAutoUpdate = true; });
  // 장치 상태: 사다리는 뒤에서 앞으로 펼쳐지고 레버는 넘어감
  const st = {}, md = new T.Object3D();
  const setOpen = (k, on, now) => { st[k] = {on, t: now ? 1 : 0}; if (gates[k]) gates[k].visible = on; if (levers[k]) levers[k].rotation.z = on ? -.6 : .6; if (winds[k]) winds[k].visible = on; };
  for (const l of LEVERS) setOpen(l.id, false, true);
  const tick = (dt, cy) => { for (const k in st) { const q = st[k]; if (q.on && q.t < 1) { q.t = Math.min(1, q.t + dt * 1.6); const e = 1 - (1 - q.t) ** 3; if (gates[k]) { gates[k].position.z = -2.4 * (1 - e); gates[k].position.y = .3 * (1 - e); } if (levers[k]) levers[k].rotation.z = .6 - 1.2 * Math.min(1, q.t * 3); } if (q.on && q.t >= 1 && gates[k]) gates[k].position.set(0, 0, 0);
    const w = winds[k]; if (w && q.on) { const f = w.userData.f; if (cy < f.y - 5 || cy > f.y + f.h + 5) { w.visible = false; continue; } w.visible = true; w.userData.p.forEach((p, i) => { p[1] += dt * p[3] * .75; if (p[1] > 1) p[1] -= 1; md.position.set(f.x + .1 + p[0] * (f.w - .2), f.y + p[1] * f.h, p[2]); md.scale.set(1, .5 + p[3] * .8 * Math.sin(p[1] * Math.PI), 1); md.updateMatrix(); w.setMatrixAt(i, md.matrix); }); w.instanceMatrix.needsUpdate = true; } } };
  return {root, fan, setOpen, tick};
}
