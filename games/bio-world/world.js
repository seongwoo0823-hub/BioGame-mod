// 바이오 월드 · 세계 생성(노이즈·바이오옴·동굴·광맥·나무) + 청크 메시 만들기
import * as THREE from 'three';
import {BLOCKS, tileUV, isOpaque, isLiquid, atlasTexture, DEVICES} from './blocks.js';
import {stampStructures} from './structures.js';

export const CS = 16, CH = 128, SEA = 44;
// 블록 성질을 숫자 배열로 (메시를 만들 때 객체를 들여다보지 않도록)
export const LIGHT = new Uint8Array(256), OPQ = new Uint8Array(256); for (let i = 1; i < BLOCKS.length; i++) if (BLOCKS[i]) { LIGHT[i] = BLOCKS[i].light; OPQ[i] = isOpaque(i) ? 1 : 0; }
const IDX = (x, y, z) => (y * CS + z) * CS + x;

/* ── 노이즈 (심플렉스, 씨앗값으로 섞음) ── */
function makeNoise(seed) {
  const p = new Uint8Array(512), r = (() => { let s = seed >>> 0 || 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const q = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } for (let i = 0; i < 512; i++) p[i] = q[i & 255];
  const G = new Float64Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
  const pm = new Uint8Array(512); for (let i = 0; i < 512; i++) pm[i] = (p[i] % 12) * 3;
  const F2 = .5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6, F3 = 1 / 3, G3 = 1 / 6;
  function n2(xin, yin) {
    const s = (xin + yin) * F2, i = Math.floor(xin + s), j = Math.floor(yin + s), t = (i + j) * G2, x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1, x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255;
    let n = 0, g, tt = .5 - x0 * x0 - y0 * y0;
    if (tt > 0) { g = pm[ii + p[jj]]; tt *= tt; n += tt * tt * (G[g] * x0 + G[g + 1] * y0); }
    tt = .5 - x1 * x1 - y1 * y1; if (tt > 0) { g = pm[ii + i1 + p[jj + j1]]; tt *= tt; n += tt * tt * (G[g] * x1 + G[g + 1] * y1); }
    tt = .5 - x2 * x2 - y2 * y2; if (tt > 0) { g = pm[ii + 1 + p[jj + 1]]; tt *= tt; n += tt * tt * (G[g] * x2 + G[g + 1] * y2); }
    return 70 * n;
  }
  const corner = (xx, yy, zz, h) => { let tt = .6 - xx * xx - yy * yy - zz * zz; if (tt <= 0) return 0; const g = pm[h]; tt *= tt; return tt * tt * (G[g] * xx + G[g + 1] * yy + G[g + 2] * zz); };
  function n3(x, y, z) {
    const s = (x + y + z) * F3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) * G3;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t; let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } }
    else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let n = corner(x0, y0, z0, ii + p[jj + p[kk]]);
    n += corner(x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3, ii + i1 + p[jj + j1 + p[kk + k1]]);
    n += corner(x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3, ii + i2 + p[jj + j2 + p[kk + k2]]);
    n += corner(x0 - 1 + .5, y0 - 1 + .5, z0 - 1 + .5, ii + 1 + p[jj + 1 + p[kk + 1]]);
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
    this.sea = SEA; this.splans = new Map(); this.loot = {}; this.nests = {}; this.facing = {}; this.devs = new Set(); this.bmemo = new Map(); this.onSet = null;
  }
  key(cx, cz) { return cx + ',' + cz; }
  biomeAt(x, z) { // 한 칸의 바이오옴은 바뀌지 않으므로 한 번만 계산해 기억 (높이를 섞을 때 같은 칸을 여러 번 물어봄)
    if (x !== Math.floor(x) || z !== Math.floor(z)) return this.biomeCalc(x, z);
    const cx = x >> 4, cz = z >> 4, k = (cx + 32768) * 65536 + cz + 32768; let m = this.bmemo.get(k);
    if (!m) { if (this.bmemo.size > 6000) this.bmemo.clear(); m = new Uint8Array(256).fill(255); this.bmemo.set(k, m); }
    const i = (z & 15) * 16 + (x & 15); return m[i] !== 255 ? m[i] : (m[i] = this.biomeCalc(x, z));
  }
  biomeCalc(x, z) {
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
    const col = new Float32Array(gy); // 한 세로줄의 동굴 값 (가로는 미리 섞어 둠)
    const mixCol = (x, z) => { const ix = x >> 2, iz = z >> 2, tx = x / S - ix, tz = z / S - iz; for (let iy = 0; iy < gy; iy++) { const o = (iy * gx + iz) * gx + ix, a = cave[o] + (cave[o + 1] - cave[o]) * tx, b = cave[o + gx] + (cave[o + gx + 1] - cave[o + gx]) * tx; col[iy] = a + (b - a) * tz; } };
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const h = hm[z * CS + x], bi = BIOMES[bm[z * CS + x]], yEnd = Math.min(CH - 1, Math.max(h, SEA)); mixCol(x, z);
      for (let y = 0; y <= yEnd; y++) {
        let id = 0;
        if (y === 0) id = 5;
        else if (y <= h) {
          const depth = h - y;
          id = depth === 0 ? (h < SEA - 1 ? (bi.top === 1 || bi.top === 8 || bi.top === 33 ? 6 : bi.top) : bi.top) : depth < 4 ? bi.fill : (bi.deep && depth < 12 ? bi.deep : (y < 22 + Math.floor(hash(x0 + x, z0 + z) * 3) ? 4 : 3));
          if (y < 3 && hash(x0 + x, y, z0 + z) < .5) id = 5;
          if (y > 2 && col[y >> 2] + (col[(y >> 2) + 1] - col[y >> 2]) * (y / S - (y >> 2)) > 0 && !(depth < 3 && h < SEA + 1)) id = y < 11 ? 11 : 0;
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
    const c = {cx, cz, d, hm: null, mesh: null, dirty: true, live: true, bl: null, top: 0}; this.calcHeight(c); return this.put(c);
  }
  calcHeight(c) { const hm = new Int16Array(CS * CS); for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) { let y = CH - 1; while (y > 0 && !isOpaque(c.d[IDX(x, y, z)])) y--; hm[z * CS + x] = y; } c.hm = hm; let i = c.d.length - 1; while (i > 0 && !c.d[i]) i--; c.top = Math.floor(i / (CS * CS)); }
  // 가장 자주 불리는 함수라, 바로 앞에 본 청크를 기억해서 글자 키를 만드는 일을 줄임
  at(cx, cz) { const l = this.last; if (l && l.cx === cx && l.cz === cz && l.live) return l; const c = this.chunks.get(cx + ',' + cz); if (c) this.last = c; return c; }
  get(x, y, z) { if (y < 0) return 5; if (y >= CH) return 0; const c = this.at(Math.floor(x / CS), Math.floor(z / CS)); if (!c) return 0; return c.d[IDX(x - c.cx * CS, y, z - c.cz * CS)]; }
  put(c) { const k = this.key(c.cx, c.cz); this.forget(k); this.chunks.set(k, c); return c; }
  ensure(cx, cz) { if (!this.chunks.has(cx + ',' + cz)) this.generate(cx, cz); }
  forget(k) { const c = this.chunks.get(k); if (c) { c.live = false; this.chunks.delete(k); } }
  forgetAll() { for (const c of this.chunks.values()) c.live = false; this.chunks.clear(); this.last = null; }
  faceOf(x, y, z) { const f = this.facing[x + ',' + y + ',' + z]; return f === undefined ? -1 : f; }
  chunk(x, z) { return this.at(Math.floor(x / CS), Math.floor(z / CS)); }
  surface(x, z) { const c = this.chunk(x, z); if (!c) return 0; return c.hm[(z - c.cz * CS) * CS + (x - c.cx * CS)]; }
  // 블록 바꾸기는 모두 이 함수를 지나감 (온라인 전송도 onSet에서)
  set(x, y, z, id) {
    if (y < 1 || y >= CH) return false; const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = this.at(cx, cz); if (!c) return false;
    const lx = x - cx * CS, lz = z - cz * CS, i = IDX(lx, y, lz), old = c.d[i]; c.d[i] = id; if (id && y > c.top) c.top = y;
    const k = this.key(cx, cz); (this.diffs[k] || (this.diffs[k] = {}))[i] = id;
    let yy = CH - 1; while (yy > 0 && !isOpaque(c.d[IDX(lx, yy, lz)])) yy--; c.hm[lz * CS + lx] = yy;
    if (DEVICES.has(id) || id === 63) this.devs.add(x + ',' + y + ',' + z);
    c.dirty = true; const mark = (a, b) => { const n = this.chunks.get(a + ',' + b); if (n) n.dirty = true; return n; };
    if (lx === 0) mark(cx - 1, cz); if (lx === CS - 1) mark(cx + 1, cz); if (lz === 0) mark(cx, cz - 1); if (lz === CS - 1) mark(cx, cz + 1);
    // 빛이 달라지면 그 빛이 닿던 이웃 청크도 다시 그림
    const lo = old ? BLOCKS[old].light : 0, ln = id ? BLOCKS[id].light : 0; let reach = Math.max(lo, ln);
    if (lo || ln) c.lamps = null;
    if (!!isOpaque(old) !== !!isOpaque(id)) for (const [a, b, e] of N6) reach = Math.max(reach, this.blockLight(x + a, y + b, z + e));
    if (reach > 1) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const ddx = a < 0 ? lx + 1 : a > 0 ? CS - lx : 0, ddz = b < 0 ? lz + 1 : b > 0 ? CS - lz : 0; if (ddx + ddz < reach) mark(cx + a, cz + b); }
    if (this.onSet && old !== id) this.onSet(x, y, z, id, old);
    return true;
  }
  // 다른 사람이 바꾼 블록 (아직 불러오지 않은 곳이면 기록만)
  setRemote(x, y, z, id) {
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS), f = this.onSet; this.onSet = null; const ok = this.set(x, y, z, id); this.onSet = f; if (ok) return true;
    if (y < 1 || y >= CH) return false; const k = this.key(cx, cz); (this.diffs[k] || (this.diffs[k] = {}))[IDX(x - cx * CS, y, z - cz * CS)] = id; return false;
  }
  lampsOf(c) { if (!c.lamps) { const L = c.lamps = [], d = c.d; for (let i = 0; i < d.length; i++) if (LIGHT[d[i]]) L.push(i); } return c.lamps; }
  // 메시를 만들 때 계산해 둔 블록 빛 (0~15)
  blockLight(x, y, z) { if (y < 0 || y >= CH) return 0; const c = this.chunk(x, z); return c && c.bl ? c.bl[IDX(x - c.cx * CS, y, z - c.cz * CS)] : 0; }
}
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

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
    const c = {cx, cz, d, hm: null, mesh: null, dirty: true, live: true, bl: null, top: 0}; this.calcHeight(c); return this.put(c);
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
    const c = {cx, cz, d, hm: null, mesh: null, dirty: true, live: true, bl: null, top: 0}; this.calcHeight(c); return this.put(c);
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
  uniforms: {map: {value: atlasTexture}, uDay: {value: 1}, uFog: {value: new THREE.Color('#ffd8e4')}, uFogNear: {value: 40}, uFogFar: {value: 90}, uAlpha: {value: 1}, uCut: {value: 1}, uFlick: {value: 1}},
  vertexShader: `attribute vec4 aL; varying vec2 vUv; varying vec3 vL; varying float vDist;
    void main(){ vUv=uv; vL=aL.xyz; vec4 mv=modelViewMatrix*vec4(position/256.,1.); vDist=length(mv.xyz); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; uniform float uDay,uFogNear,uFogFar,uAlpha,uCut,uFlick; uniform vec3 uFog; varying vec2 vUv; varying vec3 vL; varying float vDist;
    void main(){ vec4 t=texture2D(map,vUv); if(t.a<.5*uCut) discard;
      float sky=vL.x*uDay, blk=vL.y*uFlick; float l=max(max(sky,blk),.045)*vL.z;
      vec3 c=t.rgb*l + t.rgb*blk*vec3(.18,.1,-.02)*vL.z;
      float f=smoothstep(uFogNear,uFogFar,vDist); gl_FragColor=vec4(mix(c,uFog,f),uAlpha); }`,
});
material.toneMapped = false;
export const waterMat = material.clone(); waterMat.uniforms = THREE.UniformsUtils.clone(material.uniforms); waterMat.uniforms.map.value = atlasTexture; waterMat.uniforms.uAlpha.value = .72; waterMat.uniforms.uCut.value = 0; waterMat.transparent = true; waterMat.depthWrite = false; waterMat.side = THREE.DoubleSide;

