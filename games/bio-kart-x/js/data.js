// 카트 · 캐릭터 · 아이템 · 능력치
// 능력치: 일반 카트는 합 15, 레어(g:'r') 19~20, 히든(g:'h') 24~25. 파츠를 달면 더 올라감 (최대 STAT_MAX)
// 레어·히든 카트는 랜덤 박스와 합성 박스에서만 나옴. 스피드전에도 카트·파츠 성능이 그대로 쓰임.
import { partsBonus } from './shopdata.js';
export const STAT_MAX = 8;
export const STAT_NAMES = ['최고 속도', '가속', '핸들링', '드리프트', '부스터'];
export const STAT_KEYS = ['spd', 'acc', 'hnd', 'drf', 'bst'];

export const KARTS = [
  { id: 'k01', name: '헬릭스 GT', desc: '이중나선 날개를 단 표준형 레이서', st: [3, 3, 3, 3, 3], w: 1.0 },
  { id: 'k02', name: '미토 크루저', desc: '미토콘드리아 엔진, 높은 최고 속도', st: [4, 2, 3, 3, 3], w: 1.05 },
  { id: 'k03', name: '클로로 러너', desc: '엽록체 광합성 가속', st: [2, 4, 3, 3, 3], w: 0.95 },
  { id: 'k04', name: '파지 스파이더', desc: '꼬리 섬유로 노면을 꽉 잡음', st: [3, 3, 4, 2, 3], w: 1.0 },
  { id: 'k05', name: '헤모 드리프터', desc: '적혈구처럼 미끄러지는 드리프트 특화', st: [3, 2, 3, 5, 2], w: 0.95 },
  { id: 'k06', name: '뉴런 볼트', desc: '전기 신호처럼 빠른 출발', st: [4, 4, 2, 2, 3], w: 1.0 },
  { id: 'k07', name: '매크로 탱커', desc: '묵직한 차체, 강한 부스터', st: [4, 2, 2, 3, 4], w: 1.3 },
  { id: 'k08', name: '항체 Y', desc: 'Y자 차체, 부스터 지속 시간 우수', st: [3, 3, 3, 2, 4], w: 1.05 },
  { id: 'k09', name: '스파이크 버기', desc: '돌기 타이어로 코너에 강함', st: [2, 3, 4, 3, 3], w: 1.0 },
  { id: 'k10', name: '리보솜 R', desc: '단백질 조립처럼 꾸준한 가속', st: [3, 4, 3, 3, 2], w: 1.0 },
  { id: 'k11', name: '골지 웨이브', desc: '층층이 쌓인 차체로 긴 드리프트', st: [2, 3, 3, 4, 3], w: 1.0 },
  { id: 'k12', name: '아메바 버기', desc: '말랑한 차체, 민첩한 몸놀림', st: [2, 4, 4, 2, 3], w: 0.9 },
  { id: 'k13', name: '섬모 글라이더', desc: '섬모 지느러미로 드리프트가 부드러움', st: [3, 3, 2, 4, 3], w: 0.95 },
  { id: 'k14', name: '인지질 레이서', desc: '이중층 차체, 속도형', st: [4, 3, 3, 2, 3], w: 1.0 },
  { id: 'k15', name: '효소 바이크', desc: '가볍고 날렵한 2륜 바이크', st: [2, 5, 4, 2, 2], w: 0.75, bike: true },
  { id: 'k16', name: '염색체 바이크', desc: 'X자 프레임 2륜 바이크', st: [3, 4, 4, 2, 2], w: 0.8, bike: true },
  { id: 'k17', name: '혈소판 드리프트', desc: '납작한 차체로 드리프트 게이지가 잘 참', st: [2, 3, 3, 5, 2], w: 0.95 },
  { id: 'k18', name: '소포체 드래그스터', desc: '긴 차체, 최고 속도 최강', st: [5, 2, 2, 3, 3], w: 1.25 },
  { id: 'k19', name: '킬러 T', desc: '공격형 면역 머신', st: [4, 3, 2, 3, 3], w: 1.2 },
  { id: 'k20', name: '스템 제네시스', desc: '모든 것이 될 수 있는 만능형', st: [3, 3, 3, 3, 3], w: 1.0 },
  // 레어
  { id: 'k21', name: '크리스퍼 커터', desc: '가위 날개로 코너를 잘라 도는 정밀 머신', st: [4, 4, 5, 4, 3], w: 1.0, g: 'r' },
  { id: 'k22', name: '티라노 렉스', desc: '화석에서 깨어난 턱, 묵직한 직선 돌파', st: [5, 3, 3, 3, 5], w: 1.35, g: 'r' },
  { id: 'k23', name: '만타 글라이더', desc: '가오리 날개로 미끄러지는 드리프트의 달인', st: [4, 3, 4, 5, 3], w: 0.95, g: 'r' },
  { id: 'k24', name: '킬러 비 터보', desc: '벌 날갯짓처럼 순식간에 튀어 나감', st: [4, 5, 4, 3, 4], w: 0.9, g: 'r' },
  { id: 'k25', name: '트릴로바이트 GT', desc: '삼엽충 등갑을 두른 균형 잡힌 경주차', st: [4, 4, 4, 4, 4], w: 1.1, g: 'r' },
  // 히든
  { id: 'k26', name: '오로라 드래곤', desc: '빛의 비늘을 두른 용. 부스터가 폭풍처럼 터짐', st: [5, 5, 4.5, 4.5, 6], w: 1.1, g: 'h' },
  { id: 'k27', name: '제로 싱귤래리티', desc: '떠 있는 고리 바퀴로 달리는 미래 머신', st: [6, 5, 5, 4, 4.5], w: 1.05, g: 'h' },
  { id: 'k28', name: '피닉스 제네시스', desc: '불꽃 날개로 다시 태어나는 전설의 카트', st: [5, 5, 5, 6, 5], w: 1.0, g: 'h' },
];

