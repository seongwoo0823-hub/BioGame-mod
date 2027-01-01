// 상점 물건 목록: 파츠 · 펫 · 풍선 · 고글 · 랜덤 박스 · 합성 (순수 데이터와 계산)
import { KARTS } from './data.js';

// ---------------------------------------------------------------- 파츠 (카트마다 따로 삼)
// st: 능력치에 더하는 값 · look: 그림/3D 모양에 쓰는 값
export const PART_CATS = [
  { id: 'tire', name: '타이어', desc: '핸들링과 드리프트를 올려요. 바퀴 모양이 바뀌어요.' },
  { id: 'engine', name: '엔진', desc: '최고 속도와 가속을 올려요. 카트의 엔진이 통째로 바뀌어요.' },
  { id: 'wheel', name: '핸들', desc: '핸들링을 올려요. 운전대 모양이 바뀌어요.' },
  { id: 'eoil', name: '엔진 오일', desc: '부스터 힘과 시간을 올려요. 부스터 불꽃 색이 바뀌어요.' },
  { id: 'moil', name: '미션 오일', desc: '가속과 드리프트 게이지를 올려요. 드리프트 불꽃 색이 바뀌어요.' },
];
const part = (cat, id, name, desc, st, look) => ({ cat, id, name, desc, st, look });
export const PARTS = [
  // 타이어: tread 무늬(0 줄, 1 블록, 2 V자, 3 매끈, 4 돌기, 5 물결), hub 휠 모양(0~5), c1 휠, c2 테, glow 빛남
  part('tire', 't01', '고무막 타이어', '무난한 연습용 타이어', { hnd: 0.2 }, { tread: 0, hub: 0, c1: '#cfd8e6', c2: '#7d8aa8' }),
  part('tire', 't02', '섬모 그립', '잔털이 노면을 잡아요', { hnd: 0.3, drf: 0.1 }, { tread: 1, hub: 1, c1: '#8fe3ff', c2: '#2f8dff' }),
  part('tire', 't03', '점액 슬릭', '미끄러지듯 긴 드리프트', { drf: 0.5 }, { tread: 3, hub: 2, c1: '#b8f26a', c2: '#3fb84a' }),
  part('tire', 't04', '엽록 머드', '흙길에도 든든한 무늬', { hnd: 0.4, acc: 0.2 }, { tread: 1, hub: 3, c1: '#ffe27a', c2: '#2fae4a' }),
  part('tire', 't05', '아메바 래디얼', '모양을 바꾸며 바닥에 붙어요', { hnd: 0.5, drf: 0.3 }, { tread: 5, hub: 0, c1: '#ffb8e0', c2: '#e14fa8' }),
  part('tire', 't06', '캡시드 볼트', '스무 면 껍질을 두른 단단한 바퀴', { hnd: 0.6, spd: 0.3 }, { tread: 2, hub: 4, c1: '#c9b8ff', c2: '#6a3fe0' }),
  part('tire', 't07', '적혈구 드리프트', '가운데가 오목해서 옆으로 잘 흘러요', { drf: 1.0, hnd: 0.1 }, { tread: 3, hub: 5, c1: '#ff9aa8', c2: '#e0284c' }),
  part('tire', 't08', '키틴 스파이크', '단단한 돌기로 급커브를 버텨요', { hnd: 1.0, drf: 0.1 }, { tread: 4, hub: 1, c1: '#ffd21f', c2: '#8a4a12' }),
  part('tire', 't09', '시냅스 네온', '달릴 때 신호처럼 빛나요', { hnd: 0.7, drf: 0.6 }, { tread: 2, hub: 2, c1: '#22e5ff', c2: '#7a3fff', glow: '#22e5ff' }),
  part('tire', 't10', '텔로미어 레이싱', '닳지 않는 경기용 타이어', { hnd: 0.9, spd: 0.3, drf: 0.3 }, { tread: 0, hub: 4, c1: '#ffffff', c2: '#ff4f7f' }),
  part('tire', 't11', '항성 플라즈마', '불타는 고리가 노면을 녹여요', { hnd: 0.9, drf: 0.9 }, { tread: 5, hub: 3, c1: '#ffcf3a', c2: '#ff5a1f', glow: '#ff8a1f' }),
  part('tire', 't12', '제네시스 휠', '모든 노면에 맞춰 진화하는 바퀴', { hnd: 1.3, drf: 1.0 }, { tread: 4, hub: 5, c1: '#fff6c8', c2: '#ff5fe0', glow: '#ff9af0' }),
  // 엔진: kind 모양(0 직렬, 1 V형, 2 공냉 원통, 3 터빈, 4 구슬 코어, 5 결정), n 기통
  part('engine', 'e01', '포도당 단기통', '작지만 씩씩한 엔진', { spd: 0.2 }, { kind: 0, n: 1, c1: '#cfd8e6', c2: '#7d8aa8' }),
  part('engine', 'e02', '젖산 2기통', '짧고 강하게 밀어줘요', { acc: 0.4 }, { kind: 1, n: 2, c1: '#ffd9a0', c2: '#e07a1f' }),
  part('engine', 'e03', '해당과정 직렬 3', '열 단계를 거쳐 힘을 내요', { spd: 0.3, acc: 0.2 }, { kind: 0, n: 3, c1: '#a8e6ff', c2: '#2f82f5' }),
  part('engine', 'e04', '엽록소 태양 엔진', '햇빛으로 도는 조용한 엔진', { acc: 0.6, bst: 0.1 }, { kind: 2, n: 3, c1: '#c8f57a', c2: '#2fae4a' }),
  part('engine', 'e05', '크레브스 로터리', '빙글빙글 도는 회로 엔진', { spd: 0.5, acc: 0.3 }, { kind: 3, n: 1, c1: '#ffd21f', c2: '#8a55f0' }),
  part('engine', 'e06', '근육 섬유 V6', '수축하는 힘으로 밀어요', { spd: 0.4, acc: 0.6 }, { kind: 1, n: 6, c1: '#ff9aa8', c2: '#c8284c' }),
  part('engine', 'e07', '양성자 펌프 터보', '막을 넘는 양성자로 과급해요', { spd: 0.8, bst: 0.2 }, { kind: 3, n: 2, c1: '#8fe9ff', c2: '#1f6fe0', glow: '#5fd8ff' }),
  part('engine', 'e08', '활동전위 EV', '전기 신호로 튀어 나가요', { acc: 1.2 }, { kind: 5, n: 3, c1: '#fde047', c2: '#5a3fe0', glow: '#fff06a' }),
  part('engine', 'e09', '심근 V8', '쉬지 않고 뛰는 큰 엔진', { spd: 0.9, acc: 0.5 }, { kind: 1, n: 8, c1: '#ff6f86', c2: '#7a1030' }),
  part('engine', 'e10', 'ATP 합성 터빈', '빠르게 도는 회전 모터', { spd: 1.0, acc: 0.6, bst: 0.1 }, { kind: 3, n: 3, c1: '#ffcf3a', c2: '#e0501f', glow: '#ffb01f' }),
  part('engine', 'e11', '미토콘드리아 트윈 코어', '발전소 두 개를 한 번에', { spd: 1.1, acc: 0.9 }, { kind: 4, n: 2, c1: '#ffb27a', c2: '#ff4f1f', glow: '#ff8a3a' }),
  part('engine', 'e12', '빅뱅 리액터', '우주가 시작되던 힘', { spd: 1.4, acc: 1.0 }, { kind: 4, n: 3, c1: '#d8b8ff', c2: '#5a1fe0', glow: '#c07bff' }),
  // 핸들: shape(0 둥근, 1 D컷, 2 나비, 3 조이스틱형, 4 육각, 5 이중나선)
  part('wheel', 'h01', '기본 고무 핸들', '손에 익은 둥근 핸들', { hnd: 0.2 }, { shape: 0, c1: '#5a6488', c2: '#cfd8e6' }),
  part('wheel', 'h02', '세포막 그립', '말랑해서 손이 편해요', { hnd: 0.3, acc: 0.1 }, { shape: 0, c1: '#ff8fb8', c2: '#fff0f6' }),
  part('wheel', 'h03', '콜라겐 D컷', '아래가 평평한 경주용', { hnd: 0.5 }, { shape: 1, c1: '#ffb27a', c2: '#7a3a12' }),
  part('wheel', 'h04', '나비 날개 요크', '비행기처럼 잡아요', { hnd: 0.5, spd: 0.2 }, { shape: 2, c1: '#7ec8ff', c2: '#2f5bff' }),
  part('wheel', 'h05', '파지 육각 핸들', '여섯 모서리를 딱 잡아요', { hnd: 0.7, drf: 0.1 }, { shape: 4, c1: '#c9b8ff', c2: '#22c7b8' }),
  part('wheel', 'h06', '뼈대 레이싱', '가볍고 단단한 뼈 틀', { hnd: 0.7, acc: 0.3 }, { shape: 1, c1: '#fff6e0', c2: '#c98a4a' }),
  part('wheel', 'h07', '드리프트 콘', '한 손으로 크게 돌려요', { drf: 0.8, hnd: 0.4 }, { shape: 0, c1: '#ff4f6e', c2: '#22306b' }),
  part('wheel', 'h08', '뉴런 조이 스틱', '생각하는 대로 꺾여요', { hnd: 1.1 }, { shape: 3, c1: '#22e5ff', c2: '#5a3fe0', glow: '#22e5ff' }),
  part('wheel', 'h09', '수정체 요크', '앞길이 또렷하게 보여요', { hnd: 0.9, spd: 0.4 }, { shape: 2, c1: '#d8fff6', c2: '#12bfae', glow: '#7fffe8' }),
  part('wheel', 'h10', '전두엽 컨트롤러', '커브를 미리 계산해요', { hnd: 1.2, drf: 0.3 }, { shape: 4, c1: '#ffb8f0', c2: '#8a2fff' }),
  part('wheel', 'h11', '이중나선 핸들', '정보를 새긴 꼬인 핸들', { hnd: 1.2, drf: 0.5, acc: 0.2 }, { shape: 5, c1: '#5eead4', c2: '#ff5f86', glow: '#5eead4' }),
  part('wheel', 'h12', '오리진 코로나', '처음 별의 고리를 잡아요', { hnd: 1.5, drf: 0.6, spd: 0.2 }, { shape: 5, c1: '#ffe27a', c2: '#ff5fe0', glow: '#ffd83f' }),
  // 엔진 오일: bottle(0 캔, 1 병, 2 플라스크, 3 드럼, 4 앰풀, 5 비커), flame 불꽃색
  part('eoil', 'o01', '식물성 오일', '깨끗한 기본 오일', { bst: 0.2 }, { bottle: 1, c1: '#e6f7a8', c2: '#7ab82f', flame: ['#b8f26a', '#3fb84a'] }),
  part('eoil', 'o02', '올레산 5W', '부드럽게 도는 오일', { bst: 0.3, spd: 0.1 }, { bottle: 0, c1: '#ffe9a0', c2: '#e0a01f', flame: ['#ffe27a', '#ff9a1f'] }),
  part('eoil', 'o03', '글리세롤 쿨러', '열을 식혀 오래 가요', { bst: 0.5 }, { bottle: 2, c1: '#a8e6ff', c2: '#2f82f5', flame: ['#8fe9ff', '#2f82f5'] }),
  part('eoil', 'o04', '스쿠알렌 부스트', '깊은 바다에서 온 기름', { bst: 0.6, acc: 0.1 }, { bottle: 1, c1: '#8fd8ff', c2: '#1a4fb0', flame: ['#5fc8ff', '#1a3fd0'] }),
  part('eoil', 'o05', '오메가 3 레이싱', '맑은 경기용 오일', { bst: 0.6, spd: 0.3 }, { bottle: 0, c1: '#ffb27a', c2: '#e0501f', flame: ['#ffb01f', '#ff4f1f'] }),
  part('eoil', 'o06', '인지질 더블레이어', '두 겹 막이 엔진을 감싸요', { bst: 0.8, hnd: 0.2 }, { bottle: 5, c1: '#ffd9ec', c2: '#e14fa8', flame: ['#ffa8dc', '#e02f9a'] }),
  part('eoil', 'o07', '카로틴 핫 오일', '주황 불꽃이 확 붙어요', { bst: 1.0 }, { bottle: 2, c1: '#ffcf3a', c2: '#ff5a1f', flame: ['#ffd21f', '#ff3f0f'] }),
  part('eoil', 'o08', '왁스 에스터 X', '고속에서도 끈끈해요', { bst: 0.8, spd: 0.5 }, { bottle: 3, c1: '#fff6c8', c2: '#c98a1f', flame: ['#fff6a0', '#ffb01f'] }),
  part('eoil', 'o09', '형광 단백질 오일', '초록 불꽃이 어둠을 갈라요', { bst: 1.2, acc: 0.2 }, { bottle: 4, c1: '#7fff9a', c2: '#0fa060', glow: '#7fff9a', flame: ['#7fffb0', '#0fd070'] }),
  part('eoil', 'o10', '플라즈마 멤브레인', '전하를 띤 막 오일', { bst: 1.3, spd: 0.3 }, { bottle: 4, c1: '#ff9af0', c2: '#8a2fff', glow: '#ff7bff', flame: ['#ff8aff', '#8a2fff'] }),
  part('eoil', 'o11', '초유체 헬릭스', '마찰이 사라진 오일', { bst: 1.4, spd: 0.6 }, { bottle: 5, c1: '#d8fbff', c2: '#22c7ff', glow: '#a8f4ff', flame: ['#e8ffff', '#22c7ff'] }),
  part('eoil', 'o12', '태초의 스프', '생명이 시작된 한 방울', { bst: 1.8, acc: 0.5 }, { bottle: 2, c1: '#ffe27a', c2: '#ff3f8f', glow: '#ffd21f', flame: ['#fff06a', '#ff2f9a'] }),
  // 미션 오일
  part('moil', 'm01', '점액질 윤활제', '기어가 덜 걸려요', { acc: 0.2 }, { bottle: 0, c1: '#d8f0c8', c2: '#6fa84a', spark: ['#d8ffb0', '#8fe06a', '#3fb84a'] }),
  part('moil', 'm02', '눈물막 라이트', '가볍고 맑은 오일', { acc: 0.3, drf: 0.1 }, { bottle: 1, c1: '#d8f4ff', c2: '#5fb0e0', spark: ['#e8fbff', '#8fd8ff', '#3fa8ff'] }),
  part('moil', 'm03', '활액 스무스', '관절처럼 매끄러워요', { drf: 0.5 }, { bottle: 3, c1: '#ffe0c0', c2: '#e08a4a', spark: ['#ffe0a0', '#ffb05f', '#ff7a2f'] }),
  part('moil', 'm04', '효소 촉매 미션', '반응을 앞당겨 줘요', { acc: 0.6 }, { bottle: 2, c1: '#ffe27a', c2: '#8a55f0', spark: ['#fff06a', '#c79bff', '#8a55f0'] }),
  part('moil', 'm05', '액틴 필라멘트', '미끄러지며 힘을 전해요', { acc: 0.4, drf: 0.4 }, { bottle: 5, c1: '#ffb8c8', c2: '#d02f5a', spark: ['#ffc8d8', '#ff7a9a', '#ff2f66'] }),
  part('moil', 'm06', '혈장 클리어', '엷게 퍼져 빠르게 돌아요', { acc: 0.6, spd: 0.2 }, { bottle: 1, c1: '#fff0a8', c2: '#e0b01f', spark: ['#fff6c8', '#ffd83f', '#ffa01f'] }),
  part('moil', 'm07', '드리프트 콜로이드', '옆으로 흐를 때 게이지가 쭉', { drf: 1.0, acc: 0.1 }, { bottle: 3, c1: '#a8ffe8', c2: '#0fa694', spark: ['#c8fff0', '#3fe8c8', '#0fc0a0'] }),
  part('moil', 'm08', '수용체 시프트', '신호를 받자마자 변속', { acc: 1.0, drf: 0.2 }, { bottle: 4, c1: '#c9b8ff', c2: '#5a3fe0', spark: ['#e0d0ff', '#a07bff', '#6a3fff'] }),
  part('moil', 'm09', '전자 전달 미션', '전자를 넘기듯 착착', { acc: 0.9, spd: 0.4 }, { bottle: 4, c1: '#8fe9ff', c2: '#1f5fe0', glow: '#7fe0ff', spark: ['#d8f8ff', '#3fc8ff', '#2f5bff'] }),
  part('moil', 'm10', '오로라 드리프트', '무지갯빛 불꽃이 튀어요', { drf: 1.3, acc: 0.3 }, { bottle: 5, c1: '#b8ffd8', c2: '#c04fff', glow: '#9fffd0', spark: ['#8fffb0', '#5fc8ff', '#ff6fe8'] }),
  part('moil', 'm11', '양자 터널 오일', '단계를 건너뛰는 변속', { acc: 1.3, drf: 0.7 }, { bottle: 2, c1: '#e8d8ff', c2: '#3f1fb0', glow: '#c8a0ff', spark: ['#ffffff', '#c8a0ff', '#7a2fff'] }),
  part('moil', 'm12', '엔트로피 제로', '낭비되는 힘이 없어요', { acc: 1.4, drf: 1.0 }, { bottle: 3, c1: '#ffffff', c2: '#22306b', glow: '#ffe27a', spark: ['#ffffff', '#ffe27a', '#ff5fe0'] }),
];
export const partSum = p => Object.values(p.st).reduce((a, b) => a + b, 0);
export const partCost = p => Math.round((110 + 760 * partSum(p) ** 1.75) / 10) * 10;       // 성능이 높을수록 비쌈
export const partGrade = p => { const s = partSum(p); return s < 0.35 ? 'D' : s < 0.7 ? 'C' : s < 1.15 ? 'B' : s < 1.75 ? 'A' : 'S'; };
export const partById = id => PARTS.find(p => p.id === id);
export const PART_IDS = PART_CATS.map(c => c.id);
// 장착한 파츠 {tire:'t03',…} → 능력치 합
export function partsBonus(eq) {
  const o = { spd: 0, acc: 0, hnd: 0, drf: 0, bst: 0 };
  for (const c of PART_IDS) { const p = eq && partById(eq[c]); if (p && p.cat === c) for (const k in p.st) o[k] += p.st[k]; }
  return o;
}