/* 메시 만들기
 * 1) 청크와 둘레 한 칸을 숫자 배열(PAD)에 복사 2) 불빛을 46×46칸 둘레로 물처럼 퍼뜨림(벽에 막힘)
 * 3) 보이는 면만 정수 버퍼에 씀. 배열은 모두 한 번 만들어 계속 다시 써서 쓰레기 청소로 끊기지 않게 함 */
const PW = CS + 2, PA = PW * PW, PAD = new Uint8Array(PA * (CH + 2)), PH_ = new Int16Array(PA);      // 둘레 한 칸 (y도 위아래 한 칸)
const LR = 15, LW = CS + LR * 2, LA = LW * LW, LB = new Uint8Array(LA * CH), LO = new Uint8Array(LA * CH); // 빛 계산 칸
let LQ = new Int32Array(1 << 16);
let cap = 1 << 14, bufP = new Uint16Array(cap * 4), bufU = new Uint16Array(cap * 2), bufL = new Uint8Array(cap * 4), bufI = new Uint32Array(cap * 2), vn = 0, inn = 0;
let wcap = 1 << 12, wP = new Uint16Array(wcap * 4), wU = new Uint16Array(wcap * 2), wL = new Uint8Array(wcap * 4), wI = new Uint32Array(wcap * 2), wv = 0, wi = 0;
const grow = (a, n) => { const b = new a.constructor(n); b.set(a); return b; };
const UVQ = []; // 타일마다 [u0,v0,u1,v1] 정수
const uvq = i => UVQ[i] || (UVQ[i] = tileUV(i).map(v => Math.round(v * 65535)));
// 면마다 꼭짓점 4개의 (위치, 그늘을 보는 세 칸) — PAD 번호 차이로 미리 계산
const PIDX = (x, y, z) => y * PA + z * PW + x;
const FQ = FACES.map((f, fi) => ({fi, d: f.d, s: f.s, dn: PIDX(f.d[0], f.d[1], f.d[2]), v: f.v.map((v, k) => {
  const sx = v[0] ? 1 : -1, sy = v[1] ? 1 : -1, sz = v[2] ? 1 : -1, a = f.d[0] ? [0, sy, 0] : [sx, 0, 0], b = f.d[2] ? [0, sy, 0] : [0, 0, sz];
  return {x: v[0], y: v[1], z: v[2], u: UVS[k][0], w: UVS[k][1], a: PIDX(a[0], a[1], a[2]), b: PIDX(b[0], b[1], b[2]), la: (a[1] * LW + a[2]) * LW + a[0], lb: (b[1] * LW + b[2]) * LW + b[0], ha: a[2] * PW + a[0], hb: b[2] * PW + b[0], ya: a[1], yb: b[1]}; })}));

