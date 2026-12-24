// 러브 랩 — 비주얼 노벨 엔진
//   대본(story*.js)을 읽어 장면을 차례로 실행: 배경 · 인물(표정) · 감정 기호 · CG · 효과 · 음악 · 선택지 · 조건 분기 · 엔딩
//   주간 자유 행동(누구와 시간을 보낼지)과 호감도 단계 이벤트, 저장/불러오기, 앨범, 엔딩 수집, 랭킹(본 엔딩 수)
import { STORY } from './story.js';
import { CHARS, ENDINGS, DEATHS, SEASONS, TIER, LOCS } from './data.js';
import { openTree, nodeText } from './tree.js';
import { Audio } from './audio.js';

const $ = id => document.getElementById(id);
const IMG = 'love-lab/img/';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

// ---------------------------------------------------------------- 대본 읽기
//  # 장면id / @명령 / 이름[표정,기호]: 대사 / > [조건] 선택지 -> 대상 | 효과 / 그 외 = 지문
const SCENES = {};
(function parse() {
  let cur = null;
  for (const raw of STORY.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    const t = line.trim();
    if (!t || t.startsWith('//')) continue;
    if (t.startsWith('# ')) { cur = t.slice(2).trim(); if (SCENES[cur]) console.warn('장면 중복', cur); SCENES[cur] = []; continue; }
    if (!cur) continue;
    const L = SCENES[cur];
    if (t.startsWith('@')) { const [c, ...a] = t.slice(1).split(/\s+/); L.push({ op: c, a, raw: t.slice(1 + c.length).trim() }); continue; }
    if (t.startsWith('>')) {
      let s = t.slice(1).trim(), cond = null;
      const m0 = /^\[([^\]]+)\]\s*/.exec(s); if (m0) { cond = m0[1]; s = s.slice(m0[0].length); }
      const [left, eff = ''] = s.split(/\s\|\s/);
      const m = /^(.*?)\s*->\s*(\S+)\s*$/.exec(left);
      const ch = { text: m ? m[1] : left, to: m ? m[2] : '.', eff: eff.trim(), cond };
      const last = L[L.length - 1];
      if (last && last.op === 'choice') last.list.push(ch); else L.push({ op: 'choice', list: [ch] });
      continue;
    }
    const m = /^([a-z]+|나|\?\?\?|「[^」]+」)(?:\[([^\]]*)\])?:\s?(.*)$/.exec(t);
    if (m) L.push({ op: 'say', who: m[1], tag: m[2] || '', text: m[3] });
    else L.push({ op: 'say', who: '', tag: '', text: t });
  }
})();
const base = id => id.split('.')[0];
// 이동 명령 없이 끝난 단락은 같은 장면의 다음 단락으로 이어짐
{ const K = Object.keys(SCENES); K.forEach((k, i) => { const L = SCENES[k], z = L[L.length - 1], nx = K[i + 1]; if (nx && base(nx) === base(k) && !(z && (['goto', 'ending', 'dead', 'resolve', 'return'].includes(z.op) || z.op === 'choice' && z.list.every(c => c.to !== '.')))) { L.push({ op: 'goto', a: ['.' + nx.split('.').slice(1).join('.')], raw: '', auto: 1 }); } }); }
const resolve = (to, from) => to.startsWith('.') ? base(from) + to : to;

// ---------------------------------------------------------------- 상태
const STATS = ['research', 'stress', 'ethics', 'dark', 'secret'];
function freshState(name) {
  const v = {}; for (const c of CHARS) v[c.id] = 0; for (const s of STATS) v[s] = 0;
  v.stress = 10; v.research = 10;
  return { name: name || '하늘', scene: 'prologue', pc: 0, v, flag: {}, season: 0, week: 0, tier: Object.fromEntries(CHARS.map(c => [c.id, 0])), small: Object.fromEntries(CHARS.map(c => [c.id, 0])),
    stage: { bg: null, cg: null, sp: [], bgm: null, fx: null }, stack: [], log: [], path: [], last: null, mode: 'story', play: 0, ver: 1 };
}
let S = null;
const G = {   // 영구 기록
  end: store.get('loveLabEnd', {}),     // {엔딩id: 처음 본 시각}
  cg: store.get('loveLabCG', []),       // 열린 CG
  dead: store.get('loveLabDead', {}),   // {사망id: 횟수}
  tried: store.get('loveLabTried', {}), // {갈림길 열쇠: {선택지 번호: 결과}} — 계통도에서 가 본 길 표시
  opt: Object.assign({ speed: 34, auto: 1.6, vol: 0.7, bgmOn: true }, store.get('loveLabOpt', {})),
};
const saveG = () => { store.set('loveLabDead', G.dead); store.set('loveLabTried', G.tried); store.set('loveLabEnd', G.end); store.set('loveLabCG', G.cg); store.set('loveLabOpt', G.opt); };

// 조건식: 인물 id · 수치 · flag.이름 · season · week · tier.인물
const LOVE = ['loveSeoyeon', 'loveDoyun', 'loveChaerin', 'loveSua', 'loveSiwoo', 'loveJaehyun'];   // 고백을 받아들인 사람
function test(expr) {
  if (!expr) return true;
  const ctx = Object.assign({}, S.v, { flag: S.flag, season: S.season, week: S.week, tier: S.tier, max: Math.max(...CHARS.map(c => S.v[c.id])), lover: LOVE.filter(k => S.flag[k]).length, deaths: Object.keys(G.dead).length });
  try { return !!Function(...Object.keys(ctx), 'return (' + expr + ');')(...Object.values(ctx)); } catch (e) { console.warn('조건 오류', expr, e); return false; }
}
// 효과: "seoyeon+3 stress-5 flag:vault !flag:x research=10"
function effect(str) {
  if (!str) return;
  for (const tok of str.split(/\s+/)) {
    if (!tok) continue;
    let m;
    if ((m = /^flag:(\w+)$/.exec(tok))) S.flag[m[1]] = true;
    else if ((m = /^!flag:(\w+)$/.exec(tok))) delete S.flag[m[1]];
    else if ((m = /^(\w+)([+\-=])(\d+)$/.exec(tok))) {
      const k = m[1], n = +m[3]; if (!(k in S.v)) { console.warn('모르는 수치', k); continue; }
      const before = S.v[k];
      S.v[k] = m[2] === '=' ? n : m[2] === '+' ? S.v[k] + n : S.v[k] - n;
      if (k === 'stress') S.v[k] = Math.max(0, Math.min(100, S.v[k]));
      if (k === 'research') S.v[k] = Math.max(0, Math.min(100, S.v[k]));
      const C = CHARS.find(c => c.id === k);
      if (C && S.v[k] > before && !skipping) heartPop(C);
    }
  }
}

