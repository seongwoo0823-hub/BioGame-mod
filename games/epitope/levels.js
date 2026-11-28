// 에피토프: 지역 7곳의 지형(상자·경사로)·소품·등불·적·아이템·함정·승강기·문·보스 자리
// 좌표: x 좌우, y 높이(바닥 윗면), z 앞(북)쪽. 상자는 (가운데 x,z, 바닥 y) 기준
function L(id, o = {}) { return { id, blocks: [], ramps: [], props: [], lamps: [], enemies: [], items: [], traps: [], lifts: [], doors: [], fogs: [], portals: [], msgs: [], npcs: [], altars: [], killY: -20, ...o }; }
const B = (lv, x, y, z, w, h, d, col, top, o = {}) => { lv.blocks.push({ x, y, z, w, h, d, col, top, ...o }); };
/** 바닥: 윗면이 y */
const floor = (lv, x0, z0, x1, z1, y, col, top, th = 1.2) => B(lv, (x0 + x1) / 2, y - th, (z0 + z1) / 2, Math.abs(x1 - x0), th, Math.abs(z1 - z0), col, top);
/** 벽 */
const wallX = (lv, x0, x1, z, y, h, col, t = 0.8) => B(lv, (x0 + x1) / 2, y, z, Math.abs(x1 - x0), h, t, col);
const wallZ = (lv, z0, z1, x, y, h, col, t = 0.8) => B(lv, x, y, (z0 + z1) / 2, t, h, Math.abs(z1 - z0), col);
/** 방 둘레 벽 (gaps: [[변, a0, a1]] 변 = 'n','s','e','w', a = 그 변의 좌표 범위) */
function room(lv, x0, z0, x1, z1, y, h, col, gaps = [], t = 0.8) {
  const side = (s, a0, a1, fixed) => {
    const gs = gaps.filter((g) => g[0] === s).sort((a, b) => a[1] - b[1]); let cur = a0;
    for (const g of gs) { if (g[1] > cur) (s === 'n' || s === 's' ? wallX(lv, cur, g[1], fixed, y, h, col, t) : wallZ(lv, cur, g[1], fixed, y, h, col, t)); cur = g[2]; }
    if (a1 > cur) (s === 'n' || s === 's' ? wallX(lv, cur, a1, fixed, y, h, col, t) : wallZ(lv, cur, a1, fixed, y, h, col, t));
  };
  side('s', x0, x1, z0); side('n', x0, x1, z1); side('w', z0, z1, x0); side('e', z0, z1, x1);
}
const rampZ = (lv, x0, x1, z0, z1, y0, y1, col, stairs = true) => lv.ramps.push({ x0, x1, z0, z1, y0, y1, axis: 'z', col, stairs });
const rampX = (lv, x0, x1, z0, z1, y0, y1, col, stairs = true) => lv.ramps.push({ x0, x1, z0, z1, y0, y1, axis: 'x', col, stairs });
const P = (lv, kind, x, y, z, o = {}) => lv.props.push({ kind, x, y, z, ...o });
const E = (lv, t, x, y, z, yaw = 0, o = {}) => lv.enemies.push({ t, x, y, z, yaw, ...o });
const I = (lv, x, y, z, give, o = {}) => lv.items.push({ x, y, z, give, ...o });
const M = (lv, x, y, z, text) => lv.msgs.push({ x, y, z, text });
const TR = (lv, kind, o) => lv.traps.push({ kind, ...o });
const LAMP = (lv, id, name, x, y, z, o = {}) => lv.lamps.push({ id, name, x, y, z, ...o });