function fillPad(world, c) {
  const near = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) near.push(a || b ? world.chunks.get((c.cx + a) + ',' + (c.cz + b)) : c);
  PAD.fill(5, 0, PA); PAD.fill(0, PA * (CH + 1));
  const top = Math.min(CH - 1, Math.max(...near.map(n => n ? n.top : 0)) + 2);
  for (let z = -1; z <= CS; z++) {
    const bz = z < 0 ? 0 : z >= CS ? 2 : 1, lz = (z + CS) % CS;
    for (const [bx, x0, lx, n] of [[0, 0, CS - 1, 1], [1, 1, 0, CS], [2, CS + 1, 0, 1]]) {
      const q = near[bz * 3 + bx], ho = (z + 1) * PW + x0;
      for (let i = 0; i < n; i++) PH_[ho + i] = q ? q.hm[lz * CS + lx + i] : 0;
      for (let y = 0; y <= top; y++) { const o = (y + 1) * PA + ho; if (!q) { for (let i = 0; i < n; i++) PAD[o + i] = 0; } else { const s = IDX(lx, y, lz); if (n === 1) PAD[o] = q.d[s]; else for (let i = 0; i < n; i++) PAD[o + i] = q.d[s + i]; } }
    }
  }
  for (let y = top + 1; y < CH; y++) PAD.fill(0, (y + 1) * PA, (y + 2) * PA);
  return near;
}
// 불빛 퍼뜨리기: 밝은 칸부터 너비 우선. 불투명한 블록은 통과하지 못함
function flood(world, c, near) {
  let any = false, lo = CH, hi = 0;
  for (const q of near) if (q) { const L = world.lampsOf(q); for (const i of L) { const y = Math.floor(i / (CS * CS)); if (y < lo) lo = y; if (y > hi) hi = y; any = true; } }
  if (!any) { c.bl = null; return false; }
  lo = Math.max(0, lo - LR); hi = Math.min(CH - 1, hi + LR);
  LB.fill(0, lo * LA, (hi + 1) * LA); LO.fill(1, lo * LA, (hi + 1) * LA);
  // 막힌 칸 표시 (불러오지 않은 청크는 막힌 것으로)
  for (let bz = 0; bz < 3; bz++) for (let bx = 0; bx < 3; bx++) { const q = near[bz * 3 + bx]; if (!q) continue;
    const ox = LR + (bx - 1) * CS, oz = LR + (bz - 1) * CS, xa = Math.max(1, ox), xb = Math.min(LW - 1, ox + CS), za = Math.max(1, oz), zb = Math.min(LW - 1, oz + CS), d = q.d;
    for (let y = lo; y <= hi; y++) for (let z = za; z < zb; z++) { let s = IDX(xa - ox, y, z - oz), o = (y * LW + z) * LW + xa; for (let x = xa; x < xb; x++, s++, o++) LO[o] = OPQ[d[s]]; } }
  // 밝기별 바구니 대신, 밝은 등부터 넣는 한 줄 (등 밝기 종류가 적어 정렬로 충분)
  let qa = 0, qb = 0; const seeds = [];
  near.forEach((q, n) => { if (!q) return; const ox = LR + (n % 3 - 1) * CS, oz = LR + (Math.floor(n / 3) - 1) * CS; for (const i of q.lamps) { const x = i % CS + ox, z = Math.floor(i / CS) % CS + oz, y = Math.floor(i / (CS * CS)); if (x < 1 || z < 1 || x >= LW - 1 || z >= LW - 1) continue; seeds.push((y * LW + z) * LW + x, LIGHT[q.d[i]]); } });
  const by = Array.from({length: 16}, () => []); for (let i = 0; i < seeds.length; i += 2) by[seeds[i + 1]].push(seeds[i]);
  const push = i => { if (qb >= LQ.length) LQ = grow(LQ, LQ.length * 2); LQ[qb++] = i; };
  const loI = lo * LA, hiI = (hi + 1) * LA;
  for (let lv = 15; lv > 1; lv--) { // 밝기 lv인 칸을 모두 처리하고 다음 밝기로
    for (const i of by[lv]) if (LB[i] < lv) { LB[i] = lv; push(i); }
    const end = qb, v = lv - 1;
    while (qa < end) { const i = LQ[qa++]; if (LB[i] !== lv) continue; const x = i % LW, z = Math.floor(i / LW) % LW;
      if (x > 1 && !LO[i - 1] && LB[i - 1] < v) { LB[i - 1] = v; push(i - 1); } if (x < LW - 2 && !LO[i + 1] && LB[i + 1] < v) { LB[i + 1] = v; push(i + 1); }
      if (z > 1 && !LO[i - LW] && LB[i - LW] < v) { LB[i - LW] = v; push(i - LW); } if (z < LW - 2 && !LO[i + LW] && LB[i + LW] < v) { LB[i + LW] = v; push(i + LW); }
      if (i - LA >= loI && !LO[i - LA] && LB[i - LA] < v) { LB[i - LA] = v; push(i - LA); } if (i + LA < hiI && !LO[i + LA] && LB[i + LA] < v) { LB[i + LA] = v; push(i + LA); } }
  }
  const bl = c.bl || (c.bl = new Uint8Array(CS * CS * CH)); bl.fill(0);
  for (let y = lo; y <= hi; y++) for (let z = 0; z < CS; z++) { const o = (y * LW + z + LR) * LW + LR; for (let x = 0, t = IDX(0, y, z); x < CS; x++) bl[t + x] = LB[o + x]; }
  flLo = lo; flHi = hi; return true;
}
let flLo = 0, flHi = 0;
const SKY = Float32Array.from({length: CH + 2}, (_, i) => Math.max(0, 1 - i * .16)); // 땅속 깊이 → 하늘빛
const skyP = (h, y) => y > h ? 1 : SKY[h - y + 1];

