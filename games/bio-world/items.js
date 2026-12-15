// 바이오 월드 · 아이템(블록이 아닌 것)·도구·음식·연료·제작법·배양(제련)
import {BLOCKS, blockIcon} from './blocks.js';

export const IT = {};          // id → 정보
const NAMES = {};
function item(id, name, o = {}) { IT[id] = Object.assign({id, name, stack: 64, fact: ''}, o); NAMES[name] = id; }

// ── 아이콘 (16×16 도트를 코드로 그림)
const iconCache = {};
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function canvasIcon(draw, size) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
  const px = (a, b, col) => { if (a < 0 || b < 0 || a > 15 || b > 15) return; x.fillStyle = col; x.fillRect(a, b, 1, 1); };
  draw(px);
  // 테두리 (투명 아닌 칸 둘레를 어둡게)
  const d = x.getImageData(0, 0, 16, 16).data, out = document.createElement('canvas'); out.width = out.height = size; const o = out.getContext('2d'); o.imageSmoothingEnabled = false;
  const s = size / 16; o.fillStyle = 'rgba(30,12,36,.85)';
  for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) { if (d[(b * 16 + a) * 4 + 3]) continue; const n = (u, v) => u >= 0 && v >= 0 && u < 16 && v < 16 && d[(v * 16 + u) * 4 + 3]; if (n(a - 1, b) || n(a + 1, b) || n(a, b - 1) || n(a, b + 1)) o.fillRect(a * s, b * s, s, s); }
  o.drawImage(c, 0, 0, size, size); return out.toDataURL();
}
const line = (px, x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col); };
const lighten = (c, k) => { const [r, g, b] = hex(c); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; };
const STICK = (px, x0 = 3, y0 = 13, x1 = 9, y1 = 7) => { line(px, x0, y0, x1, y1, '#7a8f3e'); line(px, x0 + 1, y0, x1 + 1, y1, '#4f6428'); };
const P = {
  stick: px => STICK(px, 3, 13, 12, 4),
  lump: c => px => { for (let y = 4; y < 13; y++) for (let x = 3; x < 13; x++) { const d = Math.hypot(x - 7.5, (y - 8.5) * 1.2); if (d < 4.8 + Math.sin(x * 1.7 + y) * .6) px(x, y, (x + y) % 5 === 0 ? lighten(c, 1.6) : d > 3.6 ? lighten(c, .75) : c); } },
  gem: c => px => { for (let y = 2; y < 15; y++) { const w = y < 7 ? y - 2 : 14 - y; for (let x = 8 - w; x <= 7 + w; x++) px(x, y, x < 8 ? lighten(c, 1.25) : c); } px(6, 5, '#ffffff'); px(6, 6, '#ffffff'); px(5, 7, lighten(c, 1.6)); },
  ingot: c => px => { for (let y = 6; y < 12; y++) for (let x = 2 + (11 - y) * 0 + (y < 8 ? 2 : 1); x < 14 - (y < 8 ? 2 : 1); x++) px(x, y, y === 6 ? lighten(c, 1.5) : y > 9 ? lighten(c, .7) : c); for (let x = 4; x < 12; x++) px(x, 5, lighten(c, 1.8)); },
  dust: c => px => { for (let y = 7; y < 14; y++) { const w = (y - 6) * 1.2; for (let x = Math.round(8 - w); x <= Math.round(7 + w); x++) if ((x * 7 + y * 3) % 4) px(x, y, (x + y) % 3 ? c : lighten(c, 1.4)); } },
  fluff: c => px => { for (const [cx, cy, r] of [[6, 8, 3.5], [10, 7, 3], [8, 11, 3]]) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (Math.hypot(x - cx, y - cy) < r) px(x, y, (x + y) % 4 ? c : lighten(c, 1.15)); },
  berry: px => { for (const [cx, cy] of [[6, 10], [10, 10], [8, 6]]) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - cx, y - cy); if (d < 2.8) px(x, y, d < 1 ? '#ffb0c0' : '#e0304a'); } line(px, 8, 3, 10, 1, '#3f9e4a'); px(9, 3, '#3f9e4a'); },
  mush: c => px => { for (let y = 3; y < 9; y++) for (let x = 2; x < 14; x++) if (Math.hypot((x - 7.5) / 6, (y - 8) / 5) < 1) px(x, y, (x * y) % 7 === 1 ? '#f2d6ea' : c); for (let y = 9; y < 14; y++) for (let x = 6; x < 10; x++) px(x, y, '#efe0d0'); },
  skewer: px => { line(px, 2, 14, 13, 3, '#c9b07a'); for (const [x, y] of [[5, 9], [8, 6], [11, 3]]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) px(x + dx, y + dy + 1, dx + dy > 0 ? '#6a3a20' : '#a8603a'); },
  bar: px => { for (let y = 5; y < 12; y++) for (let x = 2; x < 14; x++) px(x, y, y === 5 ? '#f2d08a' : (x === 6 || x === 10) ? '#a8702a' : '#d8a050'); for (let x = 3; x < 13; x += 3) px(x, 7, '#e0304a'); }
};
// 도구 머리 모양 (손잡이는 왼쪽 아래 → 오른쪽 위)
const HEAD = {
  pick: (px, c) => { line(px, 9, 7, 12, 2, c); line(px, 9, 7, 14, 5, c); line(px, 10, 7, 13, 2, lighten(c, 1.3)); line(px, 9, 6, 14, 4, lighten(c, .8)); px(12, 1, lighten(c, 1.5)); px(15, 5, lighten(c, 1.5)); },
  axe: (px, c) => { for (let y = 1; y < 10; y++) for (let x = 7; x < 16; x++) { const d = Math.hypot(x - 9, y - 7); if (d < 6.5 && d > 2 && x + 0 > y + 3) px(x, y, d > 5.4 ? lighten(c, 1.4) : c); } },
  shovel: (px, c) => { for (let y = 1; y < 9; y++) for (let x = 8; x < 16; x++) { const u = x - 11.5, v = y - 4.5; if (Math.abs(u + v) < 3.6 && Math.abs(u - v) < 2.6) px(x, y, u - v > 1 ? lighten(c, .8) : lighten(c, 1.15)); } },
  sword: (px, c) => { line(px, 5, 10, 14, 1, c); line(px, 6, 10, 14, 2, lighten(c, .75)); line(px, 5, 9, 13, 1, lighten(c, 1.4)); line(px, 3, 9, 7, 13, '#5a3a20'); }
};