// =====================================================================================
// 0. 혈관 성벽 외곽 (시작)
// =====================================================================================
function wall() {
  const lv = L('wall', { spawn: [0, 0, 0, 0], killY: -15 });
  const G = '#b8806e', W = '#d88a84', WT = '#eaa8a0', D = '#8a4a4a', S = '#c8a088';
  // 시작 묘지
  floor(lv, -8, -8, 8, 10, 0, G, S); room(lv, -8, -8, 8, 10, 0, 4, W, [['n', -2.5, 2.5]]);
  LAMP(lv, 'w0', '성벽 아래 묘지', -4.5, 0, -2);
  M(lv, -3, 0, 2, 'WASD로 걷고, 마우스로 둘러봐요. (휴대폰: 왼쪽 조이스틱)'); M(lv, 3, 0, 2, 'Space를 누르면 구르기. 구르는 순간엔 공격을 맞지 않아요.');
  for (const x of [-6, 6]) for (const z of [-5, 0, 5]) P(lv, 'grave', x, 0, z);
  // 통로 1
  floor(lv, -3, 10, 3, 40, 0, G, S); wallZ(lv, 10, 40, -3.4, 0, 4.5, W); wallZ(lv, 10, 22, 3.4, 0, 4.5, W); wallZ(lv, 30, 40, 3.4, 0, 4.5, W);
  M(lv, 0, 0, 14, '왼쪽 클릭 = 약공격, 오른쪽 클릭 = 강공격. 스태미나(초록 막대)를 아껴요.');
  E(lv, 'rbchusk', 0, 0, 22, Math.PI); E(lv, 'rbchusk', 1, 0, 33, Math.PI);
  I(lv, 2, 0, 38, { item: 'mem1', n: 1 });
  // 옆방
  floor(lv, 3, 22, 11, 30, 0, G, S); room(lv, 3, 22, 11, 30, 0, 4.5, W, [['w', 22, 30]]);
  E(lv, 'rbchusk', 8, 0, 26, -Math.PI / 2); I(lv, 9.5, 0, 28.5, { item: 'enz1', n: 2 }); P(lv, 'barrel', 9.5, 0, 23.5);
  M(lv, 6, 0, 24, 'Shift를 누르고 있으면 방패로 막아요. Q = 패링(타이밍!) 후 약공격 = 치명타.');
  // 계단 → 성벽 위
  rampZ(lv, -3, 3, 40, 50, 0, 4, S); wallZ(lv, 40, 50, -3.4, 0, 6, W); wallZ(lv, 40, 50, 3.4, 0, 6, W);
  floor(lv, -2, 50, 2, 95, 4, W, WT, 4); for (let z = 51; z < 95; z += 2.4) B(lv, 2.35, 4, z, 0.6, 1.1, 1.2, WT);
  E(lv, 'ecoli', 0, 4, 64, Math.PI); E(lv, 'ecoli', 0, 4, 82, Math.PI);
  TR(lv, 'boulder', { x: 0, y: 4, z: 93, dx: 0, dz: -1, len: 44, r: 1.3, trig: [-2.5, 66, 2.5, 72, 3] });
  M(lv, 0, 4, 54, '성벽 아래로 떨어지면 다쳐요. 너무 높은 곳에서는 죽어요.');
  // 아래 골목 (성벽 서쪽 아래)
  floor(lv, -14, 45, -2.5, 95, 0, G, S); wallZ(lv, 45, 95, -14.4, 0, 5, W); wallX(lv, -14, -3.4, 45, 0, 5, W);
  E(lv, 'rbchusk', -8, 0, 55, Math.PI); E(lv, 'staph', -9, 0, 75, Math.PI); E(lv, 'rbchusk', -11, 0, 88, Math.PI);
  I(lv, -13, 0, 47, { item: 'needle', n: 6 }); I(lv, -12.5, 0, 92, { item: 'enz1', n: 2 }); P(lv, 'cart', -6, 0, 62); P(lv, 'barrel', -13, 0, 66); P(lv, 'barrel', -13, 0, 67.3);
  rampZ(lv, -14, -8, 83, 95, 0, 4, S);
  // 탑
  floor(lv, -14, 95, 6, 105, 4, D, S, 4); room(lv, -14, 95, 6, 105, 4, 5, W, [['n', -3, 3], ['s', -14, -8], ['s', -2.5, 2.5]]);
  lv.lifts.push({ x: 4.5, z: 100, w: 2.6, d: 3, y0: 4, y1: 10, col: '#9a7a6a' });
  floor(lv, 2, 97, 7, 104, 10, D, WT, 0.6); I(lv, 6, 10, 103, { ring: 'vitality' }); I(lv, 3, 10, 98, { item: 'mem2', n: 1 });
  M(lv, 2, 4, 100, '판 위에 서면 승강기가 움직여요.');
  // 탑 → 안뜰
  rampZ(lv, -3, 3, 105, 115, 4, 0, S); wallZ(lv, 105, 115, -3.4, 0, 5, W); wallZ(lv, 105, 115, 3.4, 0, 5, W);
  floor(lv, -15, 115, 15, 145, 0, G, S); room(lv, -15, 115, 15, 145, 0, 5, W, [['s', -3, 3], ['n', -2.2, 2.2]]);
  P(lv, 'canal', 0, 0, 129, { w: 30 }); P(lv, 'bridge', 0, 0, 129);
  E(lv, 'staph', 6, 0, 134, Math.PI); E(lv, 'ecoli', -6, 0, 124, Math.PI); E(lv, 'ecoli', 9, 0, 121, Math.PI); E(lv, 'rbchusk', -9, 0, 136, Math.PI); E(lv, 'rbchusk', 0, 0, 140, Math.PI);
  I(lv, -13, 0, 117.5, { weapon: 'flagellum' }, { chest: true }); I(lv, 13, 0, 142, { mimic: true }, { chest: true });
  I(lv, 13, 0, 117, { item: 'creatine', n: 1 }); P(lv, 'tower', 13.5, 0, 117, { h: 7 }); P(lv, 'tower', -13.5, 0, 143, { h: 7 });
  LAMP(lv, 'w1', '성벽 안뜰', -11, 0, 141);
  M(lv, -2, 0, 143, '세포막 장벽 너머에 무언가 기다린다… E로 지나간다.');
  // 보스 방
  lv.fogs.push({ x: 0, y: 0, z: 145, w: 4.4, axis: 'x', boss: 'macro' });
  floor(lv, -16, 146, 16, 178, 0, D, G); room(lv, -16, 145.4, 16, 178, 0, 7, W, [['s', -2.2, 2.2]]);
  for (const [x, z] of [[-12, 150], [12, 150], [-12, 174], [12, 174]]) P(lv, 'tower', x, 0, z, { h: 9 });
  lv.boss = { id: 'macro', x: 0, y: 0, z: 168, yaw: Math.PI, arena: [-16, 146, 16, 178] };
  LAMP(lv, 'w2', '관문지기의 자리', 0, 0, 158, { afterBoss: 'macro' });
  lv.portals.push({ x: 0, y: 0, z: 172, to: 'shrine', at: 's0', label: '기억의 성소로', afterBoss: 'macro' });
  return lv;
}

