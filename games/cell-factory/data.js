// 셀 팩토리 데이터: 재료 · 작업대 · 레시피 · 지역 · 판(맵) · 규칙 숫자
//
// 맵 글자
//   .  바닥                C  작업대(물건 올려 두기)     X  소독 스프레이가 놓인 작업대
//   D  납품구(세포막 통로)  S  세척대   P  깨끗한 접시 거치대   B  더러운 접시 반납대   T  리소좀 폐기통
//   재료 상자   G 포도당  O 산소  W 물  Q 이산화 탄소  N DNA  U 아미노산  H 녹말  E 아밀레이스  V 항원 샘플  L 혈액  + 백신
//   손 작업대   K 효소 절단대  I 현미경  J 혈액형 판정대  e 소포체(접기)  g 골지체(포장)
//   익히는 장치 R 미토콘드리아  F 엽록체  A 반응조  Y B세포 공장  Z 전사기(핵)  M 리보솜
//   맵 장치     → ← ↑ ↓  흐르는 바닥(세포질 흐름)    ▶ ◀ ▲ ▼  컨베이어 작업대(혈류)
//               @  핵공 포털(읽는 순서로 두 개씩 짝)   _  혈류(뗏목이 다니는 물길)
//               |  분열선(판 중간에 막이 생겨 작업대가 됨)   *  바이러스가 들어오는 구멍

export const ITEMS = {
  glucose:  { name: '포도당',       throwable: true },
  pyruvate: { name: '피루브산',     throwable: true },
  oxygen:   { name: '산소',         throwable: true },
  atp:      { name: 'ATP',          throwable: true },
  water:    { name: '물',           throwable: true },
  co2:      { name: '이산화 탄소',  throwable: true },
  dna:      { name: 'DNA',          throwable: true },
  mrna:     { name: 'mRNA',         throwable: true },
  amino:    { name: '아미노산',     throwable: true },
  poly:     { name: '폴리펩타이드', throwable: true },
  folded:   { name: '접힌 단백질',  throwable: true },
  protein:  { name: '단백질 소포',  throwable: true },
  starch:   { name: '녹말',         throwable: true },
  amylase:  { name: '아밀레이스',   throwable: true },
  maltose:  { name: '엿당',         throwable: true },
  sample:   { name: '항원 샘플',    throwable: true },
  antigen:  { name: '판별된 항원',  throwable: true },
  antibody: { name: '항체',         throwable: true },
  blood:    { name: '혈액(미판정)', throwable: true },
  bloodA:   { name: 'A형 혈액',     throwable: true },
  bloodB:   { name: 'B형 혈액',     throwable: true },
  bloodO:   { name: 'O형 혈액',     throwable: true },
  bloodAB:  { name: 'AB형 혈액',    throwable: true },
  vaccine:  { name: '백신',         throwable: true },
  spoiled:  { name: '변성 덩어리',  throwable: true },
  plate:    { name: '페트리 접시' },
  spray:    { name: '소독 스프레이' },
};
export const BLOODS = ['bloodA', 'bloodB', 'bloodO', 'bloodAB'];
// 접시에 담아 납품할 수 있는 것
export const PLATEABLE = ['pyruvate', 'atp', 'glucose', 'maltose', 'protein', 'antibody', 'mrna', 'poly', ...BLOODS];