// 이름 + 조사 (받침 따라 이/가, 은/는 …)
function josa(name, pair) {
  const c = name.charCodeAt(name.length - 1), has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false;
  const [a, b] = pair.split('/'); return name + (has ? a : b);
}
function fmt(t) {
  const n = S.name;
  // <<조건?참일 때||거짓일 때>> · {season:봄|여름|가을|겨울} · {sprout} = 수아의 새싹 이름
  t = t.replace(/<<(.+?)\?(.*?)\|\|(.*?)>>/g, (_, c, a, b) => test(c) ? a : b).replace(/\{season:([^}]+)\}/g, (_, a) => a.split('|')[Math.min(3, S.season)]);
  t = t.replace(/\{sprout(아)?\}(랑)?/g, (_, j, r) => { const w = S.flag.sproutName || '새싹이'; return j ? josa(w, '아/야') : r ? josa(w, '이랑/랑') : w; });
  return t.replace(/\{n(이|은|을|과|아|이랑|이야|이에요)?\}/g, (_, j) => {
    if (!j) return n;
    const P = { 이: '이/가', 은: '은/는', 을: '을/를', 과: '과/와', 아: '아/야', 이랑: '이랑/랑', 이야: '이야/야', 이에요: '이에요/예요' }[j];
    return josa(n, P);
  });
}

// ---------------------------------------------------------------- 화면: 배경 · CG · 인물
const stage = $('stage');
function fit() {
  const W = innerWidth, H = innerHeight, k = Math.min(W / 1280, H / 720);
  stage.style.transform = `translate(-50%,-50%) scale(${k})`;
}
addEventListener('resize', fit); fit();

let bgFlip = 0;
function setBg(key, how = 'fade') {
  S.stage.bg = key;
  const a = $('bgA'), b = $('bgB'), next = bgFlip ? a : b, prev = bgFlip ? b : a; bgFlip ^= 1;
  next.style.transition = how === 'cut' || skipping ? 'none' : 'opacity .7s';
  next.src = key ? IMG + 'bg/' + key + '.webp' : ''; next.style.opacity = key ? 1 : 0; next.style.zIndex = 2; prev.style.zIndex = 1;
  setTimeout(() => { if (prev.style.zIndex === '1') prev.style.opacity = 0; }, skipping ? 0 : 720);
  if (how === 'flash') flash('#fff');
}
function setCg(key) {
  S.stage.cg = key; const c = $('cg');
  if (!key) { c.classList.remove('on'); return; }
  c.src = IMG + 'cg/' + key + '.webp'; c.classList.add('on');
  if (!G.cg.includes(key)) { G.cg.push(key); saveG(); }
}
// 인물 표정: 대본 표정 → 실제 그림 (없는 표정은 가까운 것 + 감정 기호로)
const EXPR = { n: 'neutral', shy: 'blush_shy', sur: 'surprised', ser: 'serious', sad: 'sad', gentle: 'blush_gentle' };
const MOOD = {   // 확장 감정: [그림, 기호, 움직임]
  happy: ['n', 'spark', 'hop'], laugh: ['n', 'note', 'hop'], smile: ['n', '', ''], love: ['shy', 'heart', 'hop'],
  angry: ['ser', 'anger', 'shake'], pout: ['ser', 'anger', ''], cry: ['sad', 'tear', 'sink'], worry: ['sad', 'sweat', ''],
  flust: ['shy', 'sweat', 'shake'], shock: ['sur', 'bang', 'jump'], think: ['ser', 'q', ''], gloom: ['sad', 'gloom', 'sink'],
  calm: ['n', '', ''], tired: ['sad', 'zz', 'sink'], proud: ['n', 'spark', ''], cold: ['ser', '', ''], nod: ['n', '', 'nod'],
};
const EMOTES = ['heart', 'anger', 'sweat', 'tear', 'spark', 'bang', 'q', 'gloom', 'note', 'dots', 'zz'];
function spriteFile(who, expr, casual) {
  const C = CHARS.find(c => c.id === who); if (!C) return null;
  const want = EXPR[expr] || 'neutral', has = casual ? C.casual : C.lab;
  const chain = casual ? [want === 'blush_shy' || want === 'blush_gentle' ? 'blush' : want, 'neutral'] : [want, want === 'sad' ? 'serious' : null, want === 'blush_shy' ? 'blush_gentle' : null, want === 'blush_gentle' ? 'blush_shy' : null, 'neutral'];
  for (const k of chain) if (k && has.includes(k)) return IMG + 'ch/' + who + (casual ? '_c_' : '_') + k + '.webp';
  return IMG + 'ch/' + who + '_neutral.webp';
}
const POS = { left: 22, center: 50, right: 78, l2: 34, r2: 66, far_left: 12, far_right: 88 };
function spriteEl(who) { return stage.querySelector(`.sp[data-who="${who}"]`); }
function show(who, expr = 'n', pos, outfit) {
  let sp = S.stage.sp.find(s => s.who === who);
  if (!sp) { sp = { who, expr: 'n', pos: pos || 'center', casual: false }; S.stage.sp.push(sp); }
  if (pos) sp.pos = pos;
  if (outfit === 'c') sp.casual = true; else if (outfit === 'lab') sp.casual = false;
  sp.expr = expr;
  drawSprites();
}
function hide(who) {
  if (who === 'all') S.stage.sp = []; else S.stage.sp = S.stage.sp.filter(s => s.who !== who);
  drawSprites();
}
function drawSprites() {
  const box = $('sprites'), keep = new Set();
  for (const sp of S.stage.sp) {
    keep.add(sp.who);
    let el = spriteEl(sp.who);
    if (!el) { el = document.createElement('div'); el.className = 'sp enter'; el.dataset.who = sp.who; el.innerHTML = '<img alt=""><div class="emo"></div>'; box.appendChild(el); requestAnimationFrame(() => el.classList.remove('enter')); }
    const src = spriteFile(sp.who, sp.expr, sp.casual), img = el.querySelector('img');
    if (img.getAttribute('src') !== src) img.src = src;
    el.style.left = POS[sp.pos] + '%';
  }
  for (const el of [...box.children]) if (!keep.has(el.dataset.who) && !el.classList.contains('leave')) { el.classList.add('leave'); setTimeout(() => el.remove(), skipping ? 0 : 400); }
}
function emote(who, kind, move) {
  const el = spriteEl(who); if (!el) return;
  if (kind && EMOTES.includes(kind)) {
    const e = el.querySelector('.emo'); e.className = 'emo ' + kind; e.innerHTML = EMO_SVG[kind] || '';
    void e.offsetWidth; e.classList.add('go');
  }
  if (move) { el.classList.remove('hop', 'shake', 'jump', 'sink', 'nod'); void el.offsetWidth; el.classList.add(move); }
  if (kind === 'heart' || kind === 'love') Audio.se('heart');
}
const EMO_SVG = {
  heart: '<svg viewBox="0 0 40 40"><path d="M20 35 C6 24 2 17 6 10 C10 4 18 5 20 11 C22 5 30 4 34 10 C38 17 34 24 20 35Z" fill="#ff5c8a" stroke="#fff" stroke-width="3"/></svg>',
  anger: '<svg viewBox="0 0 40 40"><g stroke="#e8283c" stroke-width="5" fill="none" stroke-linecap="round"><path d="M8 15 Q14 15 15 8"/><path d="M25 8 Q26 15 32 15"/><path d="M8 25 Q14 25 15 32"/><path d="M25 32 Q26 25 32 25"/></g></svg>',
  sweat: '<svg viewBox="0 0 40 40"><path d="M22 4 C30 16 34 22 34 27 A10 10 0 0 1 14 27 C14 22 18 16 22 4Z" fill="#8fd4ff" stroke="#fff" stroke-width="3"/></svg>',
  tear: '<svg viewBox="0 0 40 40"><path d="M12 8 C16 16 18 20 18 23 A6 6 0 0 1 6 23 C6 20 8 16 12 8Z M30 14 C34 21 35 24 35 27 A5 5 0 0 1 25 27 C25 24 27 21 30 14Z" fill="#8fd4ff" stroke="#fff" stroke-width="2.5"/></svg>',
  spark: '<svg viewBox="0 0 40 40"><path d="M20 2 L23 16 L38 20 L23 24 L20 38 L17 24 L2 20 L17 16Z" fill="#ffe066" stroke="#fff" stroke-width="2.5"/><circle cx="34" cy="7" r="3" fill="#fff6b0"/></svg>',
  bang: '<svg viewBox="0 0 40 40"><path d="M15 3 H25 L23 26 H17Z" fill="#ff8a3d" stroke="#fff" stroke-width="3"/><circle cx="20" cy="33" r="4" fill="#ff8a3d" stroke="#fff" stroke-width="2.5"/></svg>',
  q: '<svg viewBox="0 0 40 40"><text x="20" y="32" text-anchor="middle" font-size="34" font-weight="900" fill="#7aa8ff" stroke="#fff" stroke-width="2.5" paint-order="stroke">?</text></svg>',
  gloom: '<svg viewBox="0 0 40 40"><g stroke="#6b6fa8" stroke-width="3.5" stroke-linecap="round"><path d="M8 4 V30"/><path d="M16 4 V22"/><path d="M24 4 V34"/><path d="M32 4 V18"/></g></svg>',
  note: '<svg viewBox="0 0 40 40"><path d="M16 30 V8 L34 4 V26" stroke="#ff7ab0" stroke-width="4" fill="none"/><circle cx="12" cy="30" r="5" fill="#ff7ab0"/><circle cx="30" cy="26" r="5" fill="#ff7ab0"/></svg>',
  dots: '<svg viewBox="0 0 40 40"><g fill="#555"><circle cx="8" cy="22" r="4"/><circle cx="20" cy="22" r="4"/><circle cx="32" cy="22" r="4"/></g></svg>',
  zz: '<svg viewBox="0 0 40 40"><text x="10" y="22" font-size="18" font-weight="900" fill="#7aa8ff" stroke="#fff" stroke-width="2" paint-order="stroke">Z</text><text x="22" y="36" font-size="14" font-weight="900" fill="#7aa8ff" stroke="#fff" stroke-width="2" paint-order="stroke">z</text></svg>',
};