function quad(x, y, z, pts, uv, s, b, shade, two) { // 식물·횃불처럼 자유로운 면. pts: 12개 숫자, uv: [u0,v0,u1,v1]
  if (vn + 4 > cap) growSolid(); const o = vn, S = s * 255, L = b * 255, H = shade * 255;
  for (let k = 0; k < 4; k++) { const p = vn * 4, u = vn * 2; bufP[p] = (x + pts[k * 3]) * 256; bufP[p + 1] = (y + pts[k * 3 + 1]) * 256; bufP[p + 2] = (z + pts[k * 3 + 2]) * 256; bufU[u] = UVS[k][0] ? uv[2] : uv[0]; bufU[u + 1] = UVS[k][1] ? uv[3] : uv[1]; bufL[p] = S; bufL[p + 1] = L; bufL[p + 2] = H; vn++; }
  if (inn + 12 > bufI.length) bufI = grow(bufI, bufI.length * 2);
  bufI[inn++] = o; bufI[inn++] = o + 1; bufI[inn++] = o + 2; bufI[inn++] = o; bufI[inn++] = o + 2; bufI[inn++] = o + 3;
  if (two) { bufI[inn++] = o; bufI[inn++] = o + 2; bufI[inn++] = o + 1; bufI[inn++] = o; bufI[inn++] = o + 3; bufI[inn++] = o + 2; }
}
function growSolid() { cap *= 2; bufP = grow(bufP, cap * 4); bufU = grow(bufU, cap * 2); bufL = grow(bufL, cap * 4); if (bufI.length < cap * 2) bufI = grow(bufI, cap * 2); }
function growWater() { wcap *= 2; wP = grow(wP, wcap * 4); wU = grow(wU, wcap * 2); wL = grow(wL, wcap * 4); wI = grow(wI, wcap * 2); }