// 캐릭터: 한 능력 +1, 다른 능력 -1 (효과는 카트의 절반)
export const CHARS = [
  { id: 'c01', name: '헬릭스', desc: 'DNA 레이서 · 드리프트 장인', mod: { drf: 1, bst: -1 }, color: '#5eead4' },
  { id: 'c02', name: '미토', desc: '에너지 넘치는 발전소', mod: { bst: 1, hnd: -1 }, color: '#fb923c' },
  { id: 'c03', name: '클로라', desc: '햇빛을 모으는 정원사', mod: { acc: 1, spd: -1 }, color: '#86efac' },
  { id: 'c04', name: '파지', desc: '정밀 착륙 전문가', mod: { hnd: 1, acc: -1 }, color: '#c4b5fd' },
  { id: 'c05', name: '헤모', desc: '산소 배달 특급', mod: { spd: 1, drf: -1 }, color: '#fca5a5' },
  { id: 'c06', name: '뉴로', desc: '번개 반사 신경', mod: { acc: 1, drf: -1 }, color: '#fde047' },
  { id: 'c07', name: '매크로', desc: '든든한 면역 수비수', mod: { bst: 1, acc: -1 }, color: '#93c5fd', w: 0.15 },
  { id: 'c08', name: '스템', desc: '무엇이든 되는 만능 세포', mod: {}, color: '#f0abfc' },
];

// 카트 칠하기 (원래 색 + 2가지)
export const PAINTS = [
  { name: '오리지널' },
  { name: '네온', hue: 0.33, sat: 1.15, light: 1.05 },
  { name: '미드나잇', hue: 0.62, sat: 0.9, light: 0.82 },
  { name: '선셋', hue: 0.08, sat: 1.2, light: 1.0 },
];

