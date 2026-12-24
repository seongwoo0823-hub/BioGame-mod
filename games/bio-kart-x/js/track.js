// 3D 트랙 만들기: 도로 · 벽 · 기둥 · 지형(둑) · 하늘 · 꾸미기 소품 · 장치(아이템/부스터/장애물)
import { PropField } from './lod.js';
import * as THREE from 'three';
import { frameAt } from './path.js';
import { buildLayout } from './layout.js';
import { buildMovers } from './movers3d.js';
import { buildLandmarks } from './landmarks.js';
import { THEMES } from './maps.js';
import * as A from './assets.js';
import * as Look from './look.js';

const BASES = { cytosol: -0.65, vascular: -7, garden: -2.5, neuron: -0.65, immune: -0.65, helix: -60, canyon: -24, mega: -0.65, gastric: -2.5, capsid: -70, gut: -2.5, abyss: -26, freezer: -1.2 };
const PADS = { cytosol: 't01_03_atp_boost_pad', vascular: 't01_03_atp_boost_pad', garden: 't03_05_solar_boost_pad', neuron: 't04_05_action_potential_pad',
  immune: 't01_03_atp_boost_pad', helix: 't01_03_atp_boost_pad', canyon: 't03_05_solar_boost_pad', mega: 't04_05_action_potential_pad',
  ribosome: 't01_03_atp_boost_pad', nephron: 't01_03_atp_boost_pad', marrow: 't04_05_action_potential_pad', alveoli: 't01_03_atp_boost_pad',
  cardiac: 't01_03_atp_boost_pad', gastric: 't03_05_solar_boost_pad', cortex: 't04_05_action_potential_pad', capsid: 't04_05_action_potential_pad',
  gut: 't03_05_solar_boost_pad', freezer: 't01_03_atp_boost_pad', retina: 't04_05_action_potential_pad', abyss: 't01_03_atp_boost_pad' };
