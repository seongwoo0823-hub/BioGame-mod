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
  meat: (c, d) => px => { for (let y = 4; y < 13; y++) for (let x = 2; x < 14; x++) { const v = Math.hypot((x - 7.5) / 5.5, (y - 8.5) / 4); if (v < 1) px(x, y, v > .8 ? d : (x * 3 + y * 5) % 7 === 0 ? '#ffffff' : c); } for (let x = 3; x < 7; x++) px(x, 12, '#f2e6d8'); },
  feather: px => { line(px, 3, 14, 12, 2, '#3f7e2a'); for (let i = 0; i < 9; i++) { const x = 4 + i, y = 12 - i * 1.2; line(px, x, Math.round(y), x - 2, Math.round(y) - 2, i % 2 ? '#7cd86a' : '#4fbf4a'); line(px, x, Math.round(y), x + 2, Math.round(y) + 1, i % 2 ? '#9be08a' : '#6fcf5a'); } },
  plate: c => px => { for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 8) * .8; if (d < 6) px(x, y, d > 4.8 ? lighten(c, .7) : (y % 3 === 0) ? lighten(c, 1.25) : c); } },
  jelly: px => { for (let y = 4; y < 13; y++) for (let x = 3; x < 13; x++) px(x, y, (x === 3 || x === 12 || y === 4 || y === 12) ? '#c06ad8' : (x < 6 && y < 7) ? '#ffe0ff' : '#e8a0f0'); },
  spike: px => { line(px, 2, 14, 13, 3, '#f2eee2'); line(px, 3, 14, 14, 3, '#bfb8a8'); px(14, 2, '#ffffff'); px(15, 1, '#ffffff'); for (const [x, y] of [[2, 12], [4, 14], [3, 13]]) px(x, y, '#4fbf4a'); },
  syringe: px => { for (let i = 0; i < 9; i++) { const x = 4 + i, y = 11 - i; for (let k = -1; k <= 1; k++) px(x + k, y + k, k === 0 ? '#bfe9ff' : '#7aa8c8'); if (i > 1 && i < 7) px(x, y, '#ff6a8a'); } line(px, 13, 2, 15, 0, '#d8d8e0'); line(px, 1, 13, 4, 10, '#6a5a74'); line(px, 0, 11, 3, 14, '#6a5a74'); },
  vial: c => px => { for (let y = 5; y < 15; y++) for (let x = 5; x < 11; x++) px(x, y, (x === 5 || x === 10 || y === 14) ? '#bfe9ff' : y > 8 ? c : '#f0fbff'); for (let x = 6; x < 10; x++) { px(x, 3, '#a8703a'); px(x, 4, '#a8703a'); } },
  armor: (part, c) => px => {
    const M = {head: ['  XXXXXXXXXX  ', ' XXXXXXXXXXXX ', ' XXX      XXX ', ' XX        XX ', ' XX        XX '],
      chest: ['XXX      XXX', 'XXXX    XXXX', 'XXXXXXXXXXXX', ' XXXXXXXXXX ', ' XXXXXXXXXX ', ' XXXXXXXXXX ', ' XXXXXXXXXX ', ' XXXXXXXXXX ', ' XXXXXXXXXX '],
      legs: ['XXXXXXXXXX', 'XXXXXXXXXX', 'XXXX  XXXX', 'XXX    XXX', 'XXX    XXX', 'XXX    XXX', 'XXX    XXX', 'XXX    XXX'],
      feet: [' XXX    XXX ', ' XXX    XXX ', 'XXXX    XXXX', 'XXXX    XXXX']}[part];
    const oy = Math.floor((16 - M.length) / 2), ox = Math.floor((16 - M[0].length) / 2);
    M.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(ox + x, oy + y, y === 0 ? lighten(c, 1.35) : (x + y) % 5 === 0 ? lighten(c, 1.2) : (x === 0 || x === row.length - 1) ? lighten(c, .7) : c); }));
  },
  helix: (c, d) => px => { for (let y = 1; y < 15; y++) { const t = y * .55, a = Math.round(7.5 + Math.sin(t) * 4), b = Math.round(7.5 - Math.sin(t) * 4); if (y % 2 === 0) line(px, Math.min(a, b) + 1, y, Math.max(a, b) - 1, y, '#f2eee2'); px(a, y, c); px(a + 1, y, lighten(c, 1.3)); px(b, y, d); px(b - 1, y, lighten(d, 1.3)); } for (const [x, y] of [[2, 2], [13, 13], [12, 3]]) px(x, y, '#ffffff'); },
  compass: px => { for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const r = Math.hypot(x - 7.5, y - 7.5); if (r < 6.6) px(x, y, r > 5.4 ? '#2a9a88' : r > 4.6 ? '#3fb8a0' : '#f0f6ff'); } line(px, 7, 7, 10, 3, '#e0304a'); line(px, 8, 8, 5, 12, '#5a6a8a'); px(7, 7, '#ffe46a'); px(8, 8, '#ffe46a'); px(7, 2, '#3a2a4a'); },
  seed: px => { for (let y = 3; y < 14; y++) for (let x = 4; x < 12; x++) { const r = Math.hypot((x - 7.5) / 3.6, (y - 8.5) / 5.2); if (r < 1) px(x, y, r > .75 ? '#7a0a20' : r > .45 ? '#c8203a' : '#ff6a7a'); } line(px, 8, 3, 9, 1, '#a8203a'); line(px, 9, 1, 11, 2, '#e85a6a'); px(6, 6, '#ffd0d8'); px(7, 7, '#ffd0d8'); },
  book: px => { for (let y = 2; y < 15; y++) for (let x = 3; x < 13; x++) px(x, y, x === 3 ? '#4a7a9a' : y === 2 || y === 14 ? '#3a6a8a' : '#6aa8d0'); for (let y = 3; y < 14; y++) px(12, y, '#f2eee2'); for (let y = 5; y < 11; y += 2) line(px, 6, y, 10, y, '#d8ecff'); px(8, 12, '#ffe46a'); },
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
item(269, '영양 덩어리', {paint: P.meat('#ff8aa0', '#d0506a'), food: {e: 3, s: 1.8}, fact: '단백질과 지방이 뭉친 생물 조직. 익히면 더 든든해요.'});
item(270, '익힌 영양 덩어리', {paint: P.meat('#c8703a', '#8a4420'), food: {e: 8, s: 12.8}, fact: '열을 가하면 단백질이 변성되고 세균이 죽어 안전해져요'});
item(271, '엽록 깃털', {paint: P.feather, fact: '유글레나 새의 깃털. 엽록체가 있어 초록색이에요.'});
item(272, '키틴 조각', {paint: P.plate('#c89a5a'), fact: '곤충·진드기 껍데기와 곰팡이 세포벽을 이루는 질긴 다당류'});
item(273, '젤라틴', {paint: P.jelly, fact: '콜라겐에서 얻는 말랑한 단백질. 해파리 몸은 대부분 물과 젤라틴이에요.'});
item(274, '바늘 가시', {paint: P.spike, fact: '방산충의 규산질 가시. 주사총에 넣어 쏴요.'});
item(275, '주사총', {stack: 1, bow: {dur: 384}, paint: P.syringe, fact: '꾹 눌러 힘을 모았다가 떼면 바늘 가시를 쏴요'});
item(276, '용해 효소', {paint: P.vial('#a8e83a'), fact: '리소좀에서 나온 소화 효소. 무엇이든 녹이려 해요.'});
item(277, '포자 가루', {paint: P.dust('#b8a8d0'), fact: '균류가 퍼뜨리는 아주 작은 번식 세포'});
item(330, 'ATP 결정', {paint: P.gem('#ffd23a'), fact: '세포의 에너지 화폐 ATP가 결정으로 굳은 것. 세포 군락 주민과 교환할 때 써요.'});
item(331, '게놈 조각 A', {stack: 1, paint: P.helix('#a86ad8', '#6aff8a'), fact: '균류 수호자가 지키던 유전체 조각. 세 조각을 모으면 최종 차원의 열쇠를 만들 수 있다고 해요.'});
item(332, '게놈 조각 B', {stack: 1, paint: P.helix('#f2e6c8', '#c8a060'), fact: '화석 거인이 지키던 오래된 유전체 조각. 화석 속 DNA는 보통 오래 남지 못해요.'});
item(333, '게놈 조각 C', {stack: 1, paint: P.helix('#3ab0a0', '#ff7a3a'), fact: '열수구 해룡이 지키던 유전체 조각. 생명의 시작이 열수구였다는 가설이 있어요.'});
item(334, '탐사 나침반', {stack: 1, paint: P.compass, fact: '들고 쓰면 아직 정복하지 않은 가장 가까운 큰 구조물(균류 탑·화석 갱도·열수구 신전)을 가리켜요.'});
item(335, '연구 일지', {stack: 1, paint: P.book, fact: '버려진 연구소에서 찾은 기록. 들고 쓰면 읽을 수 있어요.'});
item(336, '핵산 조각', {paint: P.helix('#7af2c8', '#c87aff'), fact: 'DNA와 RNA를 이루는 핵산. 혈류 차원의 결정에서만 얻을 수 있는 최종 단계 재료예요.'});
item(337, '헤모 결정', {paint: P.gem('#ff3a4a'), fact: '헤모글로빈의 철(헴)이 모인 붉은 결정. 혈액이 붉은 것은 바로 이 철 때문이에요.'});
item(338, '역전사 결정', {stack: 1, paint: P.gem('#c87aff'), fact: 'RNA를 거꾸로 DNA로 옮겨 쓰는 역전사 효소가 굳은 결정. 혈류 요새의 골렘이 지켜요. 최종 열쇠의 재료예요.'});
item(339, '혈관 씨앗', {stack: 16, paint: P.seed, fact: '헤모 철괴로 만든 씨앗. 용해액 옆에 깐 칼슘 블록 3×3 받침 가운데에 심으면 30초 뒤 혈관 관문이 열려요.'});
item(340, '완전 게놈 열쇠', {stack: 1, paint: P.helix('#ffe46a', '#7af2c8'), fact: '게놈 조각 세 개와 역전사 결정을 이어 붙인 완전한 유전체. 들고 쓰면 고대 핵막 제단 쪽으로 빛이 날아가요.'});
item(341, '회복 약물', {stack: 16, paint: P.vial('#ff5a7a'), drug: {heal: 8}, fact: '세포 재생을 돕는 성장 인자가 든 약물. 쓰면 체력이 바로 8 회복돼요.'});
item(342, '내열 약물', {stack: 16, paint: P.vial('#ff9a3a'), drug: {fx: 'heat', t: 240}, fact: '열 충격 단백질(HSP)을 늘려 열에 버티게 해 줘요. 4분 동안 혈장과 분출구 피해를 막아요.'});
item(343, '신속 약물', {stack: 16, paint: P.vial('#5ae0ff'), drug: {fx: 'speed', t: 240}, fact: '근육 세포에 ATP를 빨리 공급해 4분 동안 더 빨리 움직여요.'});
item(344, '근력 약물', {stack: 16, paint: P.vial('#b06aff'), drug: {fx: 'str', t: 240}, fact: '근섬유 단백질을 늘려 4분 동안 공격이 세져요(+3).'});
item(345, '핵산 합금', {paint: P.ingot('#7af2c8'), fact: '핵산 조각과 효소 결정을 엮은 최고급 재료. 유전자 편집대에서 효소 결정 도구·방어구를 강화해요.'});
item(346, '형광 결정', {paint: P.gem('#6aff8a'), fact: '형광 단백질(GFP)을 굳힌 결정. 핵공 기둥에 넣으면 빛나요. 기둥 네 개가 필요해요.'});
item(347, '캡시드 껍질', {stack: 1, paint: P.plate('#c8a0ff'), fact: '캡시드 여왕을 물리친 증거. 바이러스의 단백질 껍질(캡시드)은 정이십면체 모양이 많아요.'});
item(278, '변성 단백질', {paint: P.meat('#8a9a5a', '#5a6a3a'), food: {e: 4, s: .8, sick: .6}, fact: '감염된 세포의 단백질. 먹으면 배탈이 날 수 있어요.'});

