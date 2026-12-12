'use strict';
/* =========================================================
   생명 유전 — 공통: 도구 · 자료 · 저장 · 소리
   땅속 미생물이 만든 '배양액'과 '바이오가스'를 뽑아 파는 생명과학 시추 경영 게임
   ========================================================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const fmt = n => (n < 0 ? '-' : '') + Math.floor(Math.abs(n)).toLocaleString('ko-KR');
const money = n => (n < 0 ? '-$' : '$') + Math.floor(Math.abs(n)).toLocaleString('en-US');
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (arr, R) => arr[Math.floor((R || Math.random)() * arr.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

// ---------- 세계 (시추 판) 크기 ----------
const TS = 8, COLS = 120, ROWS = 40, SURF = 64, WW = COLS * TS, WH = SURF + ROWS * TS; // 960 × 384
const CO_W = 64, SLOT_W = 32, NSLOT = (WW - 2 * CO_W) / SLOT_W;                          // 26칸
const ROAD = SURF - 3;
const DAY = 0.75, YEAR_DAYS = 360;   // 하루 0.75초 → 한 해 4분 30초 (×1 속도)
const MONTHS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
const idx = (c, r) => r * COLS + c;
const slotX = i => CO_W + i * SLOT_W;

// ---------- 지역 ----------
const ZONES = [
  {k: 'grass', n: '초원 토양', d: '부드러운 흙. 암반이 없고 배양액층이 얕아 처음 시작하기 좋아요.', rock: 0, gas: 0, vent: 0, mul: 1,
    sky: ['#79c4e0', '#d4f1f8'], hill: ['#6fb05a', '#548f45'], grass: '#5cb14a', grassD: '#3f8a35', soil: ['#a0703f', '#86593a', '#6b432c', '#4f2f20'], map: ['#7cc35a', '#5fa548']},
  {k: 'marsh', n: '늪지 이탄층', d: '암반층이 생기고 메테인균이 만든 바이오가스층이 숨어 있어요. 시세가 더 좋아요.', rock: 1, gas: 1, vent: 0, mul: 1.35,
    sky: ['#94aea4', '#dbe7d4'], hill: ['#5f8a55', '#486f42'], grass: '#5d8c48', grassD: '#3d6532', soil: ['#7c6a43', '#655537', '#4f422b', '#352c1d'], map: ['#8ea05a', '#6f8448']},
  {k: 'volcano', n: '화산 열수 지대', d: '호열성 세균이 사는 열수 분출구가 있어요. 지열로 관을 달구고 배양액을 가스로 바꿔요.', rock: 1, gas: 0, vent: 1, mul: 1.7,
    sky: ['#c87a5e', '#f6cf98'], hill: ['#8a6a50', '#6e523e'], grass: '#7d6e4f', grassD: '#5c503a', soil: ['#80503c', '#673d30', '#4e2c24', '#371c18'], map: ['#c47a52', '#a35e40']}];
const ZONE_YEAR = [1, 3, 5];   // 열리는 해

// ---------- 화석 (보물) ----------
const FOSSILS = [
  {n: '삼엽충', z: 0}, {n: '암모나이트', z: 0}, {n: '고사리 화석', z: 0},
  {n: '호박 속 곤충', z: 1}, {n: '실러캔스 비늘', z: 1}, {n: '거대 잠자리 날개', z: 1},
  {n: '매머드 상아', z: 2}, {n: '공룡 알', z: 2}, {n: '스트로마톨라이트', z: 2}];

// ---------- 인물 ----------
const PEOPLE = [
  {n: '나', c: '#5ee07a', hair: '#6a3a1a', skin: '#f2c9a0', coat: '#f4f4f4', style: 0},
  {n: '마리 박사', c: '#ee5f5f', hair: '#b8422a', skin: '#f4cfae', coat: '#ffe0e0', style: 1, say: ['이 땅은 제 거예요!', '냄새가 좋군요.', '양보는 없어요.']},
  {n: '칸 교수', c: '#5b8ff0', hair: '#d6d6d6', skin: '#dcae88', coat: '#dfe9ff', style: 2, glasses: 1, say: ['데이터가 말해 주죠.', '흠, 다음 해에.', '계산대로예요.']},
  {n: '유나 연구원', c: '#f0c23c', hair: '#262020', skin: '#f6d6b6', coat: '#fff6d8', style: 3, say: ['저도 갖고 싶어요!', '앗, 비싸다!', '느낌이 와요!']}];
const NPC = {
  mayor: {n: '백 조합장', hair: '#efefef', skin: '#efc6a0', coat: '#7a4a8a', style: 2, beard: 1},
  cafe: {n: '달래 사장', hair: '#8a3a5a', skin: '#f6d0b0', coat: '#e07a50', style: 1},
  keeper: {n: '보리 사육사', hair: '#c8962a', skin: '#ecc096', coat: '#4a8a4a', style: 3},
  smith: {n: '쇠돌 기사', hair: '#3a3a3a', skin: '#d8a882', coat: '#6a6a7a', style: 0},
  prof: {n: '연 교수', hair: '#5a5a7a', skin: '#f0c8a8', coat: '#ffffff', style: 1, glasses: 1},
  banker: {n: '금고 지점장', hair: '#2a2a2a', skin: '#e6b890', coat: '#2a3a5a', style: 2},
  curator: {n: '로이 감정사', hair: '#7a5a3a', skin: '#e8bc94', coat: '#8a6a3a', style: 0, glasses: 1}};

// ---------- 연구 (마을에서 돈으로) ----------
const RESEARCH = [
  {k: 'cartCap', b: 'stable', n: '큰 수레', d: '딱정벌레 수레 한 대가 싣는 양 200 → 300', cost: 1500},
  {k: 'cartSpd1', b: 'stable', n: '튼튼한 다리', d: '수레 이동 속도 +25%', cost: 700},
  {k: 'cartSpd2', b: 'stable', n: '날쌘 딱정벌레', d: '수레 이동 속도 +25% 더', cost: 1600, req: 'cartSpd1'},
  {k: 'cartMax1', b: 'stable', n: '사육장 넓히기', d: '한 판에 쓸 수 있는 수레 4 → 6대', cost: 600},
  {k: 'cartMax2', b: 'stable', n: '사육장 증축', d: '수레 6 → 8대', cost: 1300, req: 'cartMax1'},
  {k: 'cartMax3', b: 'stable', n: '대형 사육장', d: '수레 8 → 12대', cost: 2600, req: 'cartMax2'},
  {k: 'auto', b: 'stable', n: '수레 길들이기', d: '[자동 운반]을 켜면 수레가 알아서 싣고 비싼 회사에 팔아요', cost: 900},
  {k: 'pipe2', b: 'shop', n: '굵은 관', d: '추출기를 2단 관(하루 90)으로 올릴 수 있어요 · 추출기마다 $300', cost: 1500},
  {k: 'pipe3', b: 'shop', n: '초고속 관', d: '추출기를 3단 관(하루 200)으로 올릴 수 있어요 · 추출기마다 $600', cost: 4000, req: 'pipe2'},
  {k: 'tank1', b: 'shop', n: '저장고 확장 1', d: '발효 저장고 용량 2,500 → 3,200', cost: 900},
  {k: 'tank2', b: 'shop', n: '저장고 확장 2', d: '발효 저장고 용량 3,200 → 3,900', cost: 1800, req: 'tank1'},
  {k: 'super', b: 'shop', n: '슈퍼 저장고', d: '붙어 있는 저장고 두 개를 합쳐 10,000짜리로 만들어요', cost: 3000, req: 'tank2'},
  {k: 'drillSpd', b: 'shop', n: '빠른 굴착 날', d: '관을 파는 속도 +40%', cost: 1100},
  {k: 'dog1', b: 'lab', n: '탐지견 훈련 1', d: '탐지견이 맡는 깊이 14 → 24칸', cost: 500},
  {k: 'dog2', b: 'lab', n: '탐지견 훈련 2', d: '탐지견이 맡는 깊이 24 → 40칸(끝까지)', cost: 1400, req: 'dog1'},
  {k: 'scan', b: 'lab', n: '초음파 스캐너', d: '땅속을 꾹 누르고 있으면 범위가 커지고, 떼면 그 안을 모두 보여 줘요', cost: 800},
  {k: 'scan2', b: 'lab', n: '광역 스캐너', d: '스캐너 최대 범위 5 → 9칸', cost: 1600, req: 'scan'},
  {k: 'moleF', b: 'lab', n: '화석 발굴 두더지', d: '두더지가 지나가는 길의 화석을 캐 와요', cost: 700},
  {k: 'moleG', b: 'lab', n: '가스 감지 두더지', d: '두더지가 바이오가스층도 찾아 줘요', cost: 1100},
  {k: 'rock', b: 'lab', n: '암반 드릴 연구', d: '추출기에 암반 드릴($750)을 달 수 있어요. 이어진 관은 함께 써요', cost: 2200},
  {k: 'gasL', b: 'lab', n: '왼쪽 회사 가스관', d: '왼쪽 제약 회사 아래에 가스 접속구가 생겨요. 가스를 보내면 시세가 최대 3배', cost: 2500},
  {k: 'gasR', b: 'lab', n: '오른쪽 회사 가스관', d: '오른쪽 식품 공장 아래에 가스 접속구가 생겨요', cost: 2500},
  {k: 'heat', b: 'lab', n: '지열관 연구', d: '열수 분출구에 이은 관이 달아올라 송액량 최대 1.5배. 잠근 밸브로 가스층을 키우거나 배양액을 가스로 바꿔요', cost: 3500}];
const BUILDINGS = {
  stable: {n: '곤충 사육장', who: 'keeper', d: '딱정벌레 수레를 키우고 길들여요.'},
  shop: {n: '공작소', who: 'smith', d: '관과 발효 저장고를 고쳐 만들어요.'},
  lab: {n: '연구소', who: 'prof', d: '탐지견 훈련, 스캐너, 드릴, 가스관, 지열관을 연구해요.'},
  cafe: {n: '달래 카페', who: 'cafe', d: '해마다 도움을 주는 손님이 찾아와요.'},
  bank: {n: '은행', who: 'banker', d: '올해 시추 자금을 빌려요. 연말에 이자와 함께 갚아요.'},
  hall: {n: '조합 회관', who: 'mayor', d: '바이오 조합 지분 현황과 조합장의 조언.'},
  museum: {n: '화석 전시관', who: 'curator', d: '캐낸 화석을 전시하고 사고팔아요.'}};

const TIPS = [
  '관은 배양액층 바닥까지 닿을 필요가 없어요. 어디든 닿기만 하면 끝까지 뽑아 올려요.',
  '한 추출기의 관을 다른 추출기의 관과 이으면 관 굵기·암반 드릴 업그레이드를 함께 써요. 따로 사기보다 이어 주세요.',
  '탐지견이 신호를 보냈는데 아무것도 안 보이면, 7월 말까지 화면이 점점 깊어지니 잠시 기다려요.',
  '깊이 훈련을 모두 마친 탐지견이 아무 신호 없이 지나가면 그 줄 아래에는 더 이상 배양액이 없어요.',
  '저장고가 꽉 차면 수레에 잠시 실어 둘 수 있어요. 유출 벌금보다 훨씬 나아요.',
  '바이오가스를 회사 가스관으로 보내면 그 회사 시세가 크게 올라요. 가스가 새지 않게 추출기 밸브를 잠가요.',
  '추출기 · 배양액층 · 가스층을 한 관으로 이으면 가스가 배양액을 밀어 순식간에 뽑혀요. 넘치면 유출 벌금!',
  '스캐너는 꾹 누를수록 범위와 값이 커져요. 땅 위로 손가락을 옮기면 취소돼요.',
  '모든 배양액을 뽑으면, 모두 팔면, 12월 전에 임대를 일찍 끝내면 각각 보너스 $1,000!',
  '독점 계약은 빨리 할수록 계약금이 커요. 첫 달 $900, 달마다 $100씩 줄어요.',
  '지역마다 화석 3종을 모아 전시하면 감정사가 다음 지역의 풍부한 땅을 귀띔해 줘요.',
  '지분을 6주(60%) 이상 모으면 조합장이 돼요. 내림 경매는 늦게 누를수록 싸지만 남에게 뺏길 수 있어요.',
  '지열관: 분출구에서 멀수록 열이 약해져요. 관 중간 밸브를 잠그면 열이 그곳에 모이고 더 퍼지지 않아요.',
  '달아오른 관을 가스층에 대고 밸브를 잠그면 가스층이 자라요. 배양액층에 대면 배양액이 천천히 가스로 바뀌어요.',
  '관을 팔 때 [도착하면 밸브 잠금]을 켜 두면 가스층에 닿는 순간 새지 않아요.'];

// ---------- 저장 ----------
const SKEY = 'bioWell1';
let OPT = {mus: 1, sfx: 1, vib: 1};
try { const o = JSON.parse(localStorage.getItem(SKEY + 'opt') || 'null'); if (o) OPT = Object.assign(OPT, o); } catch (e) {}
function saveOpt() { try { localStorage.setItem(SKEY + 'opt', JSON.stringify(OPT)); } catch (e) {} }
let CAMP = null;
function saveCamp() { try { if (CAMP) localStorage.setItem(SKEY, JSON.stringify(CAMP)); } catch (e) {} }
function loadCamp() { try { const c = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (c && c.v === 1) return c; } catch (e) {} return null; }
const has = k => !!(CAMP && CAMP.res[k]);
function vib(ms) { if (OPT.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

// ---------- 소리 ----------
const SND = (() => {
  let ac = null, mg = null, sg = null, mt = null, step = 0, next = 0, mode = 'dig';
  function init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); sg = ac.createGain(); sg.connect(comp); mg = ac.createGain(); mg.connect(comp); setOpt(); }
  function setOpt() { if (!ac) return; sg.gain.value = OPT.sfx ? 0.5 : 0; mg.gain.value = OPT.mus ? 0.14 : 0; if (OPT.mus && !mt) startMus(); }
  function tone(f, d, type, v, f2, t0, bus) { if (!ac) return; const t = Math.max(ac.currentTime, t0 || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    g.gain.setValueAtTime(v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus || sg); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, v, f, t0, bus) { if (!ac) return; const n = Math.max(1, Math.floor(ac.sampleRate * d)), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(); s.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f || 1200; const g = ac.createGain(); g.gain.value = v || 0.3; s.connect(fl); fl.connect(g); g.connect(bus || sg); s.start(Math.max(ac.currentTime, t0 || 0)); }
  const lim = {}; const ok = (k, ms) => { const t = performance.now(); if (lim[k] && t - lim[k] < ms) return false; lim[k] = t; return true; };
  const T = () => ac ? ac.currentTime : 0;
  const S = {init, setOpt, setMode(m) { mode = m; },
    click() { if (ok('c', 40)) tone(880, 0.05, 'square', 0.07); },
    buy() { tone(660, 0.07, 'square', 0.11); tone(990, 0.1, 'square', 0.1, 0, T() + 0.07); },
    build() { noise(0.18, 0.25, 600); tone(200, 0.16, 'square', 0.12, 420); },
    drill() { if (ok('d', 140)) tone(85 + Math.random() * 40, 0.04, 'sawtooth', 0.04); },
    hit() { tone(170, 0.2, 'square', 0.14, 80); noise(0.12, 0.2, 900); },
    link() { [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'square', 0.09, 0, T() + i * 0.06)); },
    gas() { noise(0.5, 0.25, 2500); tone(300, 0.4, 'sine', 0.08, 900); },
    coin() { if (ok('m', 90)) { tone(1320, 0.05, 'square', 0.06); tone(1760, 0.08, 'square', 0.05, 0, T() + 0.05); } },
    scan() { tone(400, 0.5, 'sine', 0.12, 1600); },
    sniff() { if (ok('s', 200)) { noise(0.06, 0.15, 3000); noise(0.06, 0.15, 3000, T() + 0.1); } },
    bark() { tone(520, 0.08, 'square', 0.12, 380); tone(560, 0.1, 'square', 0.12, 400, T() + 0.14); },
    dig() { if (ok('g', 180)) noise(0.08, 0.12, 400); },
    alarm() { for (let i = 0; i < 3; i++) tone(700, 0.12, 'square', 0.09, 500, T() + i * 0.18); },
    err() { tone(160, 0.15, 'square', 0.1, 120); },
    valve() { tone(300, 0.06, 'square', 0.1); tone(200, 0.08, 'square', 0.1, 0, T() + 0.06); },
    gavel() { noise(0.08, 0.5, 1500); tone(220, 0.1, 'square', 0.14, 110); },
    tick() { if (ok('t', 60)) tone(1200, 0.03, 'square', 0.04); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.11, 0, T() + i * 0.12)); },
    lose() { [440, 392, 349, 262].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, 0, T() + i * 0.2)); }};
  // 배경음악: 시추(경쾌한 칩튠) · 마을(느긋한 왈츠풍)
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const SONG = {
    dig: {bpm: 124, bass: [48, 48, 53, 55], arp: [[0, 4, 7, 12], [0, 4, 7, 11], [0, 5, 9, 12], [0, 4, 7, 10]], mel: [76, -1, 74, 72, 74, -1, 76, 79, 77, -1, 76, 74, 72, -1, 71, 72]},
    town: {bpm: 96, bass: [45, 41, 43, 48], arp: [[0, 3, 7, 12], [0, 4, 7, 12], [0, 4, 7, 11], [0, 4, 7, 12]], mel: [72, -1, -1, 69, 71, -1, 72, 74, 76, -1, 74, -1, 72, -1, -1, -1]}};
  function startMus() { if (!ac || mt) return; next = ac.currentTime + 0.1; mt = setInterval(() => { if (!ac || !OPT.mus || document.hidden) return; const sg2 = SONG[mode] || SONG.dig, sp = 60 / sg2.bpm / 2;
    if (window.D && D.on && D.paused && mode === 'dig') return;
    if (next < ac.currentTime - 0.2) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.3) { const bar = Math.floor(step / 16) % 4, s = step % 16, root = sg2.bass[bar];
      if (s % 4 === 0) tone(mf(root - 12), sp * 3.4, 'triangle', 0.55, 0, next, mg);
      if (s % 2 === 0) tone(mf(root + 12 + sg2.arp[bar][(s / 2) % 4]), sp * 0.8, 'square', 0.09, 0, next, mg);
      const m = sg2.mel[s]; if (m > 0 && bar % 2 === 0) tone(mf(m), sp * 1.6, 'square', 0.1, 0, next, mg);
      if (mode === 'dig') { if (s % 8 === 4) noise(0.05, 0.3, 6000, next, mg); if (s === 0 || s === 10) tone(110, 0.12, 'sine', 0.7, 40, next, mg); }
      else if (s % 4 === 2) noise(0.03, 0.18, 7000, next, mg);
      next += sp; step++; } }, 100); }
  return S;
})();

// ---------- 공용 화면 도움 ----------
let toastT = null;
function toast(m, top) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
let banT = null;
function banner(a, b, cls) { const e = $('#banner'); e.querySelector('b').textContent = a; e.querySelector('span').textContent = b; e.className = 'on ' + (cls || ''); clearTimeout(banT); banT = setTimeout(() => e.classList.remove('on'), 3000); }
// 일반 창(모달)
function modal(html, onClose) { const m = $('#modal'); m.querySelector('.mbody').innerHTML = html; m.classList.add('on'); m._close = onClose || null; m.querySelector('.mbody').scrollTop = 0; return m.querySelector('.mbody'); }
function closeModal() { const m = $('#modal'); if (!m.classList.contains('on')) return; m.classList.remove('on'); m.querySelector('.mbody').innerHTML = ''; const f = m._close; m._close = null; if (f) f(); }
