// 셀 팩토리 데이터: 맵 · 레시피 · 규칙 숫자
// 맵 글자
//   . 바닥   C 작업대   G 포도당 상자   O 산소 상자   K 효소 절단대   R 미토콘드리아 반응기
//   D 납품구(세포막 통로)   S 세척대   P 깨끗한 접시 거치대   B 더러운 접시 반납대   T 리소좀 폐기통   X 소독 스프레이가 놓인 작업대
export const MAP = [
  'CCGCOCRRCCDDC',
  'C...........C',
  'C...........T',
  'K..CCKKCC...C',
  'C...........B',
  'C...........S',
  'C..CCCCC....P',
  'C...........C',
  'CCCXCCCCCCCCC',
];
export const SPAWN = [[2, 1], [10, 7]];          // 요원 시작 칸 (x, z)

// 재료 · 완성품
export const ITEMS = {
  glucose:  { name: '포도당',   throwable: true },
  pyruvate: { name: '피루브산', throwable: true },
  oxygen:   { name: '산소',     throwable: true },
  spoiled:  { name: '변성 덩어리', throwable: true },
  plate:    { name: '페트리 접시' },
  spray:    { name: '소독 스프레이' },
};

// 주문 (레시피). steps 는 주문서에 그림으로 보여 줄 순서
export const RECIPES = {
  pyruvate: { name: '피루브산', pts: 10, time: 48, steps: ['glucose', 'cut', 'pyruvate'], sci: '해당 과정: 포도당 1개가 잘려 피루브산 2개가 돼요.' },
  atp:      { name: 'ATP',      pts: 20, time: 75, steps: ['pyruvate', 'oxygen', 'mito', 'atp'], sci: '세포 호흡: 미토콘드리아가 피루브산과 산소로 ATP를 많이 만들어요.' },
};

export const RULE = {
  roundTime: 180,          // 한 판 (초)
  countdown: 3,
  speed: 4.4, accel: 30,   // 이동 (칸/초)
  dashSpeed: 11, dashTime: 0.16, dashCool: 0.75,
  radius: 0.34,            // 요원 몸 반지름
  reach: 0.78,             // 앞 칸을 고를 때 몸 가운데에서 떨어진 거리
  chopTime: 2.2, washTime: 2.6,
  cookTime: 7, warnTime: 4.5, burnTime: 8,   // 반응기: 다 되기까지 · 다 된 뒤 경고 시작 · 다 된 뒤 변성
  fireDelay: 2.2,          // 변성 뒤 오염이 시작되기까지
  fireSpreadEvery: 3.6, fireSpreadChance: 0.4, sprayRate: 1.5, sprayRange: 1.9,
  throwSpeed: 9.5, throwTime: 0.42,
  plateReturn: 7, startPlates: 4,
  orderEvery: 17, maxOrders: 4, failPenalty: 5, tipMax: 8, comboMax: 4,
  stars: [60, 130, 200],
};