// =====================================================================================
// 성소
// =====================================================================================
function shrine() {
  const lv = L('shrine', { spawn: [0, 0, 16, Math.PI], killY: -15 });
  const G = '#8a8098', T = '#a89ab8', W = '#6a5a7a', S = '#c8b8d8';
  floor(lv, -24, -24, 24, 24, 0, G, T); room(lv, -24, -24, 24, 24, 0, 6, W);
  floor(lv, -13, -13, 13, 13, 0.8, W, S, 0.8);
  for (const [x0, x1, z0, z1, ax, a, b] of [[-2, 2, 13, 16, 'z', 0.8, 0], [-2, 2, -16, -13, 'z', 0, 0.8], [13, 16, -2, 2, 'x', 0.8, 0], [-16, -13, -2, 2, 'x', 0, 0.8]]) (ax === 'z' ? rampZ : rampX)(lv, x0, x1, z0, z1, a, b, S);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P(lv, 'pillar', Math.cos(a) * 20, 0, Math.sin(a) * 20, { h: 9, col: '#b8a8c8' }); }
  LAMP(lv, 's0', '기억의 성소', 0, 0, 18.5);
  const AL = [['myco', -8, -8], ['viro', 8, -8], ['arch', -8, 8], ['telo', 8, 8]];
  for (const [b, x, z] of AL) lv.altars.push({ boss: b, x, y: 0.8, z });
  lv.portals.push({ x: 0, y: 0.8, z: 0, to: 'origin', at: 'o0', label: '태초의 문', needSouls: 4 });
  lv.portals.push({ x: -16, y: 0, z: -16, to: 'forest', at: 'f0', label: '균사의 숲' });
  lv.portals.push({ x: 16, y: 0, z: -16, to: 'cathedral', at: 'c0', label: '캡시드 대성당' });
  lv.portals.push({ x: -16, y: 0, z: 16, to: 'abyss', at: 'a0', label: '고세균의 심연' });
  lv.portals.push({ x: 16, y: 0, z: 16, to: 'palace', at: 'p0', label: '무한 증식의 왕궁' });
  lv.portals.push({ x: 0, y: 0, z: 22, to: 'wall', at: 'w2', label: '혈관 성벽 외곽' });
  lv.npcs.push({ id: 'priest', x: 3.5, y: 0, z: 17, yaw: -2.4 }, { id: 'smith', x: -19, y: 0, z: 4, yaw: Math.PI / 2 }, { id: 'merchant', x: 19, y: 0, z: 4, yaw: -Math.PI / 2 }, { id: 'scholar', x: -19, y: 0, z: -6, yaw: Math.PI / 2 }, { id: 'tknight', x: 11, y: 0.8, z: -2, yaw: -Math.PI / 2 });
  P(lv, 'anvil', -17.5, 0, 4); P(lv, 'books', -21, 0, -6); P(lv, 'crates', 21, 0, 6);
  M(lv, 0, 0.8, 4, '네 군주의 소울을 네 제단에 바치면, 태초의 문이 열린다.');
  return lv;
}