// 아이템전 아이템
export const ITEMS = {
  atp: { name: 'ATP 부스터', short: '부스터', color: '#38bdf8', icon: 'bolt' },
  missile: { name: '항체 미사일', short: '미사일', color: '#f87171', icon: 'missile' },
  bubble: { name: '점액 버블', short: '버블', color: '#60a5fa', icon: 'bubble' },
  peel: { name: '세포막 조각', short: '바나나', color: '#facc15', icon: 'peel' },
  shield: { name: '세포벽 실드', short: '실드', color: '#a3e635', icon: 'shield' },
  shock: { name: '신경 쇼크', short: '쇼크', color: '#fde047', icon: 'shock' },
  fog: { name: '효소 안개', short: '안개', color: '#a78bfa', icon: 'fog' },
  magnet: { name: '주화성 자석', short: '자석', color: '#f472b6', icon: 'magnet' },
  mine: { name: '바이러스 지뢰', short: '지뢰', color: '#fb7185', icon: 'mine' },
};
// 순위별 아이템 확률 (앞: 방어·설치, 뒤: 공격·추격)
export function rollItem(place, total, rnd = Math.random, luck = null) {
  const t = total > 1 ? (place - 1) / (total - 1) : 0.5;     // 0=1등, 1=꼴찌
  const w = {
    atp: 1.2 + t * 1.6, missile: 0.4 + t * 1.6, bubble: 0.8 + t * 0.6, peel: 1.6 - t * 1.1, shield: 1.2 - t * 0.5,
    shock: t > 0.55 ? (t - 0.5) * 1.4 : 0, fog: 0.3 + t * 0.6, magnet: t > 0.3 ? t * 1.1 : 0, mine: 1.0 - t * 0.6,
  };
  if (luck) for (const k in luck) if (w[k] > 0) w[k] *= luck[k];
  let sum = 0; for (const k in w) sum += Math.max(0, w[k]);
  let r = rnd() * sum;
  for (const k in w) { r -= Math.max(0, w[k]); if (r <= 0) return k; }
  return 'atp';
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 카트 + 캐릭터 + 파츠 → 능력치 (소수). fair = 모두 같은 성능(온라인 방 설정)
export function combinedStats(kartId, charId, parts, fair) {
  if (fair) return { spd: 3, acc: 3, hnd: 3, drf: 3, bst: 3, w: 1 };
  const k = KARTS.find(x => x.id === kartId) || KARTS[0], c = CHARS.find(x => x.id === charId) || CHARS[0], b = partsBonus(parts);
  const o = { w: k.w + (c.w || 0) };
  STAT_KEYS.forEach((key, i) => { o[key] = clamp(k.st[i] + 0.5 * (c.mod[key] || 0) + b[key], 1, STAT_MAX); });
  return o;
}
// 능력치 → 물리 설정
export function physicsConfig(st) {
  const d = key => (st[key] - 3);
  const bike = st.bike;
  return {
    maxForwardSpeed: 42 * (1 + d('spd') * 0.025), maxBoostSpeed: 56 * (1 + Math.max(0, d('spd')) * 0.025),
    acceleration: 23 * (1 + d('acc') * 0.08),
    steeringRateLow: 2.75 * (1 + d('hnd') * 0.06),
    steeringRateHigh: 1.18 * (1 + d('hnd') * 0.06),
    lateralGrip: 10.5 * (1 + d('hnd') * 0.05),
    driftChargePerSecond: 34 * (1 + d('drf') * 0.12),
    driftLateralGrip: 2.5 * (1 - d('drf') * 0.03),
    driftYawIn: 2.2 * (1 + d('hnd') * 0.04),     // 드리프트 회전 
    driftSlipDrag: 0.27 * Math.max(0.6, 1 - d('drf') * 0.06),
    nitroDuration: 2.2 * (1 + d('bst') * 0.1),
    nitroSpeedBonus: 13 * (1 + d('bst') * 0.06),
    jumpImpulse: 0,                 // 점프 버튼 없음 (경사대에서만 뜸)
  };
}
// 드리프트 게이지 채우는 속도
export const gaugeRate = st => 1 + (st.drf - 3) * 0.12;
