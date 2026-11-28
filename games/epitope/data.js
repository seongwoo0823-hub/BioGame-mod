// 에피토프 — 태초의 세포: 장비·능력치·적·보스·NPC·지역 자료
export const STATS = [
  ['vig', '활력', '최대 체력'], ['att', '집중', '최대 집중력·마법 칸'], ['end', '지구력', '최대 스태미나'], ['vit', '체력', '장비 무게·강인도'],
  ['str', '근력', '근력 무기'], ['dex', '기량', '기량 무기'], ['imm', '면역력', '면역 마법 위력'],
];
export const CLASSES = [
  { id: 'neut', name: '호중구 기사', lv: 10, st: { vig: 12, att: 10, end: 11, vit: 11, str: 13, dex: 13, imm: 9 }, rh: 'neutsword', lh: 'antishield', armor: 'neut', desc: '균형 잡힌 기사. 직검과 항체 방패.' },
  { id: 'macro', name: '대식세포 전사', lv: 9, st: { vig: 14, att: 6, end: 12, vit: 12, str: 16, dex: 9, imm: 7 }, rh: 'phagaxe', lh: 'wallround', armor: 'macro', desc: '힘이 센 전사. 도끼와 작은 방패.' },
  { id: 'nk', name: 'NK 암살자', lv: 8, st: { vig: 10, att: 10, end: 14, vit: 9, str: 9, dex: 16, imm: 8 }, rh: 'scalpel', lh: 'chitinbuck', armor: 'nk', desc: '빠른 암살자. 단검과 패링 방패.' },
  { id: 'eos', name: '호산구 창병', lv: 9, st: { vig: 13, att: 7, end: 13, vit: 13, str: 13, dex: 11, imm: 7 }, rh: 'eospear', lh: 'cartgreat', armor: 'eos', desc: '방패 뒤에서 찌르는 창병.' },
  { id: 'dend', name: '수지상 학자', lv: 7, st: { vig: 9, att: 15, end: 9, vit: 8, str: 8, dex: 10, imm: 17 }, rh: 'dendstaff', lh: 'wallround', armor: 'dend', spells: ['abarrow'], desc: '면역 마법을 쓰는 학자.' },
  { id: 'stem', name: '맨몸의 줄기세포', lv: 1, st: { vig: 10, att: 10, end: 10, vit: 10, str: 10, dex: 10, imm: 10 }, rh: 'calclub', lh: null, armor: 'stem', desc: '아무것도 없다. 진짜 도전자를 위해.' },
];
// 보정 등급 → 배율
export const GRADE = { S: 1.25, A: 0.95, B: 0.75, C: 0.55, D: 0.35, E: 0.18, '-': 0 };
// 무기: cls = 동작 세트, dmg = 기본 공격력, sc = [근력, 기량, 면역력] 등급, req = 요구치, w = 무게, fx = 속성
export const WEAPONS = {
  scalpel: { name: '메스 단검', cls: 'dagger', dmg: 62, sc: 'E/B/-', req: [5, 9, 0], w: 1.5, price: 400, desc: '수술용 메스를 닮은 가벼운 단검. 치명타 피해가 크다.' },
  toxsting: { name: '독침 단검', cls: 'dagger', dmg: 58, sc: 'E/C/-', req: [5, 11, 0], w: 1.5, fx: 'poison', price: 1600, desc: '포자 독이 배어 있는 침. 찌를수록 독이 쌓인다.' },
  neutsword: { name: '호중구 직검', cls: 'sword', dmg: 92, sc: 'C/C/-', req: [10, 10, 0], w: 3, price: 600, desc: '호중구 기사들이 쓰던 곧은 검. 다루기 쉽다.' },
  lysosword: { name: '라이소자임 검', cls: 'sword', dmg: 104, sc: 'D/C/C', req: [10, 12, 10], w: 3, fx: 'magic', price: 3500, desc: '세균의 벽을 녹이는 효소가 빛나는 검.' },
  cilirapier: { name: '섬모 세검', cls: 'spear', dmg: 86, sc: 'E/A/-', req: [7, 14, 0], w: 2, price: 2800, desc: '섬모처럼 가늘고 날랜 찌르기 검.' },
  collagen: { name: '콜라겐 대검', cls: 'greatsword', dmg: 140, sc: 'C/D/-', req: [16, 10, 0], w: 9, price: 4000, desc: '꼬인 콜라겐 섬유를 벼려 만든 대검.' },
  myosin: { name: '미오신 대검', cls: 'greatsword', dmg: 152, sc: 'B/E/-', req: [18, 9, 0], w: 10, price: 9000, desc: '근육 단백질의 힘이 깃든 대검. 휘두를수록 강하다.' },
  cartilage: { name: '연골 특대검', cls: 'ultra', dmg: 200, sc: 'B/-/-', req: [24, 0, 0], w: 18, price: 12000, desc: '거인의 연골을 통째로 깎은 거대한 검.' },
  flagellum: { name: '편모 곡도', cls: 'curved', dmg: 84, sc: 'E/B/-', req: [8, 12, 0], w: 3, fx: 'bleed', price: 2200, desc: '휘어진 편모 칼날. 베면 출혈이 쌓인다.' },
  eospear: { name: '호산구 창', cls: 'spear', dmg: 96, sc: 'C/C/-', req: [11, 10, 0], w: 4.5, price: 900, desc: '호산구 창병의 긴 창. 방패 뒤에서 찌른다.' },
  tubespear: { name: '관벌레 창', cls: 'spear', dmg: 118, sc: 'C/D/-', req: [14, 10, 0], w: 6, fx: 'fire', price: 7000, desc: '열수구 관벌레 파수꾼의 붉은 창. 뜨겁다.' },
  phagaxe: { name: '대식 도끼', cls: 'axe', dmg: 108, sc: 'B/E/-', req: [14, 8, 0], w: 5, price: 800, desc: '무엇이든 삼키는 대식세포의 도끼.' },
  saltaxe: { name: '소금 결정 도끼', cls: 'axe', dmg: 124, sc: 'B/D/-', req: [16, 8, 0], w: 6.5, price: 6500, desc: '염호균 전사의 결정 도끼. 묵직하게 쪼갠다.' },
  calclub: { name: '칼슘 몽둥이', cls: 'hammer', dmg: 80, sc: 'C/-/-', req: [9, 0, 0], w: 4, price: 150, desc: '뼈에서 떨어진 칼슘 덩어리. 그냥 몽둥이다.' },
  marrowham: { name: '골수 망치', cls: 'hammer', dmg: 130, sc: 'B/-/-', req: [18, 0, 0], w: 9, price: 5000, desc: '골수 성당의 의식용 망치.' },
  hyphascythe: { name: '균사 낫', cls: 'scythe', dmg: 112, sc: 'D/C/-', req: [12, 12, 0], w: 6, fx: 'poison', price: 4500, desc: '균사가 엉겨 붙은 낫. 넓게 벤다.' },
  chitinfist: { name: '키틴 손톱', cls: 'fist', dmg: 64, sc: 'D/B/-', req: [8, 10, 0], w: 1.5, fx: 'bleed', price: 1800, desc: '곤충 껍질 키틴으로 만든 손톱. 빠르게 할퀸다.' },
  dendstaff: { name: '수지상 지팡이', cls: 'staff', dmg: 40, sc: 'D/-/B', req: [6, 0, 10], w: 2, price: 700, cat: 1.0, desc: '면역 마법의 촉매. 나뭇가지 같은 돌기가 있다.' },
  memstaff: { name: '기억의 지팡이', cls: 'staff', dmg: 46, sc: 'D/-/A', req: [6, 0, 18], w: 2.5, price: 9000, cat: 1.35, desc: '기억 세포의 결정이 박힌 지팡이. 마법이 세다.' },
  // 보스 무기 (왕의 소울은 바치고, 보스가 떨군 "기억"으로 만든다)
  mycoscythe: { name: '마이코라의 균사 채찍낫', cls: 'scythe', dmg: 150, sc: 'C/B/C', req: [14, 16, 12], w: 7, fx: 'poison', boss: 'myco', desc: '균사의 여왕의 기억. 휘두르면 포자가 흩날린다.' },
  rnahalberd: { name: '바이로스의 RNA 미늘창', cls: 'spear', dmg: 168, sc: 'C/C/C', req: [18, 14, 14], w: 9, fx: 'magic', boss: 'viro', desc: '캡시드의 왕이 들던 나선의 창.' },
  ventham: { name: '아르케온의 열수 대망치', cls: 'ultra', dmg: 230, sc: 'A/-/-', req: [28, 0, 0], w: 20, fx: 'fire', boss: 'arch', desc: '끓는 바다를 내려치던 거신의 망치.' },
  telosword: { name: '텔로머의 증식 대검', cls: 'greatsword', dmg: 180, sc: 'B/C/-', req: [20, 14, 0], w: 11, fx: 'bleed', boss: 'telo', desc: '베어도 다시 자라나는 살덩이 대검.' },
};
// 방패: guard = 물리 막기율(%), stab = 막기 강도, parry = 패링 시간(초)
export const SHIELDS = {
  wallround: { name: '세포벽 원형 방패', size: 's', guard: 70, stab: 30, parry: 0.22, w: 2, price: 300, desc: '작고 가볍다. 패링하기 좋다.' },
  chitinbuck: { name: '키틴 버클러', size: 's', guard: 60, stab: 25, parry: 0.28, w: 1.5, price: 1200, desc: '패링 시간이 가장 긴 작은 방패.' },
  antishield: { name: '항체 방패', size: 'm', guard: 100, stab: 45, parry: 0.16, w: 4, price: 800, desc: 'Y자 항체 문양의 방패. 물리 공격을 완전히 막는다.' },
  plateshield: { name: '혈소판 방패', size: 'm', guard: 100, stab: 50, parry: 0.15, w: 4.5, price: 2400, desc: '혈소판이 엉겨 굳은 방패.' },
  kite: { name: '콜라겐 연 방패', size: 'm', guard: 100, stab: 55, parry: 0.14, w: 5.5, price: 4200, desc: '길쭉한 콜라겐 방패.' },
  mycoshield: { name: '균사 방패', size: 'm', guard: 95, stab: 45, parry: 0.15, w: 4, res: 'poison', price: 3800, desc: '독을 막아 주는 균사 방패.' },
  capshield: { name: '캡시드 방패', size: 'm', guard: 95, stab: 50, parry: 0.15, w: 5, res: 'magic', price: 6000, desc: '정이십면체 결정 방패. 마법을 막는다.' },
  cartgreat: { name: '연골 대방패', size: 'l', guard: 100, stab: 70, parry: 0, w: 12, price: 3000, desc: '아주 단단하지만 무겁다. 패링 불가.' },
  saltgreat: { name: '소금 결정 대방패', size: 'l', guard: 100, stab: 75, parry: 0, w: 14, res: 'fire', price: 9000, desc: '열을 막는 결정 대방패.' },
};
// 갑옷 세트(머리·몸·팔·다리): def = 부위별 방어 합 비율, look = 모습
export const ARMOR = {
  stem: { name: '누더기 막', def: 4, poise: 0, w: 2, price: 0, look: { a: '#d8c8b0', b: '#a89880', c: '#8a7a68', helm: 'none', cape: null } },
  neut: { name: '호중구 기사', def: 18, poise: 10, w: 14, price: 2000, look: { a: '#f2eef8', b: '#c8b8f0', c: '#4a4a6a', helm: 'knight', cape: '#8ac8ff', crest: '#ff6a8a', nuc: '#8a5ad8' } },
  macro: { name: '대식세포 전사', def: 22, poise: 16, w: 18, price: 2400, look: { a: '#d8a070', b: '#8a5a3a', c: '#5a3a2a', helm: 'horned', cape: '#a84a3a' } },
  nk: { name: 'NK 암살자', def: 12, poise: 4, w: 8, price: 1800, look: { a: '#3a3a4a', b: '#6a2a4a', c: '#1a1a24', helm: 'hood', cape: '#4a1a3a' } },
  eos: { name: '호산구 창병', def: 20, poise: 12, w: 16, price: 2200, look: { a: '#ff9a8a', b: '#e05a5a', c: '#5a3a3a', helm: 'sallet', cape: '#ffd27a' } },
  dend: { name: '수지상 학자', def: 10, poise: 2, w: 6, price: 1600, look: { a: '#5a8a6a', b: '#c8e8a0', c: '#2a4a3a', helm: 'hat', cape: '#3a6a4a' } },
  myco: { name: '균사 망토', def: 16, poise: 6, w: 9, res: 'poison', price: 5000, look: { a: '#8a6a9a', b: '#c8ff7a', c: '#4a3a5a', helm: 'mush', cape: '#6a4a7a' } },
  phage: { name: '파지 기사', def: 28, poise: 22, w: 24, res: 'magic', price: 8000, look: { a: '#c8d0e8', b: '#7a8ad8', c: '#3a4a6a', helm: 'capsid', cape: null } },
  salt: { name: '소금 결정 갑옷', def: 32, poise: 26, w: 28, res: 'fire', price: 11000, look: { a: '#f0f4ff', b: '#a8d8f0', c: '#5a7a9a', helm: 'crystal', cape: '#7ab8d8' } },
  clone: { name: '증식 근위병', def: 26, poise: 18, w: 20, res: 'bleed', price: 9500, look: { a: '#e8a0a8', b: '#f6e8d8', c: '#7a3a4a', helm: 'royal', cape: '#a83a5a' } },
  luca: { name: '태초의 갑옷', def: 36, poise: 28, w: 22, res: 'all', price: 0, look: { a: '#fff0c0', b: '#ffb04a', c: '#5a3a2a', helm: 'crown', cape: '#ff7a3a' } },
};
export const ARMOR_SLOTS = [['head', '머리'], ['body', '몸'], ['arms', '팔'], ['legs', '다리']];
export const SLOT_SHARE = { head: 0.18, body: 0.42, arms: 0.18, legs: 0.22 };
export const RINGS = {
  vitality: { name: '활력의 반지', desc: '최대 체력 +12%', hp: 0.12, price: 3000 },
  stamina: { name: '젖산 분해 반지', desc: '스태미나 회복 +25%', stamRegen: 0.25, price: 3500 },
  load: { name: '골격 반지', desc: '장비 무게 한도 +20%', load: 0.2, price: 3000 },
  guard: { name: '세포벽 반지', desc: '받는 물리 피해 −12%', guard: 0.12, price: 4500 },
  greed: { name: '탐식의 반지', desc: '항원 조각 획득 +25%', greed: 0.25, price: 5000 },
  parry: { name: '반사 신경 반지', desc: '패링 시간 +50%', parry: 0.5, price: 4000 },
  poison: { name: '해독 반지', desc: '독·감염 내성 크게 +', poison: 1, price: 2500 },
  fire: { name: '내열 반지', desc: '화상 피해 −40%', fire: 0.4, price: 3500 },
};
export const SPELLS = {
  abarrow: { name: '항체 화살', fp: 8, slot: 1, pow: 1.0, kind: 'bolt', price: 600, desc: '항체를 화살처럼 쏜다.' },
  complement: { name: '보체 폭발', fp: 20, slot: 1, pow: 2.2, kind: 'burst', price: 3000, desc: '주변에서 보체가 터진다.' },
  interferon: { name: '인터페론 치유', fp: 30, slot: 1, pow: 1, kind: 'heal', price: 4000, desc: '체력을 회복하고 감염을 풀어 준다.' },
  phagograsp: { name: '식세포 손아귀', fp: 16, slot: 1, pow: 1.6, kind: 'grab', price: 5000, desc: '앞에 거대한 손을 뻗어 움켜쥔다.' },
  cytostorm: { name: '사이토카인 폭풍', fp: 45, slot: 2, pow: 3.4, kind: 'storm', price: 15000, desc: '넓은 범위를 휩쓰는 염증의 폭풍.' },
};
export const ITEMS = {
  atp: { name: 'ATP 플라스크', desc: '체력을 회복한다. 등불에서 다시 채워진다.', use: 'heal' },
  nadh: { name: 'NADH 플라스크', desc: '집중력을 회복한다.', use: 'fp' },
  mito: { name: '미토콘드리아 조각', desc: '사제에게 건네면 플라스크가 하나 늘어난다.', key: 1 },
  creatine: { name: '크레아틴 가루', desc: '등불에 뿌리면 플라스크 회복량이 늘어난다.', key: 1 },
  mem1: { name: '작은 기억의 결정', desc: '쓰면 항원 조각 200을 얻는다.', use: 'souls', v: 200, price: 0 },
  mem2: { name: '기억의 결정', desc: '쓰면 항원 조각 800을 얻는다.', use: 'souls', v: 800 },
  mem3: { name: '큰 기억의 결정', desc: '쓰면 항원 조각 2500을 얻는다.', use: 'souls', v: 2500 },
  enz1: { name: '효소 결정', desc: '무기를 +1~+5로 강화하는 재료.', price: 300 },
  enz2: { name: '큰 효소 결정', desc: '무기를 +6~+9로 강화하는 재료.', price: 1500 },
  enz3: { name: '근원 효소', desc: '무기를 +10으로 강화하는 재료.' },
  home: { name: '귀소 항체', desc: '마지막으로 쉰 등불로 돌아간다.', use: 'home', price: 150 },
  moss: { name: '항생 이끼', desc: '독을 치료한다.', use: 'cure', cure: 'poison', price: 100 },
  clot: { name: '응고 인자', desc: '출혈 수치를 없앤다.', use: 'cure', cure: 'bleed', price: 120 },
  coolant: { name: '차가운 체액', desc: '화상을 식히고 잠깐 화상 피해를 줄인다.', use: 'cure', cure: 'fire', price: 150 },
  ifn: { name: '인터페론 알약', desc: '감염(최대 체력 감소)을 푼다.', use: 'cure', cure: 'virus', price: 300 },
  needle: { name: '투척 침', desc: '던지는 작은 침. 적을 끌어낼 때 좋다.', use: 'throw', dmg: 40, price: 30 },
  peroxide: { name: '과산화수소 병', desc: '던지면 거품을 내며 터진다(화염).', use: 'throw', dmg: 110, fx: 'fire', price: 120 },
  kingsoul: { name: '왕의 소울', desc: '불씨를 이어야 할 군주의 소울. 성소의 제단에 바친다.', key: 1 },
};
export const STATUS = { poison: { name: '독', col: '#9ad84a' }, bleed: { name: '출혈', col: '#e83a4a' }, fire: { name: '화상', col: '#ff8a3a' }, virus: { name: '감염', col: '#c84aff' } };