export function itemIcon(id, size = 48) {
  const k = id + ':' + size; if (iconCache[k]) return iconCache[k];
  if (BLOCKS[id]) return (iconCache[k] = blockIcon(id, size));
  const it = IT[id]; if (!it) return '';
  let draw;
  if (it.tool) { const c = TIER_COL[it.tool.tier]; draw = px => { if (it.tool.type !== 'sword') STICK(px); else { STICK(px, 2, 14, 5, 11); } HEAD[it.tool.type](px, c); }; }
  else draw = it.paint;
  return (iconCache[k] = canvasIcon(draw, size));
}

// ── 재료
item(256, '막대', {paint: P.stick, fuel: 5, fact: '섬유판을 쪼갠 셀룰로스 막대'});
item(257, '탄소 덩어리', {paint: P.lump('#2e2a36'), fuel: 80, fact: '생물의 몸을 이루는 뼈대 원소, 탄소. 오래 타는 연료예요.'});
item(258, '칼슘 결정', {paint: P.gem('#eeeae0'), fact: '뼈와 이의 단단함을 만드는 칼슘'});
item(259, '헤모 철괴', {paint: P.ingot('#c8423a'), fact: '헤모글로빈의 가운데에 있는 철을 녹여 굳힌 막대'});
item(260, '구리 괴', {paint: P.ingot('#3fb8a0'), fact: '사이토크롬 같은 효소가 전자를 옮길 때 쓰는 구리'});
item(261, '인 가루', {paint: P.dust('#f2a531'), fact: 'DNA 뼈대와 ATP의 인산을 이루는 인'});
item(262, '형광 단백질', {paint: P.gem('#ff5ad8'), fact: '해파리에서 처음 찾은 빛나는 단백질(GFP)처럼 빛을 내요'});
item(263, '효소 결정', {paint: P.gem('#5ef2ff'), fact: '효소는 반응을 빠르게 하는 단백질 촉매예요'});
item(264, '섬모 솜', {paint: P.fluff('#ffc2d6'), fact: '섬모 풀에서 얻은 부드러운 털 뭉치'});
// ── 음식 (e: 에너지, s: 포만)
item(265, '당분 열매', {paint: P.berry, food: {e: 4, s: 2.4}, fact: '포도당이 가득한 열매. 세포 호흡의 재료예요.'});
item(266, '버섯 조각', {paint: P.mush('#a8407a'), food: {e: 2, s: 1.2}, fact: '버섯은 식물이 아니라 균류예요'});
item(267, '구운 버섯 꼬치', {paint: P.skewer, food: {e: 6, s: 7}, fact: '익히면 단백질 구조가 바뀌어(변성) 소화가 쉬워져요'});
item(268, '영양 바', {paint: P.bar, food: {e: 8, s: 12}, fact: '탄수화물·단백질을 함께 담은 든든한 간식'});

