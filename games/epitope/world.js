// 에피토프: 레벨을 실제 3D 지형·충돌체·소품·함정으로 짓고, 충돌 질의를 맡음
import * as THREE from 'three';
import { Kit, meshOf, toon, OUTLINE } from '../bio-egg/models.js';
import { LEVELS } from './levels.js';
import { AREAS } from './data.js';

const CELL = 8;
export class World {
  constructor(scene) { this.scene = scene; this.root = null; this.lv = null; }
  clear() { if (this.root) { this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); } }
  build(id, state) {
    this.clear();
    const lv = LEVELS[id](); this.lv = lv; this.id = id; const A = AREAS[id];
    const root = new THREE.Group(); this.root = root; this.scene.add(root);
    this.statics = []; this.dyn = []; this.grid = new Map();
    // 하늘·안개·빛
    { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, A.sky[0]); gr.addColorStop(1, A.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.scene.background = t; }
    this.scene.fog = new THREE.Fog(A.fog, A.fogN, A.fogF);
    // 정적 지형 + 소품을 한 덩어리로
    const kG = new Kit({ outline: 0 }), kP = new Kit({ outline: 0.045 });
    const jit = (hex, i) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, ((i * 9301 + 49297) % 233280 / 233280 - 0.5) * 0.05); return '#' + c.getHexString(); };
    lv.blocks.forEach((b, i) => {
      kG.add('box', jit(b.col, i), { p: [b.x, b.y + b.h / 2, b.z], s: [b.w, b.h, b.d] });
      if (b.top) kG.add('box', jit(b.top, i + 7), { p: [b.x, b.y + b.h + 0.03, b.z], s: [b.w - 0.02, 0.06, b.d - 0.02] });
      if (b.h > 2.2 && b.w > 0.5 && b.d > 0.5 && !b.top) kG.add('box', shade(b.col, 0.08), { p: [b.x, b.y + b.h + 0.08, b.z], s: [b.w + 0.12, 0.16, b.d + 0.12] });
      this.addBox(b.x - b.w / 2, b.x + b.w / 2, b.y, b.y + b.h, b.z - b.d / 2, b.z + b.d / 2);
    });
    for (const r of lv.ramps) this.buildRamp(r, kG);
    for (const p of lv.props) this.buildProp(p, kP, kG);
    const gm = new THREE.Mesh(kG.build().geo, toon()); gm.receiveShadow = true; gm.castShadow = true; root.add(gm);
    const pb = kP.build(); const pm = meshOf(pb); pm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); root.add(pm);
    // 동적 요소
    this.lamps = lv.lamps.map((l) => this.buildLamp(l, state));
    this.items = lv.items.map((it, i) => this.buildItem(it, i, state)).filter(Boolean);
    this.traps = lv.traps.map((t) => this.buildTrap(t));
    this.lifts = lv.lifts.map((l) => this.buildLift(l));
    this.doors = lv.doors.map((d) => this.buildDoor(d, state));
    this.fogs = lv.fogs.map((f) => this.buildFog(f, state));
    this.portals = lv.portals.map((p) => this.buildPortal(p));
    this.altars = lv.altars.map((a) => this.buildAltar(a, state));
    this.msgs = lv.msgs.map((m) => { const g = meshOf((() => { const k = new Kit({ outline: 0.03 }); k.add('box', '#8a8078', { p: [0, 0.35, 0], s: [0.5, 0.7, 0.16] }); k.add('box', '#ffe8a0', { p: [0, 0.45, 0.085], s: [0.32, 0.3, 0.02], outline: false }); return k.build(); })(), toon('msg', { emissive: '#ffd27a', ei: 0.25 })); g.position.set(m.x, m.y, m.z); root.add(g); return { ...m, g }; });
    return lv;
  }
  // ---------------------------------------------------------------- 충돌체
  addBox(x0, x1, y0, y1, z0, z1, o = {}) {
    const c = { t: 'box', x0, x1, y0, y1, z0, z1, ...o };
    if (o.dyn) { this.dyn.push(c); return c; }
    this.statics.push(c);
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++) for (let gz = Math.floor(z0 / CELL); gz <= Math.floor(z1 / CELL); gz++) { const k = gx + ',' + gz; let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(c); }
    return c;
  }
  addRamp(r) { const c = { t: 'ramp', ...r }; this.statics.push(c); for (let gx = Math.floor(r.x0 / CELL); gx <= Math.floor(r.x1 / CELL); gx++) for (let gz = Math.floor(r.z0 / CELL); gz <= Math.floor(r.z1 / CELL); gz++) { const k = gx + ',' + gz; let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(c); } }
  near(x, z) { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); return this.grid.get(k) || []; }
  rampH(r, x, z) { const t = r.axis === 'z' ? (z - r.z0) / (r.z1 - r.z0) : (x - r.x0) / (r.x1 - r.x0); return r.y0 + (r.y1 - r.y0) * Math.max(0, Math.min(1, t)); }
  /** (x,z)에서 y+step 이하의 가장 높은 바닥 */
  ground(x, z, y, step = 0.6) {
    let best = -1e9, on = null;
    const test = (c) => {
      if (c.off) return;
      if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) return;
      const top = c.t === 'ramp' ? this.rampH(c, x, z) : c.y1;
      if (top <= y + step && top > best) { best = top; on = c; }
    };
    for (const c of this.near(x, z)) test(c); for (const c of this.dyn) test(c);
    return { y: best, c: on };
  }
  /** 원기둥(반지름 r, 키 h)을 벽에서 밀어냄 */
  push(p, r, h, step = 0.6) {
    const test = (c) => {
      if (c.off || c.t !== 'box' || c.pass) return;
      if (c.y1 <= p.y + step || c.y0 >= p.y + h) return;
      const qx = Math.max(c.x0, Math.min(p.x, c.x1)), qz = Math.max(c.z0, Math.min(p.z, c.z1));
      const dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) return;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const ex = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = Math.min(...ex), i = ex.indexOf(m); if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.z = c.z0 - r; else p.z = c.z1 + r; }
    };
    for (const c of this.near(p.x, p.z)) test(c); for (const c of this.dyn) test(c);
  }
  /** 두 점 사이 시야가 막혔나 (거친 검사) */
  blocked(a, b) {
    const n = Math.ceil(a.distanceTo(b) / 1.5);
    for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t + 1.2, z = a.z + (b.z - a.z) * t; for (const c of this.near(x, z)) if (c.t === 'box' && !c.off && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y > c.y0 && y < c.y1) return true; }
    return false;
  }
  buildRamp(r, k) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, lo = Math.min(r.y0, r.y1), hi = Math.max(r.y0, r.y1), len = r.axis === 'z' ? d : w;
    const n = r.stairs ? Math.max(2, Math.round((hi - lo) / 0.28)) : 1;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, top = r.y0 + (r.y1 - r.y0) * (r.y1 > r.y0 ? t1 : t0), h = top - lo + 0.6;
      const col = i % 2 ? shade(r.col, -0.04) : r.col;
      if (r.axis === 'z') k.add('box', col, { p: [(r.x0 + r.x1) / 2, lo - 0.6 + h / 2, r.z0 + d * (t0 + t1) / 2], s: [w, h, d / n] });
      else k.add('box', col, { p: [r.x0 + w * (t0 + t1) / 2, lo - 0.6 + h / 2, (r.z0 + r.z1) / 2], s: [w / n, h, d] });
    }
    this.addRamp(r);
  }
  // ---------------------------------------------------------------- 소품
  buildProp(p, k, kG) {
    const { x, y, z } = p, h = p.h || 6;
    switch (p.kind) {
      case 'grave': k.add('box', '#a89a90', { p: [x, y + 0.5, z], s: [0.7, 1, 0.2] }); k.add('box', '#a89a90', { p: [x, y + 0.75, z], s: [0.9, 0.18, 0.2] }); k.add('box', '#7a6a5a', { p: [x, y + 0.05, z + 0.6], s: [0.8, 0.1, 1.2], outline: false }); break;
      case 'barrel': k.add('cyl', '#8a5a3a', { p: [x, y + 0.5, z], s: [0.4, 1, 0.4] }); k.add('tor', '#4a3a2a', { p: [x, y + 0.75, z], s: [0.4, 0.4, 0.4], r: [Math.PI / 2, 0, 0], outline: false }); this.addBox(x - 0.4, x + 0.4, y, y + 1, z - 0.4, z + 0.4); break;
      case 'cart': k.add('box', '#8a5a3a', { p: [x, y + 0.7, z], s: [1.6, 0.6, 2.4] }); for (const s of [-1, 1]) k.add('cyl', '#5a3a2a', { p: [x + s * 0.85, y + 0.45, z], s: [0.45, 0.12, 0.45], r: [0, 0, Math.PI / 2] }); this.addBox(x - 0.9, x + 0.9, y, y + 1, z - 1.2, z + 1.2); break;
      case 'canal': kG.add('box', '#b82a3a', { p: [x, y + 0.02, z], s: [p.w || 20, 0.06, 2] }); break;
      case 'bridge': k.add('box', '#8a6a4a', { p: [x, y + 0.12, z], s: [3, 0.16, 3] }); break;
      case 'tower': k.add('cyl', '#d88a84', { p: [x, y + h / 2, z], s: [1.4, h, 1.4] }); k.add('cone', '#a84a4a', { p: [x, y + h + 1, z], s: [1.7, 2, 1.7] }); this.addBox(x - 1.2, x + 1.2, y, y + h, z - 1.2, z + 1.2); break;
      case 'pillar': k.add('cyl', p.col || '#c8b8d8', { p: [x, y + h / 2, z], s: [0.7, h, 0.7] }); k.add('box', shade(p.col || '#c8b8d8', 0.06), { p: [x, y + h, z], s: [1.6, 0.4, 1.6] }); k.add('box', shade(p.col || '#c8b8d8', -0.05), { p: [x, y + 0.2, z], s: [1.6, 0.4, 1.6] }); this.addBox(x - 0.8, x + 0.8, y, y + h, z - 0.8, z + 0.8); break;
      case 'colpillar': k.add('cyl', p.col || '#c8b8d8', { p: [x, y + h / 2, z], s: [0.55, h, 0.55] }); for (let i = 0; i < 3; i++) k.add('tor', shade(p.col, 0.08), { p: [x, y + 0.5 + i * h / 3, z], s: [0.58, 0.58, 0.5], r: [Math.PI / 2, 0, 0], outline: false }); k.add('ico', shade(p.col, 0.1), { p: [x, y + h + 0.4, z], s: 0.7 }); if (p.solid) this.addBox(x - 0.6, x + 0.6, y, y + h, z - 0.6, z + 0.6); break;
      case 'window': k.add('box', p.col, { p: [x, y + 1.5, z], s: [0.1, 3.4, 1.6], outline: false }); k.add('box', '#3a2a4a', { p: [x, y + 1.5, z], s: [0.14, 3.6, 0.15], outline: false }); k.add('box', '#3a2a4a', { p: [x, y + 1.5, z], s: [0.14, 0.15, 1.7], outline: false }); break;
      case 'rose': for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.add('box', i % 2 ? '#ff7ac8' : '#7ad8ff', { p: [x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, z], s: [0.9, 0.9, 0.1], r: [0, 0, a], outline: false }); } k.add('ico', p.col, { p: [x, y, z], s: 0.8 }); break;
      case 'statue': k.add('box', '#6a5a7a', { p: [x, y + 0.4, z], s: [1.4, 0.8, 1.4] }); k.add('cap', p.col, { p: [x, y + 1.9, z], s: [0.6, 1.4, 0.5] }); k.add('ico', p.col, { p: [x, y + 3.1, z], s: 0.45 }); this.addBox(x - 0.7, x + 0.7, y, y + 3, z - 0.7, z + 0.7); break;
      case 'bigmush': { const cap = p.cap || 2.5, col = ['#c84a5a', '#e8c84a', '#8a5ac8', '#4a8ad8'][Math.abs(Math.round(x * 3 + z)) % 4];
        k.add('cyl', '#f0e8d0', { p: [x, y + h / 2, z], s: [0.35 + cap * 0.08, h, 0.35 + cap * 0.08] }); k.add('sph', col, { p: [x, y + h, z], s: [cap, cap * 0.45, cap] }); k.add('cyl', '#f6efe0', { p: [x, y + h - 0.05, z], s: [cap * 0.92, 0.08, cap * 0.92], outline: false });
        for (let i = 0; i < 6; i++) { const a = i * 1.1; k.add('sph', '#ffffff', { p: [x + Math.cos(a) * cap * 0.55, y + h + cap * 0.32, z + Math.sin(a) * cap * 0.55], s: [0.25, 0.1, 0.25], outline: false }); }
        const sw = 0.4 + cap * 0.08; this.addBox(x - sw, x + sw, y, y + h - 0.1, z - sw, z + sw);
        if (p.platform) this.addBox(x - cap * 0.75, x + cap * 0.75, y + h - 0.2, y + h + cap * 0.38, z - cap * 0.75, z + cap * 0.75);
        break; }
      case 'chimney': k.add('cyl', '#2a1e1e', { p: [x, y + h / 2, z], s: [1.1, h, 1.1] }); k.add('cyl', '#3a2a2a', { p: [x, y + h, z], s: [1.4, 0.6, 1.4] }); k.add('cyl', '#ff7a2a', { p: [x, y + h + 0.32, z], s: [0.8, 0.05, 0.8], outline: false }); for (let i = 0; i < 4; i++) k.add('dode', '#d8e8f0', { p: [x + Math.cos(i * 1.7) * 1.1, y + 0.5 + i * h / 5, z + Math.sin(i * 1.7) * 1.1], s: 0.35 }); if (p.solid !== false) this.addBox(x - 1.1, x + 1.1, y, y + h, z - 1.1, z + 1.1); break;
      case 'flesh': { const s = p.s || 1; for (let i = 0; i < 5; i++) k.sph(i % 2 ? '#e88a9a' : '#f6c8c8', [x + Math.cos(i * 1.3) * 0.6 * s, y + 0.3 * s + (i % 3) * 0.3 * s, z + Math.sin(i * 1.3) * 0.6 * s], 0.55 * s); break; }
      case 'mirror': k.add('box', '#ffd27a', { p: [x, y + 2, z], s: [0.2, 3.6, 2.2] }); k.add('box', '#c8e0f0', { p: [x, y + 2, z], s: [0.24, 3.2, 1.8], outline: false }); break;
      case 'throne': k.add('box', p.col, { p: [x, y + 0.6, z], s: [2.6, 1.2, 2.2] }); k.add('box', p.col, { p: [x, y + 2.5, z + 0.9], s: [2.6, 3.8, 0.4] }); for (let i = 0; i < 5; i++) k.add('cone', '#e8a0a8', { p: [x - 1.1 + i * 0.55, y + 4.8, z + 0.9], s: [0.15, 0.8, 0.15] }); break;
      case 'water': { const m = new THREE.Mesh(new THREE.CircleGeometry(p.r, 48), new THREE.MeshBasicMaterial({ color: '#7ad8e8', transparent: true, opacity: 0.32, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.06, z); this.root.add(m); this.water = m; break; }
      case 'anvil': k.add('box', '#4a4a5a', { p: [x, y + 0.4, z], s: [0.6, 0.8, 0.5] }); k.add('box', '#5a5a6a', { p: [x, y + 0.9, z], s: [1.1, 0.3, 0.5] }); k.add('cone', '#ff8a3a', { p: [x + 1.2, y + 0.3, z], s: [0.4, 0.6, 0.4] }); this.addBox(x - 0.6, x + 0.6, y, y + 1, z - 0.3, z + 0.3); break;
      case 'books': for (let i = 0; i < 3; i++) k.add('box', ['#a84a4a', '#4a6aa8', '#4aa86a'][i], { p: [x, y + 0.3 + i * 0.6, z + (i - 1) * 0.1], s: [0.8, 0.5, 1.6] }); this.addBox(x - 0.5, x + 0.5, y, y + 1.8, z - 0.9, z + 0.9); break;
      case 'crates': for (let i = 0; i < 3; i++) k.add('box', '#a87a4a', { p: [x + (i % 2) * 0.9, y + 0.4 + Math.floor(i / 2) * 0.8, z], s: [0.8, 0.8, 0.8] }); this.addBox(x - 0.5, x + 1.4, y, y + 1.6, z - 0.4, z + 0.4); break;
    }
  }
  buildLamp(l, state) {
    const g = new THREE.Group(); g.position.set(l.x, l.y, l.z); this.root.add(g);
    g.add(meshOf((() => { const k = new Kit({ outline: 0.04 }); k.add('cyl', '#9a9088', { p: [0, 0.25, 0], s: [0.9, 0.5, 0.9] }); for (let i = 0; i < 6; i++) k.add('cap', '#7a5a3a', { p: [Math.cos(i) * 0.45, 0.55, Math.sin(i) * 0.45], s: [0.1, 0.8, 0.1], r: [Math.sin(i) * 0.6, 0, -Math.cos(i) * 0.6] }); return k.build(); })()));
    const core = meshOf((() => { const k = new Kit({ outline: 0.03 }); k.sph('#ffffff', [0, 0, 0], 0.36); k.sph('#ffffff', [0.14, 0.08, 0.14], 0.15, { outline: false }); return k.build(); })(), new THREE.MeshToonMaterial({ color: '#fff0b0', emissive: '#ffb04a', emissiveIntensity: 1.1 }));
    core.position.y = 1.15; g.add(core);
    const lit = state.lit.includes(l.id), hidden = l.afterBoss && !state.bossDead[l.afterBoss];
    const o = { ...l, g, core, lit, hidden };
    this.setLampLit(o, lit); g.visible = !hidden;
    return o;
  }
  setLampLit(o, lit) { o.lit = lit; const m = o.core.userData.body.material; m.emissiveIntensity = lit ? 1.2 : 0; m.color.set(lit ? '#fff0b0' : '#8a8a90'); }
  buildItem(it, i, state) {
    const key = this.id + ':' + i; if (state.taken.includes(key)) { if (it.chest && !it.give.mimic) { const c = this.chestMesh(true); c.position.set(it.x, it.y, it.z); this.root.add(c); } return null; }
    let g;
    if (it.chest) { g = this.chestMesh(false); }
    else { g = new THREE.Group(); const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#fff4c8' })); s.position.y = 0.45; g.add(s); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.25, 1.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8a0', transparent: true, opacity: 0.35, depthWrite: false })); beam.position.y = 0.8; g.add(beam); g.userData.spark = s; }
    g.position.set(it.x, it.y, it.z); this.root.add(g);
    if (it.chest) this.addBox(it.x - 0.55, it.x + 0.55, it.y, it.y + 0.8, it.z - 0.4, it.z + 0.4, { dyn: true, item: key });
    return { ...it, key, g };
  }
  chestMesh(open) { const k = new Kit({ outline: 0.04 }); k.add('box', '#8a5a3a', { p: [0, 0.3, 0], s: [1.1, 0.6, 0.8] }); k.add('box', '#c8a050', { p: [0, 0.3, 0.41], s: [0.16, 0.2, 0.04], outline: false }); if (open) k.add('box', '#8a5a3a', { p: [0, 0.7, -0.4], s: [1.1, 0.7, 0.12] }); else k.add('box', '#9a6a4a', { p: [0, 0.7, 0], s: [1.14, 0.22, 0.84] }); return meshOf(k.build()); }
  // ---------------------------------------------------------------- 함정
  buildTrap(t) {
    const o = { ...t, time: t.phase || 0, state: 0 };
    const add = (m) => { this.root.add(m); return m; };
    switch (t.kind) {
      case 'boulder': { o.m = add(meshOf((() => { const k = new Kit({ outline: 0.05 }); k.add('dode', '#c85a5a', { p: [0, 0, 0], s: t.r }); for (let i = 0; i < 6; i++) k.sph('#e88a8a', [Math.cos(i) * t.r * 0.7, Math.sin(i * 2) * t.r * 0.5, Math.sin(i) * t.r * 0.7], t.r * 0.3); return k.build(); })())); o.m.position.set(t.x, t.y + t.r, t.z); o.d = 0; break; }
      case 'pendulum': { const piv = new THREE.Group(); piv.position.set(t.x, t.y + t.len + 0.6, t.z); add(piv); piv.add(meshOf((() => { const k = new Kit({ outline: 0.04 }); k.add('cyl', '#4a4a5a', { p: [0, -t.len / 2, 0], s: [0.06, t.len, 0.06] }); k.add('cone', '#d8e0f0', { p: [0, -t.len, 0], s: [1.4, 0.3, 0.12], r: [0, 0, Math.PI / 2] }); k.add('cyl', '#c8c8d0', { p: [0, -t.len, 0], s: [1.3, 0.1, 0.12], r: [Math.PI / 2, 0, 0] }); return k.build(); })())); o.piv = piv; break; }
      case 'arrows': { const m = add(meshOf((() => { const k = new Kit({ outline: 0.04 }); k.add('box', '#5a4a6a', { p: [0, 0, 0], s: [0.5, 0.6, 0.8] }); k.add('cyl', '#2a1a2a', { p: [-0.26, 0, 0], s: [0.12, 0.05, 0.12], r: [0, 0, Math.PI / 2], outline: false }); return k.build(); })())); m.position.set(t.x, t.y, t.z); const [x0, z0, x1, z1] = t.plate; const pl = add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.05, z1 - z0), new THREE.MeshToonMaterial({ color: '#8a7a9a' }))); pl.position.set((x0 + x1) / 2, (this.lv.id === 'cathedral' ? 3 : 0) + 0.03, (z0 + z1) / 2); o.cd = 0; break; }
      case 'spikes': { const g = new THREE.Group(); const k = new Kit({ outline: 0.02 }); const w = t.x1 - t.x0, d = t.z1 - t.z0; for (let ix = 0; ix < w / 0.6; ix++) for (let iz = 0; iz < d / 0.6; iz++) k.add('cone', '#d8d8e0', { p: [t.x0 + 0.3 + ix * 0.6, 0.25, t.z0 + 0.3 + iz * 0.6], s: [0.08, 0.5, 0.08] }); g.add(meshOf(k.build())); g.position.y = t.y - 0.5; add(g); const plate = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), new THREE.MeshToonMaterial({ color: '#7a3a4a' }))); plate.position.set((t.x0 + t.x1) / 2, t.y + 0.03, (t.z0 + t.z1) / 2); o.g = g; break; }
      case 'vent': { const col = t.kind2 === 'fire' ? '#ff7a2a' : '#b8ff5a'; const base = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.12, 12), new THREE.MeshToonMaterial({ color: '#3a2a2a' }))); base.position.set(t.x, t.y + 0.06, t.z); const jet = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 4, 12, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false }))); jet.position.set(t.x, t.y + 2, t.z); jet.visible = false; o.jet = jet; o.col = col; break; }
      case 'poison': case 'boil': { const m = add(new THREE.Mesh(new THREE.BoxGeometry(t.x1 - t.x0, 0.08, t.z1 - t.z0), new THREE.MeshBasicMaterial({ color: t.kind === 'poison' ? '#9a5ac8' : '#ff6a2a', transparent: true, opacity: t.kind === 'poison' ? 0.55 : 0.7, depthWrite: false }))); m.position.set((t.x0 + t.x1) / 2, t.y + 0.05, (t.z0 + t.z1) / 2); o.m = m; break; }
      case 'collapse': { const m = add(new THREE.Mesh(new THREE.BoxGeometry(t.w, 0.5, t.d), new THREE.MeshToonMaterial({ color: '#a8805a' }))); m.position.set(t.x, t.y - 0.25, t.z); m.castShadow = m.receiveShadow = true; o.m = m; o.c = this.addBox(t.x - t.w / 2, t.x + t.w / 2, t.y - 0.5, t.y, t.z - t.d / 2, t.z + t.d / 2, { dyn: true }); break; }
      case 'blades': { const g = new THREE.Group(); g.position.set(t.x, t.y, t.z); add(g); g.add(meshOf((() => { const k = new Kit({ outline: 0.04 }); k.add('cyl', '#5a3a4a', { p: [0, 0.5, 0], s: [0.25, 1, 0.25] }); k.add('box', '#d8d8e0', { p: [0, 0.8, 0], s: [t.r * 2, 0.06, 0.3] }); k.add('box', '#d8d8e0', { p: [0, 0.8, 0], s: [0.3, 0.06, t.r * 2] }); return k.build(); })())); o.g = g; this.addBox(t.x - 0.25, t.x + 0.25, t.y, t.y + 1, t.z - 0.25, t.z + 0.25); break; }
    }
    return o;
  }
  buildLift(l) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l.w, 0.3, l.d), new THREE.MeshToonMaterial({ color: l.col })); m.castShadow = m.receiveShadow = true; this.root.add(m);
    const o = { ...l, y: l.y0, dir: 0, wait: 0, m }; o.c = this.addBox(l.x - l.w / 2, l.x + l.w / 2, l.y0 - 0.3, l.y0 + 0.04, l.z - l.d / 2, l.z + l.d / 2, { dyn: true, lift: o });
    m.position.set(l.x, l.y0 - 0.15, l.z); return o;
  }
  buildDoor(d, state) {
    const open = state.doors.includes(d.id);
    const m = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, d.d), new THREE.MeshToonMaterial({ color: d.col })); m.position.set(d.x, d.y + d.h / 2, d.z); m.visible = !open; this.root.add(m);
    const c = this.addBox(d.x - d.w / 2, d.x + d.w / 2, d.y, d.y + d.h, d.z - d.d / 2, d.z + d.d / 2, { dyn: true }); c.off = open;
    return { ...d, m, c, open };
  }
  buildFog(f, state) {
    const dead = state.bossDead[f.boss];
    const geo = f.ring ? new THREE.CylinderGeometry(26, 26, 8, 64, 1, true) : new THREE.PlaneGeometry(f.w, 5);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#e8b0ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    if (f.ring) m.position.set(0, f.y + 4, 0); else { m.position.set(f.x, f.y + 2.5, f.z); if (f.axis === 'z') m.rotation.y = Math.PI / 2; }
    m.visible = !dead && !f.ring; this.root.add(m);
    let c = null;
    if (!f.ring) { const hw = f.w / 2; c = f.axis === 'x' ? this.addBox(f.x - hw, f.x + hw, f.y, f.y + 5, f.z - 0.2, f.z + 0.2, { dyn: true }) : this.addBox(f.x - 0.2, f.x + 0.2, f.y, f.y + 5, f.z - hw, f.z + hw, { dyn: true }); c.off = !!dead; }
    return { ...f, m, c, dead };
  }
  buildPortal(p) {
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); this.root.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 32), new THREE.MeshToonMaterial({ color: '#ffe8a0', emissive: '#ffb04a', emissiveIntensity: 0.6 })); ring.position.y = 1.3; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshBasicMaterial({ color: p.to === 'origin' ? '#ff9a4a' : '#b8a0ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); disc.position.y = 1.3; g.add(disc);
    return { ...p, g, ring, disc };
  }
  buildAltar(a, state) {
    const g = new THREE.Group(); g.position.set(a.x, a.y, a.z); this.root.add(g);
    g.add(meshOf((() => { const k = new Kit({ outline: 0.04 }); k.add('box', '#6a5a7a', { p: [0, 0.5, 0], s: [1.8, 1, 1.8] }); k.add('box', '#8a7a9a', { p: [0, 1.05, 0], s: [1.2, 0.1, 1.2] }); k.add('box', '#5a4a6a', { p: [0, 1.8, -0.75], s: [1.4, 2.6, 0.3] }); return k.build(); })()));
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1, 10), new THREE.MeshBasicMaterial({ color: '#ffb04a', transparent: true, opacity: 0.85 })); flame.position.y = 1.6; g.add(flame);
    const o = { ...a, g, flame, filled: state.altars.includes(a.boss) }; flame.visible = o.filled;
    this.addBox(a.x - 0.9, a.x + 0.9, a.y, a.y + 1, a.z - 0.9, a.z + 0.9);
    return o;
  }
}
export function shade(hex, d) { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + d))).getHexString(); }