// ---------------------------------------------------------------- 펫 · 풍선 · 고글 (아이템전에서 힘을 냄)
// ab: 능력 {키: 값}. 설명 글은 abText 가 만듦
//   blk: {종류: 막을 확률} · cut: {종류: 지속 시간 배수} · start: 시작 아이템 · luck: {아이템: 확률 배수} · keep: 아이템을 안 잃을 확률
//   reach: 캡슐 먹는 거리 + · shT/atpT/magT: 실드·부스터·자석 시간 배수 · after: 맞은 뒤 부스터 초 · guard: 자동 실드 간격(초)
//   feed: 아이템이 없을 때 채워 주는 간격(초) · ex: 익시드 충전 배수 · back: 맞으면 되갚을 확률 · coin: 코인 배수 · draft: 드래프트 배수 · clear: 안개 무시
const g = (kind, id, name, desc, cost, ab, look) => ({ kind, id, name, desc, cost, ab, look });
export const GEAR_KINDS = [
  { id: 'pet', name: '펫', desc: '카트에 함께 타고 아이템을 도와줘요.' },
  { id: 'bal', name: '풍선', desc: '카트 고리에 매달아 방해 아이템을 막아요.' },
  { id: 'gog', name: '고글', desc: '캐릭터가 쓰는 고글. 아이템 운과 시야가 좋아져요.' },
];
export const GEAR = [
  g('pet', 'p01', '꼬마 리보솜', '아이템을 가끔 하나 더 만들어 줘요', 300, { keep: 0.12 }, { body: 'blob', c: '#ffd21f', c2: '#ff9a3f', ear: 'none' }),
  g('pet', 'p02', '초록 엽록이', '빈손이면 아이템을 구해 와요', 450, { feed: 22 }, { body: 'blob', c: '#8fe06a', c2: '#2fae4a', ear: 'leaf' }),
  g('pet', 'p03', '물곰 탱글', '버블에서 금방 빠져나와요', 500, { cut: { bubble: 0.45 }, blk: { bubble: 0.25 } }, { body: 'bear', c: '#c9b8a0', c2: '#8a6a4a', ear: 'round' }),
  g('pet', 'p04', '파지 거미', '미사일을 붙잡아 막아요', 600, { blk: { missile: 0.35 } }, { body: 'phage', c: '#a78bfa', c2: '#22c7b8', ear: 'none' }),
  g('pet', 'p05', '번개 해파리', '맞으면 신경 쇼크로 되갚아요', 700, { back: 0.35 }, { body: 'jelly', c: '#8fe9ff', c2: '#5a3fe0', ear: 'none' }),
  g('pet', 'p06', '적혈 토끼', '맞은 뒤 부스터로 튀어 나가요', 750, { after: 1.1 }, { body: 'blob', c: '#ff6f86', c2: '#c8284c', ear: 'bunny' }),
  g('pet', 'p07', '아메바 슬라임', '멀리 있는 캡슐도 쏙 삼켜요', 700, { reach: 1.4 }, { body: 'slime', c: '#7fffd0', c2: '#0fa694', ear: 'none' }),
  g('pet', 'p08', '대식 강아지', '바닥의 조각과 지뢰를 먹어 치워요', 900, { blk: { peel: 0.55, mine: 0.45 } }, { body: 'dog', c: '#8fc8ff', c2: '#2f6fe0', ear: 'flop' }),
  g('pet', 'p09', '항체 고양이', '일정한 시간마다 실드를 씌워 줘요', 1200, { guard: 24 }, { body: 'cat', c: '#fff0d8', c2: '#ff9a3f', ear: 'cat' }),
  g('pet', 'p10', '코인 애벌레', '코인을 더 물어 와요', 800, { coin: 1.25 }, { body: 'worm', c: '#ffe27a', c2: '#e0a01f', ear: 'none' }),
  g('pet', 'p11', '섬모 용', '익시드 게이지를 빨리 채워요', 1300, { ex: 1.5, atpT: 1.15 }, { body: 'dragon', c: '#5eead4', c2: '#ff5f86', ear: 'horn' }),
  g('pet', 'p12', '엑소좀 유령', '쇼크와 안개가 몸을 통과해요', 1100, { blk: { shock: 0.5, fog: 0.7 } }, { body: 'ghost', c: '#f0e8ff', c2: '#a07bff', ear: 'none' }),
  g('pet', 'p13', '호르몬 펭귄', '실드가 훨씬 오래 가요', 1000, { shT: 1.7, start: 'shield' }, { body: 'penguin', c: '#2f3f80', c2: '#ffffff', ear: 'none' }),
  g('pet', 'p14', '줄기세포 봉황', '무엇이든 도와주는 전설의 펫', 3200, { keep: 0.18, guard: 26, reach: 0.8, coin: 1.15 }, { body: 'phoenix', c: '#ffcf3a', c2: '#ff3f6e', ear: 'crest', glow: '#ffb01f' }),

  g('bal', 'b01', '빨간 헬륨 풍선', '바닥 조각을 가볍게 넘어요', 250, { blk: { peel: 0.3 } }, { shape: 'round', c: '#ff5f7a', c2: '#ffd0d8' }),
  g('bal', 'b02', '폐포 풍선', '버블을 튕겨 내요', 350, { blk: { bubble: 0.4 } }, { shape: 'cluster', c: '#ffb8d6', c2: '#ff7ab0' }),
  g('bal', 'b03', '세포핵 풍선', '작아지는 시간이 줄어요', 400, { cut: { shock: 0.5 } }, { shape: 'nucleus', c: '#c79bff', c2: '#6a3fe0' }),
  g('bal', 'b04', '하트 풍선', '맞은 뒤 살짝 밀어 줘요', 450, { after: 0.7 }, { shape: 'heart', c: '#ff4f7f', c2: '#ffffff' }),
  g('bal', 'b05', '별 모양 풍선', '시작할 때 부스터를 하나 들고 가요', 500, { start: 'atp' }, { shape: 'star', c: '#ffd83f', c2: '#ff9a1f' }),
  g('bal', 'b06', '기포 다발', '지뢰를 밟아도 떠올라요', 550, { blk: { mine: 0.5 } }, { shape: 'cluster', c: '#8fe3ff', c2: '#3fa8ff' }),
  g('bal', 'b07', '도넛 적혈구 풍선', '빙글 도는 시간이 짧아요', 600, { cut: { spin: 0.5 } }, { shape: 'donut', c: '#ff6f6f', c2: '#c81f3a' }),
  g('bal', 'b08', '방패 풍선', '미사일을 대신 맞아 줘요', 750, { blk: { missile: 0.4 } }, { shape: 'shield', c: '#a3e635', c2: '#16a34a' }),
  g('bal', 'b09', '이중나선 풍선', '자석이 오래 끌어당겨요', 650, { magT: 1.6, draft: 1.5 }, { shape: 'helix', c: '#5eead4', c2: '#ff5f86' }),
  g('bal', 'b10', '고래 풍선', '뒤집혀도 금방 일어나요', 700, { cut: { flip: 0.5, spin: 0.75 } }, { shape: 'whale', c: '#5fb0ff', c2: '#dff0ff' }),
  g('bal', 'b11', '열기구 바구니', '앞 카트 바람을 두 배로 타요', 800, { draft: 2, atpT: 1.15 }, { shape: 'hotair', c: '#ff9a3f', c2: '#ffffff' }),
  g('bal', 'b12', '캡시드 다면체', '무엇이 와도 가끔 튕겨 내요', 1100, { blk: { missile: 0.22, bubble: 0.22, peel: 0.22, mine: 0.22 } }, { shape: 'capsid', c: '#a78bfa', c2: '#22e5ff' }),
  g('bal', 'b13', '번개 구름 풍선', '쇼크를 흡수해요', 900, { blk: { shock: 0.75 } }, { shape: 'cloud', c: '#e8ecff', c2: '#fde047' }),
  g('bal', 'b14', '은하 풍선', '모든 방해를 짧게 끝내요', 2800, { cut: { spin: 0.6, bubble: 0.6, flip: 0.6, shock: 0.6 }, blk: { missile: 0.15, bubble: 0.15 } }, { shape: 'galaxy', c: '#5a3fe0', c2: '#ff9af0', glow: '#c07bff' }),

  g('gog', 'g01', '실험실 보안경', '안개 속에서도 앞이 보여요', 250, { clear: 1 }, { shape: 'lab', c: '#d8f4ff', c2: '#7d8aa8' }),
  g('gog', 'g02', '레이서 고글', '부스터가 자주 나와요', 350, { luck: { atp: 1.8 } }, { shape: 'racer', c: '#ffb01f', c2: '#5a3a1a' }),
  g('gog', 'g03', '잠수 물안경', '버블이 짧게 끝나요', 350, { cut: { bubble: 0.55 } }, { shape: 'dive', c: '#5fd8ff', c2: '#2f5bff' }),
  g('gog', 'g04', '조준 스코프', '미사일이 자주 나와요', 500, { luck: { missile: 1.9 } }, { shape: 'scope', c: '#ff5f5f', c2: '#22306b' }),
  g('gog', 'g05', '하트 안경', '코인을 조금 더 받아요', 500, { coin: 1.15 }, { shape: 'heart', c: '#ff7ab0', c2: '#ffffff' }),
  g('gog', 'g06', '별빛 안경', '익시드가 빨리 차요', 650, { ex: 1.35 }, { shape: 'star', c: '#ffe27a', c2: '#ff9a1f' }),
  g('gog', 'g07', '현미경 렌즈', '캡슐을 멀리서도 집어요', 600, { reach: 1.0 }, { shape: 'micro', c: '#b8fff0', c2: '#12bfae' }),
  g('gog', 'g08', '방호 고글', '실드가 자주 나오고 오래 가요', 700, { luck: { shield: 2.2 }, shT: 1.35 }, { shape: 'guard', c: '#c8ff7a', c2: '#2f8a3f' }),
  g('gog', 'g09', '야간 투시경', '안개를 뚫고 지뢰도 잘 피해요', 750, { clear: 1, blk: { mine: 0.35 } }, { shape: 'night', c: '#7fff9a', c2: '#2a3a2a', glow: '#7fff9a' }),
  g('gog', 'g10', '자석 바이저', '자석과 쇼크가 자주 나와요', 900, { luck: { magnet: 2.0, shock: 1.8 } }, { shape: 'visor', c: '#ff6fa8', c2: '#4f9bff' }),
  g('gog', 'g11', '사이버 바이저', '쓴 아이템이 가끔 남아요', 1300, { keep: 0.15, clear: 1 }, { shape: 'visor', c: '#22e5ff', c2: '#2a1a6a', glow: '#22e5ff' }),
  g('gog', 'g12', '예언자의 눈', '강한 아이템만 보여요', 2600, { luck: { atp: 1.4, missile: 1.4, shield: 1.4, shock: 1.8, magnet: 1.4, peel: 0.35, fog: 0.6 }, clear: 1, reach: 0.6 }, { shape: 'third', c: '#ffcf3a', c2: '#8a2fff', glow: '#ffd83f' }),
];
export const gearById = id => GEAR.find(x => x.id === id);
const HZ = { missile: '미사일', bubble: '버블', peel: '바닥 조각', mine: '지뢰', shock: '쇼크', fog: '안개', spin: '회전', flip: '뒤집힘' };
const IT = { atp: '부스터', missile: '미사일', shield: '실드', shock: '쇼크', magnet: '자석', peel: '바닥 조각', fog: '안개', bubble: '버블', mine: '지뢰' };
const pc = v => Math.round(v * 100) + '%';
export function abText(ab) {
  const t = [];
  if (ab.start) t.push(`시작할 때 ${IT[ab.start]} 1개`);
  for (const k in ab.blk || {}) t.push(`${HZ[k]} 막기 ${pc(ab.blk[k])}`);
  for (const k in ab.cut || {}) t.push(`${HZ[k]} 시간 ${pc(1 - ab.cut[k])} 줄임`);
  for (const k in ab.luck || {}) t.push(`${IT[k]} 확률 ${ab.luck[k] >= 1 ? ab.luck[k] + '배' : pc(1 - ab.luck[k]) + ' 줄임'}`);
  if (ab.keep) t.push(`쓴 아이템이 남을 확률 ${pc(ab.keep)}`);
  if (ab.feed) t.push(`빈손일 때 ${ab.feed}초마다 아이템`);
  if (ab.guard) t.push(`${ab.guard}초마다 자동 실드`);
  if (ab.reach) t.push(`캡슐 줍는 거리 +${ab.reach}m`);
  if (ab.after) t.push(`맞은 뒤 부스터 ${ab.after}초`);
  if (ab.back) t.push(`맞으면 ${pc(ab.back)} 확률로 되갚기`);
  if (ab.shT) t.push(`실드 시간 ${ab.shT}배`);
  if (ab.atpT) t.push(`부스터 시간 ${ab.atpT}배`);
  if (ab.magT) t.push(`자석 시간 ${ab.magT}배`);
  if (ab.draft) t.push(`드래프트 ${ab.draft}배`);
  if (ab.ex) t.push(`익시드 충전 ${ab.ex}배`);
  if (ab.clear) t.push('안개 무시');
  if (ab.coin) t.push(`코인 ${pc(ab.coin - 1)} 더`);
  return t;
}
// 펫 + 풍선 + 고글 능력 합치기
export function gearAbility(o) {
  const r = { blk: {}, cut: {}, luck: {}, start: [], keep: 0, reach: 0, after: 0, back: 0, guard: 0, feed: 0, shT: 1, atpT: 1, magT: 1, draft: 1, ex: 1, coin: 1, clear: 0 };
  for (const k of ['pet', 'bal', 'gog']) {
    const it = o && gearById(o[k]); if (!it || it.kind !== k) continue; const a = it.ab;
    for (const x in a.blk || {}) r.blk[x] = 1 - (1 - (r.blk[x] || 0)) * (1 - a.blk[x]);
    for (const x in a.cut || {}) r.cut[x] = (r.cut[x] || 1) * a.cut[x];
    for (const x in a.luck || {}) r.luck[x] = (r.luck[x] || 1) * a.luck[x];
    if (a.start) r.start.push(a.start);
    for (const x of ['keep', 'back']) if (a[x]) r[x] = 1 - (1 - r[x]) * (1 - a[x]);
    r.reach += a.reach || 0; r.after = Math.max(r.after, a.after || 0);
    for (const x of ['guard', 'feed']) if (a[x]) r[x] = r[x] ? Math.min(r[x], a[x]) : a[x];
    for (const x of ['shT', 'atpT', 'magT', 'draft', 'ex', 'coin']) if (a[x]) r[x] *= a[x];
    if (a.clear) r.clear = 1;
  }
  return r;
}