// =====================================================================================
// 1. 균사의 숲
// =====================================================================================
function forest() {
  const lv = L('forest', { spawn: [0, 0, 2, 0], killY: -14 });
  const G = '#5a7a4a', T = '#7aa05a', M_ = '#3a4a30', S = '#8a6a5a', SW = '#4a6a3a';
  floor(lv, -9, -6, 9, 12, 0, G, T); room(lv, -9, -6, 9, 12, 0, 5, M_, [['n', -3, 3]]);
  LAMP(lv, 'f0', '균사 숲 어귀', 0, 0, -2); lv.portals.push({ x: 0, y: 0, z: -4.5, to: 'shrine', at: 's0', label: '기억의 성소로' });
  // 늪 (낮은 곳) + 섬
  rampZ(lv, -3, 3, 12, 16, 0, -0.6, S);
  floor(lv, -22, 16, 22, 60, -0.6, SW, '#5a7a3a'); room(lv, -22, 16, 22, 60, -0.6, 6, M_, [['s', -3, 3], ['n', -3, 3]]);
  for (const [x0, z0, x1, z1] of [[-20, 18, -4, 30], [4, 22, 20, 36], [-18, 38, -2, 52], [6, 44, 20, 58]]) TR(lv, 'poison', { x0, z0, x1, z1, y: -0.6 });
  for (const [x, z] of [[-2, 30], [0, 40], [2, 50], [-12, 34], [12, 40]]) B(lv, x, -0.6, z, 4, 0.5, 4, '#6a8a4a', T);
  for (const [x, z, h] of [[-10, 24, 3], [14, 28, 4.5], [-14, 46, 3.5], [9, 52, 5.5], [0, 34, 2.4]]) P(lv, 'bigmush', x, -0.6, z, { h, cap: 2.2 + h * 0.2, platform: true });
  E(lv, 'sporehusk', -6, -0.6, 26, Math.PI); E(lv, 'sporehusk', 8, -0.6, 32, Math.PI); E(lv, 'sporehusk', -4, -0.6, 46, Math.PI); E(lv, 'sporehusk', 10, -0.6, 48, Math.PI);
  E(lv, 'mushmage', 9, 4.9, 52, Math.PI, { onTop: true }); E(lv, 'moldhunter', -12, -0.6, 40, Math.PI);
  for (const [x, z] of [[-8, 36], [6, 26], [15, 50]]) TR(lv, 'vent', { x, y: -0.6, z, kind2: 'poison', period: 4.2, dmg: 60 });
  I(lv, 14, 3.9, 28, { item: 'mem2', n: 1 }); I(lv, -20, -0.6, 58, { item: 'moss', n: 3 }); I(lv, -14, 2.9, 46, { shield: 'mycoshield' });
  M(lv, 0, -0.6, 18, '보라 늪은 독이다. 섬과 버섯 갓을 밟고 건너자. C = 점프');
  // 뿌리 다리 (낭떠러지)
  floor(lv, -22, 60, -3, 62, -0.6, SW, T); floor(lv, 3, 60, 22, 62, -0.6, SW, T);
  B(lv, 0, -1.4, 68, 2.2, 0.8, 14, '#8a6a4a', '#a8805a'); TR(lv, 'collapse', { x: 0, y: -0.6, z: 71, w: 2.2, d: 3 });
  for (const [x, z, h] of [[-6, 66, 0.8], [-9, 70, 1.8], [-6, 74, 2.6]]) P(lv, 'bigmush', x, -14, z, { h: h + 13.4, cap: 2, platform: true });
  floor(lv, -20, 75, 20, 112, 0, G, T); room(lv, -20, 75, 20, 112, 0, 6, M_, [['s', -10, 10], ['n', -3, 3]]);
  LAMP(lv, 'f1', '버섯 갓 아래', 16, 0, 78);
  E(lv, 'slimegiant', 0, 0, 95, Math.PI); E(lv, 'sporehusk', -12, 0, 88, Math.PI); E(lv, 'sporehusk', 12, 0, 100, Math.PI); E(lv, 'mushmage', -14, 0, 104, Math.PI / 2); E(lv, 'moldhunter', 8, 0, 85, Math.PI);
  I(lv, -18, 0, 110, { weapon: 'hyphascythe' }, { chest: true }); I(lv, 18, 0, 110, { mimic: true }, { chest: true }); I(lv, -17, 0, 78, { armor: 'myco' });
  for (const [x, z] of [[-16, 82], [17, 95], [-8, 108], [6, 104]]) P(lv, 'bigmush', x, 0, z, { h: 6 + (x % 3), cap: 3 });
  lv.lifts.push({ x: 18, z: 88, w: 2.6, d: 2.6, y0: 0, y1: 7, col: '#8a6a4a' }); floor(lv, 16, 84, 20, 92, 7, M_, T, 0.6); I(lv, 18.5, 7, 85, { item: 'mito', n: 1 });
  // 언덕 → 보스
  rampZ(lv, -3, 3, 112, 124, 0, 6, S); wallZ(lv, 112, 124, -3.4, 0, 8, M_); wallZ(lv, 112, 124, 3.4, 0, 8, M_);
  floor(lv, -6, 124, 6, 131, 6, G, T); room(lv, -6, 124, 6, 131, 6, 5, M_, [['s', -3, 3], ['n', -2.2, 2.2]]);
  LAMP(lv, 'f2', '여왕의 뜰 앞', -4, 6, 127);
  lv.fogs.push({ x: 0, y: 6, z: 131, w: 4.4, axis: 'x', boss: 'myco' });
  floor(lv, -18, 131.4, 18, 166, 6, '#4a6a3a', T); room(lv, -18, 131.4, 18, 166, 6, 8, M_, [['s', -2.2, 2.2]]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; P(lv, 'bigmush', Math.cos(a) * 15, 6, 148.7 + Math.sin(a) * 15, { h: 8 + (i % 3) * 2, cap: 3.5 }); }
  lv.boss = { id: 'myco', x: 0, y: 6, z: 156, yaw: Math.PI, arena: [-18, 131.4, 18, 166] };
  LAMP(lv, 'f3', '여왕의 옥좌', 0, 6, 146, { afterBoss: 'myco' });
  lv.portals.push({ x: 0, y: 6, z: 160, to: 'shrine', at: 's0', label: '기억의 성소로', afterBoss: 'myco' });
  return lv;
}