// ---------------------------------------------------------------- 효과
const fxc = $('fxc'), fx2 = fxc.getContext('2d'); let parts = [], fxMode = null;
function flash(col = '#fff') { if (skipping) return; const f = $('flash'); f.style.background = col; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function shakeStage() { if (skipping) return; stage.classList.remove('shk'); void stage.offsetWidth; stage.classList.add('shk'); }
function setFx(name) {
  S.stage.fx = ['rain', 'petals', 'snow', 'alarm', 'dark', 'night', 'leaves', 'hearts', 'sparkle'].includes(name) ? name : null;
  fxMode = S.stage.fx; parts = [];
  stage.classList.toggle('alarm', fxMode === 'alarm'); stage.classList.toggle('dark', fxMode === 'dark'); stage.classList.toggle('night', fxMode === 'night');
  if (name === 'shake') shakeStage(); if (name === 'flash') flash('#fff'); if (name === 'redflash') flash('#ff3040');
  if (name === 'zoom') { stage.classList.remove('zoom'); void stage.offsetWidth; stage.classList.add('zoom'); }
}
function fxLoop(t) {
  fx2.clearRect(0, 0, 1280, 720);
  const spawn = { rain: 6, petals: 0.5, snow: 0.6, leaves: 0.4, hearts: 0.35, sparkle: 0.5 }[fxMode] || 0;
  if (Math.random() < spawn % 1 || spawn >= 1) for (let i = 0; i < Math.max(1, Math.floor(spawn)); i++) parts.push({ x: Math.random() * 1400 - 60, y: -20, vy: fxMode === 'rain' ? 1100 + Math.random() * 300 : 40 + Math.random() * 60, vx: fxMode === 'rain' ? -160 : 20 + Math.random() * 40, r: Math.random() * 6.28, s: 0.6 + Math.random() * 0.8, t: 0 });
  if (fxMode === 'hearts' || fxMode === 'sparkle') for (const p of parts) if (p.t === 0) { p.y = 740; p.vy = -60 - Math.random() * 50; }
  const dt = 1 / 60;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; p.x += (p.vx + (fxMode === 'rain' ? 0 : Math.sin(p.t * 2 + p.r) * 30)) * dt; p.y += p.vy * dt; p.r += dt * 2;
    if (p.y > 760 || p.y < -40 || p.t > 14) { parts.splice(i, 1); continue; }
    fx2.save(); fx2.translate(p.x, p.y); fx2.rotate(p.r); fx2.scale(p.s, p.s);
    if (fxMode === 'rain') { fx2.rotate(-p.r + 0.15); fx2.fillStyle = 'rgba(200,220,255,.55)'; fx2.fillRect(0, 0, 2, 22); }
    else if (fxMode === 'petals') { fx2.fillStyle = 'rgba(255,190,214,.9)'; fx2.beginPath(); fx2.ellipse(0, 0, 9, 5, 0, 0, 6.28); fx2.fill(); }
    else if (fxMode === 'leaves') { fx2.fillStyle = 'rgba(232,150,60,.9)'; fx2.beginPath(); fx2.ellipse(0, 0, 10, 5, 0, 0, 6.28); fx2.fill(); }
    else if (fxMode === 'snow') { fx2.fillStyle = 'rgba(255,255,255,.9)'; fx2.beginPath(); fx2.arc(0, 0, 4, 0, 6.28); fx2.fill(); }
    else if (fxMode === 'hearts') { fx2.rotate(-p.r); fx2.fillStyle = 'rgba(255,110,160,.75)'; fx2.font = '28px serif'; fx2.fillText('♥', 0, 0); }
    else if (fxMode === 'sparkle') { fx2.fillStyle = 'rgba(255,240,170,.9)'; fx2.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 3 : 10, a = k / 8 * 6.28; fx2.lineTo(Math.cos(a) * r, Math.sin(a) * r); } fx2.fill(); }
    fx2.restore();
  }
  requestAnimationFrame(fxLoop);
}
requestAnimationFrame(fxLoop);
function heartPop(C) {
  const e = document.createElement('div'); e.className = 'hpop'; e.innerHTML = `<i style="background:${C.color}"></i>${C.name} ♥`;
  $('pops').appendChild(e); setTimeout(() => e.remove(), 1500); Audio.se('heart');
}