// ---------------------------------------------------------------- 랜덤 박스
export const GRADE = { n: { name: '일반', c: '#5fa8ff' }, r: { name: '레어', c: '#b06bff' }, h: { name: '히든', c: '#ffb01f' } };
export const kartGrade = k => k.g || 'n';
export const kartPower = k => k.st.reduce((a, b) => a + b, 0);
// 등급별 확률 (%). 등급 안에서는 성능이 좋을수록 덜 나옴
export const BOXES = [
  { id: 'basic', name: '랜덤 박스', desc: '무슨 카트가 나올까요?', cost: 500, p: { n: 82, r: 16, h: 2 }, c: ['#6fd0ff', '#2f7bff'] },
  { id: 'gold', name: '골드 랜덤 박스', desc: '레어와 히든이 훨씬 잘 나와요', cost: 1500, p: { n: 45, r: 47, h: 8 }, c: ['#ffe27a', '#ff9a1f'] },
];
export const PITY = 40;                      // 이만큼 히든이 안 나오면 다음은 반드시 히든
const inGrade = gr => KARTS.filter(k => kartGrade(k) === gr);
const weightOf = k => kartGrade(k) === 'n' ? 1 : 1 / Math.pow(kartPower(k) / 15, 5);
// 등급 확률표 → 카트별 확률 [{kart, p}] (합 100)
export function oddsTable(p) {
  const out = [];
  for (const gr of ['h', 'r', 'n']) { const ks = inGrade(gr), sum = ks.reduce((a, k) => a + weightOf(k), 0); for (const k of ks) out.push({ kart: k, p: p[gr] * weightOf(k) / sum }); }
  return out;
}
export function rollKart(p, rnd = Math.random) {
  const t = oddsTable(p); let r = rnd() * 100;
  for (const o of t) { r -= o.p; if (r < 0) return o.kart; }
  return t[t.length - 1].kart;
}

// ---------------------------------------------------------------- 합성 박스: 카트 3대 → 1대
export const FUSE_COST = 300, FUSE_N = 3;
export function fuseOdds(grades) {
  const r = grades.filter(x => x === 'r').length, h = grades.filter(x => x === 'h').length;
  const hp = Math.min(100, 4 + r * 14 + h * 30), rp = Math.min(100 - hp, 36 + r * 12 + h * 10);
  return { h: hp, r: rp, n: 100 - hp - rp };
}

// ---------------------------------------------------------------- 코인: 싱글 레이스에서 AI 를 이겨 3등 안에 들면
export const COIN = [300, 200, 120], DIFF_COIN = [0.7, 1, 1.5];
export function raceCoin(place, ais, diff, dist = 3000, mul = 1) {
  if (!(place >= 1 && place <= 3) || ais < 1 || place > ais) return 0;      // 이긴 AI 가 하나도 없으면 없음
  return Math.round(COIN[place - 1] * (DIFF_COIN[diff] ?? 1) * Math.min(1, 0.3 + ais * 0.1) * Math.max(0.8, Math.min(1.3, dist / 3000)) * mul / 5) * 5;
}
