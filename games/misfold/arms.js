/* MISFOLD — 무기 정의·모양, 물체와 물건 모양 */
import * as T from '../../vendor/three-r187/three.module.js';
import { Bag, rng, PROP } from './world.js';
/* cap 탄창, rate 간격(초), dmg 피해, sev 절단력, price 탄약 상자 값, box 상자 하나의 탄 수 */
export const WPN = {
  cutter: { n: '플라즈마 절단기', s: '절단기', cap: 12, rate: 0.30, dmg: 24, sev: 1.55, kick: 0.030, box: 10, price: 400, w: 0.24, rel: 1.15, alt: '날 방향 돌리기', d: '세 점의 빛줄기로 자른다. 날 방향을 팔다리와 직각으로 맞출 것.' },
  pulse: { n: '봉합 소총', s: '소총', cap: 50, rate: 0.082, dmg: 7.4, sev: 0.95, kick: 0.010, auto: 1, box: 45, price: 450, sp: 0.022, rel: 1.4, alt: '유탄 (탄 15)', altUse: 15, d: '봉합 바늘을 빠르게 쏜다. 다리를 노려 발을 묶기 좋다.' },
  flame: { n: '화염 제독기', s: '화염기', cap: 60, rate: 0.055, dmg: 3.1, sev: 0.75, kick: 0.002, auto: 1, box: 50, price: 450, rel: 1.7, alt: '가스 폭탄 (탄 20)', altUse: 20, d: '가까운 거리의 모든 것을 태운다. 포자 거미 떼와 얼음에 강하다.' },
  force: { n: '충격포', s: '충격포', cap: 5, rate: 0.85, dmg: 46, sev: 1.1, kick: 0.075, box: 4, price: 500, rel: 1.6, alt: '압축 충격 (탄 2)', altUse: 2, d: '앞의 적을 전부 날려 버린다. 둘러싸였을 때 쓴다.' },
  ripper: { n: '원심 톱', s: '원심톱', cap: 7, rate: 0.2, dmg: 9, sev: 2.4, kick: 0.004, box: 5, price: 550, rel: 1.5, alt: '톱날 쏘기', altUse: 1, d: '톱날이 앞에 떠서 돈다. 누르고 있는 동안 닿는 것을 썰어 낸다.' },
  line: { n: '선형 절단포', s: '절단포', cap: 4, rate: 0.95, dmg: 88, sev: 2.2, kick: 0.09, box: 3, price: 700, w: 0.95, rel: 1.9, alt: '날 방향 돌리기', d: '넓은 빛줄기가 적을 뚫고 지나간다. 한 줄로 선 적에게.' }
};
export const ORDER = ['cutter', 'pulse', 'flame', 'force', 'ripper', 'line'];
const M = {}; export function mats(pm) { if (!M.a) { M.a = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.65 }); M.e = new T.MeshBasicMaterial({ vertexColors: true }); M.e.color.setScalar(1.8); } return M; }
const fin = (b, e) => { const g = new T.Group(), m = mats(); const a = new T.Mesh(b.geo(), m.a); a.castShadow = true; g.add(a); if (!e.empty) g.add(new T.Mesh(e.geo(), m.e)); return g; };
/* 총: 손잡이가 원점, +z 가 총구 */
export function gun(k) {
  const b = new Bag(), e = new Bag(), C = 0x3c4146, D = 0x202326, Y = 0x8a7046, L = 0x9aa0a4, X = 0x4fe0ff; let muz = 0.42;
  b.box(0, -0.055, -0.005, 0.036, 0.13, 0.05, D, 0, 0.25); b.box(0, -0.02, 0.05, 0.012, 0.05, 0.012, L);
  if (k === 'cutter') { b.box(0, 0.045, 0.06, 0.062, 0.075, 0.26, C); b.box(0, 0.09, 0.04, 0.05, 0.03, 0.18, Y); b.box(0, 0.0, 0.17, 0.045, 0.045, 0.12, D); b.cyl(0, 0.05, 0.23, 0.03, 0.1, L, 0.03, 1.571); for (const s of [-1, 0, 1]) { b.box(s * 0.045, 0.05, 0.27, 0.022, 0.03, 0.09, D); e.box(s * 0.045, 0.05, 0.318, 0.014, 0.018, 0.006, X); } b.box(0, 0.05, 0.25, 0.13, 0.02, 0.05, Y); e.box(0.033, 0.06, 0.03, 0.004, 0.012, 0.13, X); muz = 0.32; }
  if (k === 'pulse') { b.box(0, 0.045, 0.1, 0.07, 0.09, 0.42, C); b.box(0, 0.10, 0.06, 0.05, 0.04, 0.32, D); b.box(0, 0.05, -0.17, 0.05, 0.1, 0.16, D); b.box(0, -0.05, 0.19, 0.045, 0.13, 0.08, Y, 0, -0.2); for (const x of [-1, 1]) for (const y of [0, 1]) b.cyl(x * 0.017, 0.03 + y * 0.034, 0.4, 0.013, 0.22, L, 0.013, 1.571); b.box(0, 0.045, 0.46, 0.075, 0.08, 0.05, D); e.box(0.037, 0.06, 0.1, 0.004, 0.02, 0.2, 0xffa03a); muz = 0.52; }
  if (k === 'flame') { b.box(0, 0.04, 0.05, 0.08, 0.08, 0.3, C); b.cyl(0, -0.06, 0.16, 0.055, 0.2, 0xa04a1a, 0.055, 1.571); b.cyl(0, 0.05, 0.33, 0.03, 0.34, L, 0.03, 1.571); b.cyl(0, 0.05, 0.5, 0.05, 0.08, D, 0.036, -1.571); b.tube([[0.04, -0.05, 0.05], [0.09, 0.0, 0.0], [0.05, 0.08, 0.05]], 0.012, D); e.cyl(0, 0.0, 0.5, 0.012, 0.03, 0xff7a20); muz = 0.54; }
  if (k === 'force') { b.box(0, 0.05, 0.05, 0.11, 0.12, 0.3, C); b.cyl(0, 0.05, 0.28, 0.085, 0.2, Y, 0.07, 1.571, 0, 18); b.cyl(0, 0.05, 0.4, 0.1, 0.05, D, 0.1, 1.571, 0, 18); for (let i = 0; i < 3; i++) e.cyl(0, 0.05, 0.22 + i * 0.05, 0.089 - i * 0.002, 0.012, 0x8a6aff, 0.089 - i * 0.002, 1.571, 0, 18); e.cyl(0, 0.05, 0.421, 0.06, 0.01, 0x8a6aff, 0.06, 1.571, 0, 18); muz = 0.44; }
  if (k === 'ripper') { b.box(0, 0.04, 0.06, 0.09, 0.09, 0.34, C); b.box(0, 0.09, 0.02, 0.06, 0.04, 0.22, Y); for (const s of [-1, 1]) b.box(s * 0.05, 0.03, 0.32, 0.022, 0.03, 0.22, L); b.cyl(0, 0.03, 0.3, 0.115, 0.012, L, 0.115, 0, 0, 22); for (let i = 0; i < 12; i++) b.box(Math.cos(i * 0.524) * 0.122, 0.03, 0.3 + Math.sin(i * 0.524) * 0.122, 0.026, 0.008, 0.026, L, -i * 0.524 + 0.4); e.cyl(0, 0.038, 0.3, 0.03, 0.006, 0xff4a2a); muz = 0.42; }
  if (k === 'line') { b.box(0, 0.05, 0.02, 0.1, 0.12, 0.34, C); b.box(0, 0.05, 0.27, 0.42, 0.07, 0.14, D); b.box(0, 0.095, 0.25, 0.36, 0.03, 0.1, Y); for (const s of [-1, 1]) b.box(s * 0.2, 0.05, 0.3, 0.05, 0.1, 0.18, C); e.box(0, 0.05, 0.342, 0.34, 0.014, 0.006, X); b.box(0, 0.12, -0.02, 0.04, 0.04, 0.2, D); muz = 0.36; }
  const g = fin(b, e); g.userData.muz = muz; return g;
}
/* 줍는 물건 */
export function item(k, v) {
  const b = new Bag(), e = new Bag(); let col = 0x59d8ff;
  switch (k) {
    case 'ammo': b.box(0, 0.07, 0, 0.24, 0.14, 0.16, 0x4a4a3a); b.box(0, 0.145, 0, 0.2, 0.02, 0.12, 0x2a2a24); e.box(0, 0.08, 0.082, 0.16, 0.03, 0.004, 0xffc03a); col = 0xffc03a; break;
    case 'med': b.box(0, 0.09, 0, 0.22, 0.18, 0.12, 0xb8b8b0); e.box(0, 0.09, 0.062, 0.1, 0.03, 0.004, 0x4aff8a); e.box(0, 0.09, 0.062, 0.03, 0.1, 0.004, 0x4aff8a); col = 0x4aff8a; break;
    case 'cred': b.box(0, 0.03, 0, 0.14, 0.03, 0.09, 0x2a3034); e.box(0, 0.048, 0, 0.1, 0.004, 0.06, 0x3adfff); break;
    case 'node': b.cyl(0, 0.08, 0, 0.05, 0.14, 0x5a5e62); e.cyl(0, 0.08, 0, 0.053, 0.05, 0x7affff); e.ball(0, 0.17, 0, 0.025, 0x7affff); col = 0x7affff; break;
    case 'stasisp': b.cyl(0, 0.09, 0, 0.045, 0.16, 0x4a5a6a); e.cyl(0, 0.09, 0, 0.048, 0.08, 0x6aa0ff); col = 0x6aa0ff; break;
    case 'hyd': case 'gas': b.cyl(0, 0.12, 0, 0.06, 0.2, 0x9a4a1a); b.cyl(0, 0.24, 0, 0.03, 0.05, 0x2a2a2a); e.cyl(0, 0.12, 0, 0.063, 0.03, 0xffa03a); col = 0xffa03a; break;
    case 'card': { const c = { blue: 0x2a7aff, yellow: 0xffc82a, red: 0xff3a2a }[v] || 0xffffff; b.box(0, 0.75, 0, 0.5, 0.06, 0.5, 0x3a3e42); b.cyl(0, 0.37, 0, 0.12, 0.74, 0x2a2d30); e.box(0, 0.86, 0, 0.16, 0.1, 0.012, c); b.box(0, 0.86, 0, 0.18, 0.12, 0.008, 0x1a1c1e); col = c; break; }
    case 'log': b.box(0, 0.75, 0, 0.5, 0.06, 0.5, 0x3a3e42); b.cyl(0, 0.37, 0, 0.12, 0.74, 0x2a2d30); b.box(0, 0.87, 0, 0.3, 0.18, 0.2, 0xb84a1a); e.box(0, 0.87, 0.102, 0.2, 0.03, 0.004, 0xffffff); col = 0xff8a4a; break;
    case 'wpn': { b.box(0, 0.75, 0, 0.8, 0.06, 0.5, 0x3a3e42); b.cyl(0, 0.37, 0, 0.16, 0.74, 0x2a2d30); const g = fin(b, e), q = gun(v); q.position.y = 0.9; q.scale.setScalar(1.15); g.add(q); g.userData.col = 0xffffff; return g; }
    case 'box': b.box(0, 0.22, 0, 0.5, 0.44, 0.38, 0x50584e); b.box(0, 0.22, 0, 0.54, 0.05, 0.42, 0x2a2e2a); for (const x of [-1, 1]) b.box(x * 0.24, 0.22, 0, 0.05, 0.46, 0.41, 0x2a2e2a); e.box(0, 0.33, 0.194, 0.2, 0.05, 0.004, 0x4affc0); col = 0; break;
    default: e.box(0, 0.1, 0, 0.1, 0.1, 0.1, 0xffffff);
  }
  const g = fin(b, e); g.userData.col = col; return g;
}
/* 장치: 저장, 작업대, 상점, 정지장 충전, 소켓, 조작반, 승강기, 단말기, 종양 */
export function device(k) {
  const b = new Bag(), e = new Bag(), D = 0x25292c, C = 0x464c50; const col = { save: 0x4affc0, bench: 0xffb03a, shop: 0x3ac8ff, stasis: 0x6a9aff, socket: 0xffa03a, panel: 0xff5a2a, exit: 0x9affff, term: 0xff4a3a }[k];
  if (k === 'save' || k === 'panel' || k === 'term') { b.box(0, 0.6, 0, 0.7, 1.2, 0.34, D); b.box(0, 1.35, 0.02, 0.62, 0.5, 0.2, C, 0, -0.25); e.box(0, 1.36, 0.13, 0.5, 0.36, 0.01, col, 0, -0.25); b.box(0, 1.02, 0.2, 0.6, 0.05, 0.22, C, 0, 0.3); for (let i = 0; i < 5; i++) e.box(-0.2 + i * 0.1, 1.05, 0.22, 0.05, 0.01, 0.04, col, 0, 0.3); }
  if (k === 'bench') { b.box(0, 0.45, 0, 1.5, 0.9, 0.6, D); b.box(0, 0.93, 0.02, 1.6, 0.07, 0.7, C); b.box(0, 1.5, -0.22, 1.5, 0.9, 0.08, D); e.box(0, 1.6, -0.17, 0.9, 0.4, 0.01, col); for (const x of [-1, 1]) b.tube([[x * 0.6, 0.95, 0], [x * 0.65, 1.3, 0.1], [x * 0.35, 1.25, 0.2]], 0.03, C); b.box(0, 0.99, 0.05, 0.5, 0.05, 0.3, 0x15181a); }
  if (k === 'shop') { b.box(0, 1.1, 0, 1.3, 2.2, 0.5, D); b.box(0, 1.1, 0.24, 1.36, 2.3, 0.06, C); b.box(0, 1.3, 0.27, 0.9, 1.0, 0.03, 0x0c0e10); e.box(0, 1.3, 0.29, 0.8, 0.86, 0.01, 0x1a6a88); e.box(0, 2.05, 0.28, 0.9, 0.1, 0.01, col); b.box(0, 0.42, 0.3, 0.8, 0.3, 0.1, 0x101214); e.box(0, 0.6, 0.35, 0.7, 0.02, 0.01, col); }
  if (k === 'stasis') { b.box(0, 1.2, 0, 0.6, 1.0, 0.24, D); b.cyl(0, 1.3, 0.14, 0.2, 0.08, C, 0.2, 1.571, 0, 20); e.cyl(0, 1.3, 0.185, 0.15, 0.01, col, 0.15, 1.571, 0, 20); b.box(0, 0.5, 0, 0.3, 0.6, 0.18, D); }
  if (k === 'socket') { b.box(0, 0.8, 0, 0.9, 1.6, 0.4, D); b.box(0, 0.9, 0.2, 0.5, 0.7, 0.06, 0x0a0b0c); for (const x of [-1, 1]) b.box(x * 0.3, 0.9, 0.24, 0.08, 0.8, 0.1, C); e.box(0, 1.45, 0.21, 0.6, 0.06, 0.01, col); }
  if (k === 'exit') { b.cyl(0, 0.04, 0, 1.5, 0.08, C, 1.5, 0, 0, 30); e.cyl(0, 0.085, 0, 1.25, 0.01, 0x1a5a66, 1.25, 0, 0, 30); b.cyl(0, 0.092, 0, 1.05, 0.01, D, 1.05, 0, 0, 30); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.box(Math.cos(a) * 1.4, 0.6, Math.sin(a) * 1.4, 0.1, 1.2, 0.1, D); e.box(Math.cos(a) * 1.4, 1.22, Math.sin(a) * 1.4, 0.12, 0.05, 0.12, col); } }
  const g = fin(b, e); g.userData.col = col; return g;
}
export function cell() { const b = new Bag(), e = new Bag(); b.box(0, 0, 0, 0.36, 0.5, 0.26, 0x4a5054); for (const y of [-1, 1]) b.box(0, y * 0.23, 0, 0.42, 0.08, 0.32, 0x8a6a22); for (const x of [-1, 1]) e.box(x * 0.1, 0, 0.133, 0.05, 0.3, 0.006, 0xffa83a); return fin(b, e); }
export function thing(k) { const b = new Bag(), e = new Bag(); PROP[k](b, e, rng(3)); if (k === 'canister') { for (let i = 1; i < b.p.length; i += 3) b.p[i] -= 0.33; for (let i = 1; i < e.p.length; i += 3) e.p[i] -= 0.33; } return fin(b, e); }
export function shard() { const b = new Bag(), e = new Bag(); b.add(new T.ConeGeometry(0.07, 0.7, 6), new T.Matrix4().makeRotationX(1.571), 0xc8b88e); return fin(b, e); }
