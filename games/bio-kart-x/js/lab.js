// AI 학습 연구소: 세대마다 30대가 함께 달리는 모습 · 성장 그래프 · 신경망 · 3D 대결
import { MAPS, THEMES } from './maps.js';
import { buildLayout, moverAt, CAR } from './layout.js';
import { LabHost, POP, NI, NH, NO, EYES, IN_NAMES, OUT_NAMES, okBrain, upBrain, traceRun } from './brain.js';

const KEY = 'biokartx_lab_', TAU = Math.PI * 2;
const COL = { lead: '#ffc21f', old: '#2f8dff', kid: '#ff7fa6', line: '#22306b' };
export const labLoad = id => { try { const s = JSON.parse(localStorage.getItem(KEY + id) || 'null'); if (s && s.best) { s.best.w = upBrain(s.best.w); (s.marks || []).forEach(m => { m.w = upBrain(m.w); }); } return s && s.best && okBrain(s.best.w) ? { ...s, hist: Array.isArray(s.hist) ? s.hist : [], marks: (s.marks || []).filter(m => okBrain(m.w)) } : null; } catch (e) { return null; } };

export function initLab({ S, save, $, audio, toast, confirmBox, segBind, startRace, me, pickMap }) {
  let worker = null, host = null, timer = 0, on = false, speed = 4, open = false, map = null, geo = null, snap = null, base = 0, baseHits = 0, trace = null, hist = [], data = null, follow = 0, saidWin = false;
  const cv = $('lbCv'), gx = cv.getContext('2d'), gc = $('lbGraph'), nc = $('lbNet');
  const cam = { x: 0, y: 0, k: 1, init: false };
  const send = m => { if (worker) worker.postMessage(m); else if (host) host.msg(m, MAPS); };

  // ---------------------------------------------------------------- 계산 담당 켜고 끄기
  function boot() {
    stop();
    const local = () => { if (worker) { worker.terminate(); worker = null; } if (host) return; host = new LabHost(got); const clock = () => performance.now(); timer = setInterval(() => host && host.pump(clock(), 9, clock), 16); init(); };
    try {
      worker = new Worker(new URL('./lab-worker.js', import.meta.url), { type: 'module' });
      const w = worker, late = setTimeout(() => { if (worker === w && open) local(); }, 6000);
      worker.onmessage = e => { if (worker !== w) return; if (e.data.t === 'hello') { clearTimeout(late); init(); } else got(e.data); };
      worker.onerror = () => { clearTimeout(late); if (worker === w && open) local(); };
    } catch (e) { worker = null; local(); }
  }
  function stop() { if (worker) worker.terminate(); worker = null; host = null; clearInterval(timer); }
  function init() { $('lbSay').textContent = '연습장을 준비하고 있어요…'; ready(false); send({ t: 'speed', v: speed }); send({ t: 'init', id: map.id, save: data }); }
  const ready = v => { $('lbRun').disabled = !v; };

  function got(m) {
    if (!open || !map) return;
    if (m.t === 'ready') {
      if (m.id !== map.id) return;
      base = m.base; baseHits = m.baseHits || 0; if (m.save) { data = m.save; keep(); } hist = m.hist.slice(); saidWin = !!(data && data.best.time && data.best.time < base); ready(true); stats(); graph();
      say(data ? `${data.gen}세대까지 배운 AI가 있어요. 이어서 학습할 수 있어요.` : '아직 아무것도 모르는 카트 30대예요. 학습을 시작해 보세요!');
    } else if (m.t === 'snap') { snap = m; if (!on) draw(); }
    else if (m.t === 'gen') {
      const r = m.res, had = data && data.best.time; hist.push(r); if (hist.length > 400) hist.shift();
      if (m.save) { data = m.save; keep(); }
      const t = data && data.best.time;
      if (t && !had) { say(`${r.gen}세대: 어느 자리에서 출발해도 완주하는 AI가 나왔어요!`, 1); audio.play('gauge'); }
      else if (t && base && t < base && !saidWin) { saidWin = true; say(`${r.gen}세대: 기본 AI보다 빨라졌어요!`, 1); audio.play('miniP'); }
      else if (performance.now() > hold) say(r.done ? `${r.gen}세대: ${POP}대 중 ${r.done}대가 완주했어요.` : `${r.gen}세대: 가장 멀리 간 카트가 코스의 ${Math.round(r.best * 100)}%까지 갔어요.`);
      stats(); graph();
    }
  }
  function keep() { try { localStorage.setItem(KEY + map.id, JSON.stringify(data)); } catch (e) {} }
  let hold = 0;
  function say(t, big) { const e = $('lbSay'); e.textContent = t; e.classList.toggle('big', !!big); if (big) hold = performance.now() + 4000; else hold = 0; }

  function stats() {
    const l = hist[hist.length - 1], b = data && data.best;
    $('lbGen').textContent = l ? l.gen : 0;
    $('lbDone').textContent = l ? l.done : 0;
    $('lbTime').textContent = b && b.time ? b.time.toFixed(2) + '초' : '-';
    $('lbBase').textContent = base ? base.toFixed(2) + '초' : '-';
    $('lbTimeS').textContent = '최고 AI 한 바퀴' + (b && b.time && b.hits != null ? ` · 벽 ${b.hits.toFixed(1)}번` : ''); $('lbBaseS').textContent = '기본 AI 한 바퀴' + (base ? ` · 벽 ${baseHits.toFixed(1)}번` : ''); $('lbFilm').disabled = !(b && b.time && b.run);
    $('lbTime').parentNode.classList.toggle('win', !!(b && b.time && base && b.time < base));
    $('lbDuel').disabled = $('lbShow').disabled = !b; $('lbReset').disabled = !b && !hist.length;
    $('lbRun').textContent = on ? '잠깐 멈춤' : hist.length ? '이어서 학습' : '학습 시작'; $('lbRun').className = on ? 'sec' : 'go';
  }
  function run(v) { on = v; send({ t: 'run', on: v }); stats(); }

  // ---------------------------------------------------------------- 코스 그림
  function buildGeo() {
    const Y = buildLayout(map), P = Y.S, th = THEMES[map.theme], CH = 14, chunks = [];
    const strip = (Q, a, b, loop, side) => {
      const edge = (i, s, w) => { i = loop ? (i + Q.N) % Q.N : Math.min(Q.N - 1, i); const e = side || !Y.S.extR ? 0 : (s > 0 ? P.extR[i] : P.extL[i]); const W = s * (Q.w[i] + e + w); return [Q.px[i] + Q.rx[i] * W, Q.pz[i] + Q.rz[i] * W]; };
      for (let i = a; i < b; i += CH) {
        const n = Math.min(b, i + CH), poly = (w, o = 0) => { const p = new Path2D(), i0 = loop || i > a ? i - o : i, n0 = loop || n < b ? n + o : n; for (let k = i0; k < n0; k += 2) p[k === i0 ? 'moveTo' : 'lineTo'](...edge(k, 1, w)); p.lineTo(...edge(n0, 1, w)); p.lineTo(...edge(n0, -1, w)); for (let k = n0; k > i0; k -= 2) p.lineTo(...edge(k, -1, w)); p.lineTo(...edge(i0, -1, w)); p.closePath(); return p; };
        const mid = new Path2D(); for (let k = i; k <= n; k += 2) { const q = loop ? k % Q.N : Math.min(k, Q.N - 1); mid[k === i ? 'moveTo' : 'lineTo'](Q.px[q], Q.pz[q]); }
        const q = i % Q.N; chunks.push({ y: Q.py[q], x: Q.px[q], z: Q.pz[q], gap: !!(Q.f[q] & 2), a: poly(1.5), c: poly(0.9, 1), b: poly(0, 2), mid });
      }
    };
    strip(P, 0, P.N, true, false);
    for (const b of Y.branches) if (!b.fly) strip(b.S, b.ga, b.gb, false, true);
    chunks.sort((a, b) => a.y - b.y);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const c of chunks) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); z0 = Math.min(z0, c.z); z1 = Math.max(z1, c.z); }
    const f0 = Y.frame(0, {});
    // 땅 무늬와 세포 덤불 (길은 피해서)
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pat = [], bush = [], near = (x, z, r) => chunks.some(c => Math.abs(c.x - x) < r && Math.abs(c.z - z) < r), bw = x1 - x0 + 500, bh = z1 - z0 + 500;
    for (let i = 0; i < bw * bh / 5200; i++) { const x = x0 - 250 + R() * bw, z = z0 - 250 + R() * bh; pat.push([x, z, 9 + R() * 20, 0.55 + R() * 0.4, R() * 3]); }
    for (let i = 0; i < bw * bh / 1500; i++) { const x = x0 - 250 + R() * bw, z = z0 - 250 + R() * bh, r = 2.6 + R() * 3.4; if (!near(x, z, 21 + r)) bush.push([x, z, r]); }
    geo = { Y, th, chunks, box: [x0 - 24, z0 - 24, x1 + 24, z1 + 24], line: [f0.px - f0.rx * f0.w, f0.pz - f0.rz * f0.w, f0.px + f0.rx * f0.w, f0.pz + f0.rz * f0.w], pat, bush, cache: null };
    cam.init = false;
  }
  function road(g, k, view) {
    const th = geo.th, out = (x, z, r) => view && (Math.abs(x - view.x) > view.w + r || Math.abs(z - view.y) > view.h + r); g.lineJoin = 'round';
    g.fillStyle = th.ground2; g.globalAlpha = 0.4; for (const [x, z, r, e, a] of geo.pat) if (!out(x, z, r)) { g.beginPath(); g.ellipse(x, z, r, r * e, a, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (const [x, z, r] of geo.bush) if (!out(x, z, r)) { g.fillStyle = 'rgba(34,48,107,.16)'; g.beginPath(); g.arc(x + r * 0.35, z + r * 0.45, r, 0, TAU); g.fill(); g.fillStyle = th.ground2; g.strokeStyle = 'rgba(34,48,107,.55)'; g.lineWidth = 0.5; g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - r * 0.3, z - r * 0.3, r * 0.42, 0, TAU); g.fill(); }
    for (const c of geo.chunks) {
      if (view && (Math.abs(c.x - view.x) > view.w || Math.abs(c.z - view.y) > view.h)) continue;
      if (c.gap) { g.globalAlpha = 0.28; g.fillStyle = th.road; g.fill(c.b); g.globalAlpha = 1; continue; }
      g.fillStyle = COL.line; g.fill(c.a); g.fillStyle = th.curb[0]; g.fill(c.c); g.fillStyle = th.road; g.fill(c.b);
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = Math.max(0.35, 1 / k); g.setLineDash([3, 5]); g.stroke(c.mid); g.setLineDash([]);
    }
    const [a, b, c, d] = geo.line; g.lineCap = 'butt'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([1.5, 1.5]); g.strokeStyle = '#111'; g.stroke(); g.setLineDash([]);
    const f = {}; for (const p of geo.Y.pads) { geo.Y.at(p, f); const x = f.px + f.rx * p.d, z = f.pz + f.rz * p.d; g.save(); g.translate(x, z); g.rotate(Math.atan2(f.tz, f.tx)); g.strokeStyle = '#ffd83f'; g.lineWidth = 1; for (const o of [-1.6, 0, 1.6]) { g.beginPath(); g.moveTo(o - 0.8, -1.5); g.lineTo(o + 0.8, 0); g.lineTo(o - 0.8, 1.5); g.stroke(); } g.restore(); }
  }
  // 위에서 본 카트
  function kart(g, x, z, a, sc, col, st) {
    g.save(); g.translate(x, z); g.rotate(a); g.scale(sc, sc);
    if (st === 3) { g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(-1.3, -0.45); g.lineTo(-3 - Math.random(), 0); g.lineTo(-1.3, 0.45); g.fill(); }
    if (st === 2) { g.fillStyle = 'rgba(255,255,255,.75)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(-1.7 - Math.random() * 0.5, s * 0.8, 0.45, 0, TAU); g.fill(); } }
    g.fillStyle = '#1b2348'; for (const u of [-0.85, 0.85]) for (const s of [-1, 1]) g.fillRect(u - 0.42, s * 0.88 - 0.24, 0.84, 0.48);
    g.fillStyle = col; g.strokeStyle = COL.line; g.lineWidth = 0.2; g.beginPath(); g.moveTo(1.75, -0.3); g.quadraticCurveTo(1.95, 0, 1.75, 0.3); g.lineTo(0.7, 0.72); g.lineTo(-1.25, 0.72); g.quadraticCurveTo(-1.5, 0, -1.25, -0.72); g.lineTo(0.7, -0.72); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-0.25, 0, 0.45, 0, TAU); g.fill(); g.stroke(); g.fillStyle = COL.line; g.fillRect(-1.5, -0.8, 0.28, 1.6);
    g.restore();
  }
  function fit(c) { const r = c.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * q), h = Math.round(r.height * q); if (!w || !h) return 0; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; if (c === cv && geo) geo.cache = null; } return q; }
  function draw() {
    const q = fit(cv); if (!q || !geo) return;
    const g = gx, W = cv.width, H = cv.height, [x0, z0, x1, z1] = geo.box, top = 46 * q, bot = 40 * q, all = Math.min(W / (x1 - x0), (H - top - bot) / (z1 - z0)), oy = (bot - top) / 2 / all, sn = snap, A = sn && sn.cars, li = sn ? sn.lead * 6 : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = geo.th.ground; g.fillRect(0, 0, W, H);
    let k = all, cx = (x0 + x1) / 2, cy = (z0 + z1) / 2 + oy;
    if (follow === 1 && sn) { k = Math.max(all, Math.min(W, H) / 95); cx = A[li]; cy = A[li + 1]; }
    if (!cam.init) { cam.x = cx; cam.y = cy; cam.k = k; cam.init = true; } else { const e = follow === 1 ? 0.14 : 0.2; cam.x += (cx - cam.x) * e; cam.y += (cy - cam.y) * e; cam.k += (k - cam.k) * e; }
    k = cam.k; const T = () => g.setTransform(k, 0, 0, k, W / 2 - cam.x * k, H / 2 - cam.y * k);
    if (follow !== 1 && Math.abs(k / all - 1) < 0.01) {      // 전체 보기는 코스를 한 번만 그려 둠
      if (!geo.cache) { const c = document.createElement('canvas'); c.width = W; c.height = H; const h = c.getContext('2d'); h.setTransform(all, 0, 0, all, W / 2 - (x0 + x1) / 2 * all, H / 2 - ((z0 + z1) / 2 + oy) * all); road(h, all); geo.cache = c; }
      k = cam.k = all; cam.x = (x0 + x1) / 2; cam.y = (z0 + z1) / 2 + oy; g.drawImage(geo.cache, 0, 0); T();
    } else { T(); road(g, k, { x: cam.x, y: cam.y, w: W / 2 / k + 20, h: H / 2 / k + 20 }); }
    if (follow === 2) { build(g, k, q); $('lbLive').textContent = trace ? `${data.best.gen}세대 1등의 맵 빌드 · ${(data.best.time).toFixed(2)}초` : '완주한 AI가 나오면 보여요'; net(); return; }
    if (!sn) return;
    // 움직이는 장치
    const f = {}; for (const m of geo.Y.movers) { if (/belt|wind|goo/.test(m.type)) continue;
      if (m.type === 'train') {      // 급행열차: 선로와 칸
        const r = m.rail, H = (sn.time + r.ph) * r.v, S = Math.round(r.cyc / CAR); g.lineCap = 'butt'; g.strokeStyle = 'rgba(90,100,125,.55)'; g.lineWidth = 2.2; g.beginPath(); for (let u = 0; u <= r.L; u += 6) { const q = r.frame(u); u ? g.lineTo(q.x, q.z) : g.moveTo(q.x, q.z); } g.stroke();
        for (let j = Math.ceil((H - r.L) / CAR); j <= H / CAR - 1; j++) { const e = ((j % S) + S) % S; if (e >= r.cars) continue; const a = r.frame(H - j * CAR - 0.4), b = r.frame(H - (j + 1) * CAR + 0.4); g.strokeStyle = e ? '#8c1f2b' : '#d99a16'; g.lineWidth = 7; g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.stroke(); } continue;
      }
      moverAt(m, sn.time);
      if (m.type === 'cross') { const q = geo.Y.at({ br: null, s: m.s }, f); for (let i = 0; m.on && i < m.cars; i++) { const a = (m.h - i * 9 - 0.3) * m.dir, b = (m.h - i * 9 - 8.7) * m.dir; if (Math.abs(a + b) / 2 > m.span + 5) continue; g.lineCap = 'butt'; g.strokeStyle = i ? '#3c5f66' : '#d99a16'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.px + q.rx * a, q.pz + q.rz * a); g.lineTo(q.px + q.rx * b, q.pz + q.rz * b); g.stroke(); } continue; }
      geo.Y.at({ br: m.br, bs: (m.bs || 0) + m.cs, s: m.s + m.cs }, f); g.globalAlpha = m.on ? 1 : 0.4; g.fillStyle = '#b04bff'; g.strokeStyle = COL.line; g.lineWidth = 0.4; g.beginPath(); g.arc(f.px + f.rx * (m.d + m.cd), f.pz + f.rz * (m.d + m.cd), Math.max(m.r, 3.5 * q / k), 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1; }
    const sc = Math.max(1.15, 5.2 * q / k), n = A.length / 6;
    // 멈춘 자리
    g.lineCap = 'round'; for (let i = 0; i < n; i++) if (!A[i * 6 + 3]) { const x = A[i * 6], z = A[i * 6 + 1], r = sc * 0.8; g.strokeStyle = 'rgba(34,48,107,.75)'; g.lineWidth = sc * 0.55; g.beginPath(); g.moveTo(x - r, z - r); g.lineTo(x + r, z + r); g.moveTo(x + r, z - r); g.lineTo(x - r, z + r); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = sc * 0.25; g.stroke(); }
    // 1등의 눈: 앞길을 보는 다섯 지점
    const live = A[li + 3] > 0 && A[li + 3] < 4;
    if (follow === 1 && live) { const c = geo.Y; g.lineWidth = 0.35; EYES.forEach((e, i) => { c.frame(sn.s + e, f); g.globalAlpha = 0.95 - i * 0.13; g.strokeStyle = '#ffe14d'; g.beginPath(); g.moveTo(A[li], A[li + 1]); g.lineTo(f.px, f.pz); g.stroke(); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(f.px, f.pz, 0.9, 0, TAU); g.fill(); }); g.globalAlpha = 1; }
    for (let i = n - 1; i >= 0; i--) if (A[i * 6 + 3] && i !== sn.lead) { g.globalAlpha = A[i * 6 + 3] === 4 ? 0.35 : 1; kart(g, A[i * 6], A[i * 6 + 1], A[i * 6 + 2], sc, i < 4 && sn.gen > 1 ? COL.old : COL.kid, A[i * 6 + 3]); } g.globalAlpha = 1;
    if (live) { g.fillStyle = 'rgba(255,225,77,.4)'; g.beginPath(); g.arc(A[li], A[li + 1], sc * 2.7, 0, TAU); g.fill(); kart(g, A[li], A[li + 1], A[li + 2], sc * 1.25, COL.lead, A[li + 3]); }
    $('lbLive').textContent = `${sn.gen}세대 · ${sn.alive}대 달리는 중 · ${sn.sec.toFixed(1)}초`;
    net();
  }

  // 맵 빌드: 최고 AI 가 어디서 드리프트하고 어디서 부스터를 쓰는지 달린 자국에 색으로
  const TC = ['#ffffff', '#ff4f9a', '#1f9bff', '#ffc21f'];
  function build(g, k, q) {
    const b = data && data.best; if (!b || !b.run) { trace = null; return; }
    if (!trace || trace.gen !== b.gen || trace.id !== map.id) { trace = { ...traceRun(map, b.w, b.run), gen: b.gen, id: map.id }; }
    const P = trace.pts; g.lineCap = g.lineJoin = 'round';
    for (const [w, c] of [[9, COL.line], [5.5, null]]) for (let i = 1; i < P.length;) { let j = i; while (j < P.length && P[j][2] === P[i][2]) j++; g.strokeStyle = c || TC[P[i][2]]; g.lineWidth = w * q / k; g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); for (let n = i; n < j; n++) g.lineTo(P[n][0], P[n][1]); g.stroke(); i = j; }
  }

  // ---------------------------------------------------------------- 그래프: 위 = 평균으로 간 거리, 아래 = 최고 AI 의 한 바퀴 시간
  function graph() {
    const q = fit(gc); if (!q) return; const g = gc.getContext('2d'), W = gc.width / q, H = gc.height / q; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
    const D = hist, n = D.length, L = 38, R = W - 8, h1 = H * 0.27, g0 = n ? D[0].gen : 1, g1 = Math.max(g0 + 9, n ? D[n - 1].gen : 10), X = v => L + (v - g0) / (g1 - g0) * (R - L);
    const txt = (s, x, y, al, c = '#6d7bab') => { g.font = '600 10.5px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
    const rule = (y, s) => { g.strokeStyle = '#e1eafb'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); txt(s, L - 5, y + 3.5, 'right'); };
    const line = (pts, c) => { if (!pts.length) return; g.strokeStyle = c; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); const [x, y] = pts[pts.length - 1]; g.fillStyle = c; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); };
    const ya = v => h1 - v * (h1 - 20);
    txt('30대가 평균으로 간 거리', L, 11, 'left', COL.line); rule(ya(1), '100%'); rule(ya(0.5), '50%'); rule(ya(0), '0');
    line(D.map(r => [X(r.gen), ya(r.avg)]), '#0e9f8f');
    const T = D.filter(r => r.time), t0 = h1 + 34, t1 = H * 0.66, w0 = t1 + 34, w1 = H - 18; txt('최고 AI의 한 바퀴 시간 (짧을수록 빠름)', L, h1 + 21, 'left', COL.line);
    const ts = T.map(r => r.time).concat(base || 30), lo = Math.floor(Math.min(...ts) - 1), hi = Math.ceil(Math.min(Math.max(...ts), (base || lo) * 1.35) + 1), yb = v0 => yv(Math.min(v0, hi)), yv = v => t0 + (hi - v) / (hi - lo) * (t1 - t0);
    rule(yb(hi), hi + '초'); rule(yb(lo), lo + '초');
    if (base) { g.strokeStyle = '#8a55f0'; g.setLineDash([5, 4]); g.lineWidth = 1.6; g.beginPath(); g.moveTo(L, yb(base)); g.lineTo(R, yb(base)); g.stroke(); g.setLineDash([]); const lt = T.length ? T[T.length - 1].time : 0, up = lt < base ? yb(base) - 5 > t0 + 4 : yb(base) + 13 > t1; txt('기본 AI ' + base.toFixed(1) + '초', R, yb(base) + (up ? -5 : 13), 'right', '#6a35d0'); }
    line(T.map(r => [X(r.gen), yb(r.time)]), '#f0387a');
    const Wl = D.filter(r => r.hits != null), wm = Math.max(4, Math.ceil(Math.max(0, ...Wl.map(r => Math.min(r.hits, 12))))), yw = v => w1 - Math.min(v, wm) / wm * (w1 - w0);
    txt('한 바퀴에 벽에 부딪힌 횟수 (30대 평균)', L, t1 + 21, 'left', COL.line); rule(yw(wm), wm + '번'); rule(yw(0), '0'); line(Wl.map(r => [X(r.gen), yw(r.hits)]), '#f08a1f');
    txt(g0 + '세대', L, H - 4, 'left'); if (n > 1) txt(g1 + '세대', R, H - 4, 'right');
  }

  // ---------------------------------------------------------------- 신경망: 선 굵기 = 연결의 세기, 색 = 부추김/말림, 밝기 = 지금 신호
  function net() {
    const sn = snap; if (!sn || !sn.io) return; const q = fit(nc); if (!q) return;
    const g = nc.getContext('2d'), W = nc.width / q, H = nc.height / q; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
    const x0 = 92, x2 = W - 88, x1 = (x0 + x2) / 2, yy = (i, n) => 9 + (H - 18) * (i + 0.5) / n, { x, h, o } = sn.io, w = sn.w; let k = 0;
    const link = (ax, ay, bx, by, wt, v) => { const m = Math.abs(wt * v); if (m < 0.18) return; g.strokeStyle = wt * v > 0 ? '#0e9f8f' : '#f0387a'; g.globalAlpha = Math.min(0.85, 0.1 + m * 0.32); g.lineWidth = Math.min(3, 0.4 + Math.abs(wt) * 0.9); g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo((ax + bx) / 2, ay, (ax + bx) / 2, by, bx, by); g.stroke(); };
    for (let j = 0; j < NH; j++) { k++; for (let i = 0; i < NI; i++) link(x0, yy(i, NI), x1, yy(j, NH), w[k++], x[i]); }
    for (let j = 0; j < NO; j++) { k++; for (let i = 0; i < NH; i++) link(x1, yy(i, NH), x2, yy(j, NO), w[k++], h[i]); }
    g.globalAlpha = 1;
    const node = (cx, cy, v, r) => { const m = Math.min(1, Math.abs(v)); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.globalAlpha = m; g.fillStyle = v >= 0 ? '#1fc7b4' : '#ff4f7f'; g.fill(); g.globalAlpha = 1; g.strokeStyle = COL.line; g.lineWidth = 1.4; g.stroke(); };
    const tx = (s, a, b, al) => { g.font = '600 10.5px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'; g.fillStyle = COL.line; g.textAlign = al; g.fillText(s, a, b + 3.6); };
    for (let i = 0; i < NI; i++) { node(x0, yy(i, NI), x[i], 4); tx(IN_NAMES[i], x0 - 8, yy(i, NI), 'right'); }
    for (let i = 0; i < NH; i++) node(x1, yy(i, NH), h[i], 5);
    const act = [o[0] < -0.12 ? '왼쪽' : o[0] > 0.12 ? '오른쪽' : '똑바로', o[1] < -0.7 ? '브레이크' : o[1] > -0.35 ? '가속' : '발 떼기', o[2] > 0.3 ? '드리프트!' : '-', o[3] > 0.3 ? '부스터!' : '-', o[4] > 0.3 ? '다시 밟기!' : '-'];
    for (let i = 0; i < NO; i++) { const y = yy(i, NO); node(x2, y, o[i], 7); tx(OUT_NAMES[i], x2 + 12, y - 7, 'left'); g.font = '700 12.5px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'; g.fillStyle = '#f0387a'; g.fillText(act[i], x2 + 12, y + 12); }
  }

  // ---------------------------------------------------------------- 3D 레이스
  const marks = () => { const M = data.marks || [], a = M.filter(m => !m.mid && m.gen < data.best.gen); return { first: M.find(m => m.mid), half: a.find(m => m.gen >= data.best.gen * 0.3) || a[a.length - 1] }; };
  const bot = (id, name, w, kart, char, paint) => ({ id, name, kart, char, paint, ai: true, brain: w ? Float32Array.from(w) : null });
  // 가장 빨랐던 AI 가 혼자 달린 그 판을 3D 로 그대로 다시 보기
  function film() { const b = data && data.best; if (!b || !b.run) return; audio.play('uiok'); run(false); stop(); startRace({ map: map.id, mode: 'speed', laps: 2, diff: 2, online: false, fair: 1, lab: 'film', film: b.run, racers: [bot('labA', `${b.gen}세대 1등 AI`, b.w, 'k01', 'c02', 0)] }); }
  function race3d(kind) {
    if (!data) return; audio.play('uiok'); run(false);
    const { first, half } = marks(), b = data.best, racers = [];
    if (kind === 'duel') racers.push({ ...me(), ai: false });
    racers.push(bot('labA', `${b.gen}세대 AI`, b.w, 'k01', 'c02', 0));
    if (half) racers.push(bot('labB', `${half.gen}세대 AI`, half.w, 'k06', 'c04', 0));
    if (kind === 'show' && first) racers.push(bot('labC', '갓 태어난 AI', first.w, 'k12', 'c06', 0));
    racers.push(bot('labD', '기본 AI', null, 'k14', 'c07', 0));
    stop();
    startRace({ map: map.id, mode: 'speed', laps: kind === 'duel' ? map.laps : Math.min(2, map.laps), diff: 2, online: false, fair: 1, lab: kind, racers });
  }

  // ---------------------------------------------------------------- 단추
  $('lbRun').onclick = () => { audio.ui(); run(!on); };
  segBind('lbSpd', () => speed, v => { speed = +v; send({ t: 'speed', v: speed }); });
  segBind('lbCam', () => follow, v => { follow = +v; $('lab').classList.toggle('bld', follow === 2); if (geo) geo.cache = null; draw(); });
  $('lbFilm').onclick = film; $('lbDuel').onclick = () => race3d('duel'); $('lbShow').onclick = () => race3d('show');
  $('lbHow').onclick = () => { audio.ui(); $('labhelp').classList.add('on'); }; $('lbHowX').onclick = () => { audio.ui(); $('labhelp').classList.remove('on'); };
  $('lbMap').onclick = () => { audio.ui(); run(false); pickMap(id => { S.lab = id; save(); }); };
  $('lbReset').onclick = async () => { const was = on; run(false); if (!(await confirmBox(`${map.name}에서 배운 AI를 지우고 1세대부터 다시 할까요?`, '지우고 다시'))) { if (was) run(true); return; } try { localStorage.removeItem(KEY + map.id); } catch (e) {} data = null; hist = []; snap = null; init(); };
  addEventListener('resize', () => { if (open) setTimeout(() => { if (geo) geo.cache = null; cam.init = false; draw(); graph(); }, 80); });
  document.fonts && document.fonts.ready.then(() => { if (open) graph(); });

  return {
    open() { open = true; on = false; map = MAPS.find(m => m.id === (S.lab || S.map)) || MAPS[0]; $('lbMap').textContent = map.name; data = labLoad(map.id); hist = data ? data.hist.slice() : []; snap = null; base = 0; buildGeo(); stats(); draw(); graph(); boot(); },
    close() { if (!open) return; open = false; on = false; stop(); },
    frame() { if (on) draw(); },
    get state() { return { on, gen: hist.length ? hist[hist.length - 1].gen : 0, data, base, snap, worker: !!worker, host: !!host }; },
  };
}