// =====================================================================================
// 2. 캡시드 대성당
// =====================================================================================
function cathedral() {
  const lv = L('cathedral', { spawn: [0, 0, 2, 0], killY: -14 });
  const G = '#7a7090', T = '#9a90b0', W = '#4a3a6a', WT = '#8a7ab0', S = '#b8a8d0', GL = '#c8b8ff';
  floor(lv, -10, -8, 10, 10, 0, G, T); room(lv, -10, -8, 10, 10, 0, 5, W, [['n', -5, 5]]);
  LAMP(lv, 'c0', '대성당 앞뜰', -6, 0, -4); lv.portals.push({ x: 0, y: 0, z: -6, to: 'shrine', at: 's0', label: '기억의 성소로' });
  rampZ(lv, -5, 5, 10, 20, 0, 3, S); wallZ(lv, 10, 20, -5.4, 0, 8, W); wallZ(lv, 10, 20, 5.4, 0, 8, W);
  // 본당
  floor(lv, -9, 20, 9, 80, 3, G, T); room(lv, -9, 20, 9, 80, 3, 14, W, [['s', -5, 5], ['n', -2.2, 2.2], ['w', 44, 48]]);
  for (let z = 26; z < 80; z += 8) for (const x of [-6, 6]) P(lv, 'colpillar', x, 3, z, { h: 8, col: WT, solid: true });
  for (let z = 24; z < 80; z += 8) P(lv, 'window', -8.7, 7, z, { col: z % 16 ? '#ff7ac8' : '#7ad8ff' }), P(lv, 'window', 8.7, 7, z + 4, { col: z % 16 ? '#7ad8ff' : '#ffd87a' });
  for (const z of [34, 44, 54]) TR(lv, 'pendulum', { x: 0, y: 3, z, len: 6, amp: 1.1, period: 2.6 + (z % 3) * 0.3, phase: z * 0.1 });
  TR(lv, 'arrows', { x: 8.5, y: 4.2, z: 66, dx: -1, dz: 0, plate: [-3, 64, 3, 68], period: 0 });
  E(lv, 'phageknight', 0, 3, 40, Math.PI); E(lv, 'prion', -7, 3, 30, Math.PI); E(lv, 'prion', 7, 3, 58, Math.PI); E(lv, 'retropriest', -7, 3, 62, Math.PI); E(lv, 'phageknight', 2, 3, 72, Math.PI);
  M(lv, 0, 3, 24, '흔들리는 칼날은 지나간 직후가 기회다.');
  // 예배당 (중간 등불)
  floor(lv, -19, 40, -9, 52, 3, G, T); room(lv, -19, 40, -9, 52, 3, 7, W, [['e', 44, 48]]);
  LAMP(lv, 'c1', '작은 예배당', -15, 3, 46); P(lv, 'statue', -18, 3, 46, { col: GL }); I(lv, -17.5, 3, 41.5, { item: 'enz1', n: 3 }); I(lv, -17.5, 3, 50.5, { spell: 'complement' });
  // 승강기 → 발코니(서까래)
  lv.lifts.push({ x: 7.5, z: 77, w: 2.6, d: 3, y0: 3, y1: 11, col: '#6a5a8a' });
  floor(lv, 6, 20, 9, 80, 11, W, WT, 0.6); floor(lv, -9, 20, -6, 80, 11, W, WT, 0.6);
  for (const z of [30, 50, 70]) B(lv, 0, 10.4, z, 12, 0.6, 1.2, '#5a4a7a', WT);
  E(lv, 'coronamonk', -7.5, 11, 40, Math.PI / 2, { onTop: true }); E(lv, 'coronamonk', 7.5, 11, 32, -Math.PI / 2, { onTop: true }); E(lv, 'prion', 0, 11, 50, 0);
  I(lv, -7.5, 11, 22, { armor: 'phage' }); I(lv, 7.5, 11, 22, { shield: 'capshield' }, { chest: true }); I(lv, -7.5, 11, 78, { item: 'mito', n: 1 }); I(lv, 0, 11, 70, { item: 'mem2', n: 1 });
  M(lv, 7.5, 11, 76, '서까래 위… 떨어지면 아프다.');
  // 보스
  lv.fogs.push({ x: 0, y: 3, z: 80, w: 4.4, axis: 'x', boss: 'viro' });
  floor(lv, -14, 80.4, 14, 112, 3, G, T); room(lv, -14, 80.4, 14, 112, 3, 14, W, [['s', -2.2, 2.2]]);
  for (const [x, z] of [[-11, 84], [11, 84], [-11, 108], [11, 108]]) P(lv, 'colpillar', x, 3, z, { h: 11, col: WT, solid: true });
  P(lv, 'rose', 0, 9, 111.5, { col: GL });
  lv.boss = { id: 'viro', x: 0, y: 3, z: 102, yaw: Math.PI, arena: [-14, 80.4, 14, 112] };
  LAMP(lv, 'c2', '캡시드의 제단', -10, 3, 96, { afterBoss: 'viro' });
  lv.portals.push({ x: 0, y: 3, z: 108, to: 'shrine', at: 's0', label: '기억의 성소로', afterBoss: 'viro' });
  return lv;
}