// 횃불: 가는 막대(2×10×2 도트). 벽에 달면 기울어짐
export const TORCH = 88;
export function torchTip(f) { return f >= 0 && f !== 2 ? [.5 - TD[f][0] * .2, .78, .5 - TD[f][2] * .2] : [.5, .68, .5]; }
const TD = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function torch(x, y, z, f, s, b, uv) {
  const w = 1 / 16, wall = f >= 0 && f !== 2, D = wall ? TD[f] : [0, 0, 0], y0 = wall ? .2 : 0, y1 = y0 + .625, k0 = wall ? -.47 : 0, k1 = wall ? -.22 : 0; // f = 벽에서 바깥쪽
  const bx = .5 + D[0] * k0, bz = .5 + D[2] * k0, tx = .5 + D[0] * k1, tz = .5 + D[2] * k1, U = i => uv[0] + (uv[2] - uv[0]) * i / 16, V = i => uv[3] - (uv[3] - uv[1]) * i / 16;
  const side = [U(7), V(16), U(9), V(6)], top = [U(7), V(8), U(9), V(6)];
  for (const [ax, az, cx, cz, sh] of [[w, -w, w, w, .85], [-w, w, -w, -w, .85], [w, w, -w, w, .95], [-w, -w, w, -w, .95]]) quad(x, y, z, [bx + ax, y0, bz + az, tx + ax, y1, tz + az, tx + cx, y1, tz + cz, bx + cx, y0, bz + cz], side, s, b, sh);
  quad(x, y, z, [tx - w, y1, tz + w, tx + w, y1, tz + w, tx + w, y1, tz - w, tx - w, y1, tz - w], top, 1, 1, 1);
}