// 재료 상자
export const BOX = { G: 'glucose', O: 'oxygen', W: 'water', Q: 'co2', N: 'dna', U: 'amino', H: 'starch', E: 'amylase', V: 'sample', L: 'blood', '+': 'vaccine' };
// 손 작업대: 올려 두고 작업 버튼을 누르고 있으면 바뀜 (to 가 'blood?' 이면 혈액형이 정해짐)
export const WORK = {
  K: { name: '효소 절단대',   from: 'glucose', to: 'pyruvate', t: 2.2, icon: 'cut' },
  I: { name: '현미경',        from: 'sample',  to: 'antigen',  t: 2.4, icon: 'scope' },
  J: { name: '혈액형 판정대', from: 'blood',   to: 'blood?',   t: 2.0, icon: 'type' },
  e: { name: '소포체',        from: 'poly',    to: 'folded',   t: 2.4, icon: 'fold' },
  g: { name: '골지체',        from: 'folded',  to: 'protein',  t: 2.0, icon: 'pack' },
};
// 익히는 장치: 재료를 다 넣으면 저절로 익음. burn 이면 오래 두면 변성 → 오염
export const COOK = {
  R: { name: '미토콘드리아', need: { pyruvate: 1, oxygen: 1 }, out: 'atp',      t: 7, burn: true,  icon: 'mito' },
  F: { name: '엽록체',       need: { water: 1, co2: 1 },       out: 'glucose',  t: 6, burn: true,  icon: 'sun', light: true },
  A: { name: '반응조',       need: { starch: 1, amylase: 1 },  out: 'maltose',  t: 6, burn: true,  icon: 'vat' },
  Y: { name: 'B세포 공장',   need: { antigen: 1 },             out: 'antibody', t: 6, burn: true,  icon: 'bcell' },
  Z: { name: '전사기',       need: { dna: 1 },                 out: 'mrna',     t: 5, burn: false, icon: 'nucleus' },
  M: { name: '리보솜',       need: { mrna: 1, amino: 3 },      out: 'poly',     t: 6, burn: false, icon: 'ribo' },
};
export const CONV = { '▶': [1, 0], '◀': [-1, 0], '▲': [0, -1], '▼': [0, 1] };
export const FLOW = { '→': [1, 0], '←': [-1, 0], '↑': [0, -1], '↓': [0, 1] };

// 주문 (레시피). steps 는 주문서에 그림으로 보여 줄 순서, cost 는 별 기준을 정할 때 쓰는 대략의 손품(초)
export const RECIPES = {
  pyruvate: { name: '피루브산', pts: 10, time: 48,  cost: 10, steps: ['glucose', 'cut', 'pyruvate'], sci: '해당 과정: 포도당 1개가 잘려 피루브산 2개가 돼요.' },
  atp:      { name: 'ATP',      pts: 20, time: 75,  cost: 18, steps: ['pyruvate', 'oxygen', 'mito', 'atp'], sci: '세포 호흡: 미토콘드리아가 피루브산과 산소로 ATP를 많이 만들어요.' },
  glucose:  { name: '포도당',   pts: 18, time: 70,  cost: 16, steps: ['water', 'co2', 'sun', 'glucose'], sci: '광합성: 엽록체는 빛 에너지로 물과 이산화 탄소에서 포도당을 만들어요.' },
  maltose:  { name: '엿당',     pts: 16, time: 65,  cost: 15, steps: ['starch', 'amylase', 'vat', 'maltose'], sci: '소화 효소: 아밀레이스는 녹말을 엿당으로 분해해요.' },
  mrna:     { name: 'mRNA',     pts: 12, time: 55,  cost: 11, steps: ['dna', 'nucleus', 'mrna'], sci: '전사: 핵 속에서 DNA의 유전 정보가 mRNA로 옮겨 적혀요.' },
  poly:     { name: '폴리펩타이드', pts: 24, time: 85, cost: 22, steps: ['mrna', 'amino', 'ribo', 'poly'], sci: '번역: 리보솜은 mRNA를 읽어 아미노산을 차례로 연결해요.' },
  protein:  { name: '단백질',   pts: 40, time: 120, cost: 34, steps: ['dna', 'mrna', 'amino', 'poly', 'fold', 'pack', 'protein'], sci: '단백질 합성: 소포체에서 접히고 골지체에서 포장되어 세포 밖으로 나가요.' },
  antibody: { name: '항체',     pts: 22, time: 70,  cost: 17, steps: ['sample', 'scope', 'bcell', 'antibody'], sci: '체액성 면역: B세포는 항원을 알아보고 그에 맞는 항체를 만들어요.' },
  bloodA:   { name: 'A형 혈액', pts: 14, time: 60,  cost: 11, steps: ['blood', 'type', 'bloodA'], sci: '혈액형: 응집원 A와 B가 있는지에 따라 A·B·O·AB형으로 나눠요.' },
  bloodB:   { name: 'B형 혈액', pts: 14, time: 60,  cost: 11, steps: ['blood', 'type', 'bloodB'], sci: '' },
  bloodO:   { name: 'O형 혈액', pts: 14, time: 60,  cost: 11, steps: ['blood', 'type', 'bloodO'], sci: '' },
  bloodAB:  { name: 'AB형 혈액', pts: 14, time: 60, cost: 11, steps: ['blood', 'type', 'bloodAB'], sci: '' },
};
const BL = { bloodA: 1, bloodB: 1, bloodO: 1, bloodAB: 1 };

