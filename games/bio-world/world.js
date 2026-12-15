// 바이오 월드 · 세계 생성(노이즈·바이오옴·동굴·광맥·나무) + 청크 메시 만들기
import * as THREE from 'three';
import {BLOCKS, tileUV, isOpaque, isLiquid, atlasTexture, DEVICES} from './blocks.js';
import {stampStructures} from './structures.js';

export const CS = 16, CH = 128, SEA = 44;
const IDX = (x, y, z) => (y * CS + z) * CS + x;

/* ── 노이즈 (심플렉스, 씨앗값으로 섞음) ── */
function makeNoise(seed) {
  const p = new Uint8Array(512), r = (() => { let s = seed >>> 0 || 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const q = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } for (let i = 0; i < 512; i++) p[i] = q[i & 255];
  const g3 = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]];
  const F2 = .5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  function n2(xin, yin) {
    const s = (xin + yin) * F2, i = Math.floor(xin + s), j = Math.floor(yin + s), t = (i + j) * G2, x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1, x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255;
    let n = 0; for (const [xx, yy, gi] of [[x0, y0, p[ii + p[jj]] % 12], [x1, y1, p[ii + i1 + p[jj + j1]] % 12], [x2, y2, p[ii + 1 + p[jj + 1]] % 12]]) { let tt = .5 - xx * xx - yy * yy; if (tt > 0) { tt *= tt; n += tt * tt * (g3[gi][0] * xx + g3[gi][1] * yy); } }
    return 70 * n;
  }
  function n3(x, y, z) {
    const F3 = 1 / 3, G3 = 1 / 6, s = (x + y + z) * F3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) * G3;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t; let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } }
    else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
    const c = [[x0, y0, z0, 0, 0, 0], [x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3, i1, j1, k1], [x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3, i2, j2, k2], [x0 - 1 + .5, y0 - 1 + .5, z0 - 1 + .5, 1, 1, 1]];
    const ii = i & 255, jj = j & 255, kk = k & 255; let n = 0;
    for (const [xx, yy, zz, a, b, cc] of c) { let tt = .6 - xx * xx - yy * yy - zz * zz; if (tt > 0) { const g = g3[p[ii + a + p[jj + b + p[kk + cc]]] % 12]; tt *= tt; n += tt * tt * (g[0] * xx + g[1] * yy + g[2] * zz); } }
    return 32 * n;
  }
  return {n2, n3};
}
const fbm = (n, x, y, o = 4) => { let a = 1, f = 1, s = 0, t = 0; for (let i = 0; i < o; i++) { s += n(x * f, y * f) * a; t += a; a *= .5; f *= 2; } return s / t; };
const hash = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ── 바이오옴 ── */
export const BIOMES = [
  {name: '상피 초원', top: 1, fill: 2, base: 52, amp: 7},
  {name: '엽록 숲', top: 1, fill: 2, base: 54, amp: 10, trees: .045},
  {name: '균사 습지', top: 8, fill: 2, base: 47, amp: 3, mush: .02},
  {name: '석회 사막', top: 6, fill: 6, base: 51, amp: 6, deep: 7},
  {name: '체액 바다', top: 6, fill: 6, base: 30, amp: 6},
  {name: '결정 설원', top: 9, fill: 2, base: 56, amp: 9, trees: .006},
  {name: '적혈 협곡', top: 30, fill: 30, base: 60, amp: 22, deep: 30},
  {name: '신경 고원', top: 33, fill: 3, base: 68, amp: 14},
  {name: '혈류 차원', top: 68, fill: 69, base: 38, amp: 18},
  {name: '원형질 심연', top: 85, fill: 84, base: 64, amp: 2},
];