// =====================================================================================
// 3. 고세균의 심연 (아래로 내려감)
// =====================================================================================
function abyss() {
  const lv = L('abyss', { spawn: [0, 40, 2, 0], killY: -6 });
  const G = '#4a3a3a', T = '#6a5048', R = '#2a1e1e', S = '#7a5a4a', SALT = '#d8e8f0';
  floor(lv, -8, -6, 8, 8, 40, G, T, 3); room(lv, -8, -6, 8, 8, 40, 4, R, [['e', -4, 26]]);
  LAMP(lv, 'a0', '심연의 가장자리', -4, 40, -2); lv.portals.push({ x: 0, y: 40, z: -4.5, to: 'shrine', at: 's0', label: '기억의 성소로' });
  M(lv, 0, 40, 4, '끝없이 내려간다. 발밑을 조심하라.');
  rampZ(lv, 8, 12, -4, 26, 40, 32, S); B(lv, 12.4, 30, 11, 0.6, 12, 30, R);
  floor(lv, 0, 26, 14, 34, 32, G, T, 2); E(lv, 'thermominer', 6, 32, 30, Math.PI); TR(lv, 'vent', { x: 3, y: 32, z: 29, kind2: 'fire', period: 3.6, dmg: 90 });
  rampX(lv, -20, 0, 28, 32, 24, 32, S);
  floor(lv, -28, 24, -18, 40, 24, G, T, 2); E(lv, 'tubeworm', -23, 24, 34, 0); I(lv, -27, 24, 25, { item: 'coolant', n: 3 });
  // 좁은 다리
  B(lv, -23, 23.4, 52, 2, 0.6, 24, '#5a4038', T); E(lv, 'methane', -30, 26, 58, Math.PI / 2, { onTop: true }); floor(lv, -33, 54, -28, 62, 26, G, T, 1.5);
  floor(lv, -30, 64, -14, 76, 24, G, T, 2); LAMP(lv, 'a1', '검은 굴뚝', -16, 24, 74);
  P(lv, 'chimney', -28, 24, 74, { h: 10 }); P(lv, 'chimney', -26, 24, 66, { h: 7 });
  rampZ(lv, -26, -20, 76, 100, 24, 12, S);
  floor(lv, -26, 100, 2, 108, 12, G, T, 2); E(lv, 'halo', -12, 12, 104, Math.PI / 2); TR(lv, 'vent', { x: -18, y: 12, z: 104, kind2: 'fire', period: 3, dmg: 90 }); TR(lv, 'vent', { x: -6, y: 12, z: 102, kind2: 'fire', period: 3.4, dmg: 90 });
  I(lv, 1, 12, 107, { weapon: 'tubespear' });
  rampX(lv, 0, 20, 100, 106, 12, 4, S);
  // 바닥
  floor(lv, 14, 78, 40, 122, 4, G, T, 3); room(lv, 14, 78, 40, 122, 4, 6, R, [['w', 99.5, 106.5], ['e', 97.8, 102.2]]);
  for (const [x0, z0, x1, z1] of [[16, 110, 26, 120], [30, 80, 38, 90], [20, 84, 26, 92]]) TR(lv, 'boil', { x0, z0, x1, z1, y: 4 });
  for (const [x, z, h] of [[18, 96, 9], [34, 112, 12], [28, 104, 7], [36, 94, 10]]) P(lv, 'chimney', x, 4, z, { h, solid: true });
  E(lv, 'thermominer', 24, 4, 100, -Math.PI / 2); E(lv, 'thermominer', 32, 4, 116, Math.PI); E(lv, 'halo', 30, 4, 96, -Math.PI / 2); E(lv, 'methane', 22, 4, 80, 0);
  I(lv, 38, 4, 120, { mimic: true }, { chest: true }); I(lv, 16, 4, 80, { weapon: 'saltaxe' }, { chest: true });
  lv.lifts.push({ x: 38, z: 82, w: 2.6, d: 2.6, y0: 4, y1: 14, col: '#5a4038' }); floor(lv, 35, 79, 40, 85, 14, G, SALT, 0.6); I(lv, 36, 14, 80.5, { armor: 'salt' }); I(lv, 39, 14, 84, { shield: 'saltgreat' });
  LAMP(lv, 'a2', '끓는 바다 밑', 16, 4, 104);
  // 보스
  lv.fogs.push({ x: 40, y: 4, z: 100, w: 4.4, axis: 'z', boss: 'arch' });
  floor(lv, 40.4, 80, 76, 120, 4, '#3a2a2a', T, 3); room(lv, 40.4, 80, 76, 120, 4, 8, R, [['w', 97.8, 102.2]]);
  for (const [x0, z0, x1, z1] of [[41, 80, 76, 83], [41, 117, 76, 120], [73, 80, 76, 120]]) TR(lv, 'boil', { x0, z0, x1, z1, y: 4 });
  lv.boss = { id: 'arch', x: 62, y: 4, z: 100, yaw: -Math.PI / 2, arena: [40.4, 80, 76, 120] };
  LAMP(lv, 'a3', '거신의 무덤', 50, 4, 92, { afterBoss: 'arch' });
  lv.portals.push({ x: 66, y: 4, z: 100, to: 'shrine', at: 's0', label: '기억의 성소로', afterBoss: 'arch' });
  return lv;
}