// 지역 (색 · 분위기 · 음악)
export const REGIONS = [
  { id: 1, name: '세포질 공장', sub: '세포질 흐름', floorA: '#bdeee0', floorB: '#a9e4d4', inner: '#8fd9c8', back: '#3a2b5c', mem: '#ff9ec4', key: 60, bpm: 0.145, lead: 'square' },
  { id: 2, name: '핵 연구소',   sub: '핵공 포털',   floorA: '#d9d2ff', floorB: '#c7bdf7', inner: '#a99be8', back: '#221a4a', mem: '#c8a4ff', key: 57, bpm: 0.15,  lead: 'triangle' },
  { id: 3, name: '엽록체 온실', sub: '빛과 구름',   floorA: '#e3f7b8', floorB: '#cfeea0', inner: '#a8dc7a', back: '#1f3b2c', mem: '#9ee06b', key: 62, bpm: 0.14,  lead: 'square' },
  { id: 4, name: '혈관 고속도로', sub: '혈류와 뗏목', floorA: '#ffd9d6', floorB: '#ffc6c1', inner: '#f39a93', back: '#3b1420', mem: '#ff6b7a', key: 55, bpm: 0.13, lead: 'sawtooth' },
  { id: 5, name: '면역 전선',   sub: '바이러스 침입', floorA: '#c9d6ff', floorB: '#b5c4f2', inner: '#7f93d6', back: '#0f1430', mem: '#7be3ff', key: 53, bpm: 0.135, lead: 'square' },
  { id: 6, name: '세포 분열',   sub: '특별판',      floorA: '#ffe3f0', floorB: '#ffd0e6', inner: '#f5a8cc', back: '#2e1a40', mem: '#ffd23f', key: 64, bpm: 0.13,  lead: 'square' },
];