// ---------------------------------------------------------------- 대사창
let typing = null, waiting = null, skipping = false, autoOn = false, autoT = null, busy = false;
function nameOf(who) {
  if (!who) return '';
  if (who === '나') return S.name;
  if (who === '???') return '???';
  if (who.startsWith('「')) return who.slice(1, -1);
  const C = CHARS.find(c => c.id === who); return C ? (S.flag['n_' + who] === false ? '???' : C.name) : who;
}
function say(who, text) {
  const box = $('tbox'), nm = $('tname'), tx = $('ttext');
  const C = CHARS.find(c => c.id === who);
  nm.textContent = nameOf(who); nm.style.display = who ? 'block' : 'none';
  nm.style.background = C ? C.color : who === '나' ? '#6a7bd8' : '#555a70';
  box.classList.toggle('narr', !who); box.classList.toggle('me', who === '나');
  // 말하는 사람은 밝게, 나머지는 살짝 어둡게
  for (const el of $('sprites').children) el.classList.toggle('dim', !!C && el.dataset.who !== who);
  text = fmt(text);
  S.log.push({ n: nameOf(who), t: text, c: C ? C.color : null }); if (S.log.length > 220) S.log.shift();
  $('tbox').classList.remove('hidden');
  return new Promise(res => {
    if (skipping || G.opt.speed >= 100) { tx.innerHTML = rich(text); done(); return; }
    let i = 0; const chars = [...text];
    tx.innerHTML = '';
    typing = setInterval(() => { i += 1; tx.innerHTML = rich(chars.slice(0, i).join('')); if (i % 3 === 0) Audio.blip(C ? C.voice : 520); if (i >= chars.length) done(); }, 1000 / Math.max(8, G.opt.speed));
    function done() {
      clearInterval(typing); typing = null; tx.innerHTML = rich(text); $('tnext').classList.add('on');
      waiting = () => { $('tnext').classList.remove('on'); waiting = null; res(); };
      if (skipping) setTimeout(() => waiting && waiting(), 30);
      else if (autoOn) { clearTimeout(autoT); autoT = setTimeout(() => waiting && waiting(), G.opt.auto * 1000 + text.length * 35); }
    }
    say.finish = () => { if (typing) done(); };
  });
}
const rich = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/~~(.+?)~~/g, '<i>$1</i>');
function advance() {
  if (busy) return;
  if (typing) { say.finish(); return; }
  if (waiting) { Audio.se('click'); waiting(); }
}

function quiet(l) {   // 불러온 갈림길: 직전 대사를 소리 없이 다시 보여 줌
  const C = CHARS.find(c => c.id === l.who); $('tname').textContent = l.n; $('tname').style.display = l.n ? 'block' : 'none'; $('tname').style.background = C ? C.color : l.who === '나' ? '#6a7bd8' : '#555a70';
  $('tbox').classList.toggle('narr', !l.who); $('ttext').innerHTML = rich(l.t); $('tbox').classList.remove('hidden');
}
// ---------------------------------------------------------------- 선택지
let curChoices = [];
function choose(list) {
  const shown = list.filter(c => test(c.cond)); curChoices = shown;
  if (skipping) setSkip(false);
  return new Promise(res => {
    const box = $('choices'); box.innerHTML = '';
    shown.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ch' + (c.cond && !/^!?lover$/.test(c.cond) ? ' special' : '') + (shown.length > 5 ? ' sm' : '');
      b.innerHTML = rich(fmt(c.text)); b.style.animationDelay = i * 0.06 + 's';
      b.onclick = e => { e.stopPropagation(); Audio.se('choice'); box.classList.add('hidden'); S.log.push({ n: '▶', t: fmt(c.text), c: '#6a7bd8' }); res(c); };
      box.appendChild(b);
    });
    box.classList.remove('hidden');
  });
}

// ---------------------------------------------------------------- 갈림길 기록 (계통도 · 다시 시작)
const CAMPUS = ['campus_cherry_blossom', 'campus_summer', 'campus_autumn', 'campus_winter'];
const EVS = { ev_spring: 0, ev_summer: 1, ev_autumn: 2, ev_winter: 3 };
const seasonNow = () => EVS[base(S.scene)] !== undefined ? EVS[base(S.scene)] : Math.min(3, S.season);
const whenText = () => S.scene.startsWith('prologue') ? '첫 출근' : EVS[base(S.scene)] !== undefined ? SEASONS[seasonNow()].name + ' 사건' : `${SEASONS[seasonNow()].name} ${Math.max(1, S.week)}주차`;
function lite(pc) { const o = Object.assign({}, S, { pc }); delete o.path; delete o.log; return JSON.parse(JSON.stringify(o)); }   // 그 순간의 상태 (기록은 빼고)
const keyOf = n => n.kind === 'hub' ? 'hub' + n.s.season + '_' + n.s.week : n.s.scene + '#' + n.s.pc;
function mark(n, res) { if (!n) return; const k = keyOf(n), m = G.tried[k] || (G.tried[k] = {}); if (res || !m[n.pick]) m[n.pick] = res || 1; saveG(); }
// 나쁜 결말의 원인이 된 갈림길 찾기: 위험한 깃발을 세운 선택, 없으면 마지막 선택
function causeOf(id) {
  const f = { b02: 'leak', b03: 'cage', b04: 'vial', b06: 'mutant' }[id], P = S.path;
  if (f) for (let i = P.length - 1; i >= 0; i--) if (P[i].kind !== 'hub' && (P[i].list[P[i].pick].eff || '').split(/\s+/).includes('flag:' + f)) return i;
  if (id === 'n09') for (let i = P.length - 1; i >= 0; i--) if (P[i].kind === 'hub' && P[i].list[P[i].pick].id === 'study') return i;
  return P.length - 1;
}
function restartAt(i, path = S.path) {
  const n = path[i], s = JSON.parse(JSON.stringify(n.s)); s.path = path.slice(0, i); s.log = (S ? S.log : []).slice(0, n.log);
  for (const id of ['endBox', 'treeBox']) $(id).classList.add('hidden'); setSkip(false); load(s); toast('갈림길로 돌아왔어요');
}
function showTree(fatal, info) {
  if (!S || !S.path.length) return toast('아직 갈림길이 없어요');
  openTree({ box: $('treeBox'), path: S.path, tried: G.tried, keyOf, fatal, info, img: IMG, chars: CHARS, fmt: t => rich(fmt(t)), restart: restartAt, close: () => $('treeBox').classList.add('hidden') });
}

