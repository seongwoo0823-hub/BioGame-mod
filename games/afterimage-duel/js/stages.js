// 잔상 결투 · 스테이지 5종 (몸속 장소)
// build(ctx) → { group, update(F) }. 바닥 y=0, 싸우는 줄 z=0, 배경은 z<-4.
export const STAGES = [
  { id: 'vessel', name: '혈관', sub: '적혈구가 흐르는 동맥 속', sky: ['#3a0614', '#8a1830', '#ff5a6a', '#ffb0a0'], fog: 0x9a2a3a, amb: [0xffb8c8, 1.25], sun: [0xffe0cc, 2.2], rim: 0xffd0c0 },
  { id: 'alveoli', name: '폐포', sub: '숨결이 드나드는 공기 주머니', sky: ['#5aa0d8', '#a8d8f0', '#ffd8e8', '#fff0f4'], fog: 0xd8e8f4, amb: [0xd8e8ff, 1.45], sun: [0xfff4e8, 2.0], rim: 0xffffff },
  { id: 'gut', name: '소화관', sub: '융모가 흔들리는 장 속', sky: ['#2a0e08', '#6a2a14', '#d8703a', '#ffc070'], fog: 0x8a4a28, amb: [0xffc8a0, 1.3], sun: [0xffe8c0, 2.2], rim: 0xffe0a0 },
  { id: 'lymph', name: '림프절', sub: '면역 세포가 모이는 작전 기지', sky: ['#040818', '#0c2040', '#165a7a', '#3ab0c0'], fog: 0x10304a, amb: [0x9ad8ff, 1.2], sun: [0xd8f0ff, 2.1], rim: 0x7af0ff },
  { id: 'marrow', name: '골수', sub: '혈액 세포가 태어나는 뼛속 공장', sky: ['#2a1408', '#7a3a1a', '#e8904a', '#fff0c8'], fog: 0x9a5a30, amb: [0xffd8b0, 1.35], sun: [0xfff0d8, 2.2], rim: 0xffe8c0 }
];