// 판 20개 + 특별판. recipes 는 주문이 나올 비율, first 는 처음 두 주문
export const LEVELS = [
  // ---- 1. 세포질 공장
  { id: '1-1', region: 1, name: '첫 출근', tip: '포도당을 절단대에 올리고 작업 버튼을 누르고 있으면 피루브산이 돼요. 접시에 담아 납품!',
    recipes: { pyruvate: 1 }, first: ['pyruvate', 'pyruvate'], time: 150, spawn: [[2, 1], [10, 7]], map: [
    'CCCGCCCCCDDCC',
    'C...........C',
    'C...........T',
    'K...CCKCC...C',
    'C...........B',
    'C...........S',
    'C...CCCCC...P',
    'C...........C',
    'CCCXCCCCGCCCC'] },
  { id: '1-2', region: 1, name: '세포 호흡', tip: '피루브산과 산소를 미토콘드리아에 넣으면 ATP가 익어요. 너무 오래 두면 변성돼요!',
    recipes: { pyruvate: 0.38, atp: 0.62 }, first: ['pyruvate', 'atp'], spawn: [[2, 1], [10, 7]], map: [
    'CCGCOCRRCCDDC',
    'C...........C',
    'C...........T',
    'K..CCKKCC...C',
    'C...........B',
    'C...........S',
    'C..CCCCC....P',
    'C...........C',
    'CCCXCCCCCCCCC'] },
  { id: '1-3', region: 1, name: '흐르는 세포질', tip: '가운데 바닥은 세포질이 흘러요. 흐름을 타면 빨라지고, 거슬러 가면 느려져요.',
    recipes: { pyruvate: 0.35, atp: 0.65 }, first: ['atp', 'pyruvate'], spawn: [[2, 1], [10, 7]], map: [
    'CCGCOCRRCCDDC',
    'C...........C',
    'K...CCKCC...T',
    'C...........C',
    'C→→→→→→→→→→→C',
    'C...........B',
    'C...CCCCC...S',
    'C...........P',
    'CCCXCCCOCGCCC'] },
  { id: '1-4', region: 1, name: '맞바람', tip: '두 흐름이 서로 반대로 흘러요. 던지기로 재료를 건네 보세요.',
    recipes: { pyruvate: 0.3, atp: 0.7 }, first: ['atp', 'atp'], spawn: [[2, 1], [10, 7]], map: [
    'CCGCORCRCDDCC',
    'C...........C',
    'C→→→→→→→→→→.T',
    'K..CCKKCC...C',
    'C.←←←←←←←←←←B',
    'C...........S',
    'CCC.CCCCC.C.P',
    'C...........C',
    'CCXCCGCOCCCCC'] },
  // ---- 2. 핵 연구소
  { id: '2-1', region: 2, name: '전사의 방', tip: 'DNA를 전사기에 넣으면 mRNA가 만들어져요. 전사기는 변성되지 않아요.',
    recipes: { mrna: 0.55, atp: 0.45 }, first: ['mrna', 'atp'], spawn: [[2, 1], [10, 7]], map: [
    'CCNCZZCCCCDDC',
    'C...........C',
    'C...........T',
    'C..CCCCCC...C',
    'G...........B',
    'K...........S',
    'C..CCRRCC...P',
    'C...........C',
    'CCCXCOCCCCCCC'] },
  { id: '2-2', region: 2, name: '리보솜 공방', tip: '리보솜에는 mRNA 1개와 아미노산 3개가 필요해요.',
    recipes: { mrna: 0.4, poly: 0.6 }, first: ['mrna', 'poly'], time: 200, spawn: [[2, 1], [10, 7]], map: [
    'CCNCZZCCUCDDC',
    'C...........C',
    'C...........T',
    'C..CMMCCC...C',
    'C...........B',
    'U...........S',
    'C..CCCCCC...P',
    'C...........C',
    'CCCXCCNCCCCCC'] },
  { id: '2-3', region: 2, name: '핵공을 지나', tip: '핵공(빛나는 고리)에 들어가면 짝 고리로 순간 이동해요. 가운데 벽의 소포체·골지체는 양쪽에서 쓸 수 있어요.',
    recipes: { protein: 0.6, mrna: 0.4 }, first: ['mrna', 'protein'], time: 210, spawn: [[2, 4], [10, 6]], map: [
    'CNCZZCCUCCDDC',
    'C....C......C',
    'C.@..C....@.T',
    'C....e......C',
    'C....C..MM..B',
    'C....g......S',
    'C....C..CC..P',
    'C....C......C',
    'CCXCCCCUCCCCC'] },
  { id: '2-4', region: 2, name: '쌍둥이 핵공', tip: '핵공이 두 쌍이에요. 왼쪽 방에서 피루브산, 오른쪽 방에서 ATP와 단백질!',
    recipes: { protein: 0.4, atp: 0.6 }, first: ['atp', 'protein'], time: 210, spawn: [[3, 3], [10, 5]], map: [
    'CNCZZCCUCRRDC',
    'C.....C.....C',
    'C.@...C...@.T',
    'C.....e.....D',
    'G..CC.C.MM..C',
    'K.....g.....B',
    'C.@...C...@.S',
    'C.....C.....P',
    'CXCOCCCCUCCCC'] },
  // ---- 3. 엽록체 온실
  { id: '3-1', region: 3, name: '햇빛 한 줌', tip: '엽록체에 물과 이산화 탄소를 넣어요. 빛이 비칠 때만 광합성이 진행돼요(구름이 끼면 멈춰요).',
    recipes: { glucose: 1 }, first: ['glucose', 'glucose'], light: true, spawn: [[2, 1], [10, 7]], map: [
    'CCWCQCFFCCDDC',
    'C...........C',
    'C...........T',
    'C..CCFFCC...C',
    'C...........B',
    'W...........S',
    'C..CCCCCC...P',
    'C...........C',
    'CCCXCQCCCCCCC'] },
  { id: '3-2', region: 3, name: '만든 포도당 쪼개기', tip: '포도당 상자가 없어요. 광합성으로 만든 포도당을 잘라 피루브산을 만들어요.',
    recipes: { glucose: 0.5, pyruvate: 0.5 }, first: ['glucose', 'pyruvate'], light: true, spawn: [[2, 1], [10, 7]], map: [
    'CCWCQCFFCCDDC',
    'C...........C',
    'C...........T',
    'K..CCKCCC...C',
    'C...........B',
    'C...........S',
    'C..CCFFCC...P',
    'C...........C',
    'CCWXCQCCCCCCC'] },
  { id: '3-3', region: 3, name: '녹말 창고', tip: '녹말과 아밀레이스를 반응조에 넣으면 엿당이 돼요.',
    recipes: { glucose: 0.5, maltose: 0.5 }, first: ['maltose', 'glucose'], light: true, spawn: [[2, 1], [10, 7]], map: [
    'CCWCQCFFCCDDC',
    'C...........C',
    'H...........T',
    'C..CCAACC...C',
    'E...........B',
    'C...........S',
    'C..CCCFCC...P',
    'C...........C',
    'CCWXCQCHCECCC'] },
  { id: '3-4', region: 3, name: '식물 세포의 하루', tip: '엽록체가 만든 포도당을 미토콘드리아로! 식물 세포에는 둘 다 있어요.',
    recipes: { glucose: 0.4, atp: 0.6 }, first: ['glucose', 'atp'], light: true, time: 200, spawn: [[2, 1], [10, 7]], map: [
    'CWCQCFFCCRRDC',
    'C...........D',
    'C...........T',
    'K..CCKCCC...C',
    'C...........B',
    'C...........S',
    'C..CCFFCO...P',
    'C...........C',
    'CCWXCQCCCOCCC'] },
  // ---- 4. 혈관 고속도로
  { id: '4-1', region: 4, name: '혈액 은행', tip: '혈액을 판정대에서 판정하면 혈액형이 나와요. 주문에 맞는 혈액형을 담아요. 남은 혈액은 다음 주문에 써요!',
    recipes: BL, first: ['bloodA', 'bloodO'], spawn: [[2, 1], [10, 7]], map: [
    'CL▶▶▶▶▶▶CJJDC',
    'C...........C',
    'C...........T',
    'C..CCJCCC...C',
    'C...........B',
    'L...........S',
    'C..◀◀◀◀◀C...P',
    'C...........C',
    'CCXCCCCCCCCCC'] },
  { id: '4-2', region: 4, name: '적혈구 뗏목', tip: '혈류는 걸어서 못 건너요. 적혈구 뗏목을 타거나 재료를 던져 건네요. 혈류에 떨어진 것은 떠내려가요!',
    recipes: { ...BL, atp: 2 }, first: ['atp', 'bloodB'], time: 200, spawn: [[2, 1], [10, 7]],
    rafts: [{ z: 4, a: 1, b: 5 }, { z: 4, a: 7, b: 11 }], map: [
    'CCGCOCRRCCDDC',
    'C...........C',
    'K...........T',
    'C..CCKC.....C',
    'C_____C_____C',
    'C...........B',
    'L..CCJCC....S',
    'C...........P',
    'CCCXCCLCCCCCC'] },
  { id: '4-3', region: 4, name: '소화와 흡수', tip: '위쪽 컨베이어가 왼쪽에서 오른쪽으로 날라 줘요. 뗏목은 세로로 다녀요.',
    recipes: { ...BL, maltose: 2.5 }, first: ['maltose', 'bloodAB'], time: 200, spawn: [[2, 4], [10, 5]],
    rafts: [{ x: 6, a: 1, b: 7 }], map: [
    'CH▶▶▶▶▶▶▶CDDC',
    'C....._.....C',
    'E....._.....T',
    'C..A.._..J..C',
    'C....._.....B',
    'C..A.._.....S',
    'C....._..C..P',
    'C....._.....C',
    'CXCCCCCCLCCXC'] },
  { id: '4-4', region: 4, name: '심장 가까이', tip: '가운데 컨베이어는 아래로만 날라요. 위로 갈 때는 뗏목을 타요.',
    recipes: { ...BL, atp: 3 }, first: ['atp', 'bloodO'], time: 210, spawn: [[2, 1], [10, 7]],
    rafts: [{ z: 4, a: 1, b: 5 }, { z: 4, a: 7, b: 11 }], map: [
    'CCGCOCRRCCDDC',
    'C...........C',
    'K...........T',
    'C..CKC▼CC...C',
    'C_____▼_____C',
    'C.....▼.....B',
    'L..CJCCCJC..S',
    'C...........P',
    'CXCCCCLCCCCXC'] },
  // ---- 5. 면역 전선
  { id: '5-1', region: 5, name: '첫 침입', tip: '바이러스가 작업대를 감염시켜요! 백신을 던져 맞히거나 소독 스프레이로 막아요.',
    recipes: { antibody: 1 }, first: ['antibody', 'antibody'], virus: { every: 16, max: 2, speed: 1.1 }, spawn: [[2, 2], [10, 6]], map: [
    'CCVCIICCCCDDC',
    '*...........C',
    'C...........T',
    'C..CCYYCC...C',
    'C...........B',
    '+...........S',
    'C..CCCCCC...P',
    'C...........*',
    'CCCXCVCCCCCCC'] },
  { id: '5-2', region: 5, name: '수혈 작전', tip: '항체와 혈액을 함께 만들어요. 바이러스가 더 자주 와요.',
    recipes: { antibody: 2, ...BL }, first: ['antibody', 'bloodA'], time: 200, virus: { every: 13, max: 3, speed: 1.2 }, spawn: [[2, 2], [10, 6]], map: [
    'CVCIICLCJJDDC',
    '*...........C',
    'C...........T',
    'C..CCYYCC...*',
    'C...........B',
    '+...........S',
    'C..CCCCCC...P',
    '*...........C',
    'CCCXCVCCLCCCC'] },
  { id: '5-3', region: 5, name: '에너지 보급', tip: '싸우려면 에너지가 필요해요. 항체와 ATP를 함께!',
    recipes: { antibody: 0.5, atp: 0.5 }, first: ['atp', 'antibody'], time: 200, virus: { every: 12, max: 3, speed: 1.25 }, spawn: [[2, 2], [10, 6]], map: [
    'CVCIIGCORRDDC',
    '*...........C',
    'K...........T',
    'C..CYYCKC...*',
    'C...........B',
    '+...........S',
    'C..CCCCCC...P',
    '*...........C',
    'CCCXCVCCOCC+C'] },
  { id: '5-4', region: 5, name: '총력전', tip: '사방에서 바이러스가 몰려와요. 역할을 나눠 버텨 보세요!',
    recipes: { antibody: 1.6, atp: 1.4, ...BL }, first: ['antibody', 'atp'], time: 220, virus: { every: 10, max: 4, speed: 1.3 }, spawn: [[2, 2], [10, 6]], map: [
    'CVIICGCORRDDC',
    '*...........*',
    'K...........T',
    'C..CYYCKC...C',
    'L...........B',
    '+...........S',
    'C..CJJCCC...P',
    '*...........*',
    'CCXCVCCOCCL+C'] },
  // ---- 특별판
  { id: 'SP', region: 6, name: '세포 분열', tip: '판 중간에 세포가 둘로 나뉘어요! 분열선은 작업대가 되니 그 위로 물건을 건네요.',
    recipes: { pyruvate: 0.25, atp: 0.45, maltose: 0.3 }, first: ['atp', 'maltose'], time: 210, division: 0.5, spawn: [[3, 1], [9, 7]], map: [
    'CGCORRCCHCDDC',
    'C.....|.....C',
    'K.....|.....E',
    'C..CK.|..AA.C',
    'P.....|.....T',
    'B.....|.....C',
    'S..CC.|..CC.C',
    'C.....|.....C',
    'CXCCOCCCCHCXC'] },
];