// ---------------------------------------------------------------- 실행기
function chrome(on) { $('qbar').classList.toggle('hidden', !on); $('cal').classList.toggle('hidden', !on || !S); if (on && S) $('cal').textContent = S.scene === 'prologue' || S.scene.startsWith('prologue') ? '3월 · 첫 출근' : whenText(); }
async function run() {
  busy = false; chrome(true);
  const me = S;
  for (;;) {
    if (me !== S) return;   // 다른 곳에서 새로 시작했으면 이 흐름은 끝
    const L = SCENES[S.scene];
    if (!L) { console.error('없는 장면', S.scene); toast('대본 오류: ' + S.scene); S.scene = 'hub'; S.pc = 0; return hub(); }
    if (S.pc >= L.length) { if (S.stack.length) { const r = S.stack.pop(); S.scene = r[0]; S.pc = r[1]; continue; } return hub(); }
    const c = L[S.pc++];
    switch (c.op) {
      case 'say': {
        let who = c.who;
        if (c.tag && CHARS.find(x => x.id === who)) applyTag(who, c.tag);
        S.last = { n: nameOf(who), t: fmt(c.text), who }; await say(who, c.text); break;
      }
      case 'bg': setBg(c.a[0] === 'none' ? null : c.a[0] === 'campus' ? CAMPUS[Math.min(3, S.season)] : c.a[0] === 'greenhouse' && S.season === 3 ? 'greenhouse_winter' : c.a[0], c.a[1]); if (!skipping) await sleep(c.a[1] === 'cut' ? 50 : 350); break;
      case 'cg': setCg(c.a[0] === 'off' ? null : c.a[0]); if (c.a[0] !== 'off') { $('tbox').classList.add('hidden'); if (!skipping) await sleep(900); } break;
      case 'show': show(c.a[0], c.a[1] || 'n', c.a[2], c.a[3]); break;
      case 'hide': hide(c.a[0] || 'all'); break;
      case 'emo': emote(c.a[0], c.a[1], c.a[2]); break;
      case 'fx': setFx(c.a[0]); break;
      case 'bgm': S.stage.bgm = c.a[0]; Audio.bgm(c.a[0]); break;
      case 'se': Audio.se(c.a[0]); break;
      case 'wait': if (!skipping) await sleep(+c.a[0] * 1000); break;
      case '+': effect(c.raw); break;
      case 'flag': S.flag[c.a[0]] = c.a[1] === undefined ? true : c.a[1] === 'false' ? false : c.a[1]; break;
      case 'if': { const m = /^(.*?)\s*->\s*(\S+)$/.exec(c.raw); if (m && test(m[1])) { S.scene = resolve(m[2], S.scene); S.pc = 0; } break; }
      case 'goto': S.scene = resolve(c.a[0], S.scene); S.pc = 0; break;
      case 'call': S.stack.push([S.scene, S.pc]); S.scene = resolve(c.a[0], S.scene); S.pc = 0; break;
      case 'return': if (S.stack.length) { const r = S.stack.pop(); S.scene = r[0]; S.pc = r[1]; } break;
      case 'title': await chapterCard(c.raw); break;
      case 'name': await askName(); break;
      case 'week': return hub();
      case 'ending': return ending(c.a[0]);
      case 'dead': return death(c.a[0]);
      case 'resolve': S.scene = resolveEnding(); S.pc = 0; break;
      case 'choice': {
        const at = S.pc - 1, me = S, snap = lite(at), shown = c.list.filter(x => test(x.cond)).map(x => ({ text: fmt(x.text), eff: x.eff, to: x.to, i: c.list.indexOf(x) }));
        if (S.last) { $('tbox').classList.remove('hidden'); if (!$('ttext').textContent) quiet(S.last); }
        const ch = await choose(c.list);
        if (me !== S) return;   // 고르는 사이 다른 저장을 불러옴
        const node = { kind: 'say', when: whenText(), q: S.last ? S.last.t : '', who: S.last ? S.last.n : '', list: shown, pick: shown.findIndex(x => x.i === c.list.indexOf(ch)), s: snap, log: S.log.length };
        S.path.push(node); mark(node, /^die_/.test(ch.to) ? 'dead' : 0);
        effect(ch.eff);
        if (ch.to !== '.') { S.scene = resolve(ch.to, S.scene); S.pc = 0; }
        break;
      }
      default: console.warn('모르는 명령', c.op);
    }
  }
}
function applyTag(who, tag) {
  const parts = tag.split(',').map(s => s.trim()).filter(Boolean);
  let expr = null, kind = null, move = null, outfit = null;
  for (const p of parts) {
    if (MOOD[p]) { [expr, kind, move] = [MOOD[p][0], MOOD[p][1] || kind, MOOD[p][2] || move]; }
    else if (EXPR[p]) expr = p;
    else if (EMOTES.includes(p)) kind = p;
    else if (['hop', 'shake', 'jump', 'sink', 'nod'].includes(p)) move = p;
    else if (p === 'c' || p === 'lab') outfit = p;
    else if (POS[p]) { const sp = S.stage.sp.find(s => s.who === who); if (sp) sp.pos = p; }
  }
  const sp = S.stage.sp.find(s => s.who === who);
  if (!sp) { if (!S.stage.cg) show(who, expr || 'n', undefined, outfit); else return; }
  else { if (expr) sp.expr = expr; if (outfit) sp.casual = outfit === 'c'; drawSprites(); }
  if (kind || move) setTimeout(() => emote(who, kind, move), 30);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function chapterCard(text) {
  return new Promise(res => {
    if (skipping) return res();
    const c = $('chap'); c.innerHTML = rich(fmt(text)).split(' | ').join('<br>'); c.classList.add('on'); Audio.se('chime');
    setTimeout(() => { c.classList.remove('on'); setTimeout(res, 500); }, 2200);
  });
}
function askName() {
  return new Promise(res => {
    const m = $('nameBox'), inp = $('nameIn'); inp.value = S.name; m.classList.remove('hidden'); setTimeout(() => inp.focus(), 50);
    const ok = () => { const v = inp.value.trim().replace(/[<>{}]/g, '').slice(0, 6); S.name = v || '하늘'; m.classList.add('hidden'); Audio.se('choice'); res(); };
    $('nameOk').onclick = ok; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok(); };
  });
}