// ── 도구
export const TOOL_TYPES = ['pick', 'axe', 'shovel', 'sword'];
const TOOL_NAMES = {pick: '채굴 집게', axe: '절단기', shovel: '흙손', sword: '메스'};
const TIER_NAMES = ['', '섬유', '뼈', '헤모 철', '효소 결정', '핵산 합금'];
const TIER_COL = ['', '#d8c88a', '#f2eee2', '#d0504a', '#5ef2ff', '#7af2c8'];
export const TIER_MAT = [0, 13, 258, 259, 263];
const SPEED = [1, 2, 4, 6, 8, 10], DUR = [0, 60, 130, 250, 1500, 2600], DMG = {pick: 1, axe: 2, shovel: .5, sword: 3};
const TOOL_FACT = {pick: '단단한 돌과 광석을 집어 깨는 집게', axe: '세포벽 줄기와 판을 빨리 자르는 절단기', shovel: '흙과 모래를 퍼내는 흙손', sword: '날카로운 수술용 칼. 생물과 싸울 때 써요.'};
export const toolId = (type, tier) => 280 + tier * 4 + TOOL_TYPES.indexOf(type);
for (let tier = 1; tier <= 5; tier++) for (const type of TOOL_TYPES) item(toolId(type, tier), `${TIER_NAMES[tier]} ${TOOL_NAMES[type]}`, {stack: 1, tool: {type, tier, speed: SPEED[tier], dur: DUR[tier], dmg: DMG[type] + tier}, fact: TOOL_FACT[type]});

