/* =====================================================================
   BIO STRIKE · 바이오 스트라이크 — 생명과학 3D FPS
   - three.js r128. 스토리(5장) · 생존 · 봇전 · 온라인(PeerJS P2P, 방장 권한)
   - bio-strike/ : rig(사람 관절) tools(실험 도구) germ(병원균) data(수치) maps(맵) core(물리·화면·입력) fight(전투·병원균·장치)
   ===================================================================== */
'use strict';
/* ===================== 기본 도구 ===================== */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.random() * arr.length | 0];
const TAU = Math.PI * 2;
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function angDiff(a, b){ let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
// 주 입력이 손가락인 기기만 터치 모드 (터치스크린 노트북은 마우스 모드 유지)
const IS_TOUCH = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0;

const store = {
  key: 'bioStrike',
  d: null,
  load(){
    let d = null; try { d = JSON.parse(localStorage.getItem(this.key)); } catch(e){}
    this.d = Object.assign({ nick: '', ch: 'tcell', sens: 1, fov: IS_TOUCH ? 78 : 82, vol: 0.7, q: IS_TOUCH ? 'mid' : 'high', inv: false, diff: 1,
      cleared: 0, stars: {}, surv: { wave: 0, score: 0 }, mp: { k: 0, d: 0, wins: 0, games: 0 } }, d || {});
    if (!this.d.nick) this.d.nick = '요원' + (100 + Math.random() * 899 | 0);
    return this.d;
  },
  save(){ try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch(e){} }
};
const SET = store.load();