export class World {
  constructor(seed, diffs) {
    this.seed = seed; this.N = makeNoise(seed); this.N2 = makeNoise(seed * 7 + 3); this.N3 = makeNoise(seed * 13 + 11);
    this.chunks = new Map(); this.diffs = diffs || {}; // diffs: {"cx,cz": {idx: id}}
    this.sea = SEA; this.splans = new Map(); this.loot = {}; this.nests = {}; this.facing = {}; this.devs = new Set();
  }
  key(cx, cz) { return cx + ',' + cz; }
  biomeAt(x, z) {
    const t = fbm(this.N2.n2, x / 520, z / 520, 2), h = fbm(this.N3.n2, x / 460 + 40, z / 460, 2), c = this.N.n2(x / 700, z / 700);
    if (c < -.42) return 4; // 바다
    if (t > .42 && h < -.1) return 6; if (t > .35) return 3; if (t < -.45) return 5;
    if (h > .38 && t < .1) return 7; if (h > .2) return 2; if (h < -.25) return 0; return 1;
  }
  heightAt(x, z) {
    // 주변 바이오옴 높이를 부드럽게 섞음
    let base = 0, amp = 0, w = 0;
    for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) { const b = BIOMES[this.biomeAt(x + dx, z + dz)], k = dx || dz ? .6 : 1.6; base += b.base * k; amp += b.amp * k; w += k; }
    base /= w; amp /= w;
    return Math.round(base + fbm(this.N.n2, x / 90, z / 90, 4) * amp + this.N.n2(x / 26, z / 26) * 1.5);
  }
  generate(cx, cz) {
    const d = new Uint8Array(CS * CS * CH), x0 = cx * CS, z0 = cz * CS, hm = new Int16Array(CS * CS), bm = new Uint8Array(CS * CS);
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) { const wx = x0 + x, wz = z0 + z; hm[z * CS + x] = this.heightAt(wx, wz); bm[z * CS + x] = this.biomeAt(wx, wz); }
    // 동굴 노이즈는 4칸 간격으로 재고 사이를 메움
    const S = 4, gx = CS / S + 1, gy = CH / S + 1, cave = new Float32Array(gx * gx * gy);
    for (let iy = 0; iy < gy; iy++) for (let iz = 0; iz < gx; iz++) for (let ix = 0; ix < gx; ix++) {
      const wx = x0 + ix * S, wy = iy * S, wz = z0 + iz * S;
      const a = this.N.n3(wx / 42, wy / 28, wz / 42), b = this.N2.n3(wx / 42, wy / 28, wz / 42), ch = this.N3.n3(wx / 70, wy / 40, wz / 70);
      cave[(iy * gx + iz) * gx + ix] = Math.max(.12 - Math.hypot(a, b), wy < 40 ? ch - .55 : -1);
    }
    const caveAt = (x, y, z) => { const fx = x / S, fy = y / S, fz = z / S, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz), tx = fx - ix, ty = fy - iy, tz = fz - iz;
      const g = (a, b, c) => cave[((iy + b) * gx + iz + c) * gx + ix + a];
      const l = (a, b, t) => a + (b - a) * t;
      return l(l(l(g(0, 0, 0), g(1, 0, 0), tx), l(g(0, 0, 1), g(1, 0, 1), tx), tz), l(l(g(0, 1, 0), g(1, 1, 0), tx), l(g(0, 1, 1), g(1, 1, 1), tx), tz), ty); };
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const h = hm[z * CS + x], bi = BIOMES[bm[z * CS + x]];
      for (let y = 0; y < CH; y++) {
        let id = 0;
        if (y === 0) id = 5;
        else if (y <= h) {
          const depth = h - y;
          id = depth === 0 ? (h < SEA - 1 ? (bi.top === 1 || bi.top === 8 || bi.top === 33 ? 6 : bi.top) : bi.top) : depth < 4 ? bi.fill : (bi.deep && depth < 12 ? bi.deep : (y < 22 + Math.floor(hash(x0 + x, z0 + z) * 3) ? 4 : 3));
          if (y < 3 && hash(x0 + x, y, z0 + z) < .5) id = 5;
          if (y > 2 && caveAt(x, y, z) > 0 && !(depth < 3 && h < SEA + 1)) id = y < 11 ? 11 : 0;
        } else if (y <= SEA) id = bi === BIOMES[5] && y === SEA ? 9 : 10;
        d[IDX(x, y, z)] = id;
      }
    }
    // 광맥
    const ores = [[15, 18, 4, 96, 10], [16, 9, 4, 70, 7], [17, 8, 4, 60, 6], [18, 6, 4, 48, 6], [19, 6, 4, 64, 6], [20, 3, 4, 34, 5], [21, 2, 4, 18, 4]];
    for (const [id, tries, minY, maxY, size] of ores) for (let i = 0; i < tries; i++) {
      let x = Math.floor(hash(cx, cz, id * 97 + i) * CS), y = minY + Math.floor(hash(cz, cx, id * 31 + i) * (maxY - minY)), z = Math.floor(hash(cx + i, cz - i, id) * CS);
      for (let k = 0; k < size; k++) { if (x >= 0 && x < CS && z >= 0 && z < CS && y > 0 && y < CH) { const c = d[IDX(x, y, z)]; if (c === 3 || c === 4 || c === 7 || c === 30) d[IDX(x, y, z)] = id; } const r = hash(i, k, id); x += r < .33 ? 1 : r < .5 ? -1 : 0; y += r > .8 ? 1 : r > .7 ? -1 : 0; z += r > .5 && r < .66 ? 1 : r > .9 ? -1 : 0; }
    }
    // 나무·버섯·풀·산호
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const h = hm[z * CS + x], bi = BIOMES[bm[z * CS + x]], top = d[IDX(x, h, z)], wx = x0 + x, wz = z0 + z, r = hash(wx, wz, 5);
      if (h >= CH - 12 || h < SEA) { if (bm[z * CS + x] === 4 && h < SEA - 2 && r < .04) for (let k = 1; k <= 1 + Math.floor(hash(wx, wz, 9) * 3); k++) d[IDX(x, h + k, z)] = 29; continue; }
      const inside = x >= 2 && x < CS - 2 && z >= 2 && z < CS - 2;
      const treeP = bi.trees ?? .004;
      if ((top === 1 || top === 9) && inside && r < treeP) {
        const th = 4 + Math.floor(hash(wx, wz, 7) * 3);
        for (let k = 1; k <= th; k++) d[IDX(x, h + k, z)] = 12;
        for (let dy = th - 2; dy <= th + 1; dy++) { const rr = dy > th - 1 ? 1 : 2; for (let dz = -rr; dz <= rr; dz++) for (let dx = -rr; dx <= rr; dx++) { if (dx * dx + dz * dz > rr * rr + 1 || (!dx && !dz && dy <= th)) continue; if (Math.abs(dx) === rr && Math.abs(dz) === rr && hash(wx + dx, wz + dz, dy) < .5) continue; const i = IDX(x + dx, h + dy, z + dz); if (!d[i]) d[i] = 14; } }
      } else if (top === 8 && inside && r < (bi.mush || 0)) {
        const th = 3 + Math.floor(hash(wx, wz, 8) * 3); for (let k = 1; k <= th; k++) d[IDX(x, h + k, z)] = 27;
        for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dz) < 4) d[IDX(x + dx, h + th + 1, z + dz)] = 28;
      } else if ((top === 1 || top === 8) && r > .86) d[IDX(x, h + 1, z)] = hash(wx, wz, 3) < .12 ? 32 : 31;
      else if (top === 33 && r > .97) for (let k = 1; k <= 3; k++) d[IDX(x, h + k, z)] = 33;
    }
    // 구조물
    stampStructures(this, cx, cz, d, IDX, CS, CH);
    // 저장된 변경 적용
    const df = this.diffs[this.key(cx, cz)]; if (df) for (const k in df) d[+k] = df[k];
    for (let i = 0; i < d.length; i++) if (DEVICES.has(d[i]) || d[i] === 63) this.devs.add((i % CS + x0) + ',' + Math.floor(i / (CS * CS)) + ',' + (Math.floor(i / CS) % CS + z0));
    const c = {cx, cz, d, hm: null, mesh: null, dirty: true}; this.chunks.set(this.key(cx, cz), c); this.calcHeight(c); return c;
  }
  calcHeight(c) { const hm = new Int16Array(CS * CS); for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) { let y = CH - 1; while (y > 0 && !isOpaque(c.d[IDX(x, y, z)])) y--; hm[z * CS + x] = y; } c.hm = hm; }
  get(x, y, z) { if (y < 0) return 5; if (y >= CH) return 0; const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = this.chunks.get(cx + ',' + cz); if (!c) return 0; return c.d[IDX(x - cx * CS, y, z - cz * CS)]; }
  faceOf(x, y, z) { const f = this.facing[x + ',' + y + ',' + z]; return f === undefined ? -1 : f; }
  chunk(x, z) { return this.chunks.get(Math.floor(x / CS) + ',' + Math.floor(z / CS)); }
  surface(x, z) { const c = this.chunk(x, z); if (!c) return 0; return c.hm[(z - c.cz * CS) * CS + (x - c.cx * CS)]; }
  set(x, y, z, id) {
    if (y < 1 || y >= CH) return false; const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = this.chunks.get(cx + ',' + cz); if (!c) return false;
    const lx = x - cx * CS, lz = z - cz * CS, i = IDX(lx, y, lz), old = c.d[i]; c.d[i] = id;
    const k = this.key(cx, cz); (this.diffs[k] || (this.diffs[k] = {}))[i] = id;
    let yy = CH - 1; while (yy > 0 && !isOpaque(c.d[IDX(lx, yy, lz)])) yy--; c.hm[lz * CS + lx] = yy;
    if (DEVICES.has(id) || id === 63) this.devs.add(x + ',' + y + ',' + z);
    c.dirty = true; const mark = (a, b) => { const n = this.chunks.get(a + ',' + b); if (n) n.dirty = true; return n; };
    if (lx === 0) mark(cx - 1, cz); if (lx === CS - 1) mark(cx + 1, cz); if (lz === 0) mark(cx, cz - 1); if (lz === CS - 1) mark(cx, cz + 1);
    if ((old && BLOCKS[old].light) || (id && BLOCKS[id].light)) { c.lamps = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) mark(cx + a, cz + b); }
    return true;
  }
  // 빛: 하늘빛(높이 지도 기준으로 깊을수록 어둡게) + 주변 발광 블록
  lights(cx, cz) { // 이 청크와 이웃에서 빛나는 블록 목록
    const L = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = this.chunks.get((cx + a) + ',' + (cz + b)); if (!c) continue; if (!c.lamps) { c.lamps = []; for (let i = 0; i < c.d.length; i++) { const id = c.d[i]; if (id && BLOCKS[id].light) c.lamps.push([i % CS + c.cx * CS, Math.floor(i / (CS * CS)), Math.floor(i / CS) % CS + c.cz * CS, BLOCKS[id].light]); } } L.push(...c.lamps); }
    return L;
  }
}