// 레벨업 비용
export const levelCost = (lv) => Math.round(80 + 22 * lv + 1.9 * lv * lv);
export const maxHP = (v) => Math.round(380 + Math.min(v, 25) * 24 + Math.max(0, Math.min(v, 40) - 25) * 14 + Math.max(0, v - 40) * 3);
export const maxFP = (a) => Math.round(40 + Math.min(a, 35) * 5 + Math.max(0, a - 35) * 1.5);
export const maxST = (e) => Math.round(80 + Math.min(e, 40) * 2.6 + Math.max(0, e - 40) * 0.5);
export const maxLoad = (v) => 35 + v * 1.4;
export const statBonus = (s) => Math.min(s, 20) / 20 * 0.55 + Math.max(0, Math.min(s, 40) - 20) / 20 * 0.35 + Math.max(0, s - 40) / 40 * 0.1;
export const upCost = (lv) => ({ mat: lv < 5 ? 'enz1' : lv < 9 ? 'enz2' : 'enz3', n: lv < 5 ? lv + 1 : lv < 9 ? lv - 4 : 1, souls: 200 + lv * 250 });

// 지역
export const AREAS = {
  wall: { name: '혈관 성벽 외곽', sub: '시작의 땅', sky: ['#e8a090', '#f8d8c0'], fog: '#f0c8b0', fogN: 30, fogF: 120, light: '#fff0dc', hemi: ['#ffe8d8', '#7a4a4a'], ground: '#b07060', bgm: [220, 330] },
  shrine: { name: '기억의 성소', sub: '불씨 없는 자들의 거처', sky: ['#3a3050', '#7a6a90'], fog: '#4a4060', fogN: 25, fogF: 90, light: '#ffe0b0', hemi: ['#c8b8ff', '#3a2a3a'], ground: '#8a8090', bgm: [196, 294] },
  forest: { name: '균사의 숲', sub: '여왕이 숨은 숲', sky: ['#4a5a3a', '#a8c890'], fog: '#8aa878', fogN: 15, fogF: 80, light: '#e8ffc8', hemi: ['#d8ffb8', '#3a2a3a'], ground: '#5a7a4a', bgm: [174, 261] },
  cathedral: { name: '캡시드 대성당', sub: '복제의 신전', sky: ['#2a2048', '#6a5aa0'], fog: '#4a3a70', fogN: 20, fogF: 95, light: '#e0d0ff', hemi: ['#d8c8ff', '#2a1a3a'], ground: '#7a7090', bgm: [233, 349] },
  abyss: { name: '고세균의 심연', sub: '끓는 바다의 밑바닥', sky: ['#1a1018', '#5a2a1a'], fog: '#3a1a14', fogN: 18, fogF: 85, light: '#ffb070', hemi: ['#ffb898', '#1a0a0a'], ground: '#4a3a3a', bgm: [146, 220] },
  palace: { name: '무한 증식의 왕궁', sub: '죽지 않는 왕의 집', sky: ['#4a1a2a', '#c87a8a'], fog: '#8a4a5a', fogN: 20, fogF: 90, light: '#ffd8d8', hemi: ['#ffd8e0', '#3a1a2a'], ground: '#c89aa0', bgm: [207, 311] },
  origin: { name: '태초의 장소', sub: '모든 생명이 처음 나뉜 곳', sky: ['#5a1a10', '#ff9a4a'], fog: '#c8603a', fogN: 30, fogF: 140, light: '#fff0c0', hemi: ['#ffd8a8', '#3a1a10'], ground: '#4a6a7a', bgm: [130, 196] },
};