// ── 도구
export const TOOL_TYPES = ['pick', 'axe', 'shovel', 'sword'];
const TOOL_NAMES = {pick: '채굴 집게', axe: '절단기', shovel: '흙손', sword: '메스'};
const TIER_NAMES = ['', '섬유', '뼈', '헤모 철', '효소 결정'];
const TIER_COL = ['', '#d8c88a', '#f2eee2', '#d0504a', '#5ef2ff'];
export const TIER_MAT = [0, 13, 258, 259, 263];
const SPEED = [1, 2, 4, 6, 8], DUR = [0, 60, 130, 250, 1500], DMG = {pick: 1, axe: 2, shovel: .5, sword: 3};
const TOOL_FACT = {pick: '단단한 돌과 광석을 집어 깨는 집게', axe: '세포벽 줄기와 판을 빨리 자르는 절단기', shovel: '흙과 모래를 퍼내는 흙손', sword: '날카로운 수술용 칼. 생물과 싸울 때 써요.'};
export const toolId = (type, tier) => 280 + tier * 4 + TOOL_TYPES.indexOf(type);
for (let tier = 1; tier <= 4; tier++) for (const type of TOOL_TYPES) item(toolId(type, tier), `${TIER_NAMES[tier]} ${TOOL_NAMES[type]}`, {stack: 1, tool: {type, tier, speed: SPEED[tier], dur: DUR[tier], dmg: DMG[type] + tier}, fact: TOOL_FACT[type]});

// ── 공통 함수
export const isBlockItem = id => !!BLOCKS[id];
export const itemName = id => BLOCKS[id] ? BLOCKS[id].name : IT[id] ? IT[id].name : '?';
export const itemFact = id => BLOCKS[id] ? BLOCKS[id].fact : IT[id] ? IT[id].fact : '';
export const maxStack = id => IT[id] ? IT[id].stack : 64;
export const toolOf = id => IT[id] && IT[id].tool || null;
export const foodOf = id => IT[id] && IT[id].food || null;
const BLOCK_FUEL = {12: 15, 13: 15, 24: 15, 26: 15, 27: 5, 35: 5};
export const fuelOf = id => BLOCK_FUEL[id] || (IT[id] && IT[id].fuel) || 0;

// 캐기 시간과 얻을 수 있는지 (도구 등급 규칙)
export function digInfo(blockId, heldId, creative) {
  const b = BLOCKS[blockId]; if (!b || b.h === Infinity) return {time: Infinity, ok: false};
  if (creative) return {time: 0, ok: true};
  const t = toolOf(heldId); let speed = 1;
  if (t && b.tool === t.type) speed = t.speed;
  if (t && t.type === 'sword' && (b.kind === 'cut' || blockId === 28)) speed = 1.5;
  const ok = !b.tier || (t && t.type === b.tool && t.tier >= b.tier);
  return {time: b.h * (ok ? 1.5 : 5) / speed, ok, usedTool: !!(t && b.tool === t.type)};
}