// ---------------------------------------------------------------- 주간 자유 행동
function hub() {
  S.mode = 'hub'; busy = true; setSkip(false); chrome(false);
  // 계절 진행: 계절마다 3주. 주가 다 되면 계절 메인 이벤트
  if (S.v.stress >= 100) { S.mode = 'story'; S.scene = 'burnout'; S.pc = 0; busy = false; return run(); }
  if (S.week >= 3) {
    S.week = 0; const ev = SEASONS[S.season].after; S.season++;
    S.mode = 'story'; S.scene = ev; S.pc = 0; autosave(); busy = false; return run();
  }
  autosave();
  hide('all'); setCg(null); setFx(null); setBg(SEASONS[S.season].bg);
  Audio.bgm(SEASONS[S.season].bgm);
  $('tbox').classList.add('hidden');
  const H = $('hub'); H.classList.remove('hidden');
  $('hubSeason').innerHTML = `<b>${SEASONS[S.season].name}</b> ${S.week + 1}주차 <span>${'●'.repeat(S.week + 1)}${'○'.repeat(2 - S.week)}</span>`;
  $('hubTip').textContent = SEASONS[S.season].tips[S.week] || ''; $('hubTree').onclick = () => showTree();
  $('hubStats').innerHTML = statBar('연구력', S.v.research, '#4fb6ff') + statBar('스트레스', S.v.stress, S.v.stress >= 70 ? '#ff5b6e' : '#ffb34d');
  $('hubCards').innerHTML = CHARS.map(C => {
    const a = S.v[C.id], h = Math.max(0, Math.min(5, Math.floor(a / 8))), nextTier = TIER[S.tier[C.id]], ready = nextTier && a >= nextTier.aff && S.season >= nextTier.season;
    return `<button type="button" class="card" data-c="${C.id}" style="--c:${C.color}"><div class="face" style="background-image:url(${IMG}ch/${C.id}_neutral.webp)"></div><b>${C.name}</b><small>${LOCS[C.id]}</small><i class="hearts">${'♥'.repeat(h)}<em>${'♥'.repeat(5 - h)}</em></i>${ready ? '<span class="ev">이벤트!</span>' : ''}</button>`;
  }).join('') + `<button type="button" class="card act" data-c="study"><div class="ic" style="color:#4fa6e8">${BioIcon.svg('flask')}</div><b>연구에 몰두</b><small>연구력 ↑↑ · 스트레스 ↑</small></button><button type="button" class="card act" data-c="rest"><div class="ic" style="color:#c98a5a">${BioIcon.svg('coffee')}</div><b>푹 쉬기</b><small>스트레스 ↓↓</small></button>`;
  H.querySelectorAll('.card').forEach(b => b.onclick = () => { Audio.se('choice'); H.classList.add('hidden');
    const ids = CHARS.map(c => c.id).concat('study', 'rest'), node = { kind: 'hub', when: `${SEASONS[S.season].name} ${S.week + 1}주차`, q: '이번 주를 누구와, 어떻게 보낼까?', who: '', list: ids.map(id => ({ id, text: id === 'study' ? '연구에 몰두' : id === 'rest' ? '푹 쉬기' : CHARS.find(c => c.id === id).name })), pick: ids.indexOf(b.dataset.c), s: lite(S.pc), log: S.log.length };
    S.path.push(node); mark(node); pick(b.dataset.c); });
}
function statBar(n, v, c) { return `<div class="sb"><span>${n}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${v}</em></div>`; }
function pick(id) {
  S.mode = 'story'; busy = false;
  S.week++;
  if (id === 'study') { S.scene = 'act_study' + (1 + Math.floor(Math.random() * 4)); S.pc = 0; return run(); }
  if (id === 'rest') { S.scene = 'act_rest' + (1 + Math.floor(Math.random() * 4)); S.pc = 0; return run(); }
  const t = S.tier[id], T = TIER[t];
  if (T && S.v[id] >= T.aff && S.season >= T.season && SCENES[`${id}_t${t + 1}`]) { S.tier[id]++; S.scene = `${id}_t${t + 1}`; }
  else { const k = S.small[id] % 4; S.small[id]++; S.scene = `${id}_s${k + 1}`; if (!SCENES[S.scene]) S.scene = `${id}_s1`; }
  S.pc = 0; effect('stress-4'); return run();
}

// ---------------------------------------------------------------- 엔딩
function resolveEnding() {
  const v = S.v, f = S.flag, who = f.final;
  // 1) 되돌리지 않은 위험한 선택은 무엇보다 먼저 결과로 돌아온다
  if (f.leak) return 'end_b02';
  if (f.mutant) return 'end_b06';
  if (f.vial) return 'end_b04';
  if (f.cage) return 'end_b03';
  if (v.stress >= 90) return 'end_n09';
  // 2) 마지막 밤에 고른 사람
  if (who === 'seoyeon') return f.loveSeoyeon ? (f.secretLove ? 'end_n05' : 'end_n01') : 'end_n07';
  if (who === 'doyun') return f.loveDoyun ? 'end_n02' : 'end_n08';
  if (who === 'chaerin') return 'end_n11';
  if (who === 'sua') return 'end_n12';
  if (who === 'siwoo') return 'end_n13';
  if (who === 'jaehyun') return 'end_n14';
  if (who === 'all') {
    if (CHARS.every(c => v[c.id] >= 6) && CHARS.reduce((a, c) => a + v[c.id], 0) >= 60) return 'end_n15';
    if (v.seoyeon >= 14 && v.doyun >= 14) return 'end_n06';
    return 'end_n00';
  }
  // 3) 혼자 남은 밤 — 연구 · 비밀 · 진로
  if (f.vaultOpen && v.secret >= 3) return 'end_n10';
  if (v.research >= 70 && v.ethics >= 4) return 'end_n04';
  if (v.research >= 70) return 'end_n03';
  if (f.startup && v.research >= 40) return 'end_n16';
  if (f.noSeoyeon) return 'end_n07';
  if (f.noDoyun) return 'end_n08';
  return 'end_n00';
}
const isBad = E => E.kind === 'bad';
function ending(id) {
  busy = true; setSkip(false); chrome(false);
  const E = ENDINGS.find(e => e.id === id) || ENDINGS[0], first = !G.end[id], bad = isBad(E), at = causeOf(id);
  if (first) G.end[id] = Date.now(); if (S.path.length) { mark(S.path[S.path.length - 1]); if (bad && at >= 0) mark(S.path[at], 'bad'); } saveG();
  store.set('loveLabSave_auto', null);
  const n = Object.keys(G.end).length, info = { kind: bad ? 'bad' : 'end', title: E.title, img: E.cg };
  $('tbox').classList.add('hidden'); hide('all');
  const box = $('endBox'); box.className = '';
  box.innerHTML = `<div class="et ${E.kind === 'hidden' ? 'hid' : E.kind}">${{ bad: 'BAD END', true: 'TRUE END', secret: 'SECRET END', hidden: 'HIDDEN END' }[E.kind] || 'END'}</div><h2>${E.title}</h2><p>${fmt(E.line)}</p>${bad && at >= 0 ? cause(S.path[at]) : ''}<div class="ec">${first ? '<b>새 엔딩!</b> ' : ''}엔딩 수집 <b>${n}</b> / ${ENDINGS.length}</div><div class="eb"><button type="button" class="bt y" id="endTree">선택 계통도</button><button type="button" class="bt" id="endTitle">타이틀로</button><button type="button" class="bt" id="endList">엔딩 목록</button></div>`;
  Audio.bgm(bad ? 'sad' : 'ending'); Audio.se(bad ? 'gloom' : 'chime');
  const me = S;
  $('endTree').onclick = () => showTree(bad ? at : -1, info);
  $('endTitle').onclick = () => { box.classList.add('hidden'); title(); };
  $('endList').onclick = () => { box.classList.add('hidden'); title(); openEndings(); };
  setTimeout(() => {
    if (!window.BioGoal || S !== me) return;
    BioGoal.result('love-lab', n, { text: `엔딩 ${n}/${ENDINGS.length}개 수집`, rank: { v: BioGoal.key([[n, 64, 1], [ENDINGS.filter(e => e.kind === 'true' && G.end[e.id]).length, 16, 1]]), f: { endings: `${n}/${ENDINGS.length}`, true: ENDINGS.filter(e => e.kind === 'true' && G.end[e.id]).length, last: E.title } } });
  }, 2500);
}
const cause = n => `<div class="why"><small>${n.when} · 운명을 가른 선택</small><span>${rich(nodeText(n.q))}</span><b>${rich(n.list[n.pick].text)}</b></div>`;
// 사망: 어떤 갈림길에서 무엇을 골라 죽었는지 보여 주고, 갈림길을 골라 다시 시작
function death(id) {
  busy = true; setSkip(false); chrome(false);
  const D = DEATHS.find(d => d.id === id), first = !G.dead[id], at = S.path.length - 1, n = S.path[at]; G.dead[id] = (G.dead[id] || 0) + 1; mark(n, 'dead');
  $('tbox').classList.add('hidden'); setFx(null); flash('#a00018');
  // 이어하기 = 죽기 직전 갈림길
  const back = JSON.parse(JSON.stringify(n.s)); back.path = S.path.slice(0, at); back.log = S.log.slice(0, n.log); back.t = Date.now(); store.set('loveLabSave_auto', JSON.parse(JSON.stringify(back)));
  const box = $('endBox'), all = Object.keys(G.dead).length; box.className = 'dead';
  box.innerHTML = `<div class="et bad">사망</div><h2>${D.title}</h2>${cause(n)}<p class="tip">${D.tip}</p><div class="ec">${first ? '<b>새 사망 기록</b> ' : ''}${all} / ${DEATHS.length}</div><div class="eb"><button type="button" class="bt y" id="deadBack">이 선택으로 돌아가기</button><button type="button" class="bt" id="deadTree">선택 계통도</button><button type="button" class="bt" id="endTitle">타이틀로</button></div>`;
  Audio.se('gloom');
  $('deadBack').onclick = () => { Audio.se('choice'); restartAt(at); };
  $('deadTree').onclick = () => showTree(at, { kind: 'dead', title: D.title, img: id });
  $('endTitle').onclick = () => { box.classList.add('hidden'); title(); };
}