export function buildStage(i, { THREE, toon, part, tex, glowTex, outlineMat }) {
  const S = STAGES[i], group = new THREE.Group(), anim = [];
  let seed = 11 + i * 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (a, b) => a + rnd() * (b - a);
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); group.add(o); return o; };
  const sphere = (r, mat, seg = 18) => part(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  const basic = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });
  const floorTex = draw => { const t = tex(draw, 128); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 10); t.magFilter = THREE.NearestFilter; return t; };
  const floor = (map, color = 0xffffff) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), toon(color, { map })); f.rotation.x = -Math.PI / 2; f.position.z = 3; group.add(f); return f; };
  const glow = (c, s, x, y, z, op = 0.8) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); g.scale.setScalar(s); return add(g, x, y, z); };
  const tube = (pts, r, mat, seg = 40) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8), mat);

  if (S.id === 'vessel') {
    floor(floorTex((g, s) => { g.fillStyle = '#e8909a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#c0606e'; g.lineWidth = 5; g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.42, s * 0.22, 0.3, 0, 7); g.stroke(); g.fillStyle = '#b8505e'; g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.1, s * 0.06, 0.3, 0, 7); g.fill(); }));
    // 혈관 벽 (안쪽에서 본 원통)
    const wallT = tex((g, s) => { g.fillStyle = '#c23048'; g.fillRect(0, 0, s, s); g.fillStyle = '#a82038'; for (let k = 0; k < 6; k++) g.fillRect(0, k * s / 6, s, s / 14); }, 64);
    wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(12, 4);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 140, 32, 1, true, Math.PI / 2, Math.PI), toon(0xffffff, { map: wallT, side: THREE.BackSide }));
    wall.rotation.z = Math.PI / 2; add(wall, 0, 9, -9);
    for (let k = 0; k < 7; k++) { const r = part(new THREE.TorusGeometry(15.6, 0.35, 8, 40, Math.PI).rotateZ(-Math.PI / 2), toon(0xe05068)); r.rotation.y = Math.PI / 2; add(r, -36 + k * 12, 9, -9); }
    // 흐르는 적혈구 (오목한 원반)
    // 적혈구: 도넛 테두리 + 얇게 눌린 가운데
    const rimG = new THREE.TorusGeometry(0.46, 0.2, 10, 24), midG = new THREE.SphereGeometry(0.5, 16, 10).scale(1, 1, 0.28), rbcM = toon(0xe8283c), rbcM2 = toon(0xc81a30);
    const rbc = () => { const g = new THREE.Group(); g.add(part(rimG, rbcM)); g.add(new THREE.Mesh(midG, rbcM2)); return g; };
    for (let k = 0; k < 26; k++) {
      const m = rbc(); const z = R(-22, -5), y = R(1.5, 13), sc = R(0.8, 1.6);
      m.scale.setScalar(sc); m.rotation.set(R(0, 6), R(0, 6), R(0, 6)); add(m, R(-40, 40), y, z);
      const sp = R(0.04, 0.1) * (z < -12 ? 0.6 : 1), rx = R(-0.02, 0.02), ry = R(-0.02, 0.03);
      anim.push(F => { m.position.x += sp; if (m.position.x > 42) m.position.x = -42; m.rotation.x += rx; m.rotation.y += ry; });
    }
    for (let k = 0; k < 6; k++) { const p = sphere(R(0.2, 0.35), toon(0xffd0a0), 10); add(p, R(-30, 30), R(2, 10), R(-14, -6)); const sp = R(0.05, 0.09); anim.push(() => { p.position.x += sp; if (p.position.x > 40) p.position.x = -40; }); }
    for (let k = 0; k < 3; k++) { const w = sphere(0.9, toon(0xf4f0ff), 16); const n = sphere(0.45, toon(0xb08ad8), 12); n.position.set(0.25, 0.1, 0.5); w.add(n); add(w, -30 + k * 25, R(5, 11), -16); const sp = 0.03; anim.push(() => { w.position.x += sp; if (w.position.x > 40) w.position.x = -40; }); }
  }

  if (S.id === 'alveoli') {
    floor(floorTex((g, s) => { g.fillStyle = '#f6c8d4'; g.fillRect(0, 0, s, s); g.fillStyle = '#ecb0c0'; for (const [x, y, r] of [[30, 30, 22], [90, 50, 26], [50, 100, 20], [110, 110, 14]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }));
    const bm = [toon(0xffd4e0), toon(0xffc0d0), toon(0xfbe0ea)];
    // 포도송이 같은 폐포 주머니
    for (let c = 0; c < 9; c++) {
      const cx = -36 + c * 9 + R(-2, 2), cz = R(-24, -9), cy = R(0, 6);
      for (let k = 0; k < 7; k++) { const r = R(1.4, 3.2); add(sphere(r, bm[k % 3], 22), cx + R(-3, 3), cy + R(0, 7), cz + R(-2, 2)); }
      // 모세혈관
      const red = toon(0xe0405a), blue = toon(0x6a7ad8);
      add(tube([[cx - 4, cy - 2, cz + 3.5], [cx - 1, cy + 3, cz + 3.8], [cx + 2, cy + 6, cz + 3.4], [cx + 5, cy + 10, cz + 3]], 0.14, c % 2 ? red : blue));
    }
    const bronch = tube([[-40, 16, -18], [-20, 13, -16], [0, 15, -18], [20, 12, -15], [40, 15, -17]], 1.4, toon(0xf4dce4), 60); group.add(bronch);
    // 떠다니는 공기 방울
    for (let k = 0; k < 22; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(R(0.12, 0.35), 12, 9), basic(0xffffff, { transparent: true, opacity: 0.55 }));
      add(b, R(-20, 20), R(0, 10), R(-8, -2)); const sp = R(0.006, 0.016), ph = R(0, 6);
      anim.push(F => { b.position.y += sp; b.position.x += Math.sin(F * 0.02 + ph) * 0.006; if (b.position.y > 11) b.position.y = -0.5; });
    }
    glow(0xffffff, 30, 8, 14, -40, 0.5);
  }

  if (S.id === 'gut') {
    floor(floorTex((g, s) => { g.fillStyle = '#e8945a'; g.fillRect(0, 0, s, s); g.fillStyle = '#d07a44'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(k * 30 + 10, (k * 47) % s, 18, 8, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,240,200,.5)'; g.fillRect(10, 20, 14, 5); g.fillRect(80, 90, 18, 5); }));
    const vm = [toon(0xffa070), toon(0xff8a6a), toon(0xffb488)], tip = toon(0xffd0a8);
    // 융모 숲: 손가락 모양 돌기가 흔들립니다
    for (let k = 0; k < 70; k++) {
      const z = R(-24, -4.5), h = R(2.5, 6) * (z < -12 ? 1.6 : 1), r = R(0.35, 0.6) * (z < -12 ? 1.4 : 1);
      const v = new THREE.Group(); add(v, R(-40, 40), 0, z);
      const body = part(new THREE.CapsuleGeometry(r, h, 4, 10), vm[k % 3]); body.position.y = h / 2; v.add(body);
      const cap = part(new THREE.SphereGeometry(r * 1.05, 12, 9), tip); cap.position.y = h + r * 0.4; v.add(cap);
      const ph = R(0, 6), amp = R(0.04, 0.09);
      anim.push(F => { v.rotation.z = Math.sin(Math.floor(F / 3) * 0.12 + ph) * amp; });
    }
    // 장 속 세균 (막대 모양)
    const bc = [toon(0x9ad84a), toon(0xd8d84a), toon(0x6ad8a0)];
    for (let k = 0; k < 16; k++) {
      const b = part(new THREE.CapsuleGeometry(0.18, 0.5, 4, 8), bc[k % 3]); b.rotation.z = R(0, 3); add(b, R(-20, 20), R(3, 11), R(-10, -4));
      const sp = R(-0.02, 0.02), ph = R(0, 6); anim.push(F => { b.position.x += sp; b.position.y += Math.sin(F * 0.03 + ph) * 0.006; b.rotation.z += 0.01; if (Math.abs(b.position.x) > 22) b.position.x *= -0.98; });
    }
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 140, 28, 1, true, Math.PI / 2, Math.PI), toon(0x8a3a24, { side: THREE.BackSide })); arch.rotation.z = Math.PI / 2; add(arch, 0, 10, -12);
    for (let k = 0; k < 9; k++) { const r = part(new THREE.TorusGeometry(19.5, 0.8, 8, 40, Math.PI).rotateZ(-Math.PI / 2), toon(0xa84a2c)); r.rotation.y = Math.PI / 2; add(r, -40 + k * 10, 10, -12); }
  }

  if (S.id === 'lymph') {
    floor(floorTex((g, s) => { g.fillStyle = '#12284a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#2a8ab0'; g.lineWidth = 3; g.strokeRect(2, 2, s - 4, s - 4); g.fillStyle = '#3ad0e0'; g.fillRect(s / 2 - 3, s / 2 - 3, 6, 6); }));
    // 그물 구조 (세망 섬유)
    const pts = []; for (let k = 0; k < 60; k++) pts.push(new THREE.Vector3(R(-36, 36), R(0, 16), R(-26, -7)));
    const seg = []; for (const a of pts) { const near = pts.filter(b => b !== a).sort((p, q) => p.distanceTo(a) - q.distanceTo(a)).slice(0, 3); for (const b of near) seg.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3ad8f0, transparent: true, opacity: 0.6 })));
    for (const p of pts) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), basic(0x7af0ff)); n.position.copy(p); group.add(n); }
    // 빛나는 여포 (림프구가 모인 곳)
    for (let k = 0; k < 6; k++) {
      const x = -30 + k * 12, y = R(4, 10), z = R(-24, -14), r = R(2.5, 4);
      const f = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), toon(0x2a5aa0)); add(f, x, y, z);
      const core = glow(0x7ad8ff, r * 2.6, x, y, z + r * 0.6, 0.55); const ph = R(0, 6);
      anim.push(F => { core.material.opacity = 0.4 + (Math.floor(F / 8 + ph) % 2) * 0.2; });
    }
    // 떠다니는 림프구
    for (let k = 0; k < 18; k++) {
      const c = sphere(R(0.3, 0.55), toon(0xeef4ff), 14); const n = sphere(0.7, toon(0x7a5ad8), 10); n.scale.setScalar(c.geometry.parameters.radius * 0.95); n.position.set(0.08, 0.05, 0.12); c.add(n);
      add(c, R(-22, 22), R(1, 12), R(-12, -4)); const sp = R(0.008, 0.02) * (k % 2 ? 1 : -1), ph = R(0, 6);
      anim.push(F => { c.position.x += sp; c.position.y += Math.sin(F * 0.02 + ph) * 0.005; if (Math.abs(c.position.x) > 24) c.position.x = -Math.sign(c.position.x) * 23.9; });
    }
    for (const x of [-11, 11]) { const p = part(new THREE.CylinderGeometry(0.35, 0.5, 10, 10), toon(0x1a3a6a)); add(p, x, 5, -6); glow(0x3af0ff, 2.4, x, 10.2, -6); }
  }

  if (S.id === 'marrow') {
    floor(floorTex((g, s) => { g.fillStyle = '#f0dcb4'; g.fillRect(0, 0, s, s); g.fillStyle = '#d8b884'; for (const [x, y, r] of [[24, 30, 12], [88, 40, 9], [60, 96, 14], [110, 110, 7], [20, 100, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }));
    const bone = toon(0xf4e4c0), bone2 = toon(0xe0c898);
    // 해면뼈 기둥과 아치
    for (let k = 0; k < 22; k++) {
      const x = R(-40, 40), z = R(-26, -6), h = R(8, 18);
      add(tube([[x, -0.5, z], [x + R(-2, 2), h * 0.4, z + R(-1, 1)], [x + R(-3, 3), h, z + R(-1, 1)]], R(0.4, 0.9) * (z < -15 ? 1.6 : 1), k % 2 ? bone : bone2, 16));
      if (k % 2) add(tube([[x, h * 0.6, z], [x + 3, h * 0.75 + 1.5, z - 1], [x + 6.5, h * 0.55, z - 0.5]], 0.35, bone2, 16));
    }
    // 붉은 골수와 태어나는 혈구들
    const marrow = [toon(0xd8404a), toon(0xe86a5a), toon(0xc0303a)];
    for (let k = 0; k < 30; k++) add(sphere(R(0.8, 2.2), marrow[k % 3], 14), R(-40, 40), R(-0.5, 2.5), R(-28, -10));
    for (let k = 0; k < 14; k++) {
      const st = sphere(R(0.35, 0.6), toon(0xfff0f8), 14); const n = sphere(1, toon(0xd88ad8), 10); n.scale.setScalar(st.geometry.parameters.radius * 0.6); n.position.z = st.geometry.parameters.radius * 0.5; st.add(n);
      add(st, R(-20, 20), R(1, 10), R(-11, -4)); const ph = R(0, 6), sp = R(0.006, 0.014);
      anim.push(F => { st.position.y += sp; if (st.position.y > 12) st.position.y = 0; st.position.x += Math.sin(F * 0.015 + ph) * 0.004; });
    }
    glow(0xffd890, 26, -6, 12, -38, 0.6);
  }

  return { group, update: F => { for (const a of anim) a(F); } };
}