/* ── 5단계: 혈류 차원 (끓는 혈장 바다 + 혈소판 섬 + 열 지대 + 요새) ── */
export const BSEA = 40;
export class BloodWorld extends World {
  constructor(seed, diffs) { super((seed * 31 + 17) >>> 0, diffs); this.dim = 1; this.sea = BSEA; this.baseSeed = seed; }
  biomeAt() { return 8; }
  heightAt(x, z) {
    const n = fbm(this.N.n2, x / 85, z / 85, 4), m = this.N2.n2(x / 34, z / 34), r = Math.abs(this.N3.n2(x / 150, z / 150));
    return Math.round(42 + n * 22 + Math.max(0, m) * 5 + (r < .08 ? (.08 - r) * 120 : 0));
  }
  heatAt(x, z) { return this.N3.n2(x / 46 + 9, z / 46 - 4); }
  generate(cx, cz) {
    const d = new Uint8Array(CS * CS * CH), x0 = cx * CS, z0 = cz * CS;
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const wx = x0 + x, wz = z0 + z, h = this.heightAt(wx, wz), hot = this.heatAt(wx, wz) > .5;
      for (let y = 0; y < CH; y++) {
        let id = 0;
        if (y === 0 || (y < 3 && hash(wx, y, wz) < .5)) id = 5;
        else if (y <= h) {
          const depth = h - y; id = depth === 0 && h >= BSEA ? (hot ? 60 : 68) : depth < 3 && h >= BSEA ? (hot ? 60 : 69) : 69;
          if (y > 4 && y < h - 2 && this.N.n3(wx / 30, y / 18, wz / 30) > .42) id = y < 14 ? 67 : 0; // 동굴
        } else if (y <= BSEA) id = 67;
        d[IDX(x, y, z)] = id;
      }
      // 장식: 열 지대 분출구, 열 결정 기둥
      const r = hash(wx, wz, 21);
      if (h >= BSEA + 1 && x > 0 && x < CS - 1 && z > 0 && z < CS - 1) {
        if (hot && r < .06) d[IDX(x, h, z)] = 64;
        else if (!hot && r < .006) { const th = 2 + Math.floor(hash(wx, wz, 4) * 4); for (let k = 1; k <= th; k++) d[IDX(x, h + k, z)] = 69; d[IDX(x, h + th + 1, z)] = 72; }
      }
    }
    // 광맥: 핵산 결정(드묾), 헤모 결정, 철분(많음)
    for (const [id, tries, minY, maxY, size] of [[70, 4, 6, 60, 3], [71, 10, 6, 70, 5], [17, 12, 6, 70, 6]]) for (let i = 0; i < tries; i++) {
      let x = Math.floor(hash(cx, cz, id * 97 + i) * CS), y = minY + Math.floor(hash(cz, cx, id * 31 + i) * (maxY - minY)), z = Math.floor(hash(cx + i, cz - i, id) * CS);
      for (let k = 0; k < size; k++) { if (x >= 0 && x < CS && z >= 0 && z < CS && y > 0 && y < CH && d[IDX(x, y, z)] === 69) d[IDX(x, y, z)] = id; const q = hash(i, k, id); x += q < .33 ? 1 : q < .5 ? -1 : 0; y += q > .8 ? 1 : q > .7 ? -1 : 0; z += q > .5 && q < .6 ? 1 : q > .9 ? -1 : 0; }
    }
    stampStructures(this, cx, cz, d, IDX, CS, CH);
    const df = this.diffs[this.key(cx, cz)]; if (df) for (const k in df) d[+k] = df[k];
    for (let i = 0; i < d.length; i++) if (DEVICES.has(d[i]) || d[i] === 63) this.devs.add((i % CS + x0) + ',' + Math.floor(i / (CS * CS)) + ',' + (Math.floor(i / CS) % CS + z0));
    const c = {cx, cz, d, hm: null, mesh: null, dirty: true}; this.chunks.set(this.key(cx, cz), c); this.calcHeight(c); return c;
  }
}

