// 3D 트랙 만들기: 도로 · 벽 · 기둥 · 지형(둑) · 하늘 · 꾸미기 소품 · 장치(아이템/부스터/장애물)
import { PropField } from './lod.js';
import * as THREE from 'three';
import { buildPath, frameAt } from './path.js';
import { THEMES } from './maps.js';
import * as A from './assets.js';
import * as Look from './look.js';

const BASES = { cytosol: -0.65, vascular: -7, garden: -2.5, neuron: -0.65, immune: -0.65, helix: -60, canyon: -24, mega: -0.65, gastric: -2.5, capsid: -70 };
const PADS = { cytosol: 't01_03_atp_boost_pad', vascular: 't01_03_atp_boost_pad', garden: 't03_05_solar_boost_pad', neuron: 't04_05_action_potential_pad',
  immune: 't01_03_atp_boost_pad', helix: 't01_03_atp_boost_pad', canyon: 't03_05_solar_boost_pad', mega: 't04_05_action_potential_pad',
  ribosome: 't01_03_atp_boost_pad', nephron: 't01_03_atp_boost_pad', marrow: 't04_05_action_potential_pad', alveoli: 't01_03_atp_boost_pad',
  cardiac: 't01_03_atp_boost_pad', gastric: 't03_05_solar_boost_pad', cortex: 't04_05_action_potential_pad', capsid: 't04_05_action_potential_pad' };