export function buildMesh(world, c) {
  vn = inn = wv = wi = 0; const x0 = c.cx * CS, z0 = c.cz * CS, near = fillPad(world, c), lit = flood(world, c, near), maxY = Math.min(CH - 1, c.top), torches = [];
  const bAt = (y, i) => lit && y >= flLo && y <= flHi ? LB[i] : 0;
  for (let y = 0; y <= maxY; y++) for (let z = 0; z < CS; z++) {
    let pi = PIDX(1, y + 1, z + 1), ci = IDX(0, y, z);
    for (let x = 0; x < CS; x++, pi++, ci++) {
      const id = c.d[ci]; if (!id) continue;
      if (OPQ[id] && OPQ[PAD[pi + 1]] && OPQ[PAD[pi - 1]] && OPQ[PAD[pi + PA]] && OPQ[PAD[pi - PA]] && OPQ[PAD[pi + PW]] && OPQ[PAD[pi - PW]]) continue; // 완전히 묻힘
      const b = BLOCKS[id], kind = b.kind, hi = (z + 1) * PW + x + 1, li = (y * LW + z + LR) * LW + x + LR;
      if (kind === 'plant' || kind === 'flat' || kind === 'panel' || kind === 'torch') {
        const s = skyP(PH_[hi], y), bl = Math.max(bAt(y, li), b.light) / 15, uv = uvq(kind === 'flat' ? b.top : b.side);
        if (kind === 'plant') { quad(x, y, z, [.15, 0, .15, .15, .9, .15, .85, .9, .85, .85, 0, .85], uv, s, bl, .9, true); quad(x, y, z, [.85, 0, .15, .85, .9, .15, .15, .9, .85, .15, 0, .85], uv, s, bl, .9, true); }
        else if (kind === 'torch') { const f = world.faceOf(x0 + x, y, z0 + z); torch(x, y, z, f, s, 1, uv); torches.push(x0 + x, y, z0 + z, f); }
        else if (kind === 'flat') { const h = id === 42 ? .04 : id === 41 ? .07 : .025; quad(x, y, z, [0, h, 1, 1, h, 1, 1, h, 0, 0, h, 0], uv, s, bl, 1); }
        else { const f = world.faceOf(x0 + x, y, z0 + z), q = .1; quad(x, y, z, f >= 4 || f < 0 ? [0, 0, q, 0, 1, q, 1, 1, q, 1, 0, q] : [q, 0, 0, q, 1, 0, q, 1, 1, q, 0, 1], uv, s, bl, .9, true); }
        continue;
      }
      const portal = kind === 'portal', liquid = portal || kind === 'liquid', fdir = b.front !== undefined || b.topDir ? world.faceOf(x0 + x, y, z0 + z) : -1;
      for (let fi = 0; fi < 6; fi++) {
        const f = FQ[fi], ni = pi + f.dn, n = PAD[ni];
        if (OPQ[n]) continue;
        if (liquid) { if (n === id || (!portal && fi === 3 && n)) continue; } else if (n === id && id === 23) continue;
        let tex = fi === 2 ? b.top : fi === 3 ? b.bot : b.side; if (b.front !== undefined && fi === (fdir < 0 ? 4 : fdir)) tex = b.front; if (b.topDir && fi === 2) tex = b.topDir[fdir < 0 ? 0 : fdir] ?? tex;
        const uv = uvq(tex), ny = y + f.d[1], nh = hi + f.d[2] * PW + f.d[0], nl = li + (f.d[1] * LW + f.d[2]) * LW + f.d[0], self = b.light, s0 = skyP(PH_[nh], ny), b0 = ny >= 0 && ny < CH ? bAt(ny, nl) : 0;
        if (liquid) {
          if (wv + 4 > wcap) growWater(); const o = wv, low = !portal && PAD[pi + PA] !== id ? .88 : 1, bb = Math.max(b0, self) * 17;
          for (let k = 0; k < 4; k++) { const v = f.v[k], p = wv * 4, u = wv * 2; wP[p] = (x + v.x) * 256; wP[p + 1] = (y + (v.y ? low : 0)) * 256; wP[p + 2] = (z + v.z) * 256; wU[u] = v.u ? uv[2] : uv[0]; wU[u + 1] = v.w ? uv[3] : uv[1]; wL[p] = s0 * 255; wL[p + 1] = bb; wL[p + 2] = f.s * 255; wv++; }
          wI[wi++] = o; wI[wi++] = o + 1; wI[wi++] = o + 2; wI[wi++] = o; wI[wi++] = o + 2; wI[wi++] = o + 3; continue;
        }
        if (vn + 4 > cap) growSolid(); const o = vn; let a0 = 0, a1 = 0, a2 = 0, a3 = 0;
        for (let k = 0; k < 4; k++) {
          const v = f.v[k], o1 = OPQ[PAD[ni + v.a]], o2 = OPQ[PAD[ni + v.b]], o3 = OPQ[PAD[ni + v.a + v.b]], ao = 1 - (o1 && o2 ? 3 : o1 + o2 + o3) * .17;
          // 꼭짓점 빛 = 둘레 네 칸의 평균 (횃불 빛이 부드럽게 번짐)
          let sk = s0, bk = b0, cnt = 1;
          if (!o1) { sk += skyP(PH_[nh + v.ha], ny + v.ya); bk += lit ? bAt(ny + v.ya, nl + v.la) : 0; cnt++; } if (!o2) { sk += skyP(PH_[nh + v.hb], ny + v.yb); bk += lit ? bAt(ny + v.yb, nl + v.lb) : 0; cnt++; }
          if (!o3 && !(o1 && o2)) { sk += skyP(PH_[nh + v.ha + v.hb], ny + v.ya + v.yb); bk += lit ? bAt(ny + v.ya + v.yb, nl + v.la + v.lb) : 0; cnt++; }
          const p = vn * 4, u = vn * 2; bufP[p] = (x + v.x) * 256; bufP[p + 1] = (y + v.y) * 256; bufP[p + 2] = (z + v.z) * 256; bufU[u] = v.u ? uv[2] : uv[0]; bufU[u + 1] = v.w ? uv[3] : uv[1];
          bufL[p] = sk / cnt * 255; bufL[p + 1] = Math.max(bk / cnt, self) * 17; bufL[p + 2] = f.s * ao * 255; vn++;
          if (k === 0) a0 = ao; else if (k === 1) a1 = ao; else if (k === 2) a2 = ao; else a3 = ao;
        }
        if (inn + 6 > bufI.length) bufI = grow(bufI, bufI.length * 2);
        if (a0 + a2 < a1 + a3) { bufI[inn++] = o + 1; bufI[inn++] = o + 2; bufI[inn++] = o + 3; bufI[inn++] = o + 1; bufI[inn++] = o + 3; bufI[inn++] = o; }
        else { bufI[inn++] = o; bufI[inn++] = o + 1; bufI[inn++] = o + 2; bufI[inn++] = o; bufI[inn++] = o + 2; bufI[inn++] = o + 3; }
      }
    }
  }
  const mk = (P, U, L, I, n, m, mat) => { if (!m) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, n * 4), 4)); g.setAttribute('uv', new THREE.BufferAttribute(U.slice(0, n * 2), 2, true)); g.setAttribute('aL', new THREE.BufferAttribute(L.slice(0, n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(I.subarray(0, m)) : I.slice(0, m), 1));
    let lo = 65535, hi = 0; for (let i = 1; i < n * 4; i += 4) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; }
    // 위치는 1/256칸 정수, 화면 밖 판정용 공은 실제 칸 단위
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(8, (lo + hi) / 512, 8), Math.hypot(8, (hi - lo) / 512, 8) + .1);
    const me = new THREE.Mesh(g, mat); me.position.set(x0, 0, z0); me.matrixAutoUpdate = false; me.updateMatrix(); return me; };
  return {solid: mk(bufP, bufU, bufL, bufI, vn, inn, material), water: mk(wP, wU, wL, wI, wv, wi, waterMat), torches};
}