// ── 공통 함수
export const isBlockItem = id => !!BLOCKS[id];
export const itemName = id => BLOCKS[id] ? BLOCKS[id].name : IT[id] ? IT[id].name : '?';
export const itemFact = id => BLOCKS[id] ? BLOCKS[id].fact : IT[id] ? IT[id].fact : '';
export const maxStack = id => IT[id] ? IT[id].stack : 64;
// ── 방어구 (모자·조끼·바지·장화 × 섬유·키틴·헤모 철·효소 결정)
export const ARMOR_PARTS = ['head', 'chest', 'legs', 'feet'];
const PART_NAMES = {head: '모자', chest: '조끼', legs: '바지', feet: '장화'};
const A_TIER = ['', '섬유', '키틴', '헤모 철', '효소 결정', '핵산 합금'], A_MAT = [0, 13, 272, 259, 263], A_COL = ['', '#d8c88a', '#c89a5a', '#d0504a', '#5ef2ff', '#7af2c8'];
const A_PTS = [null, [1, 3, 2, 1], [2, 4, 3, 1], [2, 6, 5, 2], [3, 8, 6, 3], [4, 9, 7, 4]], A_DUR = [0, 5, 9, 15, 33, 40];
export const armorId = (part, tier) => 300 + tier * 4 + ARMOR_PARTS.indexOf(part);
for (let tier = 1; tier <= 5; tier++) ARMOR_PARTS.forEach((part, k) => item(armorId(part, tier), `${A_TIER[tier]} ${PART_NAMES[part]}`, {stack: 1, armor: {part, slot: k, pts: A_PTS[tier][k], dur: A_DUR[tier] * [11, 16, 15, 13][k]}, paint: P.armor(part, A_COL[tier]), fact: '입으면 생물에게 받는 피해가 줄어요'}));
export const armorOf = id => IT[id] && IT[id].armor || null;
export const bowOf = id => IT[id] && IT[id].bow || null;
export const toolOf = id => IT[id] && IT[id].tool || null;
export const foodOf = id => IT[id] && IT[id].food || null;
export const drugOf = id => IT[id] && IT[id].drug || null;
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
shaped(24, 1, ['PP', 'SS'], {P: 13, S: 256});
shaped(77, 1, ['NGN', 'ETE', 'BBB'], {N: 336, G: 23, E: 263, T: 24, B: 73});   // 유전자 편집대                       // 조립대: 판 둘 위에 막대 둘
shaped(25, 1, ['RRR', 'RCR', 'RRR'], {R: 3, C: 257});               // 배양기: 기질암 고리 + 가운데 탄소(열원)
shaped(26, 1, ['PPP', 'PSP', 'PPP'], {P: 13, S: 256});              // 시료 보관함: 판 고리 + 가운데 막대(손잡이)
shaped(34, 1, ['GGG', 'FFF', 'PPP'], {G: 23, F: 264, P: 13});       // 휴면 캡슐: 유리 덮개 · 솜 · 판
shaped(88, 4, ['C', 'S'], {C: 257, S: 256});                         // 횃불 4: 탄소 + 막대
shapeless(22, 2, [257, 261, 13]);                                   // 생물 발광등 2: 탄소 + 인 + 판
shapeless(22, 4, [262, 23]);                                        // 생물 발광등 4: 형광 단백질 + 유리
shapeless(268, 1, [265, 265, 267]);                                 // 영양 바
shaped(275, 1, ['GG', 'FS', ' S'], {G: 23, F: 264, S: 256});         // 주사총: 유리 통 + 솜 피스톤 + 막대 손잡이
shapeless(274, 4, [258, 256, 271]);                                 // 바늘 가시 4: 칼슘 + 막대 + 깃털
for (let tier = 1; tier <= 4; tier++) {
  const M = A_MAT[tier], F = 264;
  shaped(armorId('head', tier), 1, ['MFM', 'M M'], {M, F});           // 모자: 솜 안감
  shaped(armorId('chest', tier), 1, ['M M', 'MFM', 'MMM'], {M, F});   // 조끼
  shaped(armorId('legs', tier), 1, ['MFM', 'M M', 'M M'], {M, F});    // 바지
  shaped(armorId('feet', tier), 1, ['F F', 'M M'], {M, F});           // 장화
}
for (let tier = 1; tier <= 4; tier++) {
  const M = TIER_MAT[tier];
  shaped(toolId('pick', tier), 1, ['M M', ' S ', ' S '], {M, S: 256});   // 채굴 집게: V자 집게 + 막대 둘
  shaped(toolId('axe', tier), 1, [' MM', ' SM', 'S  '], {M, S: 256});    // 절단기: 비스듬한 손잡이 + 날
  shaped(toolId('shovel', tier), 1, ['M', 'M', 'S'], {M, S: 256});        // 흙손: 넓은 날 둘 + 막대
  shaped(toolId('sword', tier), 1, ['  M', ' M ', 'S  '], {M, S: 256});   // 메스: 대각선 날 + 막대
}

