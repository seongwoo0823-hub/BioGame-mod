// 바이오 월드 · 4단계 구조물: 세포 군락 마을 · 버려진 연구소 · 균류 탑 · 화석 갱도 · 열수구 신전
// 구조물은 씨앗값으로 정해진 자리(격자 칸마다 하나)에 생기고, 청크를 만들 때 그 청크에 걸친 부분만 찍어요.

const hash = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rng = seed => { let s = (seed * 4294967296) >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 종류별: 격자 크기, 생길 수 있는 바이오옴, 생길 확률, 크기(반지름)
export const STYPES = {
  village: {name: '세포 군락 마을', cell: 352, biomes: [0, 1], p: .85, r: 26, k: 1},
  lab: {name: '버려진 연구소', cell: 240, biomes: [0, 1, 2, 3, 5, 6, 7], p: .7, r: 9, k: 2},
  tower: {name: '균류 탑', cell: 480, biomes: [2], p: 1, r: 7, k: 3, boss: 'fguard', genome: 331},
  mine: {name: '화석 갱도', cell: 480, biomes: [3], p: 1, r: 70, k: 4, boss: 'fgiant', genome: 332},
  temple: {name: '열수구 신전', cell: 480, biomes: [4], p: 1, r: 13, k: 5, boss: 'veel', genome: 333},
  fortress: {name: '혈류 요새', cell: 208, biomes: [8], p: 1, r: 34, k: 6, boss: 'rtgolem', genome: 338},
  altar: {name: '고대 핵막 제단', cell: 640, biomes: [0, 1, 2, 3, 4, 5, 6, 7], p: 1, r: 12, k: 7},
};

// 격자 칸 (gx, gz)의 구조물 계획(없으면 null) — 캐시
export function planAt(W, type, gx, gz) {
  const ck = type + ':' + gx + ':' + gz; if (W.splans.has(ck)) return W.splans.get(ck);
  const T = STYPES[type], C = T.cell, m = Math.min(80, C / 4), sd = (W.seed % 99991) + T.k * 7919;
  let plan = null;
  if (hash(gx + sd, gz - sd, 3) < T.p) for (let i = 0; i < 10 && !plan; i++) {
    const x = Math.floor(gx * C + m + hash(gx, gz, sd + i * 17) * (C - 2 * m)), z = Math.floor(gz * C + m + hash(gz, gx, sd + i * 29) * (C - 2 * m));
    if (!T.biomes.includes(W.biomeAt(x, z))) continue;
    const h = W.heightAt(x, z);
    if (type === 'temple' && h > W.sea - 10) continue;
    if (type !== 'temple' && type !== 'fortress' && type !== 'altar' && h < W.sea + 1) continue;
    if (type === 'village' && [[-14, -14], [14, -14], [-14, 14], [14, 14]].some(([a, b]) => W.heightAt(x + a, z + b) < W.sea + 1 || Math.abs(W.heightAt(x + a, z + b) - h) > 7)) continue;
    plan = BUILD[type].plan(W, x, z, rng(hash(x, z, sd)));
    plan.type = type; plan.id = ck; plan.cx = x; plan.cz = z; plan.name = T.name;
  }
  W.splans.set(ck, plan); return plan;
}
// 위치 근처의 구조물 목록
export function structsNear(W, x, z, cells = 2, types = Object.keys(STYPES)) {
  const out = [];
  for (const type of types) { const C = STYPES[type].cell, gx = Math.floor(x / C), gz = Math.floor(z / C);
    for (let a = -cells; a <= cells; a++) for (let b = -cells; b <= cells; b++) { const p = planAt(W, type, gx + a, gz + b); if (p) out.push(p); } }
  return out;
}

// 청크 하나에 걸친 구조물들을 찍기
export function stampStructures(W, cx, cz, d, IDX, CS, CH) {
  const x0 = cx * CS, z0 = cz * CS;
  for (const type in STYPES) {
    const T = STYPES[type], C = T.cell;
    for (let gx = Math.floor((x0 - T.r) / C); gx <= Math.floor((x0 + CS + T.r) / C); gx++)
      for (let gz = Math.floor((z0 - T.r) / C); gz <= Math.floor((z0 + CS + T.r) / C); gz++) {
        const p = planAt(W, type, gx, gz); if (!p) continue;
        const [bx0, bz0, bx1, bz1] = p.box; if (bx1 < x0 || bx0 >= x0 + CS || bz1 < z0 || bz0 >= z0 + CS) continue;
        const put = (x, y, z, id) => { const lx = x - x0, lz = z - z0; if (lx < 0 || lz < 0 || lx >= CS || lz >= CS || y < 1 || y >= CH) return; d[IDX(lx, y, lz)] = id; };
        const get = (x, y, z) => { const lx = x - x0, lz = z - z0; if (lx < 0 || lz < 0 || lx >= CS || lz >= CS || y < 0 || y >= CH) return -1; return d[IDX(lx, y, lz)]; };
        const inC = (x, z) => x >= x0 && x < x0 + CS && z >= z0 && z < z0 + CS;
        BUILD[type].build(W, p, {put, get, inC, x0, z0, x1: x0 + CS - 1, z1: z0 + CS - 1});
      }
  }
}

const key = (x, y, z) => x + ',' + y + ',' + z;
// 땅 고르기: 발판 아래를 흙으로 채우고 위를 비움
function level(W, B, x, z, y, fill, clearH) { const g = W.heightAt(x, z); for (let yy = Math.min(g, y - 1); yy < y; yy++) B.put(x, yy, z, fill); for (let yy = y; yy < y + clearH; yy++) B.put(x, yy, z, 0); }

const BUILD = {
  /* ── 고대 핵막 제단: 땅속 깊은 곳의 방. 가운데 제단 + 핵공 기둥 4개 ── */
  altar: {
    plan(W, cx, cz) { const yf = 14; return {box: [cx - 11, cz - 11, cx + 11, cz + 11], yf, altar: {x: cx, y: yf, z: cz}, pillars: [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([a, b]) => ({x: cx + a, y: yf + 2, z: cz + b}))}; },
    build(W, p, B) {
      const {cx, cz, yf} = p, M = 81;
      for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const x = cx + a, z = cz + b; if (!B.inC(x, z)) continue; const e = Math.max(Math.abs(a), Math.abs(b));
        for (let y = yf - 2; y <= yf + 8; y++) { let id = 0; if (e === 9 || y <= yf - 1 || y === yf + 8) id = M; if (y === yf - 1 && e < 8 && (Math.abs(a) + Math.abs(b)) % 4 === 0) id = 23; B.put(x, y, z, id); }
        if (e === 8 && (a + b) % 4 === 0) B.put(x, yf + 4, z, 22); }
      // 바닥 아래 빛 (유리 밑 램프)
      for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) if ((Math.abs(a) + Math.abs(b)) % 4 === 0) B.put(cx + a, yf - 2, cz + b, 22);
      // 가운데 제단 단 (3×3 위 제단)
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) B.put(cx + a, yf - 1, cz + b, M);
      B.put(cx, yf, cz, 78);
      for (const q of p.pillars) { B.put(q.x, yf, q.z, M); B.put(q.x, yf + 1, q.z, M); B.put(q.x, yf + 2, q.z, 79); }
      // 보물·일지
      B.put(cx + 7, yf, cz - 7, 26); if (B.inC(cx + 7, cz - 7)) W.loot[key(cx + 7, yf, cz - 7)] = 'altar';
      B.put(cx - 7, yf, cz + 7, 62);
    }
  },
  /* ── 혈류 요새: 혈장 바다 위 기둥에 선 큰 방(역전사 효소 골렘) + 다리 4개 + 감시탑 4개 ── */
  fortress: {
    plan(W, cx, cz, R) { const yd = W.sea + 12; return {box: [cx - 32, cz - 32, cx + 32, cz + 32], yd, boss: {x: cx + .5, y: yd, z: cz + .5}, seed: R()}; },
    build(W, p, B) {
      const {cx, cz, yd} = p, F = 73, NEST = ['phage', 'pyro', 'phage', 'pyro'];
      const col = (x, z, top) => { for (let y = top; y > 1; y--) { const c = B.get(x, y, z); if (c > 0 && c !== 67 && y < top - 1) break; B.put(x, y, z, F); } };
      // 큰 방 21×21, 벽 높이 9
      for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) { const x = cx + a, z = cz + b; if (!B.inC(x, z)) continue; const e = Math.max(Math.abs(a), Math.abs(b));
        B.put(x, yd - 1, z, (a + b) % 7 === 0 && e < 9 ? 72 : F);
        for (let k = 0; k <= 10; k++) { let id = 0; if (e === 10) { id = F; if (k >= 0 && k <= 3 && (Math.abs(a) <= 1 || Math.abs(b) <= 1)) id = 0; if (k === 5 && (a + b) % 4 === 0 && (Math.abs(a) > 1 && Math.abs(b) > 1)) id = 23; } if (k === 10) id = (Math.abs(a) % 5 === 0 && Math.abs(b) % 5 === 0) ? 72 : F; B.put(x, yd + k, z, id); }
        if (e === 10 && (Math.abs(a) + Math.abs(b)) % 2 === 0) B.put(x, yd + 11, z, F);
        if ((Math.abs(a) % 5 === 0 && Math.abs(b) % 5 === 0) || e === 10 && (a % 5 === 0 || b % 5 === 0)) col(x, z, yd - 2); }
      for (const [a, b] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) for (let k = 0; k < 10; k++) B.put(cx + a, yd + k, cz + b, k === 6 ? 72 : F);
      // 다리 4개 (3칸 폭, 난간) + 감시탑 (7×7, 높이 8)
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      dirs.forEach(([dx, dz], n) => {
        for (let t = 11; t <= 22; t++) for (let w = -2; w <= 2; w++) { const x = cx + dx * t + dz * w, z = cz + dz * t + dx * w; if (!B.inC(x, z)) continue;
          for (let k = 0; k <= 4; k++) B.put(x, yd + k, z, 0);
          B.put(x, yd - 1, z, F); if (Math.abs(w) === 2) B.put(x, yd, z, F); if (t % 4 === 0 && w === 0) col(x, z, yd - 2); }
        const tx = cx + dx * 26, tz = cz + dz * 26;
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = tx + a, z = tz + b; if (!B.inC(x, z)) continue; const e = Math.max(Math.abs(a), Math.abs(b));
          B.put(x, yd - 1, z, F); for (let k = 0; k <= 8; k++) { let id = 0; if (e === 3) { id = F; const door = (dx && a === -3 * dx && Math.abs(b) <= 1) || (dz && b === -3 * dz && Math.abs(a) <= 1); if (door && k <= 2) id = 0; } if (k === 8) id = F; B.put(x, yd + k, z, id); }
          if (e === 3 && (a + b) % 2 === 0) B.put(x, yd + 9, z, F); if (e === 3 && Math.abs(a) === 3 && Math.abs(b) === 3) col(x, z, yd - 2); }
        B.put(tx, yd + 7, tz, 72); B.put(tx, yd, tz, 63); if (B.inC(tx, tz)) W.nests[key(tx, yd, tz)] = NEST[n];
        const lx = tx + (dz ? 2 : 0), lz = tz + (dx ? 2 : 0); B.put(lx, yd, lz, 26); if (B.inC(lx, lz)) W.loot[key(lx, yd, lz)] = 'fortress';
      });
      // 보스 방 안 보물
      B.put(cx + 8, yd, cz + 8, 26); if (B.inC(cx + 8, cz + 8)) W.loot[key(cx + 8, yd, cz + 8)] = 'fortress';
    }
  },
  /* ── 세포 군락 마을: 둥근 세포 집 4채, 십자 길, 체액 샘, 당분 밭 2곳, 주민 ── */
  village: {
    plan(W, cx, cz, R) {
      const y = W.heightAt(cx, cz), houses = [], profs = ['vribo', 'venzyme', 'vbuilder', 'varchivist'];
      for (let i = 0, q = [[-9, -9], [9, -9], [-9, 9], [9, 9]]; i < 4; i++) { const [a, b] = q[i]; const hx = cx + a, hz = cz + b; houses.push({x: hx, z: hz, y: Math.max(W.sea + 1, W.heightAt(hx, hz)), door: b < 0 ? 1 : -1, prof: profs[(i + Math.floor(R() * 4)) % 4]}); }
      const farms = [{x: cx + 3, z: cz - 21}, {x: cx - 9, z: cz + 15}].map(f => ({...f, y: Math.max(W.sea + 1, W.heightAt(f.x + 3, f.z + 3))}));
      const villagers = houses.map(h => ({type: h.prof, x: h.x + .5, y: h.y, z: h.z + .5})); villagers.push({type: profs[Math.floor(R() * 4)], x: cx + 2.5, y: y + 1, z: cz + 2.5});
      return {box: [cx - 24, cz - 24, cx + 24, cz + 24], y, houses, farms, villagers, R: R()};
    },
    build(W, p, B) {
      const {cx, cz} = p;
      // 길 (지형을 따라)
      for (let t = -22; t <= 22; t++) for (let w = -1; w <= 1; w++) for (const [x, z] of [[cx + t, cz + w], [cx + w, cz + t]]) { if (!B.inC(x, z)) continue; const g = W.heightAt(x, z); if (g < W.sea) continue; B.put(x, g, z, 54); for (let k = 1; k < 4; k++) if (B.get(x, g + k, z) !== 0 && B.get(x, g + k, z) !== 10) B.put(x, g + k, z, 0); }
      // 체액 샘
      const y = p.y; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = cx + a, z = cz + b; level(W, B, x, z, y + 1, 2, 11); const edge = Math.max(Math.abs(a), Math.abs(b));
        if (edge <= 1) { B.put(x, y, z, 10); B.put(x, y - 1, z, 10); B.put(x, y - 2, z, 53); } else if (edge === 2) { B.put(x, y, z, 53); B.put(x, y + 1, z, 53); } else B.put(x, y, z, 54); }
      for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { B.put(cx + a, y + 2, cz + b, 53); B.put(cx + a, y + 3, cz + b, 22); }
      // 집: 둥근 세포 (막 껍질 + 핵 모양 등)
      for (const h of p.houses) {
        for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const x = h.x + a, z = h.z + b; if (!B.inC(x, z) || a * a + b * b > 30) continue; level(W, B, x, z, h.y, 2, 12);
          for (let k = -1; k <= 6; k++) { const yy = h.y + k, d = Math.hypot(a, b, k * .92);
            if (k === -1) { if (d < 4.9) B.put(x, yy, z, 54); continue; }
            if (d >= 3.8 && d < 4.9) B.put(x, yy, z, 53); else if (d < 3.8) B.put(x, yy, z, 0); } }
        // 문 (길 쪽), 창문, 안쪽 살림
        for (let k = 0; k < 2; k++) for (let s = 3; s <= 5; s++) B.put(h.x, h.y + k, h.z + h.door * s, 0);
        for (const [a, b] of [[4, 0], [-4, 0], [0, -4 * h.door]]) B.put(h.x + a, h.y + 2, h.z + b, 23);
        B.put(h.x, h.y + 4, h.z, 22);
        B.put(h.x + 2, h.y, h.z - h.door * 2, 34); B.put(h.x - 2, h.y, h.z - h.door * 2, 26); B.put(h.x - 2, h.y, h.z, 24);
        if (B.inC(h.x - 2, h.z - h.door * 2)) W.loot[key(h.x - 2, h.y, h.z - h.door * 2)] = 'house';
      }
      // 당분 밭 (7×7, 가운데 물길)
      for (const f of p.farms) for (let a = -1; a <= 7; a++) for (let b = -1; b <= 7; b++) { const x = f.x + a, z = f.z + b; if (!B.inC(x, z)) continue; level(W, B, x, z, f.y + 1, 2, 10);
        if (a === -1 || a === 7 || b === -1 || b === 7) B.put(x, f.y, z, 12); else if (a === 3) B.put(x, f.y, z, 10); else { B.put(x, f.y, z, 55); B.put(x, f.y + 1, z, 56); } }
    }
  },
  /* ── 버려진 연구소: 판자 건물, 깨진 유리, 실험대(연구 일지), 보관함 ── */
  lab: {
    plan(W, cx, cz, R) { return {box: [cx - 8, cz - 7, cx + 8, cz + 7], y: W.heightAt(cx, cz) + 1, seed: R()}; },
    build(W, p, B) {
      const {cx, cz, y} = p, R = rng(p.seed);
      for (let a = -8; a <= 8; a++) for (let b = -7; b <= 7; b++) if (Math.abs(a) > 5 || Math.abs(b) > 4) { const x = cx + a, z = cz + b; if (!B.inC(x, z)) continue; const g = W.heightAt(x, z); if (Math.abs(g + 1 - y) <= 3) { level(W, B, x, z, y, 2, 12); B.put(x, y - 1, z, 1); } else for (let k = g + 1; k < g + 12; k++) B.put(x, k, z, 0); }
      for (let a = -5; a <= 5; a++) for (let b = -4; b <= 4; b++) {
        const x = cx + a, z = cz + b, r1 = R(), r2 = R(); if (!B.inC(x, z)) continue; level(W, B, x, z, y, 2, 12);
        B.put(x, y - 1, z, Math.abs(a) <= 4 && Math.abs(b) <= 3 ? 7 : 2);
        if (Math.abs(a) > 4 || Math.abs(b) > 3) continue;
        const wall = Math.abs(a) === 4 || Math.abs(b) === 3, corner = Math.abs(a) === 4 && Math.abs(b) === 3;
        for (let k = 0; k < 4; k++) { let id = 0; if (corner) id = 12; else if (wall) id = (k === 1 || k === 2) && (a + b) % 2 === 0 ? (r1 < .45 ? 0 : 23) : 13; B.put(x, y + k, z, id); }
        B.put(x, y + 4, z, r2 < .12 ? 0 : 7);
      }
      B.put(cx, y, cz - 3, 0); B.put(cx, y + 1, cz - 3, 0);
      B.put(cx - 3, y, cz + 2, 62); B.put(cx - 2, y, cz + 2, 62); B.put(cx + 3, y, cz + 2, 26); B.put(cx + 3, y, cz - 1, 25); B.put(cx, y + 3, cz, 22);
      if (B.inC(cx + 3, cz + 2)) W.loot[key(cx + 3, y, cz + 2)] = 'lab';
    }
  },
  /* ── 균류 탑: 4층 원통 탑, 층마다 감염 둥지, 꼭대기에 균류 수호자 ── */
  tower: {
    plan(W, cx, cz, R) { const y = W.heightAt(cx, cz) + 1; return {box: [cx - 7, cz - 7, cx + 7, cz + 7], y, boss: {x: cx + .5, y: y + 24, z: cz + .5}}; },
    build(W, p, B) {
      const {cx, cz, y} = p, NEST = ['infected', 'radiolarian', 'wraith'];
      for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) {
        const x = cx + a, z = cz + b, d = Math.hypot(a, b); if (!B.inC(x, z) || d > 6.4) continue;
        if (d > 5.6) { for (let k = 0; k <= 30; k++) B.put(x, y + k, z, 0); continue; }
        const g = W.heightAt(x, z); for (let yy = Math.min(g, y - 2); yy < y - 1; yy++) B.put(x, yy, z, 57);
        for (let k = -1; k <= 26; k++) {
          const yy = y + k; let id = 0;
          if (d > 4.6) { if (k <= 23) id = (k % 6 === 3 && (Math.abs(a) < .5 || Math.abs(b) < .5)) ? 23 : 57; else if (k === 24 && (Math.round(Math.atan2(b, a) * 4) & 1)) id = 57; else if (k === 25 && hash(x, z, 25) < .4) id = 28; else id = 0; }
          else if ((k + 1) % 6 === 0 || k === -1) id = 57; // 층 바닥
          B.put(x, yy, z, id);
        }
      }
      // 계단과 구멍
      for (let f = 0; f < 4; f++) { const sy = y + 6 * f, dir = f % 2 ? -1 : 1, zs = f % 2 ? [-3, -2] : [2, 3];
        for (let i = 0; i < 6; i++) { const x = cx + dir * (-3 + i); for (const dz of zs) { const z = cz + dz; B.put(x, sy + i, z, 57); if (i >= 1 && i <= 4) for (let k = i + 1; k <= 5; k++) B.put(x, sy + k, z, 0); } } }
      for (let k = 0; k < 3; k++) { B.put(cx, y + k - (k ? 0 : 0), cz - 5, 0); B.put(cx, y + 1, cz - 5, 0); }
      B.put(cx, y, cz - 5, 0); B.put(cx, y + 1, cz - 5, 0); B.put(cx + 3, y + 2, cz - 3, 22); B.put(cx - 3, y + 2, cz + 0, 22);
      for (let f = 0; f <= 3; f++) { B.put(cx, y + 6 * f + 4, cz, 22); B.put(cx + 4, y + 6 * f + 3, cz, 22); B.put(cx - 4, y + 6 * f + 3, cz, 22); }
      for (let f = 1; f <= 3; f++) { const sy = y + 6 * f; B.put(cx, sy, cz, 63); if (B.inC(cx, cz)) W.nests[key(cx, sy, cz)] = NEST[f - 1]; }
      B.put(cx - 3, y + 18, cz - 1, 26); if (B.inC(cx - 3, cz - 1)) W.loot[key(cx - 3, y + 18, cz - 1)] = 'tower';
    }
  },
  /* ── 화석 갱도: 사막 아래 계단 → 미로(함정·둥지·화석) → 화석 거인의 방 ── */
  mine: {
    plan(W, cx, cz, R) {
      const s = W.heightAt(cx, cz) + 1, y0 = Math.max(14, s - 18), D = s - y0, mx0 = cx + D + 1, mz0 = cz - 18;
      // 미로 (9×9 칸, 깊이 우선)
      const N = 9, open = new Set(), seen = new Set(['0,4']), st = [[0, 4]], deg = {};
      while (st.length) { const [i, j] = st[st.length - 1]; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(a + ',' + b));
        if (!nb.length) { st.pop(); continue; } const [a, b] = nb[Math.floor(R() * nb.length)]; seen.add(a + ',' + b); open.add([i, j, a, b].join(',')); open.add([a, b, i, j].join(',')); st.push([a, b]); }
      for (let k = 0; k < 10; k++) { const i = Math.floor(R() * (N - 1)), j = Math.floor(R() * N); open.add([i, j, i + 1, j].join(',')); open.add([i + 1, j, i, j].join(',')); }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) deg[i + ',' + j] = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => open.has([i, j, i + a, j + b].join(','))).length;
      const cells = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!(i === 0 && j === 4) && !(i === N - 1 && j === 4)) cells.push([i, j]);
      const ends = cells.filter(([i, j]) => deg[i + ',' + j] === 1), mids = cells.filter(([i, j]) => deg[i + ',' + j] > 1);
      const pickN = (arr, n) => { const a = [...arr], o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(R() * a.length), 1)[0]); return o; };
      const traps = pickN(ends, Math.min(4, Math.ceil(ends.length / 2))), loots = pickN(ends.filter(e => !traps.includes(e)), 3), pits = pickN(mids, 3), nests = pickN(mids.filter(e => !pits.includes(e)), 2);
      const rx = mx0 + 37, boss = {x: rx + 7.5, y: y0, z: cz + .5};
      return {box: [cx - 3, mz0 - 1, rx + 15, mz0 + 37], s, y0, D, mx0, mz0, rx, open, traps, loots, pits, nests, boss, seed: R()};
    },
    build(W, p, B) {
      const {cx, cz, s, y0, D, mx0, mz0, rx} = p, R = rng(p.seed);
      // 입구 오두막 + 계단
      for (let i = -2; i <= D; i++) for (let w = -2; w <= 2; w++) { const x = cx + i, z = cz + w; if (!B.inC(x, z)) continue; const top = s - Math.max(0, i);
        for (let yy = top - 1; yy <= top + 4; yy++) { const wall = Math.abs(w) === 2 || i === -2 || yy === top - 1 || yy === top + 4; B.put(x, yy, z, wall ? (yy === top + 4 && i < 2 ? 58 : 58) : 0); }
        if (i <= 0 && Math.abs(w) <= 1) { B.put(x, s + 4, z, 58); } }
      for (let k = 0; k < 3; k++) for (let w = -1; w <= 1; w++) B.put(cx - 2, s + k, cz + w, k < 2 && w === 0 ? 0 : 58);
      B.put(cx - 2, s, cz, 0); B.put(cx - 2, s + 1, cz, 0); B.put(cx + 1, s + 3, cz + 1, 22);
      // 미로 상자
      const isWall = (gx, gz) => {
        if (gx % 4 && gz % 4) return false; if (!(gx % 4) && !(gz % 4)) return true;
        if (!(gx % 4)) { const i = gx / 4, j = Math.floor(gz / 4); if (gx === 0) return !(j === 4); if (gx === 36) return !(j === 4); return !p.open.has([i - 1, j, i, j].join(',')); }
        const j = gz / 4, i = Math.floor(gx / 4); if (gz === 0 || gz === 36) return true; return !p.open.has([i, j - 1, i, j].join(','));
      };
      for (let gx = 0; gx <= 36; gx++) for (let gz = 0; gz <= 36; gz++) { const x = mx0 + gx, z = mz0 + gz; if (!B.inC(x, z)) continue; const w = isWall(gx, gz);
        B.put(x, y0 - 1, z, 58); B.put(x, y0 + 3, z, 58); for (let k = 0; k < 3; k++) B.put(x, y0 + k, z, w ? (hash(x, z, k) < .07 ? 65 : 58) : 0); }
      const cellC = ([i, j]) => [mx0 + 4 * i + 2, mz0 + 4 * j + 2];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2 === 0) { const x = mx0 + 4 * i + 2, z = mz0 + 4 * j + 2; B.put(x, y0 + 3, z, 22); }
      for (const c of p.traps) { const [x, z] = cellC(c); B.put(x, y0, z, 41); B.put(x + 1, y0, z, 52); if (B.inC(x + 1, z)) W.facing[key(x + 1, y0, z)] = 1; B.put(x - 1, y0 + 2, z, 22); }
      for (const c of p.loots) { const [x, z] = cellC(c); B.put(x, y0, z, 26); if (B.inC(x, z)) W.loot[key(x, y0, z)] = 'mine'; }
      for (const c of p.pits) { const [x, z] = cellC(c); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) { B.put(x + a, y0 - 1, z + b, 11); B.put(x + a, y0 - 2, z + b, 58); } }
      for (const [k, c] of p.nests.entries()) { const [x, z] = cellC(c); B.put(x, y0, z, 63); if (B.inC(x, z)) W.nests[key(x, y0, z)] = k ? 'mite' : 'infected'; }
      // 화석 거인의 방
      for (let a = 0; a <= 15; a++) for (let b = -7; b <= 7; b++) { const x = rx + a, z = cz + b; if (!B.inC(x, z)) continue;
        for (let k = -1; k <= 8; k++) { const wall = a === 15 || Math.abs(b) === 7 || k === -1 || k === 8 || (a === 0 && !(Math.abs(b) <= 1 && k < 3)); B.put(x, y0 + k, z, wall ? (k === -1 ? 59 : 58) : 0); }
        if ((a === 3 || a === 12) && (b === -4 || b === 4)) for (let k = 0; k < 8; k++) B.put(x, y0 + k, z, 59); }
      for (const [a, b] of [[3, -3], [12, -3], [3, 3], [12, 3]]) B.put(rx + a, y0 + 5, cz + b, 22);
      for (let k = 0; k < 3; k++) for (let b = -1; b <= 1; b++) B.put(rx, y0 + k, cz + b, 0);
      if (R() < 2) { B.put(rx + 13, y0, cz, 26); if (B.inC(rx + 13, cz)) W.loot[key(rx + 13, y0, cz)] = 'mine'; }
    }
  },
  /* ── 열수구 신전: 깊은 바닷속, 천장 아래 공기층, 열수 분출구, 열수구 해룡 ── */
  temple: {
    plan(W, cx, cz, R) { const yb = W.heightAt(cx, cz) + 1; return {box: [cx - 12, cz - 12, cx + 12, cz + 12], yb, boss: {x: cx + .5, y: yb + 3, z: cz + .5}}; },
    build(W, p, B) {
      const {cx, cz, yb} = p;
      for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) {
        const x = cx + a, z = cz + b, e = Math.max(Math.abs(a), Math.abs(b)); if (!B.inC(x, z)) continue;
        const g = W.heightAt(x, z); for (let yy = Math.min(g, yb - 2); yy < yb - 1; yy++) B.put(x, yy, z, 60);
        if (e >= 10) { if (e === 10) { B.put(x, yb - 1, z, 60); B.put(x, yb, z, 61); } else B.put(x, yb - 1, z, 60); continue; }
        B.put(x, yb - 1, z, (a + b) % 5 === 0 ? 60 : 61);
        for (let k = 0; k <= 11; k++) { const yy = yb + k; let id = 10;
          if (e === 9 && k <= 8) id = (k === 4 && (a + b) % 3 === 0) ? 23 : 61;
          else if (k === 9) id = 61;
          else if (k >= 10) id = e <= 5 ? (k === 11 && e === 0 ? 64 : 61) : (yy <= W.sea ? 10 : 0);
          else if (k === 8) id = 0; // 천장 아래 공기층
          else if ((Math.abs(a) === 5 && Math.abs(b) === 5)) id = 60;
          if (yy > W.sea && id === 10) id = 0;
          B.put(x, yy, z, id); }
      }
      for (let k = 0; k < 3; k++) for (let a = -1; a <= 1; a++) B.put(cx + a, yb + k, cz - 9, 10);
      for (const [a, b] of [[-6, 0], [6, 0], [0, 6], [-3, -6], [3, -6]]) B.put(cx + a, yb - 1, cz + b, 64);
      B.put(cx, yb, cz + 7, 26); if (B.inC(cx, cz + 7)) W.loot[key(cx, yb, cz + 7)] = 'temple';
    }
  }
};