const GATE_IN = { t01_01_dna_start_gate: 4.43, t02_02_valve_gate: 4.43, t03_02_stomata_gate: 4.43, t04_01_synapse_portal_gate: 4.43, t05_01_antibody_y_gate: 4.43 };
const ZONE_THEME = { cytosol: 'cytosol', vascular: 'vascular', garden: 'garden', neuron: 'neuron', immune: 'immune' };

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hashStr = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// 이 맵에 쓰이는 소품 모델 이름 모으기 (맵 설정 안의 모든 'tXX_..', 'c01_..' 같은 이름 + 부스터 패드·장애물)
const PROP_RE = /^(t\d\d_\d\d|tr_\d\d|[a-z]\d\d)_[a-z0-9_]+$/;
export function mapPropPaths(map) {
  const want = new Set([PADS[map.id] || PADS.cytosol, 't02_03_rbc_bumper_cluster', 't05_03_virus_hazard_mine']);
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
  const S = buildPath(map);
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
  const at = (i, d, u) => [S.px[i] + S.rx[i] * d + S.ux[i] * u, S.py[i] + S.ry[i] * d + S.uy[i] * u, S.pz[i] + S.rz[i] * d + S.uz[i] * u];
  const gapAt = i => (S.f[i] & 2) !== 0;
  const openAt = i => (S.f[i] & 1) !== 0;
  const TH = 0.7, WH = 1.15, WT = 0.45;
  let vacc = 0;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    vacc += S.ds;
    if (gapAt(i) && gapAt(j)) continue;
    if (gapAt(i) !== gapAt(j) && gapAt(i)) continue;
    const wi = S.w[i], wj = S.w[j];
    // 노면
    const a = vtx(0, ...at(i, -wi, 0)), b = vtx(0, ...at(i, wi, 0)), c = vtx(0, ...at(j, wj, 0)), d = vtx(0, ...at(j, -wj, 0));
    const v0 = (i * S.ds) / 18, v1 = ((i + 1) * S.ds) / 18;
    UV.push(0, v0, 1, v0, 1, v1, 0, v1);
    quad(0, a, b, c, d);
    // 옆면 · 바닥
    const sides = [[-wi, -wj, 1], [wi, wj, -1]];
    for (const [di, dj, sgn] of sides) {
      const p1 = vtx(1, ...at(i, di, 0)), p2 = vtx(1, ...at(j, dj, 0)), p3 = vtx(1, ...at(j, dj, -TH)), p4 = vtx(1, ...at(i, di, -TH));
      if (sgn > 0) quad(1, p1, p2, p3, p4); else quad(1, p1, p4, p3, p2);
    }
    { const p1 = vtx(1, ...at(i, -wi, -TH)), p2 = vtx(1, ...at(i, wi, -TH)), p3 = vtx(1, ...at(j, wj, -TH)), p4 = vtx(1, ...at(j, -wj, -TH)); quad(1, p1, p4, p3, p2); }
    // 벽
    if (!openAt(i) && !openAt(j) && !(S.f[i] & 8)) {
      for (const sgn of [-1, 1]) {
        const ii = [sgn * wi, sgn * (wi + WT)], jj = [sgn * wj, sgn * (wj + WT)];
        const q = (k, dd1, dd2, u1, u2) => {
          const p1 = vtx(k, ...at(i, dd1[0], u1)), p2 = vtx(k, ...at(j, dd2[0], u1)), p3 = vtx(k, ...at(j, dd2[1], u2)), p4 = vtx(k, ...at(i, dd1[1], u2));
          if (k === 2) { const a = i * S.ds / 5, b = (i + 1) * S.ds / 5; UW.push(a, u1 > u2 ? 1 : 0, b, u1 > u2 ? 1 : 0, b, u1 > u2 ? 0 : 1, a, u1 > u2 ? 0 : 1); }
          if (sgn > 0) quad(k, p1, p4, p3, p2); else quad(k, p1, p2, p3, p4);
        };
        q(2, [ii[0], ii[0]], [jj[0], jj[0]], 0, WH);           // 안쪽 면
        q(3, [ii[0], ii[1]], [jj[0], jj[1]], WH, WH);           // 윗면(빛)
        q(2, [ii[1], ii[1]], [jj[1], jj[1]], WH, -TH);          // 바깥 면
      }
    } else if (S.f[i] & 8) {
      // 루프: 낮은 테두리만
      for (const sgn of [-1, 1]) {
        const p1 = vtx(3, ...at(i, sgn * wi, 0)), p2 = vtx(3, ...at(j, sgn * wj, 0)), p3 = vtx(3, ...at(j, sgn * (wj + 0.3), 0.35)), p4 = vtx(3, ...at(i, sgn * (wi + 0.3), 0.35));
        if (sgn > 0) quad(3, p1, p4, p3, p2); else quad(3, p1, p2, p3, p4);
      }
    }
  }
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

  // ---------- 공간 격자 (지형·소품 배치 검사용)
  const CELL = 8, grid = new Map();
  const key = (gx, gz) => gx * 73856093 ^ gz * 19349663;
  for (let i = 0; i < N; i++) { const k = key(Math.floor(S.px[i] / CELL), Math.floor(S.pz[i] / CELL)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  function near(x, z, r, fn) {
    const g0 = Math.floor((x - r) / CELL), g1 = Math.floor((x + r) / CELL), h0 = Math.floor((z - r) / CELL), h1 = Math.floor((z + r) / CELL);
    for (let gx = g0; gx <= g1; gx++) for (let gz = h0; gz <= h1; gz++) { const a = grid.get(key(gx, gz)); if (a) for (const i of a) fn(i); }
  }
  function roadClear(x, z, r) { let ok = true; near(x, z, r + 12, i => { if (Math.hypot(S.px[i] - x, S.pz[i] - z) < S.w[i] + r + 2.5) ok = false; }); return ok; }

  // ---------- 지형 (도로 주변을 둑처럼 올림)
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, miny = 1e9, maxy = -1e9;
  for (let i = 0; i < N; i++) { minx = Math.min(minx, S.px[i]); maxx = Math.max(maxx, S.px[i]); minz = Math.min(minz, S.pz[i]); maxz = Math.max(maxz, S.pz[i]); miny = Math.min(miny, S.py[i]); maxy = Math.max(maxy, S.py[i]); }
  const M = 160, gx0 = minx - M, gz0 = minz - M, gW = maxx - minx + 2 * M, gD = maxz - minz + 2 * M;
  const TC = quality === 'low' ? 4.5 : 3, nx = Math.ceil(gW / TC) + 1, nz = Math.ceil(gD / TC) + 1;
  const H = new Float32Array(nx * nz).fill(base), core = new Float32Array(nx * nz).fill(1e9), wbest = new Float32Array(nx * nz);
  const noLift = i => (S.f[i] & (2 | 8)) || !!map.float || S.uy[i] < 0.7 || S.tag[i] === 'bridge' || S.tag[i] === 'skybridge';
  for (let i = 0; i < N; i += 1) {
    if (noLift(i)) continue;
    const tgt = S.py[i] - 0.68, wr = S.w[i] + WT + 0.6, ro = wr + 22;
    const cx = Math.round((S.px[i] - gx0) / TC), cz = Math.round((S.pz[i] - gz0) / TC), rc = Math.ceil(ro / TC);
    for (let a = -rc; a <= rc; a++) for (let b = -rc; b <= rc; b++) {
      const ix = cx + a, iz = cz + b; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
      const x = gx0 + ix * TC, z = gz0 + iz * TC, d = Math.hypot(x - S.px[i], z - S.pz[i]); if (d > ro) continue;
      const id = iz * nx + ix;
      // 기울어진 도로: 그 옆 위치의 실제 노면 높이를 따라감
      const hl = Math.hypot(S.rx[i], S.rz[i]) || 1, dl = Math.max(-S.w[i], Math.min(S.w[i], ((x - S.px[i]) * S.rx[i] + (z - S.pz[i]) * S.rz[i]) / hl));
      const t2 = tgt + S.ry[i] * dl / hl - Math.abs(S.ry[i]) * 0.6;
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
      cc.copy(c1).lerp(c2, n); if (y < base + 0.5 && map.id === 'canyon') cc.multiplyScalar(0.75);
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
  for (let i = 0; i < N; i += 12) {
    if (S.f[i] & (2 | 8) || S.uy[i] < 0.6) continue;
    for (const side of [-0.55, 0.55]) {
      const x = S.px[i] + S.rx[i] * S.w[i] * side, z = S.pz[i] + S.rz[i] * S.w[i] * side, top = S.py[i] + S.ry[i] * S.w[i] * side - TH;
      const gy = groundAt(x, z); if (top - gy < 2.2) continue;
      let blocked = false;
      near(x, z, 12, k => { if (k !== i && Math.abs(k - i) > 6 && Math.abs(k - i) < N - 6 && Math.hypot(S.px[k] - x, S.pz[k] - z) < S.w[k] + 1.6 && S.py[k] < top - 1 && S.py[k] > gy - 1) blocked = true; });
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
    const f = frameAt(S, s, tmp);
    const Tv = new THREE.Vector3(f.tx, f.ty, f.tz), Uv = new THREE.Vector3(f.ux, f.uy, f.uz), Rv = new THREE.Vector3(f.rx, f.ry, f.rz);
    const Xm = Rv.clone().negate();     // 모델 +X = 왼쪽
    const mtx = new THREE.Matrix4().makeBasis(Xm, Uv, Tv);
    if (yaw) mtx.multiply(new THREE.Matrix4().makeRotationY(yaw));
    const pos = new THREE.Vector3(f.px, f.py, f.pz).addScaledVector(Rv, d).addScaledVector(Uv, up);
    mtx.scale(new THREE.Vector3(scale, scale, scale)); mtx.setPosition(pos);
    return mtx;
  };
  const items = [], pads = [], hazards = [], rings = [], ramps = [], gaps = [];
  for (const mk of S.marks) {
    const seg = mk.seg, s0 = mk.s0, s1 = mk.s1, len = s1 - s0;
    if (seg.gap) gaps.push([s0, s1]);
    if (seg.ramp) ramps.push({ s: s1, h: seg.rise, len: seg.len });
    const zoneTheme = seg.zone ? ZONE_THEME[seg.zone] : null;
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
      for (const s of list) addProp(seg.tunnel, frameMatrix(s, 0, -b.min.y * sc - 0.3, 0, sc));
    }
    if (seg.side) {
      const [path, spacing, dist] = seg.side;
      const b = await propSize(path);
      for (let s = s0 + spacing / 2; s < s1; s += spacing) {
        const f = frameAt(S, s, tmp);
        for (const sgn of [-1, 1]) {
          const d = sgn * Math.max(dist, f.w + WT + 1.2);
          if (dist < f.w + 4) addProp(path, frameMatrix(s, d, -b.min.y, sgn > 0 ? -Math.PI / 2 : Math.PI / 2, 1));
          else {
            const x = f.px + f.rx * d, z = f.pz + f.rz * d; if (!roadClear(x, z, 2)) continue;
            const m = new THREE.Matrix4().makeRotationY(Math.atan2(-f.rx * sgn, -f.rz * sgn)); m.setPosition(x, groundAt(x, z) - b.min.y * 0.9, z); addProp(path, m);
          }
        }
      }
    }
    for (const fr of seg.items || []) {
      const s = s0 + len * fr, w = frameAt(S, s, tmp).w, n = w > 8 ? 5 : 4;
      for (let k = 0; k < n; k++) items.push({ s, d: (-0.72 + 1.44 * k / (n - 1)) * w, t: 0, alive: true });
    }
    for (const [fr, dl] of seg.pads || []) {
      const s = s0 + len * fr, w = frameAt(S, s, tmp).w; const path = zoneTheme ? PADS[zoneTheme] || PADS.cytosol : PADS[map.id];
      pads.push({ s, d: dl * w * 0.7, path });
      const b = await propSize(path); const sc = 2.6 / Math.max(0.5, b.max.x - b.min.x);
      addProp(path, frameMatrix(s, dl * w * 0.7, -b.max.y * sc + 0.17, 0, sc));
    }
    for (const fr of seg.ring || []) {
      const s = s0 + len * fr; rings.push({ s, d: 0 });
      const b = await propSize('t05_05_perforin_ring_booster'), w = frameAt(S, s, tmp).w, sc = (w * 1.6) / Math.max(1, b.max.x - b.min.x);
      addProp('t05_05_perforin_ring_booster', frameMatrix(s, 0, -b.min.y * sc - 0.2, 0, sc));
    }
    for (const [fr, dl, type] of seg.hz || []) {
      const s = s0 + len * fr, w = frameAt(S, s, tmp).w, d = dl * w;
      hazards.push({ s, d, type, r: type === 'bumper' ? 2.3 : 1.5 });
      const path = type === 'bumper' ? 't02_03_rbc_bumper_cluster' : 't05_03_virus_hazard_mine';
      const b = await propSize(path), sc = type === 'bumper' ? 1.0 : 0.85;
      addProp(path, frameMatrix(s, d, -b.min.y * sc - (type === 'mine' ? 0.25 : 0), type === 'bumper' ? Math.PI / 2 : 0, sc));
    }
  }
  // 커브 바깥쪽 화살 표지판 · 타이어 더미, 출발 직선 깃발, 하늘 풍선
  {
    const free = (s, x, y, z) => { let ok = true; const i0 = Math.round(s / S.ds); near(x, z, 14, i => { const di = Math.abs(i - i0) % N; if (Math.min(di, N - di) * S.ds > 26 && Math.hypot(S.px[i] - x, S.pz[i] - z) < S.w[i] + 2.6 && Math.abs(S.py[i] - y) < 9) ok = false; }); return ok; };
    const put = (path, s, sgn, off, yaw, sc = 1, up = 0) => {
      const f = frameAt(S, s, tmp); if (f.f & (1 | 2 | 8) || f.uy < 0.8) return;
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
  // 흩뿌린 소품 (길에서 떨어진 곳)
  const count = quality === 'low' ? 70 : quality === 'mid' ? 120 : 170;
  const scatter = map.scatter || [];
  for (let n = 0, tries = 0; n < count && tries < count * 12; tries++) {
    const path = scatter[Math.floor(R() * scatter.length)];
    const x = gx0 + 40 + R() * (gW - 80), z = gz0 + 40 + R() * (gD - 80);
    const b = await propSize(path); const rr = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5;
    const sc = 0.9 + R() * 0.9;
    if (!roadClear(x, z, rr * sc + 2)) continue;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, groundAt(x, z) - b.min.y * sc * 0.85, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * Math.PI * 2), new THREE.Vector3(sc, sc, sc));
    addProp(path, m); n++;
  }
  // 랜드마크 (크게)
  for (const [path, scl] of map.hero || []) {
    for (let k = 0, tries = 0; k < 2 && tries < 80; tries++) {
      const b = await propSize(path), rr = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5 * scl;
      const ang = R() * Math.PI * 2, dist = 0.25 + R() * 0.45;
      const x = (minx + maxx) / 2 + Math.cos(ang) * (gW / 2) * dist, z = (minz + maxz) / 2 + Math.sin(ang) * (gD / 2) * dist;
      if (!roadClear(x, z, rr + 3)) continue;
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

  return {
    map, theme: th, sun, field, S, L, N, group, fog, items, pads, hazards, rings, ramps, gaps, base, groundAt, mini,
    bounds: { minx, maxx, minz, maxz, miny, maxy },
    frame: (s, out) => frameAt(S, s, out),
    isGap(s) { s = ((s % L) + L) % L; for (const [a, b] of gaps) if (s >= a && s < b) return true; return false; },
    isOpen(s) { const f = frameAt(S, s, tmp); return (f.f & 1) !== 0; },
    wrap(s) { return ((s % L) + L) % L; },
  };
}