/* ── 6단계: 원형질 심연 (어두운 보랏빛 공간에 뜬 섬 + 복제 공장 4개) ── */
export const AY = 64;                                   // 가운데 섬 높이
export const FACTORIES = [0, 1, 2, 3].map(k => { const a = Math.PI / 4 + k * Math.PI / 2; return {x: Math.round(Math.cos(a) * 30), z: Math.round(Math.sin(a) * 30), top: AY + 11 + k * 3}; });
export const ARRIVE = {x: 0, y: AY, z: 76};
export class AbyssWorld extends World {
  constructor(seed, diffs) { super((seed * 53 + 29) >>> 0, diffs); this.dim = 2; this.sea = -10; this.baseSeed = seed; }
  biomeAt() { return 9; }
  column(x, z) { // [위, 아래] 또는 null
    const r = Math.hypot(x, z), edge = 46 + this.N.n2(x / 22, z / 22) * 7;
    if (r < edge) { const top = AY + Math.round(fbm(this.N2.n2, x / 30, z / 30, 2) * 2), k = 1 - (r / edge) ** 2; return [top, AY - 3 - Math.round(Math.sqrt(k) * 24 + this.N3.n2(x / 9, z / 9) * 2)]; }
    if (r > 105) { const m = fbm(this.N2.n2, x / 38, z / 38, 3); if (m > .42) { const top = AY - 2 + Math.round((m - .42) * 26 + this.N3.n2(x / 60, z / 60) * 6); return [top, top - 2 - Math.round((m - .42) * 70)]; } }
    return null;
  }
  heightAt(x, z) { const c = this.column(x, z); return c ? c[0] : 0; }
  generate(cx, cz) {
    const d = new Uint8Array(CS * CS * CH), x0 = cx * CS, z0 = cz * CS;
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const wx = x0 + x, wz = z0 + z, c = this.column(wx, wz); if (!c) continue;
      for (let y = Math.max(1, c[1]); y <= c[0]; y++) d[IDX(x, y, z)] = y === c[0] ? 85 : 84;
      if (Math.hypot(wx, wz) > 105 && hash(wx, wz, 5) < .004) { for (let k = 1; k <= 3; k++) d[IDX(x, c[0] + k, z)] = 84; d[IDX(x, c[0] + 4, z)] = 22; }
    }
    // 복제 공장 탑 (둥근 기둥 + 꼭대기 복제 핵)
    for (const F of FACTORIES) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const wx = F.x + a, wz = F.z + b, lx = wx - x0, lz = wz - z0; if (lx < 0 || lz < 0 || lx >= CS || lz >= CS || Math.hypot(a, b) > 2.7) continue;
      for (let y = AY - 6; y <= F.top; y++) d[IDX(lx, y, lz)] = 86;
      if (a === 0 && b === 0) d[IDX(lx, F.top + 1, lz)] = 87;
    }
    // 도착 발판
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const lx = ARRIVE.x + a - x0, lz = ARRIVE.z + b - z0; if (lx >= 0 && lz >= 0 && lx < CS && lz < CS) d[IDX(lx, ARRIVE.y - 1, lz)] = 81; }
    const df = this.diffs[this.key(cx, cz)]; if (df) for (const k in df) d[+k] = df[k];
    const c = {cx, cz, d, hm: null, mesh: null, dirty: true}; this.chunks.set(this.key(cx, cz), c); this.calcHeight(c); return c;
  }
}