// 적: look = 모습, mv = 공격 패턴 목록(game.js의 ATK), hp·dmg·poise·souls
export const ENEMIES = {
  rbchusk: { name: '감염된 적혈구 망자', area: 'wall', hp: 110, dmg: 55, poise: 10, souls: 22, spd: 2.4, mv: ['swing', 'swing2'], wpn: 'shortsword', fact: '적혈구는 핵이 없어 스스로 고치지 못한다. 감염되면 흐느적거리는 망자가 된다.' },
  ecoli: { name: '대장균 창병', area: 'wall', hp: 150, dmg: 70, poise: 18, souls: 35, spd: 2.8, mv: ['thrust', 'thrust2'], wpn: 'spear', shield: true, fact: '대장균은 장 속에 흔한 세균. 편모로 헤엄친다. 일부는 독소를 만든다.' },
  staph: { name: '포도상구균 거한', area: 'wall', hp: 380, dmg: 120, poise: 45, souls: 90, spd: 2.0, scale: 1.45, mv: ['slam', 'sweep'], wpn: 'club', fact: '포도송이처럼 뭉쳐 자라는 세균. 피부 상처로 들어와 곪게 한다.' },
  sporehusk: { name: '포자 망자', area: 'forest', hp: 210, dmg: 85, poise: 14, souls: 60, spd: 2.6, mv: ['swing', 'lunge'], wpn: 'shortsword', fx: 'poison', fact: '곰팡이 포자에 몸을 빼앗긴 망자. 포자는 바람을 타고 멀리 퍼진다.' },
  mushmage: { name: '버섯 주술사', area: 'forest', hp: 180, dmg: 90, poise: 8, souls: 80, spd: 2.2, mv: ['sporebolt', 'staffhit'], wpn: 'staff', ranged: true, fx: 'poison', fact: '버섯은 곰팡이의 "열매"(자실체). 갓 아래 주름에서 포자를 뿌린다.' },
  slimegiant: { name: '점균 거인', area: 'forest', hp: 620, dmg: 140, poise: 60, souls: 220, spd: 1.8, scale: 1.7, mv: ['slam', 'grab'], wpn: 'none', fact: '점균은 세포 하나가 거대하게 자라 미로의 최단 경로를 찾기도 한다.' },
  moldhunter: { name: '곰팡이 사냥꾼', area: 'forest', hp: 240, dmg: 95, poise: 20, souls: 95, spd: 3.2, mv: ['curved', 'curved2', 'throwspore'], wpn: 'curved', fact: '푸른곰팡이에서 항생제 페니실린을 처음 발견했다(1928, 플레밍).' },
  phageknight: { name: '파지 기사', area: 'cathedral', hp: 420, dmg: 130, poise: 40, souls: 180, spd: 2.5, scale: 1.2, mv: ['thrust', 'leapstab', 'sweep'], wpn: 'spear', shield: true, fact: '박테리오파지는 세균만 감염시키는 바이러스. 다리로 세균에 내려앉아 DNA를 주입한다.' },
  coronamonk: { name: '코로나 수도승', area: 'cathedral', hp: 300, dmg: 110, poise: 15, souls: 160, spd: 2.4, mv: ['sporebolt', 'palm'], wpn: 'staff', ranged: true, fx: 'virus', fact: '코로나바이러스의 이름은 왕관(코로나) 모양의 스파이크 단백질에서 왔다.' },
  prion: { name: '프리온 망령', area: 'cathedral', hp: 260, dmg: 120, poise: 10, souls: 150, spd: 3.6, mv: ['claw', 'claw2'], wpn: 'none', float: true, fact: '프리온은 잘못 접힌 단백질. 주변 단백질도 잘못 접히게 만든다.' },
  retropriest: { name: '레트로 사제', area: 'cathedral', hp: 340, dmg: 115, poise: 22, souls: 170, spd: 2.3, mv: ['overhead', 'swing'], wpn: 'hammer', fact: '레트로바이러스는 RNA를 DNA로 거꾸로 베껴(역전사) 숙주 유전체에 끼어든다.' },
  thermominer: { name: '호열균 광부', area: 'abyss', hp: 460, dmg: 150, poise: 35, souls: 260, spd: 2.4, mv: ['overhead', 'swing2'], wpn: 'pick', fx: 'fire', fact: '호열균은 100℃가 넘는 열수구에서도 산다. 그 효소로 PCR(유전자 복제 기술)을 한다.' },
  tubeworm: { name: '관벌레 파수꾼', area: 'abyss', hp: 520, dmg: 155, poise: 40, souls: 290, spd: 2.2, scale: 1.35, mv: ['thrust', 'sweep', 'thrust2'], wpn: 'spear', fact: '열수구 관벌레는 입도 위도 없다. 몸속 세균이 황화수소로 양분을 만들어 준다.' },
  methane: { name: '메탄 분출자', area: 'abyss', hp: 380, dmg: 140, poise: 20, souls: 250, spd: 2.6, mv: ['gasbomb', 'swing'], wpn: 'shortsword', ranged: true, fx: 'fire', fact: '메탄 생성 고세균은 소의 위나 늪에서 메탄가스를 만든다.' },
  halo: { name: '염호균 전사', area: 'abyss', hp: 600, dmg: 165, poise: 55, souls: 320, spd: 2.3, mv: ['overhead', 'sweep'], wpn: 'axe', shield: true, fact: '염호균은 바닷물보다 10배 짠 소금 호수에서 붉게 무리 지어 산다.' },
  cloneguard: { name: '증식 근위병', area: 'palace', hp: 560, dmg: 165, poise: 40, souls: 340, spd: 2.6, mv: ['swing', 'swing2', 'thrust'], wpn: 'sword', shield: true, fact: '암세포는 멈추라는 신호를 무시하고 똑같은 세포를 끝없이 만든다.' },
  metassassin: { name: '전이 암살자', area: 'palace', hp: 420, dmg: 150, poise: 12, souls: 330, spd: 4.0, mv: ['claw', 'claw2', 'lunge'], wpn: 'dagger', fx: 'bleed', fact: '전이: 암세포가 혈관·림프관을 타고 다른 기관으로 옮겨 가 자라는 것.' },
  angiovine: { name: '혈관 신생 덩굴술사', area: 'palace', hp: 400, dmg: 145, poise: 15, souls: 320, spd: 2.2, mv: ['vinewhip', 'sporebolt'], wpn: 'staff', ranged: true, fx: 'bleed', fact: '종양은 새 혈관을 끌어와(혈관 신생) 영양을 빼앗는다.' },
  mutknight: { name: '돌연변이 기사', area: 'palace', hp: 900, dmg: 190, poise: 70, souls: 600, spd: 2.1, scale: 1.55, mv: ['overhead', 'sweep', 'slam'], wpn: 'greatsword', fact: '돌연변이: DNA 염기 서열이 바뀌는 것. 대부분 해롭지만 진화의 재료가 된다.' },
  mimic: { name: '위장 상자 — 낭종', area: 'any', hp: 500, dmg: 170, poise: 50, souls: 400, spd: 2.6, mv: ['chomp', 'kick'], wpn: 'none', fact: '낭종(시스트)은 액체가 찬 주머니. 이 녀석은 보물 상자인 척한다.' },
};
// 보스
export const BOSSES = {
  macro: { name: '녹슨 관문지기 마크로', title: '성벽의 문지기', area: 'wall', hp: 1300, dmg: 150, poise: 999, souls: 1200, scale: 1.75, wpn: 'halberd', mv: ['b_sweep', 'b_overhead', 'b_thrust', 'b_combo'], mv2: ['b_tentacle', 'b_grabslam', 'b_sweep', 'b_combo'], drop: { mito: 1 }, fact: '대식세포는 세균을 통째로 삼켜 녹인다. 이 문지기의 몸속엔 삼키다 만 기생충이 산다.' },
  myco: { name: '균사의 여왕 마이코라', title: '숲의 군주', area: 'forest', hp: 3200, dmg: 190, poise: 999, souls: 6000, scale: 2.4, wpn: 'scythe', mv: ['b_sweep', 'b_overhead', 'b_sporerain', 'b_combo'], mv2: ['b_rootspike', 'b_sporerain', 'b_combo', 'b_sweep'], drop: { kingsoul: 1, wpn: 'mycoscythe' }, fact: '균류는 균사로 숲 전체의 나무뿌리를 이어(균근) 양분을 나눈다.' },
  viro: { name: '역병 군주 바이로스', title: '캡시드의 왕', area: 'cathedral', hp: 3800, dmg: 210, poise: 999, souls: 8000, scale: 2.6, wpn: 'halberd', mv: ['b_thrust', 'b_sweep', 'b_orbs', 'b_combo'], mv2: ['b_leapslam', 'b_orbs', 'b_combo', 'b_thrust'], drop: { kingsoul: 1, wpn: 'rnahalberd' }, fact: '바이러스는 스스로 번식하지 못한다. 세포의 장치를 빌려 자신을 복제한다.' },
  arch: { name: '열수의 거신 아르케온', title: '불보다 오래된 자', area: 'abyss', hp: 4400, dmg: 240, poise: 999, souls: 10000, scale: 3.0, wpn: 'hammer', mv: ['b_overhead', 'b_stomp', 'b_sweep', 'b_geyser'], mv2: ['b_leapslam', 'b_geyser', 'b_stomp', 'b_combo'], drop: { kingsoul: 1, wpn: 'ventham' }, fact: '고세균은 세균과 닮았지만 전혀 다른 생물 무리. 생명의 3대 영역 중 하나다.' },
  telo: { name: '불멸의 왕 텔로머', title: '죽지 않는 자', area: 'palace', hp: 4800, dmg: 230, poise: 999, souls: 12000, scale: 2.5, wpn: 'greatsword', mv: ['b_sweep', 'b_overhead', 'b_combo', 'b_thrust'], mv2: ['b_clones', 'b_combo', 'b_leapslam', 'b_sweep'], drop: { kingsoul: 1, wpn: 'telosword' }, fact: '텔로미어는 염색체 끝의 보호 마개. 암세포는 텔로머레이스로 이를 계속 늘려 죽지 않는다.' },
  luca: { name: '태초의 세포 루카', title: '모든 생명의 공통 조상', area: 'origin', hp: 7000, dmg: 260, poise: 999, souls: 30000, scale: 2.2, wpn: 'greatsword', mv: ['b_sweep', 'b_overhead', 'b_thrust', 'b_combo'], mv2: ['b_sporerain', 'b_orbs', 'b_geyser', 'b_clones', 'b_combo', 'b_leapslam'], drop: { armor: 'luca' }, fact: 'LUCA: 지금 사는 모든 생물의 마지막 공통 조상. 약 40억 년 전 열수구 근처에 살았을 것으로 본다.' },
};
// NPC
export const NPCS = {
  priest: { name: '기억의 사제', role: 'level', col: '#e8e0ff', lines: ['불씨 없는 분… 깨어나셨군요.', '저는 기억의 사제. 당신이 모은 항원 조각을 힘으로 바꿔 드리지요.', '네 군주께서 제단을 버리고 떠나셨습니다. 그분들의 소울을… 다시 이곳으로.'] },
  smith: { name: '효소 대장장이', role: 'smith', col: '#ffb070', lines: ['어이, 무기 좀 보여 줘 봐.', '효소 결정만 있으면 더 날카롭게 해 주지.', '군주의 기억을 가져오면… 특별한 걸 벼려 주마.'] },
  merchant: { name: '파지 상인', role: 'shop', col: '#a8c8ff', lines: ['히히, 손님! 뭐든 있다고, 뭐든!', '군주를 쓰러뜨릴 때마다 물건이 늘어난다니까.'] },
  scholar: { name: '항체 학자', role: 'spell', col: '#a8f0c8', lines: ['면역은 기억이지. 한 번 본 적은 잊지 않아.', '지팡이를 들고 오게. 마법을 가르쳐 주겠네.'] },
  tknight: { name: '떠도는 T세포 기사', role: 'quest', col: '#ffd27a', lines: ['나도 불씨를 이으러 왔지만… 길을 잃었어.', '군주들은 모두 의무를 버렸다더군. 겁쟁이들.', '언젠가 태초의 장소에서 다시 만나자.'] },
};
export const SHOP_STOCK = [
  // [id, kind, 필요 보스 수]
  ['home', 'item', 0], ['moss', 'item', 0], ['clot', 'item', 0], ['needle', 'item', 0], ['enz1', 'item', 0],
  ['scalpel', 'weapon', 0], ['eospear', 'weapon', 0], ['phagaxe', 'weapon', 0], ['wallround', 'shield', 0], ['antishield', 'shield', 0],
  ['coolant', 'item', 1], ['peroxide', 'item', 1], ['flagellum', 'weapon', 1], ['cilirapier', 'weapon', 1], ['collagen', 'weapon', 1], ['plateshield', 'shield', 1], ['cartgreat', 'shield', 1], ['vitality', 'ring', 1], ['stamina', 'ring', 1],
  ['ifn', 'item', 2], ['enz2', 'item', 2], ['chitinfist', 'weapon', 2], ['marrowham', 'weapon', 2], ['kite', 'shield', 2], ['load', 'ring', 2], ['parry', 'ring', 2],
  ['myosin', 'weapon', 3], ['cartilage', 'weapon', 3], ['guard', 'ring', 3], ['greed', 'ring', 3], ['memstaff', 'weapon', 3],
];
export const SPELL_STOCK = ['abarrow', 'complement', 'interferon', 'phagograsp', 'cytostorm'];