// =====================================================================================
// 4. 무한 증식의 왕궁 (층층이)
// =====================================================================================
function palace() {
  const lv = L('palace', { spawn: [0, 0, 2, 0], killY: -10 });
  const G = '#c89aa0', T = '#e8c8c8', W = '#a85a6a', WT = '#f0d0d0', F = '#d86a7a', S = '#f6e8d8';
  floor(lv, -10, -8, 10, 12, 0, G, T); room(lv, -10, -8, 10, 12, 0, 6, W, [['n', -3, 3]]);
  LAMP(lv, 'p0', '왕궁 현관', -6, 0, -4); lv.portals.push({ x: 0, y: 0, z: -6, to: 'shrine', at: 's0', label: '기억의 성소로' });
  floor(lv, -3, 12, 3, 40, 0, G, T); wallZ(lv, 12, 40, -3.4, 0, 6, W); wallZ(lv, 12, 40, 3.4, 0, 6, W);
  TR(lv, 'blades', { x: 0, y: 0, z: 20, r: 2.8, speed: 2.4 }); TR(lv, 'blades', { x: 0, y: 0, z: 31, r: 2.8, speed: -2.8 });
  M(lv, 0, 0, 14, '돌아가는 칼날. 틈을 보고 구르자.');
  // 큰 홀 + 2층 발코니
  floor(lv, -16, 40, 16, 80, 0, G, T); room(lv, -16, 40, 16, 80, 0, 12, W, [['s', -3, 3]]);
  for (let z = 46; z < 80; z += 8) for (const x of [-10, 10]) P(lv, 'colpillar', x, 0, z, { h: 6, col: WT, solid: true });
  for (let i = 0; i < 9; i++) P(lv, 'flesh', -15 + (i * 7.3) % 30, 0, 42 + (i * 5.1) % 36, { s: 0.8 + (i % 3) * 0.4 });
  E(lv, 'cloneguard', -5, 0, 52, Math.PI); E(lv, 'cloneguard', 5, 0, 58, Math.PI); E(lv, 'cloneguard', 0, 0, 70, Math.PI); E(lv, 'metassassin', -12, 0, 74, Math.PI);
  rampZ(lv, 12, 16, 44, 60, 0, 6, S); floor(lv, 12, 60, 16, 80, 6, W, WT, 0.6); floor(lv, -16, 76, 16, 80, 6, W, WT, 0.6);
  for (let x = -15; x < 12; x += 2.4) B(lv, x, 6, 75.7, 1.2, 1.1, 0.5, WT);
  E(lv, 'angiovine', -10, 6, 78, Math.PI, { onTop: true }); E(lv, 'angiovine', 14, 6, 66, -Math.PI / 2, { onTop: true });
  I(lv, -15, 0, 41.5, { item: 'clot', n: 3 }); I(lv, 15, 6, 61, { item: 'mem2', n: 1 });
  // 2층 복도 (가시판 · 무너지는 바닥)
  floor(lv, -3, 80, 3, 92, 6, G, T, 0.8); floor(lv, -3, 98, 3, 110, 6, G, T, 0.8); wallZ(lv, 80, 110, -3.4, 6, 5, W); wallZ(lv, 80, 110, 3.4, 6, 5, W);
  TR(lv, 'collapse', { x: 0, y: 6, z: 95, w: 6, d: 6 });
  TR(lv, 'spikes', { x0: -3, z0: 83, x1: 3, z1: 89, y: 6, period: 2.4 }); TR(lv, 'spikes', { x0: -3, z0: 101, x1: 3, z1: 106, y: 6, period: 2.0, phase: 1 });
  // 아래 방 (떨어지면 오는 곳)
  floor(lv, -9, 84, 9, 106, 0, G, T); room(lv, -9, 84, 9, 106, 0, 5.4, W);
  E(lv, 'metassassin', -4, 0, 96, 0); E(lv, 'metassassin', 5, 0, 90, 0); I(lv, -7.5, 0, 104, { item: 'mem3', n: 1 }); I(lv, 7.5, 0, 104, { mimic: true }, { chest: true }); I(lv, 0, 0, 86, { item: 'enz2', n: 2 });
  rampZ(lv, 6, 8.6, 86, 104, 0, 5.2, S); lv.doors.push({ x: 7.3, y: 5.2, z: 105, w: 2.6, h: 2.4, d: 0.6, id: 'pal_lower', openSide: 's', col: '#7a3a4a' });
  // 중간 방
  floor(lv, -8, 110, 8, 122, 6, G, T, 0.8); room(lv, -8, 110, 8, 122, 6, 6, W, [['s', -3, 3], ['n', -4, 4]]);
  B(lv, 7.3, 5.4, 106.6, 2.6, 0.6, 3.2, G, T);
  LAMP(lv, 'p1', '증식의 회랑', -6, 6, 112); E(lv, 'mutknight', 0, 6, 118, Math.PI);
  // 거울 홀
  floor(lv, -12, 122, 12, 150, 6, '#d8b0b8', '#f6e0e0', 0.8); room(lv, -12, 122, 12, 150, 6, 9, W, [['s', -4, 4], ['n', -2.2, 2.2]]);
  for (let z = 126; z < 150; z += 6) { P(lv, 'mirror', -11.6, 6, z, {}); P(lv, 'mirror', 11.6, 6, z + 3, {}); }
  E(lv, 'cloneguard', -4, 6, 132, Math.PI); E(lv, 'cloneguard', 4, 6, 140, Math.PI); E(lv, 'metassassin', 0, 6, 146, Math.PI); E(lv, 'angiovine', -9, 6, 144, Math.PI / 2);
  I(lv, 10, 6, 124, { armor: 'clone' }); I(lv, -10, 6, 124, { item: 'mito', n: 1 }); I(lv, 10, 6, 148, { weapon: 'myosin' }, { chest: true });
  // 보스
  lv.fogs.push({ x: 0, y: 6, z: 150, w: 4.4, axis: 'x', boss: 'telo' });
  floor(lv, -16, 150.4, 16, 186, 6, F, T, 0.8); room(lv, -16, 150.4, 16, 186, 6, 12, W, [['s', -2.2, 2.2]]);
  P(lv, 'throne', 0, 6, 184, { col: '#ffd27a' }); for (let i = 0; i < 6; i++) P(lv, 'flesh', -13 + i * 5.2, 6, 155 + (i % 2) * 26, { s: 1.4 });
  lv.boss = { id: 'telo', x: 0, y: 6, z: 175, yaw: Math.PI, arena: [-16, 150.4, 16, 186] };
  LAMP(lv, 'p2', '불멸의 옥좌', -12, 6, 168, { afterBoss: 'telo' });
  lv.portals.push({ x: 0, y: 6, z: 178, to: 'shrine', at: 's0', label: '기억의 성소로', afterBoss: 'telo' });
  return lv;
}