// 4단계: 신경 회로·문·나침반 (모양은 모두 새로 설계)
shapeless(37, 6, [261, 264]);                                        // 신경 섬유선 6: 인 가루 + 섬모 솜(감싸는 말이집)
shaped(39, 1, ['S', 'R'], {S: 256, R: 3});                           // 감각 스위치: 막대 + 기질암
shaped(41, 1, ['LL'], {L: 7});                                       // 압력 감지판: 석회암 둘
shaped(43, 1, ['WCW', 'RRR'], {W: 37, C: 258, R: 3});                // 시냅스 블록
shaped(45, 1, ['PPP', 'RIR', 'RWR'], {P: 13, I: 259, R: 3, W: 37});  // 근육 블록
shaped(48, 1, ['W', 'L', 'W'], {W: 37, L: 22});                      // 신경 램프
shaped(50, 1, ['GG', 'PP', 'PP'], {G: 23, P: 13});                   // 세포막 문
shaped(52, 1, ['RRR', 'RJR', 'RWR'], {R: 3, J: 275, W: 37});         // 가시 발사기
shaped(334, 1, [' C ', 'CWC', ' C '], {C: 260, W: 37});
shaped(66, 1, ['CCC', 'CCC', 'CCC'], {C: 258});                       // 칼슘 블록: 칼슘 결정 9
shapeless(258, 9, [66]);                                            // 칼슘 블록 → 칼슘 결정 9
shaped(339, 1, ['HHH', 'HHH', 'HHH'], {H: 259});                      // 혈관 씨앗: 헤모 철괴 9              // 탐사 나침반: 구리 + 신경 섬유선
shaped(53, 4, ['FF', 'FF'], {F: 264});                               // 세포 군락 벽 4
shaped(54, 4, ['PP'], {P: 7});                                       // 세포질 바닥 4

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
export const SMELT = {17: [259, 1, .7], 19: [260, 1, .7], 6: [23, 1, .1], 12: [257, 1, .15], 266: [267, 1, .35], 3: [7, 1, .1], 269: [270, 1, .35]};
export const SMELT_TIME = 8;

// 창작 모드 목록에 보일 아이템
export const CREATIVE_ITEMS = [330, 331, 332, 333, 334, 335, 336, 337, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, ...[1, 2, 3, 4, 5].flatMap(t => TOOL_TYPES.map(ty => toolId(ty, t))), ...[1, 2, 3, 4, 5].flatMap(t => ARMOR_PARTS.map(pa => armorId(pa, t)))];