// ── 제작법 (모양 있는 것: shape / 모양 없는 것: items). 모양은 모두 새로 설계.
export const RECIPES = [];
function shaped(out, n, shape, key) { RECIPES.push({out, n, shape, key}); }
function shapeless(out, n, items) { RECIPES.push({out, n, items}); }
shapeless(13, 4, [12]);                                             // 줄기 → 섬유판 4
shaped(256, 4, ['P', 'P'], {P: 13});                                // 막대 4
shaped(24, 1, ['PP', 'SS'], {P: 13, S: 256});                       // 조립대: 판 둘 위에 막대 둘
shaped(25, 1, ['RRR', 'RCR', 'RRR'], {R: 3, C: 257});               // 배양기: 기질암 고리 + 가운데 탄소(열원)
shaped(26, 1, ['PPP', 'PSP', 'PPP'], {P: 13, S: 256});              // 시료 보관함: 판 고리 + 가운데 막대(손잡이)
shaped(34, 1, ['GGG', 'FFF', 'PPP'], {G: 23, F: 264, P: 13});       // 휴면 캡슐: 유리 덮개 · 솜 · 판
shapeless(22, 2, [257, 261, 13]);                                   // 생물 발광등 2: 탄소 + 인 + 판
shapeless(22, 4, [262, 23]);                                        // 생물 발광등 4: 형광 단백질 + 유리
shapeless(268, 1, [265, 265, 267]);                                 // 영양 바
for (let tier = 1; tier <= 4; tier++) {
  const M = TIER_MAT[tier];
  shaped(toolId('pick', tier), 1, ['M M', ' S ', ' S '], {M, S: 256});   // 채굴 집게: V자 집게 + 막대 둘
  shaped(toolId('axe', tier), 1, [' MM', ' SM', 'S  '], {M, S: 256});    // 절단기: 비스듬한 손잡이 + 날
  shaped(toolId('shovel', tier), 1, ['M', 'M', 'S'], {M, S: 256});        // 흙손: 넓은 날 둘 + 막대
  shaped(toolId('sword', tier), 1, ['  M', ' M ', 'S  '], {M, S: 256});   // 메스: 대각선 날 + 막대
}

// 격자(w×w, 칸마다 id 또는 0) → 결과 {id, n, recipe} 또는 null
export function matchRecipe(grid, w) {
  let x0 = w, y0 = w, x1 = -1, y1 = -1; const list = [];
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const v = grid[y * w + x]; if (v) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); list.push(v); } }
  if (!list.length) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  for (const r of RECIPES) {
    if (r.items) { if (r.items.length !== list.length) continue; const a = [...r.items].sort(), b = [...list].sort(); if (a.every((v, i) => v === b[i])) return {id: r.out, n: r.n, r}; continue; }
    const sh = r.shape, rh = sh.length, rw = Math.max(...sh.map(s => s.length)); if (rw !== bw || rh !== bh) continue;
    for (const mir of [false, true]) {
      let ok = true;
      for (let y = 0; y < rh && ok; y++) for (let x = 0; x < rw && ok; x++) { const ch = (sh[y][mir ? rw - 1 - x : x] || ' '); const want = ch === ' ' ? 0 : r.key[ch]; if ((grid[(y0 + y) * w + x0 + x] || 0) !== want) ok = false; }
      if (ok) return {id: r.out, n: r.n, r};
    }
  }
  return null;
}
// 레시피 책에 쓸: 결과 id → 레시피 목록
export const recipesFor = id => RECIPES.filter(r => r.out === id);

// ── 배양(제련): 재료 → 결과
export const SMELT = {17: [259, 1, .7], 19: [260, 1, .7], 6: [23, 1, .1], 12: [257, 1, .15], 266: [267, 1, .35], 3: [7, 1, .1]};
export const SMELT_TIME = 8;

// 창작 모드 목록에 보일 아이템
export const CREATIVE_ITEMS = [256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, ...[1, 2, 3, 4].flatMap(t => TOOL_TYPES.map(ty => toolId(ty, t)))];
