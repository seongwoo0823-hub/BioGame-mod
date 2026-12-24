// 바이오 월드 · 온라인에서 보이는 다른 연구원 (도트 얼굴 + 실험복, 걷기·웅크리기·휘두르기 동작)
import * as THREE from 'three';
const HAIR = ['#4a2f28', '#d9a441', '#2c2f45', '#a8483a', '#7a8a96', '#5b3a78'], TRIM = ['#ff6f9a', '#4aa8ff', '#5ec83a', '#ffb02e', '#a06aff', '#2ec4b6'], SKIN = ['#f3cdb4', '#e0ac86', '#f7d9c4', '#c98d64', '#efc3a4', '#a9714c'];
export const trimOf = i => TRIM[((i % 6) + 6) % 6];
const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn((a, b, col, ww = 1, hh = 1) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); }, x); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
const M = map => new THREE.MeshBasicMaterial({map}); const C = c => new THREE.MeshBasicMaterial({color: c});
const box = (w, h, d, mats, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); m.position.set(x, y, z); parent.add(m); return m; };
export function makeAvatar(idx, itemMesh) {
  const hair = HAIR[idx % 6], trim = trimOf(idx), skin = SKIN[idx % 6], g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  // 얼굴: 앞(-z)을 봄. 보안경 + 마스크
  const face = M(tex(10, 10, p => { p(0, 0, skin, 10, 10); p(0, 0, hair, 10, 3); p(0, 3, hair); p(9, 3, hair); p(3, 3, hair, 2, 1); p(1, 4, '#2a2030', 8, 1); p(1, 4, '#bfeaff', 3, 2); p(6, 4, '#bfeaff', 3, 2); p(2, 5, '#1c1420'); p(7, 5, '#1c1420'); p(4, 5, '#2a2030', 2, 1); p(1, 7, '#e9f3f7', 8, 3); p(1, 8, '#cfdfe6', 8, 1); p(0, 7, trim); p(9, 7, trim); }));
  const sideT = M(tex(10, 10, p => { p(0, 0, skin, 10, 10); p(0, 0, hair, 10, 4); p(4, 4, hair, 6, 3); p(1, 5, '#2a2030', 3, 1); p(5, 6, skin, 2, 2); p(0, 7, '#e9f3f7', 3, 3); p(3, 8, trim, 3, 1); })), sideF = M(tex(10, 10, (p, x) => { x.translate(10, 0); x.scale(-1, 1); p(0, 0, skin, 10, 10); p(0, 0, hair, 10, 4); p(4, 4, hair, 6, 3); p(1, 5, '#2a2030', 3, 1); p(5, 6, skin, 2, 2); p(0, 7, '#e9f3f7', 3, 3); p(3, 8, trim, 3, 1); }));
  const back = M(tex(10, 10, p => { p(0, 0, hair, 10, 8); p(0, 8, skin, 10, 2); p(2, 3, 'rgba(255,255,255,.12)', 3, 1); })), top = C(hair), skinM = C(skin);
  const coatF = M(tex(10, 12, p => { p(0, 0, '#f4f7fb', 10, 12); p(4, 0, trim, 2, 6); p(3, 0, '#dfe7ef', 1, 5); p(6, 0, '#dfe7ef', 1, 5); p(4, 6, '#d3dde8', 1, 6); p(1, 8, '#dfe7ef', 2, 2); p(7, 3, trim, 2, 1); p(7, 8, '#dfe7ef', 2, 2); })), coat = M(tex(10, 12, p => { p(0, 0, '#eef3f8', 10, 12); p(0, 11, '#d3dde8', 10, 1); p(4, 0, '#e2e9f1', 1, 12); })), coatC = C('#f4f7fb');
  const sleeve = M(tex(4, 12, p => { p(0, 0, '#f4f7fb', 4, 12); p(0, 8, trim, 4, 1); p(0, 9, '#8fd3ff', 4, 3); })), pants = M(tex(4, 12, p => { p(0, 0, '#f4f7fb', 4, 3); p(0, 3, '#3b4a68', 4, 6); p(0, 9, '#2a2030', 4, 3); }));
  const hip = new THREE.Group(); hip.position.y = .72; rig.add(hip);
  box(.5, .62, .28, [coat, coat, coatC, coatC, coat, coatF], 0, .31, 0, hip);
  const head = new THREE.Group(); head.position.y = .64; hip.add(head); box(.48, .48, .46, [sideT, sideF, top, skinM, back, face], 0, .24, 0, head);
  const limb = (w, h, d, mat, x, y, par) => { const p = new THREE.Group(); p.position.set(x, y, 0); par.add(p); box(w, h, d, mat, 0, -h / 2 + .04, 0, p); return p; };
  const aR = limb(.19, .62, .21, sleeve, .345, .56, hip), aL = limb(.19, .62, .21, sleeve, -.345, .56, hip), lR = limb(.22, .74, .24, pants, .125, .72, rig), lL = limb(.22, .74, .24, pants, -.125, .72, rig);
  const hold = new THREE.Group(); hold.position.set(0, -.52, -.1); aR.add(hold);
  const mats = []; g.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (!mats.includes(m)) { m._b = m.color.clone(); mats.push(m); } });
  const A = {g, held: -1, ph: 0, sp: 0, sw: 0, sn: 0,
    // s: {speed, pitch, headYaw, sneak, swing, ground, sleep}
    pose(dt, s) {
      const k = Math.min(1, dt * 10); A.sp += (Math.min(1.15, s.speed / 4.3) - A.sp) * k; A.ph += dt * (s.speed * 2.05); A.sn += ((s.sneak ? 1 : 0) - A.sn) * k; A.sw = Math.max(0, A.sw - dt * 3.6); if (s.swing) A.sw = 1; A.t = (A.t || 0) + dt;
      const w = Math.sin(A.ph) * A.sp, air = s.ground ? 0 : .5, atk = Math.sin(A.sw * Math.PI), br = Math.sin(A.t * 1.7) * .03;
      lR.rotation.x = w * .85 + air * .5; lL.rotation.x = -w * .85 - air * .3; aR.rotation.x = -w * .7 + atk * 1.7 + (A.held > 0 ? .28 : 0) + air * .5; aL.rotation.x = w * .7 + air * .5; aR.rotation.z = .05 + br + air * .3; aL.rotation.z = -.05 - br - air * .3; aR.rotation.y = atk * -.4;
      hip.rotation.x = -A.sn * .42 - A.sp * .05; hip.position.y = .72 - A.sn * .1 + Math.abs(Math.cos(A.ph)) * A.sp * .035; hip.rotation.y = w * .1 - atk * .25; lR.position.z = lL.position.z = A.sn * .16; head.rotation.set(s.pitch * .8 + A.sn * .4, s.headYaw || 0, 0, 'YXZ');
      rig.rotation.x = s.sleep ? Math.PI / 2 : 0; rig.position.y = s.sleep ? .25 : 0;
    },
    light(b, hurt) { for (const m of mats) { m.color.copy(m._b).multiplyScalar(b); if (hurt) { m.color.r = Math.min(1.3, m.color.r + .4); m.color.g *= .45; m.color.b *= .45; } } if (A.hm && A.hm.material._own) A.hm.material.color.setScalar(b); },
    hold(id) { if (id === A.held) return; A.held = id; if (A.hm) { hold.remove(A.hm); if (A.hm.material._own) A.hm.material.dispose(); A.hm = null; } if (!id) return; const m = A.hm = itemMesh(id); m.material = m.material.clone(); m.material._own = true; const cube = m.geometry.type === 'BoxGeometry'; m.scale.setScalar(cube ? .26 : .46); m.position.set(0, cube ? -.06 : .06, cube ? -.12 : -.16); m.rotation.set(cube ? 0 : -.3, cube ? .6 : Math.PI / 2, 0); hold.add(m); },
    dispose() { g.traverse(o => { if (o.geometry && o !== A.hm) o.geometry.dispose(); }); for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); } }
  };
  return A;
}
// 이름표·말풍선
export function textSprite(text, o = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '900 34px "Noto Sans KR",sans-serif'; x.font = F; const w = Math.ceil(x.measureText(text).width) + 36; c.width = w; c.height = 60; x.font = F;
  x.fillStyle = o.bg || 'rgba(30,14,38,.72)'; x.beginPath(); x.roundRect(2, 4, w - 4, 52, 16); x.fill(); if (o.line) { x.strokeStyle = o.line; x.lineWidth = 4; x.stroke(); } x.fillStyle = o.color || '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(text, w / 2, 31);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: !o.over, depthWrite: false, transparent: true})); const h = o.h || .3; s.scale.set(h * w / 60, h, 1); s.renderOrder = 5; return s;
}