// 별 기준: 레시피 비율과 손품으로 대략 계산 (한 판 동안 둘이서 처리할 수 있는 양)
for (const L of LEVELS) {
  if (L.stars) continue;
  const tot = Object.values(L.recipes).reduce((a, b) => a + b, 0);
  let pts = 0, cost = 0;
  for (const [r, w] of Object.entries(L.recipes)) { pts += RECIPES[r].pts * w / tot; cost += RECIPES[r].cost * w / tot; }
  const time = L.time || 180, n = time * 0.78 / cost * (L.virus ? 0.85 : 1) * (L.rafts || L.division ? 0.9 : 1), per = pts + 4;
  L.stars = [0.3, 0.58, 0.85].map(k => Math.max(10, Math.round(n * k * per / 10) * 10));
}

export const RULE = {
  roundTime: 180,          // 한 판 (초) — 판마다 time 으로 바꿀 수 있음
  countdown: 3,
  speed: 4.4, accel: 30,   // 이동 (칸/초)
  dashSpeed: 11, dashTime: 0.16, dashCool: 0.75,
  radius: 0.34,            // 요원 몸 반지름
  reach: 0.78,             // 앞 칸을 고를 때 몸 가운데에서 떨어진 거리
  washTime: 2.6,
  warnTime: 4.5, burnTime: 8,   // 익힌 뒤 경고 시작 · 변성까지
  fireDelay: 2.2,          // 변성 뒤 오염이 시작되기까지
  fireSpreadEvery: 3.6, fireSpreadChance: 0.4, sprayRate: 1.5, sprayRange: 1.9,
  throwSpeed: 9.5, throwTime: 0.42,
  plateReturn: 7, startPlates: 4,
  orderEvery: 17, maxOrders: 4, failPenalty: 5, tipMax: 8, comboMax: 4,
  flowSpeed: 1.7,          // 세포질 흐름 (칸/초)
  convTime: 0.9,           // 컨베이어 한 칸 (초)
  raftSpeed: 1.4, raftWait: 1.2,
  portalCool: 0.5,
  lightOn: 14, lightOff: 6,
  virusInfect: 1.6, virusBonus: 3,
  divisionWarn: 8,
};