const GATE_IN = { t01_01_dna_start_gate: 4.43, t02_02_valve_gate: 4.43, t03_02_stomata_gate: 4.43, t04_01_synapse_portal_gate: 4.43, t05_01_antibody_y_gate: 4.43 };
const ZONE_THEME = { cytosol: 'cytosol', vascular: 'vascular', garden: 'garden', neuron: 'neuron', immune: 'immune' };

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hashStr = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// 이 맵에 쓰이는 소품 모델 이름 모으기 (맵 설정 안의 모든 'tXX_..', 'c01_..' 같은 이름 + 부스터 패드·장애물)
const PROP_RE = /^(t\d\d_\d\d|tr_\d\d|[a-z]\d\d)_[a-z0-9_]+$/;
export function mapPropPaths(map) {
  const want = new Set([PADS[map.id] || PADS.cytosol, 't02_03_rbc_bumper_cluster', 't05_03_virus_hazard_mine', ...(map.segs.some(g => g.ring) ? ['t05_05_perforin_ring_booster'] : [])]);
  const walk = o => { if (typeof o === 'string') { if (PROP_RE.test(o)) want.add(o); } else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk(map);
  const nt = THEMES[map.theme].night; for (const e of nt ? ['x02_corner_night_l', 'x02_corner_night_r'] : ['x01_corner_sign_l', 'x01_corner_sign_r', 'x06_balloon']) want.add(e);
  for (const e of ['x03_tire_stack', 'x04_flag', 'x05_flag_blue']) want.add(e);
  for (const seg of map.segs || []) if (seg.zone && ZONE_THEME[seg.zone]) want.add(PADS[ZONE_THEME[seg.zone]] || PADS.cytosol);
  return [...want];
}
// 도로·벽·땅은 화면을 거의 다 채우므로 반사 계산이 없는 가벼운 재질 + 하늘빛/땅빛만 더함
function groundMat(o, th) {
  const k = (o.envMapIntensity ?? 1), { roughness, metalness, envMapIntensity, ...rest } = o, m = new THREE.MeshLambertMaterial(rest);
  const sky = new THREE.Color(th.sky[0]).lerp(new THREE.Color(th.sky[1]), 0.5), low = new THREE.Color(th.ground).multiplyScalar(0.75), e = (th.night ? 0.6 : 0.75) * k * 0.8;
  m.onBeforeCompile = sh => {
    sh.uniforms.uSkyA = { value: sky.clone().multiplyScalar(1.35 * e) }; sh.uniforms.uLowA = { value: low.clone().multiplyScalar(e) };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkyA, uLowA;')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * mix(uLowA, uSkyA, smoothstep(-.7, .7, dot(normalize(vNormal), normalize((viewMatrix * vec4(0.,1.,0.,0.)).xyz))));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'bkxground';
  return m;
}
// 미리 받아 두기: 맵을 고르면 뒤에서 조용히 내려받아 출발 대기 시간을 줄임 (같은 약속을 다시 쓰므로 두 번 받지 않음)
export function preloadMapProps(map) {
  return Promise.all(mapPropPaths(map).map(p => A.lodded('props/' + p + '.glb').catch(() => null)));
}

export async function buildTrack(map, opts = {}) {
  const th = THEMES[map.theme];
  const LAY = buildLayout(map), S = LAY.S, branches = LAY.branches;
  const N = S.N, L = S.L;
  const group = new THREE.Group();
  const quality = opts.quality || 'high';
  const base = BASES[map.id] ?? -0.65;
  const R = rng(hashStr(map.id));
  const tmp = {};

  const matte = o => groundMat(o, th);
  // ---------- 도로 / 벽 메시
  const roadMat = matte({ map: Look.roadTex(th), roughness: 0.92, metalness: 0, envMapIntensity: 0.3 });
  const structMat = matte({ color: th.struct, roughness: 0.7, metalness: 0.1 });
  const wallMat = matte({ map: Look.wallTex(th), roughness: 0.32, metalness: 0 });
  const glowMat = new THREE.MeshStandardMaterial({ color: th.glow, emissive: th.glow, emissiveIntensity: th.night ? 1.6 : 0.18, roughness: 0.4, side: THREE.DoubleSide });
  const P = [[], [], [], []], I = [[], [], [], []], UV = [], UW = [];   // 0 road, 1 struct, 2 wall, 3 glow
  const vtx = (k, x, y, z) => { P[k].push(x, y, z); return P[k].length / 3 - 1; };
  const quad = (k, a, b, c, d) => I[k].push(a, b, c, a, c, d);
  const TH = 0.7, WH = 1.15, WT = 0.45;
  // 길 한 줄기를 그림. Q 단면들 · [i0,i1) · loop 큰길 · extL/extR 갈림길 입구에서 옆으로 넓어진 만큼
  const ribbon = (Q, i0, i1, loop, extL, extR, drop = 0, w0 = 0, w1 = 1e9) => {
    const at = (i, d, u) => { u -= drop; return [Q.px[i] + Q.rx[i] * d + Q.ux[i] * u, Q.py[i] + Q.ry[i] * d + Q.uy[i] * u, Q.pz[i] + Q.rz[i] * d + Q.uz[i] * u]; };
    const gapAt = i => (Q.f[i] & 2) !== 0, openAt = i => (Q.f[i] & 1) !== 0;
    for (let i = i0; i < i1; i++) {
      const j = loop ? (i + 1) % Q.N : i + 1;
      if (gapAt(i)) continue;
      const wi = Q.w[i], wj = Q.w[j], v0 = (i * Q.ds) / 18, v1 = ((i + 1) * Q.ds) / 18;
      const ex = E => { if (!E) return [0, 0]; const a = E[i], b = E[j]; return Math.abs(a - b) > 2 ? [0, 0] : [a, b]; };
      const [li, lj] = ex(extL), [ri, rj] = ex(extR), cl = li + lj > 1 ? 0.075 : 0, cr = ri + rj > 1 ? 0.925 : 1;
      // 노면 (갈림길 입구 쪽은 연석을 바깥으로 밀고 그 사이를 노면으로 채움)
      const a = vtx(0, ...at(i, -wi, 0)), b = vtx(0, ...at(i, wi, 0)), c = vtx(0, ...at(j, wj, 0)), d = vtx(0, ...at(j, -wj, 0));
      UV.push(cl, v0, cr, v0, cr, v1, cl, v1); quad(0, a, b, c, d);
      if (cr < 1) { const p = vtx(0, ...at(i, wi, 0)), q = vtx(0, ...at(i, wi + ri, 0)), r = vtx(0, ...at(j, wj + rj, 0)), t = vtx(0, ...at(j, wj, 0)); const k = m => Math.max(0.56, 1 - m / 16); UV.push(k(ri), v0, 1, v0, 1, v1, k(rj), v1); quad(0, p, q, r, t); }
      if (cl > 0) { const p = vtx(0, ...at(i, -wi - li, 0)), q = vtx(0, ...at(i, -wi, 0)), r = vtx(0, ...at(j, -wj, 0)), t = vtx(0, ...at(j, -wj - lj, 0)); const k = m => Math.min(0.44, m / 16); UV.push(0, v0, k(li), v0, k(lj), v1, 0, v1); quad(0, p, q, r, t); }
      const Li = -wi - li, Lj = -wj - lj, Ri = wi + ri, Rj = wj + rj;
      // 옆면 · 바닥
      for (const [di, dj, sgn] of [[Li, Lj, 1], [Ri, Rj, -1]]) {
        const p1 = vtx(1, ...at(i, di, 0)), p2 = vtx(1, ...at(j, dj, 0)), p3 = vtx(1, ...at(j, dj, -TH)), p4 = vtx(1, ...at(i, di, -TH));
        if (sgn > 0) quad(1, p1, p2, p3, p4); else quad(1, p1, p4, p3, p2);
      }
      { const p1 = vtx(1, ...at(i, Li, -TH)), p2 = vtx(1, ...at(i, Ri, -TH)), p3 = vtx(1, ...at(j, Rj, -TH)), p4 = vtx(1, ...at(j, Lj, -TH)); quad(1, p1, p4, p3, p2); }
      // 벽
      if (i < w0 || j > w1) continue;
      if (!openAt(i) && !openAt(j) && !(Q.f[i] & 8)) {
        for (const sgn of [-1, 1]) {
          const E = sgn > 0 ? extR : extL; if (E && Math.abs(E[i] - E[j]) > 2) continue;      // 갈라지는 곳은 비움
          const ei = sgn > 0 ? Ri : Li, ej = sgn > 0 ? Rj : Lj, ii = [ei, ei + sgn * WT], jj = [ej, ej + sgn * WT];
          const q = (k, dd1, dd2, u1, u2) => {
            const p1 = vtx(k, ...at(i, dd1[0], u1)), p2 = vtx(k, ...at(j, dd2[0], u1)), p3 = vtx(k, ...at(j, dd2[1], u2)), p4 = vtx(k, ...at(i, dd1[1], u2));
            if (k === 2) { const a = i * Q.ds / 5, b = (i + 1) * Q.ds / 5; UW.push(a, u1 > u2 ? 1 : 0, b, u1 > u2 ? 1 : 0, b, u1 > u2 ? 0 : 1, a, u1 > u2 ? 0 : 1); }
            if (sgn > 0) quad(k, p1, p4, p3, p2); else quad(k, p1, p2, p3, p4);
          };
          q(2, [ii[0], ii[0]], [jj[0], jj[0]], 0, WH);           // 안쪽 면
          q(3, [ii[0], ii[1]], [jj[0], jj[1]], WH, WH);           // 윗면(빛)
          q(2, [ii[1], ii[1]], [jj[1], jj[1]], WH, -TH);          // 바깥 면
        }
      } else if (Q.f[i] & 8) {
        // 루프: 낮은 테두리만
        for (const sgn of [-1, 1]) {
          const p1 = vtx(3, ...at(i, sgn * wi, 0)), p2 = vtx(3, ...at(j, sgn * wj, 0)), p3 = vtx(3, ...at(j, sgn * (wj + 0.3), 0.35)), p4 = vtx(3, ...at(i, sgn * (wi + 0.3), 0.35));
          if (sgn > 0) quad(3, p1, p4, p3, p2); else quad(3, p1, p2, p3, p4);
        }
      }
    }
  };
  ribbon(S, 0, N, true, S.extL, S.extR);
  for (const b of branches) if (!b.fly) ribbon(b.S, Math.max(0, b.ga - 3), Math.min(b.S.N - 1, b.gb + 3), false, null, null, 0.012, b.ga, b.gb);
  const mats = [roadMat, structMat, wallMat, glowMat];
  for (let k = 0; k < 4; k++) {
    if (!I[k].length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P[k], 3));
    if (k === 0) g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    if (k === 2) g.setAttribute('uv', new THREE.Float32BufferAttribute(UW, 2));
    g.setIndex(I[k]); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats[k]); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = k === 2;
    group.add(m);
  }

  // ---------- 출발선(체크 무늬) · 출발 칸 표시
  {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const g = cv.getContext('2d');
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
    const lineMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    const markMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
    const pos = [], uv = [], idx = [], mp = [], mi = [];
    const strip = (arrP, arrI, arrUV, sA, sB, dA, dB, rep) => {
      const fa = frameAt(S, sA, {}), fb = frameAt(S, sB, {});
      const pt = (f, d) => [f.px + f.rx * d + f.ux * 0.035, f.py + f.ry * d + f.uy * 0.035, f.pz + f.rz * d + f.uz * 0.035];
      const b0 = arrP.length / 3; arrP.push(...pt(fa, dA), ...pt(fa, dB), ...pt(fb, dB), ...pt(fb, dA));
      if (arrUV) arrUV.push(0, 0, rep, 0, rep, 1, 0, 1);
      arrI.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2);
    };
    const w0 = frameAt(S, 0, tmp).w;
    strip(pos, idx, uv, -1.2, 1.2, -w0, w0, Math.round(w0 / 1.2));
    // 출발 칸: 8자리 (race.grid 와 같은 자리)
    for (let i = 0; i < 8; i++) {
      const row = Math.floor(i / 2), col = i % 2, sg = L - 11 - row * 6.5, w = frameAt(S, sg, tmp).w, d = (col ? 1 : -1) * Math.min(3.2, w * 0.4);
      strip(mp, mi, null, sg + 1.6, sg + 1.9, d - 1.4, d + 1.4);            // 앞 가로줄
      strip(mp, mi, null, sg - 1.6, sg + 1.9, d - 1.4, d - 1.15);           // 왼쪽 세로
      strip(mp, mi, null, sg - 1.6, sg + 1.9, d + 1.15, d + 1.4);           // 오른쪽 세로
    }
    const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g1.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g1.setIndex(idx); g1.computeVertexNormals();
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3)); g2.setIndex(mi);
    const m1 = new THREE.Mesh(g1, lineMat), m2 = new THREE.Mesh(g2, markMat); m1.renderOrder = m2.renderOrder = 1;
    for (const m of [m1, m2]) { m.material.side = THREE.DoubleSide; group.add(m); }
  }

  // 큰길 + 갈림길 점을 한 줄로 (road 0 = 큰길, 1.. = 갈림길)
  const C = { px: [], py: [], pz: [], rx: [], ry: [], rz: [], uy: [], w: [], f: [], tag: [], road: [], i: [] };
  const addPts = (Q, a, b, road, ex) => { for (let i = a; i < b; i++) { for (const k of ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'uy', 'f', 'tag']) C[k].push(Q[k][i]); C.w.push(Q.w[i] + (ex ? Math.max(S.extL[i], S.extR[i]) : 0)); C.road.push(road); C.i.push(i); } };
  addPts(S, 0, N, 0, false); for (const b of branches) if (!b.fly) addPts(b.S, Math.max(0, b.ga - 6), Math.min(b.S.N, b.gb + 7), b.i + 1);
  const CN = C.px.length;
  // ---------- 공간 격자 (지형·소품 배치 검사용)
  const CELL = 8, grid = new Map();
  const key = (gx, gz) => gx * 73856093 ^ gz * 19349663;
  for (let i = 0; i < CN; i++) { const k = key(Math.floor(C.px[i] / CELL), Math.floor(C.pz[i] / CELL)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  function near(x, z, r, fn) {
    const g0 = Math.floor((x - r) / CELL), g1 = Math.floor((x + r) / CELL), h0 = Math.floor((z - r) / CELL), h1 = Math.floor((z + r) / CELL);
    for (let gx = g0; gx <= g1; gx++) for (let gz = h0; gz <= h1; gz++) { const a = grid.get(key(gx, gz)); if (a) for (const i of a) fn(i); }
  }
  function roadClear(x, z, r) { let ok = true; near(x, z, r + 12, i => { if (Math.hypot(C.px[i] - x, C.pz[i] - z) < C.w[i] + r + 2.5) ok = false; }); return ok; }

  // ---------- 지형 (도로 주변을 둑처럼 올림)
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, miny = 1e9, maxy = -1e9;
  for (let i = 0; i < CN; i++) { minx = Math.min(minx, C.px[i]); maxx = Math.max(maxx, C.px[i]); minz = Math.min(minz, C.pz[i]); maxz = Math.max(maxz, C.pz[i]); miny = Math.min(miny, C.py[i]); maxy = Math.max(maxy, C.py[i]); }
  const M = 160, gx0 = minx - M, gz0 = minz - M, gW = maxx - minx + 2 * M, gD = maxz - minz + 2 * M;
  const TC = quality === 'low' ? 4.5 : 3, nx = Math.ceil(gW / TC) + 1, nz = Math.ceil(gD / TC) + 1;
  const H = new Float32Array(nx * nz).fill(base), core = new Float32Array(nx * nz).fill(1e9), wbest = new Float32Array(nx * nz);
  const noLift = i => (C.f[i] & (2 | 8)) || !!map.float || C.uy[i] < 0.7 || C.tag[i] === 'bridge' || C.tag[i] === 'skybridge';
  for (let i = 0; i < CN; i += 1) {
    if (noLift(i)) continue;
    const tgt = C.py[i] - 0.68, wr = C.w[i] + WT + 0.6, ro = wr + 22;
    const cx = Math.round((C.px[i] - gx0) / TC), cz = Math.round((C.pz[i] - gz0) / TC), rc = Math.ceil(ro / TC);
    for (let a = -rc; a <= rc; a++) for (let b = -rc; b <= rc; b++) {
      const ix = cx + a, iz = cz + b; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
      const x = gx0 + ix * TC, z = gz0 + iz * TC, d = Math.hypot(x - C.px[i], z - C.pz[i]); if (d > ro) continue;
      const id = iz * nx + ix;
      // 기울어진 도로: 그 옆 위치의 실제 노면 높이를 따라감
      const hl = Math.hypot(C.rx[i], C.rz[i]) || 1, dl = Math.max(-C.w[i], Math.min(C.w[i], ((x - C.px[i]) * C.rx[i] + (z - C.pz[i]) * C.rz[i]) / hl));
      const t2 = tgt + C.ry[i] * dl / hl - Math.abs(C.ry[i]) * 0.6;
      if (d <= wr) { core[id] = Math.min(core[id], t2); }
      else { const wgt = 1 - (d - wr) / (ro - wr), ww = wgt * wgt * (3 - 2 * wgt); if (ww > wbest[id]) { wbest[id] = ww; H[id] = base + (t2 - base) * ww; } }
    }
  }
  for (let id = 0; id < H.length; id++) if (core[id] < 1e8) H[id] = core[id];
  // 멀리 있는 땅은 살짝 울퉁불퉁
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { const id = iz * nx + ix; if (wbest[id] < 0.01 && core[id] > 1e8) H[id] += Math.sin(ix * 0.37) * Math.cos(iz * 0.29) * 0.9 + Math.sin(ix * 0.11 + iz * 0.07) * 2.2; }
  function groundAt(x, z) {
    const fx = (x - gx0) / TC, fz = (z - gz0) / TC, ix = Math.max(0, Math.min(nx - 2, Math.floor(fx))), iz = Math.max(0, Math.min(nz - 2, Math.floor(fz)));
    const tx = Math.min(1, Math.max(0, fx - ix)), tz = Math.min(1, Math.max(0, fz - iz));
    const h00 = H[iz * nx + ix], h10 = H[iz * nx + ix + 1], h01 = H[(iz + 1) * nx + ix], h11 = H[(iz + 1) * nx + ix + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
  }
  if (!map.float) {
    const g = new THREE.PlaneGeometry((nx - 1) * TC, (nz - 1) * TC, nx - 1, nz - 1); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), guv = g.attributes.uv, c1 = new THREE.Color(th.ground), c2 = new THREE.Color(th.ground2), cc = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) + gx0 + (nx - 1) * TC / 2, z = pos.getZ(k) + gz0 + (nz - 1) * TC / 2;
      const ix = Math.round((x - gx0) / TC), iz = Math.round((z - gz0) / TC);
      const y = H[Math.max(0, Math.min(nz - 1, iz)) * nx + Math.max(0, Math.min(nx - 1, ix))];
      pos.setXYZ(k, x, y, z); guv.setXY(k, x / 13, z / 13);
      const n = (Math.sin(x * 0.13) * Math.cos(z * 0.11) + Math.sin(x * 0.031 + z * 0.047)) * 0.25 + 0.5;
      cc.copy(c1).lerp(c2, n); if (y < base + 0.5 && (map.id === 'canyon' || map.id === 'abyss')) cc.multiplyScalar(0.75);
      col[k * 3] = cc.r; col[k * 3 + 1] = cc.g; col[k * 3 + 2] = cc.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const gm = new THREE.Mesh(g, matte({ vertexColors: true, map: Look.groundTex(th), roughness: 1, envMapIntensity: 0.5 }));
    gm.receiveShadow = true; gm.matrixAutoUpdate = false;
    if (!th.night) Look.addHills(group, th, (minx + maxx) / 2, (minz + maxz) / 2, Math.hypot(maxx - minx, maxz - minz) / 2 + 40, base); group.add(gm);
  } else if (th.night) {
    // 우주: 멀리 떠 있는 행성
    const pl = new THREE.Mesh(new THREE.SphereGeometry(260, 40, 24), new THREE.MeshStandardMaterial({ color: '#6d28d9', emissive: '#4c1d95', emissiveIntensity: 0.5, roughness: 0.9 }));
    pl.position.set((minx + maxx) / 2 + 700, base - 120, (minz + maxz) / 2 - 900); pl.material.fog = false; group.add(pl);
    const ring = new THREE.Mesh(new THREE.RingGeometry(330, 420, 64), new THREE.MeshBasicMaterial({ color: '#a5b4fc', transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false }));
    ring.position.copy(pl.position); ring.rotation.set(-1.2, 0.3, 0); group.add(ring);
  } else {
    // 구름 바다
    const cg = new THREE.PlaneGeometry(4000, 4000); cg.rotateX(-Math.PI / 2);
    const cm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: '#f8fbff', roughness: 1, emissive: '#c7dcff', emissiveIntensity: 0.25 }));
    cm.position.y = base; group.add(cm);
  }

  // ---------- 기둥 (높이 뜬 도로 아래)
  const pillarM = [];
  for (let i = 0; i < CN; i += 12) {
    if (C.f[i] & (2 | 8) || C.uy[i] < 0.6) continue;
    for (const side of [-0.55, 0.55]) {
      const x = C.px[i] + C.rx[i] * C.w[i] * side, z = C.pz[i] + C.rz[i] * C.w[i] * side, top = C.py[i] + C.ry[i] * C.w[i] * side - TH;
      const gy = groundAt(x, z); if (top - gy < 2.2) continue;
      let blocked = false;
      near(x, z, 12, k => { if (k !== i && (C.road[k] !== C.road[i] || Math.abs(k - i) > 6 && (C.road[i] || Math.abs(k - i) < N - 6)) && Math.hypot(C.px[k] - x, C.pz[k] - z) < C.w[k] + 1.6 && C.py[k] < top - 1 && C.py[k] > gy - 1) blocked = true; });
      if (blocked) continue;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, (top + gy) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, top - gy, 1));
      pillarM.push(m);
    }
  }
  if (pillarM.length) {
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.75, 1, 10), structMat, pillarM.length);
    pillarM.forEach((m, k) => im.setMatrixAt(k, m)); im.computeBoundingSphere(); group.add(im);
  }

  // ---------- 하늘 · 빛 · 안개
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), Look.skyMat(th)); sky.renderOrder = -1; group.add(sky);
  const fog = new THREE.Fog(th.fog, 120, map.float ? 900 : 620);
  const lights = new THREE.Group();
  lights.add(new THREE.HemisphereLight(th.sky[1], th.ground, 0.55 * th.light + (th.night ? 0.35 : 0)));
  const sun = Look.makeSun(th, quality); lights.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(th.glow, th.night ? 0.9 : 0.35); fill.position.set(-60, 40, -80); lights.add(fill);
  group.add(lights);

  // ---------- 소품 배치 (먼저 모든 모델을 한꺼번에 받음 → 하나씩 기다리지 않음)
  await preloadMapProps(map);
  const wrapS = s => ((s % L) + L) % L;
  const segAt = (seg, frac) => { const m = S.marks.find(mm => mm.seg === seg); return m ? m.s0 + (m.s1 - m.s0) * frac : 0; };
  const propMats = new Map();   // path → matrices
  const addProp = (path, m) => { if (!propMats.has(path)) propMats.set(path, []); propMats.get(path).push(m); };
  const sizeCache = new Map();
  async function propSize(path) {
    if (!sizeCache.has(path)) {
      const parts = await A.merged('props/' + path + '.glb');
      const b = new THREE.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); }
      sizeCache.set(path, b);
    }
    return sizeCache.get(path);
  }
  const frameMatrix = (s, d, up, yaw, scale) => {
    const f = typeof s === 'object' ? LAY.at(s, tmp) : frameAt(S, s, tmp);
    const Tv = new THREE.Vector3(f.tx, f.ty, f.tz), Uv = new THREE.Vector3(f.ux, f.uy, f.uz), Rv = new THREE.Vector3(f.rx, f.ry, f.rz);
    const Xm = Rv.clone().negate();     // 모델 +X = 왼쪽
    const mtx = new THREE.Matrix4().makeBasis(Xm, Uv, Tv);
    if (yaw) mtx.multiply(new THREE.Matrix4().makeRotationY(yaw));
    const pos = new THREE.Vector3(f.px, f.py, f.pz).addScaledVector(Rv, d).addScaledVector(Uv, up);
    mtx.scale(new THREE.Vector3(scale, scale, scale)); mtx.setPosition(pos);
    return mtx;
  };
  const { items, pads, hazards, rings, ramps, gaps } = LAY;
  // 다른 길(갈림길·입구)을 막지 않는지
  const clearFork = (s, half) => { const n = Math.ceil(half / S.ds), i0 = Math.round(s / S.ds); for (let k = -n; k <= n; k++) { const i = (i0 + k + N * 4) % N; if (S.extL[i] > 0.3 || S.extR[i] > 0.3) return false; } return true; };
  const clearRoad = (x, y, z, r, road) => { let ok = true; near(x, z, r + 14, i => { if (C.road[i] !== road && Math.hypot(C.px[i] - x, C.pz[i] - z) < C.w[i] + r && Math.abs(C.py[i] - y) < 7) ok = false; }); return ok; };
  for (const mk of S.marks) {
    const seg = mk.seg, s0 = mk.s0, s1 = mk.s1, len = s1 - s0;
    if (seg.gate) {
      // 첫 구간의 문 = 출발/결승선 위 (s=0), 나머지는 구간 시작
      const gs = mk === S.marks[0] ? 0 : s0 + 2;
      const b = await propSize(seg.gate), w = frameAt(S, gs, tmp).w;
      // 기둥 안쪽 폭(실측)이 도로+벽 바깥에 오도록 크기 맞춤
      const inner = GATE_IN[seg.gate] || (b.max.x - b.min.x) * 0.3;
      const sc = ((w + WT + 0.6) / inner) * (seg.gateScale || 1);
      addProp(seg.gate, frameMatrix(gs, 0, -b.min.y * sc - 0.2, 0, sc));
    }
    if (seg.tunnel) {
      const b = await propSize(seg.tunnel), w = frameAt(S, s0 + len / 2, tmp).w;
      const sc = (w * 2 + 3) / Math.max(1, (b.max.x - b.min.x) * 0.82), plen = Math.max(4, (b.max.z - b.min.z) * sc * 0.96);
      const list = seg.tunnelAt ? seg.tunnelAt.map(f => s0 + len * f) : [];
      if (!seg.tunnelAt) for (let s = s0 + plen / 2; s < s1 - plen / 2 + 0.1; s += plen) list.push(s);
      for (const s of list) if (clearFork(s, plen / 2 + 2)) addProp(seg.tunnel, frameMatrix(s, 0, -b.min.y * sc - 0.3, 0, sc));
    }
    if (seg.side) {
      const [path, spacing, dist] = seg.side;
      const b = await propSize(path);
      for (let s = s0 + spacing / 2; s < s1; s += spacing) {
        const f = frameAt(S, s, tmp);
        for (const sgn of [-1, 1]) {
          const d = sgn * Math.max(dist, f.w + WT + 1.2);
          if (!clearFork(s, 3) || !clearRoad(f.px + f.rx * d, f.py, f.pz + f.rz * d, 1.4, 0)) continue;
          if (dist < f.w + 4) addProp(path, frameMatrix(s, d, -b.min.y, sgn > 0 ? -Math.PI / 2 : Math.PI / 2, 1));
          else {
            const x = f.px + f.rx * d, z = f.pz + f.rz * d; if (!roadClear(x, z, 2)) continue;
            const m = new THREE.Matrix4().makeRotationY(Math.atan2(-f.rx * sgn, -f.rz * sgn)); m.setPosition(x, groundAt(x, z) - b.min.y * 0.9, z); addProp(path, m);
          }
        }
      }
    }
  }
  for (const pd of pads) {
    const zt = pd.zone ? ZONE_THEME[pd.zone] : null, path = zt ? PADS[zt] || PADS.cytosol : PADS[map.id] || PADS.cytosol; pd.path = path;
    const b = await propSize(path), sc = 2.6 / Math.max(0.5, b.max.x - b.min.x);
    addProp(path, frameMatrix(pd, pd.d, -b.max.y * sc + 0.17, 0, sc));
  }
  for (const rg of rings) {
    const path = 't05_05_perforin_ring_booster', b = await propSize(path), w = LAY.at(rg, tmp).w, sc = (w * 1.6) / Math.max(1, b.max.x - b.min.x);
    addProp(path, frameMatrix(rg, 0, -b.min.y * sc - 0.2, 0, sc));
  }
  for (const h of hazards) {
    const bp = h.type === 'bumper', path = bp ? 't02_03_rbc_bumper_cluster' : 't05_03_virus_hazard_mine', b = await propSize(path), sc = bp ? 1.0 : 0.85;
    addProp(path, frameMatrix(h, h.d, -b.min.y * sc - (bp ? 0 : 0.25), bp ? Math.PI / 2 : 0, sc));
  }
  // 커브 바깥쪽 화살 표지판 · 타이어 더미, 출발 직선 깃발, 하늘 풍선
  {
    const free = (s, x, y, z) => { let ok = true; const i0 = Math.round(s / S.ds); near(x, z, 14, i => { const di = Math.abs(i - i0) % N; if ((C.road[i] || Math.min(di, N - di) * S.ds > 26) && Math.hypot(C.px[i] - x, C.pz[i] - z) < C.w[i] + 2.2 && Math.abs(C.py[i] - y) < 9) ok = false; }); return ok; };
    const put = (path, s, sgn, off, yaw, sc = 1, up = 0) => {
      const f = frameAt(S, s, tmp); if (f.f & (1 | 2 | 8) || f.uy < 0.8 || !clearFork(s, 2)) return;
      const d = sgn * (f.w + off); if (!free(s, f.px + f.rx * d, f.py, f.pz + f.rz * d)) return;
      addProp(path, frameMatrix(s, d, up, yaw, sc));
    };
    const nm = th.night ? 'x02_corner_night_' : 'x01_corner_sign_';
    for (const mk of S.marks) {
      const seg = mk.seg; if (!seg.turn || Math.abs(seg.turn) < 45 || seg.tunnel || seg.loop) continue;
      const len = mk.s1 - mk.s0, r = seg.turn > 0 ? 1 : -1, kk = Math.sign(frameAt(S, mk.s0 + len * 0.5, tmp).k) || r;
      const n = Math.max(2, Math.min(9, Math.round(len / 11)));
      for (let i = 0; i < n; i++) { const s = mk.s0 + len * (0.12 + 0.76 * i / (n - 1)); put(nm + (kk > 0 ? 'r' : 'l'), s, -kk, 1.35, kk * -0.5, 1.15); if (i < n - 1 && quality !== 'low') put('x03_tire_stack', s + len * 0.38 / (n - 1), -kk, 1.1, Math.PI / 2, 1.05); }
    }
    for (let q = -40, i = 0; q <= 64; q += 8, i++) for (const sgn of [-1, 1]) put(i % 2 ? 'x04_flag' : 'x05_flag_blue', wrapS(q), sgn, 2.6, sgn > 0 ? 0 : Math.PI);
    if (!th.night) for (let k = 0, t = 0; k < 9 && t < 90; t++) {
      const x = minx - 30 + R() * (maxx - minx + 60), z = minz - 30 + R() * (maxz - minz + 60); if (!roadClear(x, z, 7)) continue;
      const y = maxy + 6 + R() * 34, sc = 0.9 + R() * 0.8; addProp('x06_balloon', new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(sc, sc, sc))); k++;
    }
  }
  // 갈림길 갈라지는 코: 타이어 더미 + 양쪽 화살 표지판
  for (const b of branches) if (!b.fly) for (const [m, dir] of [[b.m0, 1], [b.m1, -1]]) {
    const f = frameAt(S, m + dir * 2.4, tmp), d = b.side * (f.w + 0.75); addProp('x03_tire_stack', frameMatrix(m + dir * 2.4, d, 0, Math.PI / 2, 1.15));
    if (dir > 0) addProp((th.night ? 'x02_corner_night_' : 'x01_corner_sign_') + (b.side > 0 ? 'r' : 'l'), frameMatrix(m + 6, b.side * (frameAt(S, m + 6, tmp).w + 1.4), 0, 0, 1.0));
  }
  const movers = buildMovers(LAY, map, th, quality); group.add(movers.group);
  const land = buildLandmarks({ map, th, S, C, near, groundAt, roadClear, R, quality, box: { minx, maxx, minz, maxz, miny, maxy }, base }); group.add(land.group);
  // 흩뿌린 소품 (길에서 떨어진 곳)
  const count = quality === 'low' ? 70 : quality === 'mid' ? 120 : 170;
  const scatter = map.scatter || [], farOf = (x, z, r) => land.spots.every(q => Math.hypot(q.x - x, q.z - z) > q.r + r);
  for (let n = 0, tries = 0; n < count && tries < count * 12; tries++) {
    const path = scatter[Math.floor(R() * scatter.length)];
    const x = gx0 + 40 + R() * (gW - 80), z = gz0 + 40 + R() * (gD - 80);
    const b = await propSize(path); const rr = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5;
    const sc = 0.9 + R() * 0.9;
    if (!roadClear(x, z, rr * sc + 2) || !farOf(x, z, rr * sc)) continue;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, groundAt(x, z) - b.min.y * sc * 0.85, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * Math.PI * 2), new THREE.Vector3(sc, sc, sc));
    addProp(path, m); n++;
  }
  // 랜드마크 (크게)
  for (const [path, scl] of map.hero || []) {
    for (let k = 0, tries = 0; k < 2 && tries < 80; tries++) {
      const b = await propSize(path), rr = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5 * scl;
      const ang = R() * Math.PI * 2, dist = 0.25 + R() * 0.45;
      const x = (minx + maxx) / 2 + Math.cos(ang) * (gW / 2) * dist, z = (minz + maxz) / 2 + Math.sin(ang) * (gD / 2) * dist;
      if (!roadClear(x, z, rr + 3) || !farOf(x, z, rr)) continue;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, groundAt(x, z) - b.min.y * scl * 0.9, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(scl, scl, scl));
      addProp(path, m); k++;
    }
  }
  // 연못 / 구름
  if (map.pond) for (const [g0, g1] of gaps) {
    const f = frameAt(S, (g0 + g1) / 2, tmp);
    const wg = new THREE.Mesh(new THREE.CircleGeometry(26, 40), new THREE.MeshStandardMaterial({ color: th.pond || '#38bdf8', emissive: th.pond || '#000000', emissiveIntensity: th.pond ? 0.25 : 0, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 }));
    wg.rotation.x = -Math.PI / 2; wg.position.set(f.px, groundAt(f.px, f.pz) + 0.25, f.pz); group.add(wg);
  }
  if (!th.night) Look.addClouds(group, (minx + maxx) / 2, (minz + maxz) / 2, Math.hypot(maxx - minx, maxz - minz) / 2, maxy, quality === 'low');
  if (th.clouds) {
    const cc = document.createElement('canvas'); cc.width = cc.height = 128; const g = cc.getContext('2d');
    for (let k = 0; k < 14; k++) { const gr = g.createRadialGradient(64 + (R() - 0.5) * 50, 64 + (R() - 0.5) * 30, 0, 64, 64, 30 + R() * 30); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const tex = new THREE.CanvasTexture(cc); tex.colorSpace = THREE.SRGBColorSpace;
    const cmat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: true });
    for (let k = 0; k < (quality === 'low' ? 30 : 60); k++) {
      const sp = new THREE.Sprite(cmat); const sz = 30 + R() * 70; sp.scale.set(sz, sz * 0.5, 1);
      if (map.float) {
        sp.position.set(gx0 + R() * gW, base + 4 + R() * 50, gz0 + R() * gD);
        if (!roadClear(sp.position.x, sp.position.z, sz * 0.3)) sp.position.y = base + 2 + R() * 8;
      } else sp.position.set(gx0 + R() * gW, maxy + 45 + R() * 70, gz0 + R() * gD);   // 땅 있는 맵: 하늘 높이
      group.add(sp);
    }
  }
  const propGroup = new THREE.Group(); group.add(propGroup);
  const field = new PropField(quality === 'low');
  await Promise.all([...propMats].map(async ([path, ms]) => { const hi = quality !== 'low'; propGroup.add(field.add(await A.lodded('props/' + path + '.glb'), ms, hi && !/grass|grandstand|dome|pool|mountain|loop|cliff|balloon|tire/.test(path), hi)); }));

  // 미니맵용 점
  const mini = []; for (let i = 0; i < N; i += 3) mini.push([S.px[i], S.pz[i], S.py[i]]);
  const miniB = branches.filter(b => !b.fly).map(b => { const a = []; for (let i = b.ga; i <= b.gb; i += 3) a.push([b.S.px[i], b.S.pz[i], b.S.py[i]]); return a; });

  return {
    ...LAY, map, theme: th, sun, field, group, fog, base, groundAt, mini, miniB, moversFx: movers, land,
    bounds: { minx, maxx, minz, maxz, miny, maxy },
    isOpen(s) { const f = frameAt(S, s, tmp); return (f.f & 1) !== 0; },
  };
}