// ---------------------------------------------------------------- 저장 · 불러오기
function snapshot() { return JSON.parse(JSON.stringify(Object.assign({}, S, { t: Date.now() }))); }
function autosave() { if (S) store.set('loveLabSave_auto', snapshot()); }
function slotInfo(k) { const s = store.get('loveLabSave_' + k, null); return s ? `${SEASONS[Math.min(3, s.season)].name} ${s.week + 1}주 · ${s.name} · ${new Date(s.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '비어 있음'; }
function openSave(mode) {
  const M = $('saveBox');
  M.innerHTML = `<h3>${mode === 'save' ? '저장하기' : '불러오기'}</h3>` + ['auto', 1, 2, 3, 4, 5].map(k => `<button type="button" class="slot" data-k="${k}" ${mode === 'save' && k === 'auto' ? 'disabled' : ''}><b>${k === 'auto' ? '자동' : k}</b><span>${slotInfo(k)}</span>${store.get('loveLabSave_' + k, null) && store.get('loveLabSave_' + k).stage.bg ? `<img src="${IMG}th/${store.get('loveLabSave_' + k).stage.cg || store.get('loveLabSave_' + k).stage.bg}.webp" alt="">` : ''}</button>`).join('') + '<button type="button" class="bt" id="saveX">닫기</button>';
  M.classList.remove('hidden');
  M.querySelectorAll('.slot').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (mode === 'save') { if (S.mode === 'hub' || waiting) { const snap = snapshot(); if (S.mode !== 'hub') snap.pc = Math.max(0, snap.pc - 1); store.set('loveLabSave_' + k, snap); toast('저장했어요'); openSave('save'); } else toast('대사가 다 나온 뒤에 저장할 수 있어요'); }
    else { const s = store.get('loveLabSave_' + k, null); if (!s) return; M.classList.add('hidden'); load(s); }
  });
  $('saveX').onclick = () => M.classList.add('hidden');
}
function load(s) {
  $('title').classList.add('hidden'); $('hub').classList.add('hidden'); $('endBox').classList.add('hidden'); $('choices').classList.add('hidden');
  S = s; S.stack = S.stack || []; S.path = S.path || []; S.log = S.log || []; $('ttext').innerHTML = '';
  $('treeBox').classList.add('hidden'); $('chap').classList.remove('on');
  // 화면 되살리기
  const st = S.stage; $('sprites').innerHTML = '';
  setBg(st.bg, 'cut'); setCg(st.cg); setFx(st.fx); drawSprites(); Audio.bgm(st.bgm);
  clearInterval(typing); typing = null; waiting = null;
  if (S.mode === 'hub') hub(); else run();
}

// ---------------------------------------------------------------- 타이틀 · 앨범 · 엔딩 목록 · 설정 · 기록
function title() {
  $('treeBox').classList.add('hidden');
  S = null; chrome(false); setSkip(false); autoOn = false; $('bAuto').classList.remove('on');
  $('title').classList.remove('hidden'); $('hub').classList.add('hidden'); $('tbox').classList.add('hidden'); $('choices').classList.add('hidden');
  $('sprites').innerHTML = ''; $('cg').classList.remove('on');
  S = freshState(); setBg('campus_cherry_blossom', 'cut'); setFx('petals'); S = null;
  const n = Object.keys(G.end).length;
  $('tEnd').textContent = `엔딩 ${n}/${ENDINGS.length} · 사망 ${Object.keys(G.dead).length}/${DEATHS.length}`;
  $('tCont').disabled = !store.get('loveLabSave_auto', null);
  Audio.bgm('title');
}
function newGame() { $('title').classList.add('hidden'); S = freshState(); S.play = 1; $('sprites').innerHTML = ''; run(); }
function openGallery() {
  const M = $('galBox'), all = [...new Set(ENDINGS.filter(e => e.cg).map(e => e.cg).concat(['e01', 'e02', 'e03', 'e04', 'e05', 'e06', 'e07', 'e08', 'e09', 'e10', 'e11', 'e12', 'e13', 'e14', 'e15', 'e16', 'd01', 'd02', 'd03', 'd04', 'x01', 'x02', 'x03', 'x04', 'x05', 'x06']).concat(DEATHS.map(d => d.id)))].sort();
  M.innerHTML = `<h3>앨범 <small>${all.filter(k => G.cg.includes(k)).length} / ${all.length}</small></h3><div class="gal">${all.map(k => G.cg.includes(k) ? `<button type="button" data-k="${k}"><img src="${IMG}th/${k}.webp" alt=""></button>` : '<button type="button" class="lock" disabled>?</button>').join('')}</div><button type="button" class="bt" id="galX">닫기</button>`;
  M.classList.remove('hidden');
  M.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const v = $('viewer'); v.innerHTML = `<img src="${IMG}cg/${b.dataset.k}.webp" alt="">`; v.classList.remove('hidden'); v.onclick = () => v.classList.add('hidden'); });
  $('galX').onclick = () => M.classList.add('hidden');
}
function openEndings() {
  const M = $('galBox'), n = Object.keys(G.end).length;
  M.innerHTML = `<h3>엔딩 목록 <small>${n} / ${ENDINGS.length}</small></h3><div class="elist">${ENDINGS.map((E, i) => G.end[E.id] ? `<div class="e ${E.kind === 'hidden' ? 'hid' : E.kind}"><img src="${IMG}th/${E.cg || 'campus_cherry_blossom'}.webp" alt=""><b>${String(i + 1).padStart(2, '0')}. ${E.title}</b><small>${E.kind === 'bad' ? '배드' : E.kind === 'true' ? '트루' : E.kind === 'secret' ? '시크릿' : E.kind === 'hidden' ? '히든' : '노멀'}</small></div>` : `<div class="e lock"><div class="q">?</div><b>${String(i + 1).padStart(2, '0')}. ???</b><small>힌트: ${E.hint}</small></div>`).join('')}</div><button type="button" class="bt y" id="toDead">사망 기록 ${Object.keys(G.dead).length} / ${DEATHS.length}</button><button type="button" class="bt" id="galX">닫기</button>`;
  M.classList.remove('hidden'); $('galX').onclick = () => M.classList.add('hidden'); $('toDead').onclick = openDeaths;
}
function openDeaths() {
  const M = $('galBox');
  M.innerHTML = `<h3>사망 기록 <small>${Object.keys(G.dead).length} / ${DEATHS.length}</small></h3><div class="elist">${DEATHS.map((D, i) => G.dead[D.id] ? `<div class="e bad"><img src="${IMG}th/${D.id}.webp" alt=""><b>${String(i + 1).padStart(2, '0')}. ${D.title}</b><small>${D.where} · ${G.dead[D.id]}번 · ${D.tip}</small></div>` : `<div class="e lock"><div class="q">?</div><b>${String(i + 1).padStart(2, '0')}. ???</b><small>${D.where}</small></div>`).join('')}</div><div class="eb2"><button type="button" class="bt y" id="toEnd">엔딩 목록</button><button type="button" class="bt" id="galX">닫기</button></div>`;
  $('toEnd').onclick = openEndings; $('galX').onclick = () => M.classList.add('hidden');
}
function openLog() {
  if (!S) return; const M = $('logBox');
  M.innerHTML = `<h3>지난 대사</h3><div class="lg">${S.log.map(l => `<p>${l.n ? `<b style="color:${l.c || '#cfd3ff'}">${l.n}</b>` : ''}${rich(l.t)}</p>`).join('')}</div><button type="button" class="bt" id="logX">닫기</button>`;
  M.classList.remove('hidden'); const lg = M.querySelector('.lg'); lg.scrollTop = lg.scrollHeight; $('logX').onclick = () => M.classList.add('hidden');
}
function openOpt() {
  const M = $('optBox'), o = G.opt;
  M.innerHTML = `<h3>설정</h3><label>글자 속도 <input type="range" id="oSp" min="10" max="100" value="${o.speed}"></label><label>자동 넘김 대기 <input type="range" id="oAu" min="0.5" max="4" step="0.1" value="${o.auto}"></label><label>소리 크기 <input type="range" id="oVo" min="0" max="1" step="0.05" value="${o.vol}"></label><label class="ck"><input type="checkbox" id="oBg" ${o.bgmOn ? 'checked' : ''}> 배경음악</label><button type="button" class="bt" id="optX">닫기</button>`;
  M.classList.remove('hidden');
  const upd = () => { o.speed = +$('oSp').value; o.auto = +$('oAu').value; o.vol = +$('oVo').value; o.bgmOn = $('oBg').checked; Audio.setVol(o.vol, o.bgmOn); saveG(); };
  M.querySelectorAll('input').forEach(i => i.oninput = upd);
  $('optX').onclick = () => M.classList.add('hidden');
}
function setSkip(on) { skipping = on; $('bSkip').classList.toggle('on', on); if (on && waiting) waiting(); }
let toastT = null;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1800); }

// ---------------------------------------------------------------- 입력
const anyModal = () => ['treeBox', 'saveBox', 'galBox', 'logBox', 'optBox', 'nameBox', 'viewer'].some(id => !$(id).classList.contains('hidden'));
$('stage').addEventListener('click', e => {
  Audio.unlock();
  if (e.target.closest('button,input,.modal,#hub,#title,#endBox')) return;
  if (anyModal()) return;
  if (!$('choices').classList.contains('hidden')) return;
  if ($('tbox').classList.contains('hidden') && S && S.stage.cg && waiting == null && !typing) return;
  if ($('tbox').classList.contains('hidden') && S && waiting) { $('tbox').classList.remove('hidden'); return; }
  advance();
});
addEventListener('keydown', e => {
  Audio.unlock();
  if (anyModal()) { if (e.key === 'Escape') ['treeBox', 'saveBox', 'galBox', 'logBox', 'optBox', 'viewer'].forEach(id => $(id).classList.add('hidden')); return; }
  if (!S || S.mode !== 'story') return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); }
  if (e.key === 'Control' && !e.repeat) setSkip(true);
  if (e.key === 'h' || e.key === 'H') $('tbox').classList.toggle('hidden');
});
addEventListener('keyup', e => { if (e.key === 'Control') setSkip(false); });
$('stage').addEventListener('wheel', e => { if (e.deltaY < 0 && S && !anyModal()) openLog(); }, { passive: true });
$('bLog').onclick = e => { e.stopPropagation(); openLog(); };
$('bTree').onclick = e => { e.stopPropagation(); showTree(); };
$('bAuto').onclick = e => { e.stopPropagation(); autoOn = !autoOn; $('bAuto').classList.toggle('on', autoOn); if (autoOn && waiting && !typing) setTimeout(() => waiting && waiting(), 500); };
$('bSkip').onclick = e => { e.stopPropagation(); setSkip(!skipping); };
$('bSave').onclick = e => { e.stopPropagation(); if (S) openSave('save'); };
$('bLoad').onclick = e => { e.stopPropagation(); openSave('load'); };
$('bOpt').onclick = e => { e.stopPropagation(); openOpt(); };
$('bHide').onclick = e => { e.stopPropagation(); $('tbox').classList.toggle('hidden'); };
$('bMenu').onclick = e => { e.stopPropagation(); if (confirm('타이틀로 돌아갈까요? (자동 저장된 곳부터 이어할 수 있어요)')) { autosave(); title(); } };
$('tNew').onclick = () => { Audio.unlock(); Audio.se('choice'); newGame(); };
$('tCont').onclick = () => { Audio.unlock(); const s = store.get('loveLabSave_auto', null); if (s) load(s); };
$('tLoad').onclick = () => { Audio.unlock(); openSave('load'); };
$('tGal').onclick = () => { Audio.unlock(); openGallery(); };
$('tEndB').onclick = () => { Audio.unlock(); openEndings(); };
$('tOpt').onclick = () => { Audio.unlock(); openOpt(); };
$('tExit').onclick = () => { location.href = '../index.html'; };
document.addEventListener('visibilitychange', () => Audio.pause(document.hidden));
Audio.setVol(G.opt.vol, G.opt.bgmOn);

title();
// 시험용
window.LL = { DEATHS, restartAt, showTree, causeOf, advance, setSkip, choices: () => curChoices, SCENES, get S() { return S; }, set S(v) { S = v; }, test, effect, resolveEnding, ENDINGS, G, run, hub, pick, load, freshState, fmt };