/* ── 메시 ── */
const FACES = [ // 방향, 꼭짓점 4개, 밝기
  {d: [1, 0, 0], v: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], s: .8},
  {d: [-1, 0, 0], v: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], s: .8},
  {d: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1},
  {d: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: .55},
  {d: [0, 0, 1], v: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], s: .9},
  {d: [0, 0, -1], v: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], s: .9},
];
const UVS = [[0, 0], [0, 1], [1, 1], [1, 0]];

export const material = new THREE.ShaderMaterial({
  uniforms: {map: {value: atlasTexture}, uDay: {value: 1}, uFog: {value: new THREE.Color('#ffd8e4')}, uFogNear: {value: 40}, uFogFar: {value: 90}, uAlpha: {value: 1}, uCut: {value: 1}},
  vertexShader: `attribute vec3 aL; varying vec2 vUv; varying vec3 vL; varying float vDist;
    void main(){ vUv=uv; vL=aL; vec4 mv=modelViewMatrix*vec4(position,1.); vDist=length(mv.xyz); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; uniform float uDay,uFogNear,uFogFar,uAlpha,uCut; uniform vec3 uFog; varying vec2 vUv; varying vec3 vL; varying float vDist;
    void main(){ vec4 t=texture2D(map,vUv); if(t.a<.5*uCut) discard;
      float sky=vL.x*uDay, blk=vL.y; float l=max(max(sky,blk),.045)*vL.z;
      vec3 c=t.rgb*l + t.rgb*blk*vec3(.18,.1,-.02)*vL.z;
      float f=smoothstep(uFogNear,uFogFar,vDist); gl_FragColor=vec4(mix(c,uFog,f),uAlpha); }`,
});
material.toneMapped = false;
export const waterMat = material.clone(); waterMat.uniforms = THREE.UniformsUtils.clone(material.uniforms); waterMat.uniforms.map.value = atlasTexture; waterMat.uniforms.uAlpha.value = .72; waterMat.uniforms.uCut.value = 0; waterMat.transparent = true; waterMat.depthWrite = false; waterMat.side = THREE.DoubleSide;