// =====================================================================================
// 5. 태초의 장소
// =====================================================================================
function origin() {
  const lv = L('origin', { spawn: [0, 0, 30, Math.PI], killY: -10 });
  floor(lv, -40, -40, 40, 40, 0, '#3a5a6a', '#4a7a8a'); room(lv, -40, -40, 40, 40, 0, 2, '#2a3a40');
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 30 + (i % 3) * 4; P(lv, 'chimney', Math.cos(a) * r, 0, Math.sin(a) * r, { h: 8 + (i % 4) * 4, solid: true }); }
  P(lv, 'water', 0, 0.02, 0, { r: 40 });
  LAMP(lv, 'o0', '태초의 물가', 0, 0, 33);
  lv.portals.push({ x: -4, y: 0, z: 35, to: 'shrine', at: 's0', label: '기억의 성소로' });
  M(lv, 4, 0, 30, '모든 생명이 처음 하나였던 곳.');
  lv.fogs.push({ x: 0, y: 0, z: 26, w: 10, axis: 'x', boss: 'luca', ring: true });
  lv.boss = { id: 'luca', x: 0, y: 0, z: -4, yaw: 0, arena: [-26, -26, 26, 25.6] };
  return lv;
}

export const LEVELS = { wall, shrine, forest, cathedral, abyss, palace, origin };