export function buildMesh(world, c) {
  const P = [], U = [], L = [], I = [], wP = [], wU = [], wL = [], wI = [];
  const x0 = c.cx * CS, z0 = c.cz * CS, lamps = world.lights(c.cx, c.cz);
  const nearL = lamps.length ? lamps.filter(l => l[0] > x0 - 15 && l[0] < x0 + CS + 15 && l[2] > z0 - 15 && l[2] < z0 + CS + 15) : [];
  let maxY = 0; for (let i = 0; i < c.hm.length; i++) maxY = Math.max(maxY, c.hm[i]); maxY = Math.min(CH - 1, maxY + 10);
  const g = (x, y, z) => (x >= 0 && x < CS && z >= 0 && z < CS && y >= 0 && y < CH) ? c.d[IDX(x, y, z)] : world.get(x0 + x, y, z0 + z);
  const skyAt = (wx, y, wz) => { const s = world.surface(wx, wz); if (y > s) return 1; return Math.max(.0, 1 - (s - y + 1) * .16); };
  const blockAt = (wx, y, wz) => { let m = 0; for (const l of nearL) { const dd = Math.abs(l[0] - wx) + Math.abs(l[1] - y) + Math.abs(l[2] - wz); const v = (l[3] - dd) / 15; if (v > m) m = v; } return m; };
  const occ = (x, y, z) => isOpaque(g(x, y, z)) ? 1 : 0;
  for (let y = 0; y <= maxY; y++) for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
    const id = c.d[IDX(x, y, z)]; if (!id) continue; const b = BLOCKS[id], wx = x0 + x, wz = z0 + z;
    if (b.kind === 'plant') {
      const [u0, v0, u1, v1] = tileUV(b.side), s = skyAt(wx, y, wz), bl = blockAt(wx, y, wz), base = P.length / 3;
      for (const [ax, az, bx, bz] of [[.15, .15, .85, .85], [.85, .15, .15, .85]]) { const o = P.length / 3; P.push(x + ax, y, z + az, x + ax, y + .9, z + az, x + bx, y + .9, z + bz, x + bx, y, z + bz); U.push(u0, v0, u0, v1, u1, v1, u1, v0); for (let k = 0; k < 4; k++) L.push(s, bl, .9); I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
      continue;
    }
    if (b.kind === 'flat' || b.kind === 'panel') {
      const [u0, v0, u1, v1] = tileUV(b.kind === 'flat' ? b.top : b.side), s = skyAt(wx, y, wz), bl = Math.max(blockAt(wx, y, wz), b.light / 15), o = P.length / 3;
      if (b.kind === 'flat') { const h = id === 41 || id === 42 ? (id === 42 ? .04 : .07) : .025; P.push(x, y + h, z + 1, x + 1, y + h, z + 1, x + 1, y + h, z, x, y + h, z); U.push(u0, v0, u0, v1, u1, v1, u1, v0); for (let k = 0; k < 4; k++) L.push(s, bl, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      else { const f = world.faceOf(wx, y, wz), alongX = f === 4 || f === 5 || f < 0, q = .1; if (alongX) P.push(x, y, z + q, x, y + 1, z + q, x + 1, y + 1, z + q, x + 1, y, z + q); else P.push(x + q, y, z, x + q, y + 1, z, x + q, y + 1, z + 1, x + q, y, z + 1); U.push(u0, v0, u0, v1, u1, v1, u1, v0); for (let k = 0; k < 4; k++) L.push(s, bl, .9); I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
      continue;
    }
    const liquid = b.kind === 'liquid' || b.kind === 'portal', portal = b.kind === 'portal', fdir = b.front !== undefined || b.topDir ? world.faceOf(wx, y, wz) : -1;
    let fi = -1;
    for (const f of FACES) {
      fi++; const nx = x + f.d[0], ny = y + f.d[1], nz = z + f.d[2], n = g(nx, ny, nz);
      if (portal) { if (n === id || isOpaque(n)) continue; } else if (liquid) { if (n === id || isOpaque(n) || (f.d[1] === -1 && n)) continue; }
      else if (isOpaque(n) || (n === id && b.kind === 'cut' && id === 23)) continue;
      let tex = f.d[1] === 1 ? b.top : f.d[1] === -1 ? b.bot : b.side; if (b.front !== undefined && fi === (fdir < 0 ? 4 : fdir)) tex = b.front; if (b.topDir && fi === 2) tex = b.topDir[fdir < 0 ? 0 : fdir] ?? tex; const [u0, v0, u1, v1] = tileUV(tex);
      const s0 = skyAt(wx + f.d[0], ny, wz + f.d[2]), bl = Math.max(blockAt(wx + f.d[0], ny, wz + f.d[2]), b.light / 15);
      const PP = liquid ? wP : P, UU = liquid ? wU : U, LL = liquid ? wL : L, II = liquid ? wI : I, o = PP.length / 3, ao = [];
      for (let k = 0; k < 4; k++) {
        const v = f.v[k]; let vy = v[1]; if (liquid && !portal && vy === 1 && g(x, y + 1, z) !== id) vy = .88;
        PP.push(x + v[0], y + vy, z + v[2]); UU.push(UVS[k][0] ? u1 : u0, UVS[k][1] ? v1 : v0);
        // 모서리 그늘(AO)
        let a = 1; if (!liquid) { const sx = v[0] ? 1 : -1, sy = v[1] ? 1 : -1, sz = v[2] ? 1 : -1; const ax = f.d[0] ? [0, sy, 0] : [sx, 0, 0], az = f.d[2] ? [0, sy, 0] : f.d[1] ? [0, 0, sz] : [0, 0, sz];
          const s1 = occ(nx + ax[0], ny + ax[1], nz + ax[2]), s2 = occ(nx + az[0], ny + az[1], nz + az[2]), cc = occ(nx + ax[0] + az[0], ny + ax[1] + az[1], nz + ax[2] + az[2]); a = 1 - (s1 && s2 ? 3 : s1 + s2 + cc) * .17; }
        ao.push(a); LL.push(s0, bl, f.s * a);
      }
      if (ao[0] + ao[2] < ao[1] + ao[3]) II.push(o + 1, o + 2, o + 3, o + 1, o + 3, o); else II.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  const mk = (P, U, L, I, m) => { if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 3)); g.setIndex(I); g.computeBoundingSphere(); const me = new THREE.Mesh(g, m); me.position.set(x0, 0, z0); me.matrixAutoUpdate = false; me.updateMatrix(); return me; };
  return {solid: mk(P, U, L, I, material), water: mk(wP, wU, wL, wI, waterMat)};
}
