'use strict';
/* ===================== 소리 (CC0 녹음을 가공한 묶음, snd/) =====================
   SFX.play(이름, 크기, 위치)   한 번 나는 소리. 옛 이름(rifle boom hit step …)도 그대로
   SFX.loop(이름, 위치, 크기)   이어지는 소리 → {stop(), set(크기), move(위치), rate(빠르기)}
   SFX.ambient(맵)              배경음·맵 속 소리·잔향 (부르지 않아도 전장이 열리면 저절로)
   SFX.surface(재질)            발밑 재질. 비우면 지금 재질을 돌려줌
   SFX.voice(사람, 글)          무전 대사. 녹음(snd/v/)이 있으면 그것을, 없으면 기기의 한국어 음성을 냄 (겹치지 않음)
   SFX.voicePre([글…])          곧 나올 대사를 미리 받음 · SFX.voiceLen(글) 녹음 길이(초), 없으면 0
   SFX.music(0~1 | null)        위험도 직접 지정 | 자동
   SFX.group(묶음, 크기)        effects voice music ambience · SFX.setVol(전체) · SFX.setVols({s,v,a,m})
   파일을 못 받으면 조용히 넘어간다. 만드는 법: tools/bio-strike/snd/README.md */
const SFX = (() => {
  const DIR = ((document.currentScript && document.currentScript.src) || 'bio-strike/audio.js').replace(/[^/]*$/, '') + 'snd/';
  const set = () => typeof SET !== 'undefined' ? SET : {}, game = () => typeof G !== 'undefined' ? G : {};
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
  const LOW = () => set().q === 'low', HIGH = () => set().q === 'high';
  let ctx = null, N = null, man = null, manP = null, offline = false, wake = 0, timer = 0, surf = 'concrete';
  const vol = { master: null, effects: 1, voice: 1, music: 1, ambience: 1 };

  /* ---------- 이름표: [앞글자, 묶음, 중요도, 기준 거리 m, 한꺼번에, 음높이 흔들림, 크기, 잔향] ---------- */
  const FAM = [
    ['fire_', 'gun', 8, 8, 7, .03, 1, .5], ['mech_', 'foley', 6, 3, 4, .04, 1, .1], ['boom', 'gun', 9, 16, 4, .06, 1, .7], ['debris', 'foley', 4, 9, 3, .08, 1, .3],
    ['mag_', 'foley', 7, 3, 3, .03, 1, .12], ['bolt_', 'foley', 7, 3, 3, .03, 1, .12], ['pump_', 'foley', 7, 4, 2, .03, 1, .15], ['shell_', 'foley', 7, 3, 3, .05, 1, .1], ['break_', 'foley', 7, 3, 2, .03, 1, .1], ['valve_', 'foley', 7, 3, 2, .03, 1, .1],
    ['casing_', 'foley', 1, 2.5, 4, .07, 1, .12], ['hull_', 'foley', 1, 2.5, 3, .07, 1, .12], ['hit_', 'foley', 3, 6, 6, .09, 1, .2], ['ricochet', 'foley', 3, 9, 2, .1, 1, .3], ['whiz', 'foley', 4, 4, 3, .12, 1, .05],
    ['step_', 'foley', 2, 3.4, 7, .07, 1, .12], ['land_', 'foley', 4, 4, 3, .06, 1, .15], ['mark_', 'ui', 9, 1, 3, .01, 1, 0],
    ['mon_boss', 'mon', 9, 20, 4, .03, 1, .5], ['mon_', 'mon', 5, 8, 3, .07, 1, .32], ['man_', 'mon', 7, 6, 3, .03, 1, .12], ['radio', 'voice', 8, 1, 2, 0, 1, 0], ['ui', 'ui', 9, 1, 3, .01, 1, 0], ['st_', 'ui', 9, 1, 2, 0, 1, .1], ['ring', 'ui', 3, 1, 1, 0, 1, 0],
    ['glass', 'foley', 5, 9, 3, .08, 1, .35], ['crack', 'foley', 5, 8, 3, .1, 1, .3], ['amb_', 'amb', 9, 1, 4, 0, 1, 0], ['mus_', 'music', 9, 1, 4, 0, 1, 0], ['', 'foley', 4, 7, 4, .06, 1, .2]];
  const fam = {}, famOf = n => fam[n] || (fam[n] = FAM.find(f => n.startsWith(f[0])));
  const MATS = ['concrete', 'metal', 'dirt', 'grass', 'water', 'wood', 'glass'], MAT = { asphalt: 'concrete', stone: 'concrete', tile: 'concrete', brick: 'concrete', rubble: 'concrete', steel: 'metal', grate: 'metal', soil: 'dirt', mud: 'dirt', sand: 'dirt', snow: 'dirt', gravel: 'dirt', plant: 'grass', leaf: 'grass', cloth: 'grass', plank: 'wood', plastic: 'wood', rubber: 'dirt', flesh: 'flesh', body: 'flesh' };
  const mat = m => MATS.includes(m) ? m : MAT[m] || 'concrete';
  const GUNS = ['rifle', 'smg', 'shotgun', 'sniper', 'launcher'], FEM = { bcell: 1, nk: 1 };
  // 옛 이름 → 새 이름
  const OLD = { hit: 'mark_hit', head: 'mark_head', kill: 'mark_kill', empty: 'dry', swap: 'gear', clink: 'bounce', squish: 'splat', pop: 'splat_s', snip: 'stab', melee: 'swing', chat: 'radio_in', win: 'st_win', lose: 'st_lose', wave: 'st_wave', roar: 'mon_boss_alert', jump: 'man_jump', gas: 'puff', ice: 'freeze', crack: 'crack', centri: 'spinup', charge: 'windup', zip: 'zipline', pad: 'whoosh_up', throw: 'throw', pickup: 'pickup', mon_boss_roar: 'mon_boss_alert', flesh: 'splat_s', whizz: 'whiz', barrel: 'barrel_hit', hit_flesh: 'splat_s', crate: 'crack', man_reload: 'man_effort', shutter_open: 'shutter', door: 'door_open' };

  /* ---------- 묶음 받기: 목록(snd.json) → mp3 → 풀기. 오래 안 쓴 것은 버림 ---------- */
  const banks = {};
  function manifest() { return manP || (manP = fetch(DIR + 'snd.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { man = j; return j; }).catch(() => { setTimeout(() => manP = null, 15000); return null; })); }
  const bytes = {};
  const getBytes = id => bytes[id] || (bytes[id] = fetch(DIR + man.banks[id].f + '?v=' + man.v).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }));
  function decode(ab) {
    const go = c => new Promise((ok, no) => { const p = c.decodeAudioData(ab.slice(0), ok, no); if (p && p.catch) p.catch(no); });
    if (!offline && set().q !== 'high') try { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; return go(new O(1, 1, LOW() ? 24000 : 32000)).catch(() => go(ctx)); } catch (e) {}   // 휴대폰은 낮은 표본율로 풀어 기억 공간을 줄임
    return go(ctx);
  }
  function bank(id) {
    const B = banks[id]; if (B && (B.ok || B.p)) { B.use = Date.now(); return B.p || Promise.resolve(B); } if (B && Date.now() - B.fail < 15000) return Promise.resolve(null);
    const b = banks[id] = { use: Date.now(), ok: false, fail: 0 };
    return b.p = manifest().then(m => { if (!m || !m.banks[id] || !ctx) throw 0; return getBytes(id); }).then(decode).then(buf => {
      const d = buf.getChannelData(0), r = buf.sampleRate; let k = 0, mx = 0; for (let i = 0, n = Math.min(d.length, r * .16 | 0); i < n; i++) { const a = Math.abs(d[i]); if (a > mx) { mx = a; k = i; } }
      b.buf = buf; b.off = mx > .2 ? k / r - man.mark : 0; b.ok = true; b.p = null; b.mb = d.length * 4 / 1048576; delete bytes[id]; trim(id); return b;   // 기기마다 다른 mp3 앞 빈칸을 표식으로 맞춤
    }).catch(() => { b.p = null; b.fail = Date.now(); delete bytes[id]; return null; });
  }
  function trim(keep) { const cap = LOW() ? 48 : set().q === 'mid' ? 80 : 180; let sum = 0; const L = Object.keys(banks).filter(k => banks[k].ok); for (const k of L) sum += banks[k].mb; for (const k of L.filter(k => k !== 'core' && k !== keep && k !== amb.id && k !== 'env' && k !== 'music').sort((a, b) => banks[a].use - banks[b].use)) { if (sum <= cap) break; if (Date.now() - banks[k].use < 8000) continue; sum -= banks[k].mb; delete banks[k]; } }
  const has = n => !!(man && man.s[n]);

  /* ---------- 소리길 ---------- */
  function graph() {
    const c = ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const clip = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024 * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27)); } clip.curve = cv; clip.connect(c.destination);
    const pre = g(.5, clip), mk = g(.69, pre), lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .09; lim.connect(mk);   // 눌러 주고(자동 증폭은 되돌림) 마지막에 부드럽게 자름: 깨짐 없음. 곡선은 ±2 까지 받음
    const ears = c.createBiquadFilter(); ears.type = 'lowpass'; ears.frequency.value = 21000; ears.Q.value = .3; ears.connect(lim);
    const master = g(1, ears), fx = g(1, master), duck = g(1, master), rest = g(1, fx);
    N = { master, ears, lim, duck, effects: fx, rest, gun: g(1, fx), gunR: g(1, rest), foley: g(1, rest), ui: g(1, fx), mon: null, voice: g(1, master), music: g(1, duck), ambience: g(1, duck), vin: null, vout: null };
    N.mon = g(1, rest); N.amb = N.ambience; N.revIn = g(0, null); N.revOut = g(1, null); const vr = g(1, fx);
    for (const k of ['In', 'Out']) { const v = c.createConvolver(); N['rev' + k].connect(v); v.connect(vr); N['v' + k.toLowerCase()] = v; }
    setSpace('room', 'street'); const s = set(); setVols({ s: s.volS, v: s.volV, a: s.volA }); applyVol();
  }
  // 잔향: 실내는 촘촘한 앞 반사 + 짧은 꼬리, 실외는 건물·산에 부딪혀 돌아오는 메아리
  const ROOM = { room: [.75, 3600, [.007, .013, .019, .027, .038], .8], hall: [1.9, 2600, [.018, .031, .047, .066, .09, .12], .7], street: [1.5, 2400, [.045, .083, .13, .19, .27], .5], yard: [1.7, 2000, [.06, .11, .17, .25, .36], .42], field: [1.9, 1300, [.16, .31, .52], .22], valley: [2.8, 1100, [.28, .55, .83, 1.3], .3] }, irs = {};
  function ir(k) {
    const key = k + (LOW() ? 'l' : ''); if (irs[key] && irs[key].sampleRate === ctx.sampleRate) return irs[key];
    const [T, hi, tap, er] = ROOM[k], r = ctx.sampleRate, low = LOW(), L = Math.min(T, low ? .8 : 3) * r | 0, b = ctx.createBuffer(low ? 1 : 2, L, r), out = k !== 'room' && k !== 'hall';
    for (let c = 0; c < b.numberOfChannels; c++) {
      const a = b.getChannelData(c); let y = 0, z = 0; for (let i = 0; i < L; i++) { const t = i / r, e = Math.exp(-6.9 * t / T) * (out ? Math.min(1, t / .09) * .5 : Math.min(1, t / .008)), q = Math.min(1, 6.283 * hi * Math.exp(-t * 1.1) / r); y += q * ((Math.random() * 2 - 1) - y); z += .004 * (y - z); a[i] = (y - z) * e; }
      for (const s of tap) { const k0 = (s * (1 + c * .07 * Math.random()) + .001 * c) * r | 0, w = Math.max(6, r / hi * (1 + s * 5) | 0), A = er * Math.exp(-2.2 * s / T); for (let i = 0; i < w * 6 && k0 + i < L; i++) a[k0 + i] += A * (Math.random() * 2 - 1) * .5 * Math.exp(-i / w / 2) + (i < w ? A * Math.sin(Math.PI * i / w) : 0) * .5; }
      const fo = r * .05 | 0; for (let i = 0; i < fo; i++) a[L - 1 - i] *= i / fo;
    }
    return irs[key] = b;
  }
  function setSpace(i, o) { try { N.vin.buffer = ir(i); N.vout.buffer = ir(o); } catch (e) {} }
  const ramp = (p, v, t, at) => { p.cancelScheduledValues(at || ctx.currentTime); p.setTargetAtTime(v, at || ctx.currentTime, t); };
  function applyVol() { if (!N) return; const m = vol.master == null ? (set().vol == null ? .7 : set().vol) : vol.master; ramp(N.master.gain, m * 1.25, .02); ramp(N.effects.gain, vol.effects, .02); ramp(N.voice.gain, vol.voice, .02); ramp(N.music.gain, vol.music, .05); ramp(N.ambience.gain, vol.ambience, .05); }
  function setVol(v) { vol.master = v; applyVol(); }
  function group(k, v) { if (k === 'master') return setVol(v); if (v != null && k in vol) { vol[k] = v; applyVol(); } return vol[k]; }
  addEventListener('bs-settings', readSet);
  function readSet() { const s = set(); setVols({ s: s.volS, v: s.volV, a: s.volA }); if (s.vol != null) setVol(s.vol); if (s.voice === false) hush(); }
  function setVols(o) { if (!o) return; if (o.s != null) vol.effects = o.s; if (o.v != null) vol.voice = o.v; if (o.a != null) vol.ambience = vol.music = o.a; if (o.m != null) vol.music = o.m; applyVol(); }

  // 머리 둘레 소리(HRTF)는 브라우저가 자료를 못 읽으면 아무 소리도 안 난다. 몰래 한 번 흘려 보고 실제로 나올 때만 쓴다
  const hr = { ok: false, n: 0, a: null };
  function hrTest() { try { const p = ctx.createPanner(), s = ctx.createOscillator(), a = ctx.createAnalyser(), z = ctx.createGain(); p.panningModel = 'HRTF'; z.gain.value = 0; s.connect(p); p.connect(a); a.connect(z); z.connect(ctx.destination); s.start(); hr.a = a; hr.s = s; } catch (e) {} }
  function hrTick() { const d = new Float32Array(hr.a.fftSize); hr.a.getFloatTimeDomainData(d); hr.ok = d.some(v => Math.abs(v) > .01); if (hr.ok || ++hr.n > 60) { try { hr.s.stop(); } catch (e) {} hr.a = null; } }

  /* ---------- 켜기: 첫 터치에서 잠금 풀기, 다른 탭에 가면 멈춤 ---------- */
  function init(c) {
    if (c && c.startRendering) { ctx = c; offline = true; graph(); return; }
    if (!ctx) {
      try { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
      try { graph(); } catch (e) { ctx = null; return; }
      bank('core'); if (HIGH()) hrTest(); timer = setInterval(() => { try { tick(); } catch (e) {} }, 80);
    }
    if (ctx.state !== 'running' && !document.hidden) {
      wake = performance.now() + 700; const p = ctx.resume(); if (p && p.catch) p.catch(() => {});
      try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) {}   // 아이폰은 손댄 순간에 한 번 울려야 풀림
    }
  }
  const on = () => ctx && N && (offline || ctx.state === 'running' || performance.now() < wake);
  for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, () => { init(); warmTalk(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx || offline) return; if (document.hidden) { hush(); if (ctx.state === 'running') ctx.suspend(); } else ctx.resume().catch(() => {}); });
  addEventListener('load', () => setTimeout(() => manifest().then(m => { if (m && !banks.core) getBytes('core').catch(() => { delete bytes.core; }); }), 1200));   // 첫 화면이 뜬 뒤 미리 받아 둠

  /* ---------- 듣는 자리·거리·가림 ---------- */
  const L = { x: 0, y: 1.6, z: 0, rx: 1, rz: 0, fx: 0, fy: 0, fz: -1, ux: 0, uy: 1, uz: 0 };
  function listen() { const c = game().cam; if (!c) return; const y = c.rotation.y, p = c.rotation.x, cp = Math.cos(p), sp = Math.sin(p), sy = Math.sin(y), cy = Math.cos(y); L.x = c.position.x; L.y = c.position.y; L.z = c.position.z; L.rx = cy; L.rz = -sy; L.fx = -sy * cp; L.fy = sp; L.fz = -cy * cp; L.ux = sy * sp; L.uy = cp; L.uz = cy * sp; }
  let rays = 0; const occ = new Map(), _f = { x: 0, y: 0, z: 0 }, _v = { x: 0, y: 0, z: 0 };
  function ray(x, y, z, d) { const W = game().W; if (!W || typeof PHYS === 'undefined' || !W.boxes) return Infinity; rays--; const ax = PHYS.lastAxis; _f.x = L.x; _f.y = L.y; _f.z = L.z; _v.x = x; _v.y = y; _v.z = z; const t = PHYS.ray(W, _f, _v, d); PHYS.lastAxis = ax; return t; }
  function blocked(p) {   // 0 트임 ~ 1 벽 뒤. 1m 칸마다 .4초 기억, 한 번에 쏘는 광선 수 제한
    const x = p.x - L.x, y = Math.max(p.y, .3) - L.y, z = p.z - L.z, d = Math.sqrt(x * x + y * y + z * z); if (d < 1.5) return 0;
    const k = Math.round(p.x) + ',' + Math.round(p.y) + ',' + Math.round(p.z), o = occ.get(k), now = performance.now(); if (o && (now - o.t < 400 || rays <= 0)) return o.v; if (rays <= 0) return 0;
    let v = ray(x / d, y / d, z / d, d) < d - .6 ? 1 : 0; if (v && rays > 0) { const y2 = y + 1.6, e = Math.sqrt(x * x + y2 * y2 + z * z); if (ray(x / e, y2 / e, z / e, e) >= e - .6) v = .5; }
    occ.set(k, { t: now, v }); if (occ.size > 300) occ.clear(); return v;
  }
  const space = { in: 0, t: 0 };
  function measure() {   // 둘레가 막힌 정도로 실내·실외 잔향을 섞음
    let up = ray(0, 1, 0, 14), s = 0; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; s += Math.min(24, ray(Math.cos(a), .03, Math.sin(a), 24)); } s /= 6;
    const v = game().W ? cl((up < 9 ? .75 : 0) + cl(1 - s / 14, 0, 1) * .4, 0, 1) : 0; space.in += (v - space.in) * .5; ramp(N.revIn.gain, space.in, .2); ramp(N.revOut.gain, 1 - space.in * .85, .2); if (amb.lp) { ramp(amb.lp.frequency, 18000 * Math.pow(.07, space.in * (amb.inside ? .15 : 1)), .4); ramp(amb.g.gain, 1 - space.in * (amb.inside ? 0 : .4), .4); }
  }

  /* ---------- 목소리(소리 한 가닥) 관리 ---------- */
  const live = [], last = {};
  function kill(e, t) { if (e.dead) return; e.dead = true; const now = ctx.currentTime, f = t || .012; try { e.g.gain.cancelScheduledValues(now); e.g.gain.setTargetAtTime(0, now, f / 3); e.src.stop(now + f * 2.5 + .01); } catch (x) {} const i = live.indexOf(e); if (i >= 0) live.splice(i, 1); }
  function place(e, snap) {
    const p = e.pos, dx = p.x - L.x, dy = p.y - L.y, dz = p.z - L.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), o = blocked(p), T = snap ? 0 : .06, now = ctx.currentTime;
    const at = Math.pow(e.ref / (e.ref + Math.max(0, d - 1)), 1.25), g = e.vol * at * (1 - o * .5), x = dx * L.rx + dz * L.rz, y = dx * L.ux + dy * L.uy + dz * L.uz, z = -(dx * L.fx + dy * L.fy + dz * L.fz), h = Math.max(d, .01), back = z > 0 ? z / h : 0;
    let f = 20000 / (1 + Math.pow(d / 38, 1.5)); if (o) f = Math.min(f, 15000 * Math.pow(.07, o)); if (e.cheap) f *= 1 - back * .45; f = Math.min(f, ctx.sampleRate * .45);
    const to = (P, v) => { if (snap) P.setValueAtTime(v, now); else P.setTargetAtTime(v, now, T); }; to(e.lp.frequency, f); if (!e.dead && !(e.loop && snap)) to(e.g.gain, g); e.now = g;
    if (e.pan) { const w = Math.min(1, d / 1.2); if (e.cheap) to(e.pan.pan, cl(x / h * .8 * w, -1, 1)); else { const k = Math.max(1, d), X = x / h * w * k, Y = y / h * w * k, Z = z / h * k || -1; if (e.pan.positionX) { to(e.pan.positionX, X); to(e.pan.positionY, Y); to(e.pan.positionZ, Z); } else e.pan.setPosition(X, Y, Z); } }
    return g;
  }
  function spawn(name, v, pos, o) {
    o = o || {}; const S = man && man.s[name]; if (!S) return null; const B = banks[S.b]; if (!B || !B.ok) { const t0 = performance.now(), p2 = pos && { x: pos.x, y: pos.y, z: pos.z }, p = bank(S.b); if (!o.late && !S.l) p.then(b => { if (b && performance.now() - t0 < 700) spawn(name, v, p2, Object.assign({}, o, { late: 1 })); }); return null; }   // 처음 쓰는 묶음은 받자마자 늦지 않았으면 냄
     B.use = Date.now();
    const F = famOf(name), pr = o.pr == null ? F[2] : o.pr, ref = S.ref || F[3]; let i = S.v.length > 1 ? Math.random() * S.v.length | 0 : 0; if (S.v.length > 1 && i === last[name]) i = (i + 1 + (Math.random() * (S.v.length - 1) | 0)) % S.v.length; last[name] = i;
    const e = { name, fam: F[0], pr, ref, vol: v * F[6] * (S.v[i][2] || 1), k: S.v[i][2] || 1, pos: pos ? { x: pos.x, y: pos.y, z: pos.z } : null, live: o.follow && pos, loop: !!S.l, now: 0, t0: ctx.currentTime }; if (e.vol <= 0 && !S.l) return null;
    if (pos) { const d = Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z), g = e.vol * Math.pow(ref / (ref + Math.max(0, d - 1)), 1.25); if (g < .006 && !S.l) return null; e.now = g; } else e.now = e.vol;
    // 같은 무리가 많으면 오래된 것, 전체가 많으면 덜 중요한 것을 비킴
    const same = live.filter(q => q.fam === e.fam && !q.loop && !e.loop); if (same.length >= F[4]) { const q = same.reduce((a, b) => a.now * (1 - (ctx.currentTime - a.t0) * .8) < b.now * (1 - (ctx.currentTime - b.t0) * .8) ? a : b); if (q.now > e.now * 3 && ctx.currentTime - q.t0 < .1) return null; kill(q); }
    const cap = LOW() ? 20 : HIGH() ? 52 : 34; if (live.length >= cap) { const sc = q => q.pr + Math.min(1, q.now) * 3 + (q.loop ? 2 : 0), w = live.reduce((a, b) => sc(a) < sc(b) ? a : b); if (sc(w) >= pr + Math.min(1, e.now) * 3) return null; kill(w); }
    const s = e.src = ctx.createBufferSource(), g = e.g = ctx.createGain(), t = ctx.currentTime + (o.delay || 0), R = (o.rate || 1) * (1 + rnd(-1, 1) * (o.pv == null ? F[5] : o.pv)), [off, dur, vg] = S.v[i]; s.buffer = B.buf; s.playbackRate.value = R; let out = s;
    if (pos || o.lp) { e.lp = ctx.createBiquadFilter(); e.lp.type = 'lowpass'; e.lp.Q.value = .4; e.lp.frequency.value = Math.min(o.lp || 20000, ctx.sampleRate * .45); s.connect(e.lp); out = e.lp; }
    out.connect(g); out = g; const dest = o.to || (pos && F[1] === 'gun' ? N.gunR : N[F[1]]);
    if (pos) { const hrtf = hr.ok && HIGH() && pr >= 3 && live.filter(q => q.hrtf).length < 18; if (!hrtf && ctx.createStereoPanner) { e.pan = ctx.createStereoPanner(); e.cheap = true; } else { const p = e.pan = ctx.createPanner(); p.panningModel = hrtf ? 'HRTF' : 'equalpower'; p.rolloffFactor = 0; p.refDistance = 1; e.hrtf = hrtf; } g.connect(e.pan); e.pan.connect(dest); } else g.connect(dest);
    const send = o.send == null ? F[7] : o.send; if (send > 0 && !(LOW() && pr < 6)) { const r = e.r = ctx.createGain(); r.gain.value = send; g.connect(r); r.connect(N.revIn); r.connect(N.revOut); }
    if (pos) place(e, true); if (S.l) { g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(e.now, t, (o.in || .08) / 3); } else if (!pos || o.delay) g.gain.setValueAtTime(e.now, t);
    const a = Math.max(0, off + B.off); if (S.l) { s.loop = true; s.loopStart = a; s.loopEnd = a + dur; s.start(t, a + (o.at == null ? Math.random() : o.at) * dur); } else { s.start(t, a, dur); e.end = t + dur / R; }
    s.onended = () => { const k = live.indexOf(e); if (k >= 0) live.splice(k, 1); e.dead = true; try { s.disconnect(); g.disconnect(); e.pan && e.pan.disconnect(); e.r && e.r.disconnect(); } catch (x) {} };
    live.push(e); return e;
  }
  function handle(e) { return { e, stop(t) { if (e && !e.dead) kill(e, t || .15); }, set(v) { if (e && !e.dead) { e.vol = v * famOf(e.name)[6] * e.k; if (!e.pos) { e.now = e.vol; ramp(e.g.gain, e.vol, .06); } } }, move(p) { if (e && e.pos && p) { e.pos.x = p.x; e.pos.y = p.y; e.pos.z = p.z; } }, rate(r) { if (e && !e.dead) ramp(e.src.playbackRate, r, .08); }, get on() { return !!(e && !e.dead); } }; }

  /* ---------- 총 ---------- */
  let duckT = 0, tailN = 0; const shots = { t: 0, heat: 0 };
  function duck(k, hold) { const t = ctx.currentTime; if (t < duckT) return; duckT = t + .05; const g = N.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .012); g.setTargetAtTime(1, t + (hold || .12), .4); }
  function silenced() { const p = game().player; try { return !!(p && WEAPONS[p.cur].sil); } catch (e) { return false; } }
  function gun(w, sup, v, pos, o) {
    listen(); const d = pos ? Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z) : 0, own = d < 2.2, far = cl((d - 14) / 36, 0, 1); if (sup == null) sup = own ? silenced() : v <= .45; if (sup && !own && v <= .45) v *= 2;   // 남이 쏜 소음기 총은 작은 크기로 들어옴
     shots.t = performance.now(); if (d < 30) shots.heat = Math.min(1, shots.heat + .12);
    const near = has('fire_' + w + (sup ? '_sup' : '')) ? 'fire_' + w + (sup ? '_sup' : '') : 'fire_' + w; let e = null;
    if (far < 1) e = spawn(near, v * Math.cos(far * 1.57), own ? null : pos, { pr: own ? 10 : 8, send: sup ? .15 : .5, delay: 0 });
    if (far > 0 && !sup) e = spawn('fire_' + w + '_far', v * Math.sin(far * 1.57) * 1.15, pos, { pr: 6, send: .25, delay: Math.min(.3, d / 343) }) || e;
    if (own) { spawn('mech_' + w, v * (sup ? 1 : .6), null, { pr: 7, pv: .05 }); if (!sup && space.in < .5 && ++tailN % (w === 'rifle' ? 3 : w === 'smg' ? 4 : 1) === 0) spawn('fire_' + w + '_far', v * .22, null, { pr: 3, delay: .05, send: 0 }); }   // 야외에서는 늦게 돌아오는 먼 울림
    if (own && !sup) { const g = N.rest.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.62, t, .006); g.setTargetAtTime(1, t + .05, .09); }   // 내 총이 터지는 순간 나머지를 살짝 눌러 또렷하게
    if (!own && (w === 'shotgun' || w === 'sniper')) { const n = w === 'shotgun' ? 'pump_shotgun' : 'bolt_sniper'; if (d < 20) spawn(n, v * .8, pos, { pr: 6, delay: w === 'shotgun' ? .3 : .42 }); }
    if (d < 12) duck(sup ? .8 : w === 'sniper' || w === 'shotgun' ? .4 : .55); return e;
  }
  const held = {};   // 불·질소: 쏘는 동안 계속 부르면 이어지는 소리
  function hold(n, v, pos) { let k = n; listen(); if (pos && Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z) > 2.2) { for (let i = 1; ; i++) { k = n + i; const h = held[k]; if (!h || !h.h.e.pos || Math.hypot(h.h.e.pos.x - pos.x, h.h.e.pos.z - pos.z) < 3.5) break; } } else pos = null; const q = held[k]; if (q) { q.t = ctx.currentTime; if (pos) q.h.move(pos); return q.h; } const e = spawn('loop_' + n, v, pos, { in: .05, pr: 9 }); if (!e) return null; spawn(n + '_on', v, pos, {}); held[k] = { h: handle(e), t: ctx.currentTime, n, v, pos: !!pos }; return held[k].h; }
  // 옛 'reload' 한 번 부르기: 팀 F 의 단계별 소리가 오면 저절로 빠짐
  let seq = [], staged = -1e9; const STAGE = /^(mag_|bolt_|shell_in|pump_|break_|valve_)/;
  function oldReload(v) { seq.forEach(clearTimeout); seq = []; spawn('gear', v * .8); const now = performance.now(); if (now - staged < 60000) return; const p = game().player, w = p ? p.cur : 'rifle', T = p && p.reloadD ? p.reloadD * 1000 : 1700, a = (k, n) => seq.push(setTimeout(() => { if (performance.now() - staged > 3000) play(n, v, null, { auto: 1 }); }, T * k)); if (w === 'shotgun') { a(.2, 'shell_in'); a(.42, 'shell_in'); a(.62, 'shell_in'); a(.86, 'pump_shotgun'); } else if (w === 'launcher') { a(.15, 'break_open'); a(.5, 'shell_in'); a(.85, 'break_close'); } else if (w === 'burner' || w === 'cryo') { a(.15, 'valve_' + w); a(.8, 'valve_' + w); } else { a(.18, 'mag_out_' + w); a(.58, 'mag_in_' + w); a(.86, 'bolt_' + w); } }

  /* ---------- 한 번 내기 ---------- */
  function play(name, v, pos, o) {
    if (!on() || !name) return null; if (!man) { manifest(); return null; } v = v == null ? 1 : v; o = o || {}; if (pos && !isFinite(pos.x + pos.y + pos.z)) pos = null;
    try {
      let n = name, m; if (GUNS.includes(n)) n = 'fire_' + n;
      if (STAGE.test(n) && !o.auto) { staged = performance.now(); seq.forEach(clearTimeout); seq = []; }
      if ((m = /^fire_([a-z]+?)(_sup|_far)?$/.exec(n)) && GUNS.includes(m[1])) { if (m[2] === '_far') return wrap(spawn(n, v, pos, o)); return wrap(gun(m[1], m[2] === '_sup' || o.sil ? true : null, v, pos, o)); }
      if (n === 'burner' || n === 'cryo' || n === 'fire_burner' || n === 'fire_cryo') return hold(n.replace('fire_', ''), v, pos);
      if (n === 'reload') { oldReload(v); return null; } if (OLD[n]) n = OLD[n];
      if (n === 'step' || n === 'land' || n === 'casing' || n === 'hull') n += '_' + (pos && o.mat ? mat(o.mat) : surf);
      else if ((m = /^(step|land|casing|hull|hit)_(\w+)$/.exec(n))) { if (!has(n)) n = m[2] === 'flesh' || m[2] === 'body' ? 'splat_s' : m[1] + '_' + mat(m[2]); }
      if (n === 'hurt') { mine('hurt', v); return wrap(spawn('thud_body', v)); }
      if (/^man_/.test(n) && !pos && !/_f$/.test(n) && fem() && has(n + '_f')) n += '_f';
      if (!has(n)) { if (/^(mag_(in|out)|bolt)_/.test(n)) n = n.replace(/_[a-z]+$/, '_rifle'); else if (/^mon_[a-z]+_/.test(n)) return mon(...n.slice(4).split('_'), pos, v); if (!has(n)) return null; }
      if (/^mon_/.test(n)) { const q = n.split('_'); return mon(q[1], q[2], pos, v, o); }
      listen(); if (n === 'boom') return wrap(boom(v, pos)); if (pos && !o.keep && Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z) < .9 && famOf(n)[1] === 'foley') pos = null;
      if (/^step_/.test(n) && Math.random() < .3) spawn('cloth', v * .5, pos, { pr: 0 }); return wrap(spawn(n, v, pos, o));
    } catch (e) { return null; }
  }
  const wrap = e => e ? handle(e) : null;
  function boom(v, pos) {
    const d = pos ? Math.hypot(pos.x - L.x, pos.y - L.y, pos.z - L.z) : 0, far = cl((d - 16) / 34, 0, 1); let e = null; if (far < 1) e = spawn('boom', v * Math.cos(far * 1.57), pos, { pr: 10 }); if (far > 0) e = spawn('boom_far', v * Math.sin(far * 1.57) * 1.2, pos, { pr: 8, delay: Math.min(.3, d / 343) }) || e; if (d < 30) spawn('debris', v * .8, pos, { delay: .28 });
    duck(d < 20 ? .25 : .6, .5); shots.heat = 1; if (d < 7 && v > .5) { const t = ctx.currentTime, f = N.ears.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(d < 3.5 ? 700 : 1800, t + .05, .03); f.setTargetAtTime(21000, t + .7, .5); spawn('ring', .5 * (1 - d / 7), null, { delay: .1 }); } return e;
  }
  const fem = () => { const p = game().player; return !!(p && FEM[p.ch]); }; let mineT = 0;
  function mine(k, v) { const t = performance.now(); if (t < mineT && k !== 'die') return; mineT = t + (k === 'hurt' ? 420 : 900); const p = game().player; if (k === 'hurt' && p && !p.alive) return; spawn('man_' + k + (fem() ? '_f' : ''), v * .8, null, { pr: 9 }); }

  /* ---------- 감염체 목소리: 종류마다 다른 묶음, 개체마다 조금 다른 높이 ---------- */
  const monT = {}; let monAuto = -1e9;
  function mon(type, ev, pos, v, o) {
    if (type === 'ministaph' && !has('mon_ministaph_' + ev)) { type = 'staph'; o = Object.assign({ rate: 1.45 }, o); } const n = 'mon_' + type + '_' + ev; if (!has(n)) return null; monAuto = o && o.auto ? monAuto : performance.now();
    const t = performance.now(), k = type + ev, gap = { idle: 900, alert: 500, hurt: 160, attack: 120, die: 0 }[ev] || 0; if (t - (monT[k] || -1e9) < gap) return null; if (ev === 'idle' && live.filter(q => /^mon_.*_idle/.test(q.name)).length >= (LOW() ? 2 : 4)) return null; monT[k] = t;
    listen(); return wrap(spawn(n, v == null ? 1 : v, pos, Object.assign({ follow: !!pos, pr: type === 'boss' ? 9 : { die: 6, attack: 7, alert: 6, hurt: 4, idle: 2 }[ev] || 4 }, o)));
  }

  /* ---------- 이어지는 소리 ---------- */
  function loop(name, pos, v, o) {   // 묶음이 아직이면 받은 뒤 시작. 멈추면 취소
    const H = { h: null, off: false, v: v == null ? 1 : v, p: pos ? { x: pos.x, y: pos.y, z: pos.z } : null, r: 1, stop(t) { this.off = true; if (this.h) this.h.stop(t); }, set(x) { this.v = x; if (this.h) this.h.set(x); }, move(p) { if (p) this.p = { x: p.x, y: p.y, z: p.z }; if (this.h) this.h.move(p); }, rate(r) { this.r = r; if (this.h) this.h.rate(r); }, get on() { return !!(this.h && this.h.on); } };
    const n = () => has(name) ? name : 'loop_' + name; manifest().then(m => m && has(n()) && bank(m.s[n()].b)).then(B => { if (B && !H.off && ctx) { listen(); const e = spawn(n(), H.v, H.p, Object.assign({ in: .4, pr: 6 }, o)); if (e) { H.h = handle(e); if (H.r !== 1) H.h.rate(H.r); } } }).catch(() => {}); return H;
  }

  /* ---------- 배경음 ---------- */
  const AMB = {
    seoul: { in: 'room', out: 'street', one: ['siren', 'metal_far', 'crow', 'rubble', 'glass_far'], gap: [10, 24], put: ['elec', 'flag', 'wind_gap'] },
    plant: { in: 'hall', out: 'yard', one: ['metal_far', 'creak', 'alarm', 'metal_far'], gap: [8, 20], put: ['hum', 'steam', 'fan', 'steam'] },
    ruin: { in: 'room', out: 'field', one: ['bird', 'bird', 'crow', 'rubble', 'creak'], gap: [6, 15], put: ['insects', 'insects', 'flag'] },
    ward: { in: 'hall', out: 'yard', one: ['creak', 'metal_far', 'rubble', 'creak', 'glass_far'], gap: [9, 22], put: ['drip', 'elec', 'drip'], inside: true },
    rail: { in: 'hall', out: 'valley', one: ['train_far', 'creak', 'metal_far', 'crow'], gap: [10, 26], put: ['wind_gap', 'flag', 'hum'] } };
  const amb = { id: null, W: null, beds: [], pts: [], next: 0, lp: null, g: null, inside: false }; let menuHush = false;
  function ambient(id) {
    if (!ctx || !N) { amb.want = id; return; } amb.want = undefined; if (id === amb.id && game().W === amb.W) return; const same = id === amb.id; amb.W = game().W || null; amb.pts.forEach(p => p.h && p.h.stop(.6)); amb.pts = []; if (!same) { amb.beds.forEach(b => b.stop(1)); amb.beds = []; } amb.id = id || null; occ.clear(); const A = AMB[id]; if (!A) return;
    setSpace(A.in, A.out); amb.inside = !!A.inside; if (!amb.lp) { amb.lp = ctx.createBiquadFilter(); amb.lp.type = 'lowpass'; amb.lp.frequency.value = 18000; amb.g = ctx.createGain(); amb.lp.connect(amb.g); amb.g.connect(N.ambience); }
    if (!same) for (const s of LOW() ? [0] : [-.75, .75]) { let to = amb.lp; if (s && ctx.createStereoPanner) { to = ctx.createStereoPanner(); to.pan.value = s; to.connect(amb.lp); } amb.beds.push(loop('amb_' + id, null, LOW() ? 1 : .8, { to, in: 1.5, pv: 0, at: s > 0 ? .5 : 0, pr: 20 })); }   // 같은 한 줄을 반 바퀴 어긋나게 양쪽에 → 넓은 소리를 절반 용량으로
    bank('env'); amb.next = ctx.currentTime + rnd(3, 8); const W = amb.W; if (!W) return; const J = W.amb || (W.env && W.env.amb) || (W.json && W.json.amb);
    if (Array.isArray(J) && J.length) for (const q of J) { const a = Array.isArray(q) ? { n: q[0], x: q[1], y: q[2], z: q[3], v: q[4] } : { n: q.name || q.n, x: q.x != null ? q.x : (q.pos || [])[0], y: q.y != null ? q.y : (q.pos || [])[1], z: q.z != null ? q.z : (q.pos || [])[2], v: q.v || q.vol }; if (isFinite(a.x + a.y + a.z)) amb.pts.push({ n: a.n, p: a, v: a.v || 1, one: !has('loop_' + a.n), t: ctx.currentTime + rnd(4, 20) }); }
    else A.put.forEach((n, i) => { const a = i * 2.4 + id.length, r = (W.S || 30) * (.35 + .12 * i); amb.pts.push({ n, p: { x: Math.cos(a) * r, y: 2.2, z: Math.sin(a) * r }, v: .8 }); });
  }
  function ambTick(now) {
    const W = game().W; if (W && W !== amb.W) ambient(W.id || W.name || W.key || amb.id); else if (!W && amb.W && !amb.keep) ambient(null); const A = AMB[amb.id]; if (!A) return;
    for (const q of amb.pts) { const d = Math.hypot(q.p.x - L.x, q.p.y - L.y, q.p.z - L.z); if (q.one) { if (now > q.t) { q.t = now + rnd(14, 40); if (d < 70) spawn(q.n, q.v * .8, q.p, { pr: 2 }); } } else if (!q.h && d < 24 && amb.pts.filter(k => k.h).length < (LOW() ? 2 : 6)) q.h = loop(q.n, q.p, q.v); else if (q.h && d > 30) { q.h.stop(.8); q.h = null; } }
    if (now > amb.next) { amb.next = now + rnd(A.gap[0], A.gap[1]); const n = A.one[Math.random() * A.one.length | 0], a = rnd(0, 6.283), r = rnd(18, 42); spawn(n, rnd(.5, .9), { x: L.x + Math.cos(a) * r, y: L.y + rnd(0, 6), z: L.z + Math.sin(a) * r }, { pr: 1 }); }
  }

  /* ---------- 음악: 낮게 깔린 긴장 층 + 싸움 층. 위험할수록 커짐 ---------- */
  const mus = { set: null, d: 0, a: null, b: null, calm: 0 };
  function danger() {
    const g = game(), p = g.player; if (!p || !p.alive || !g.W) return 0; let s = 0; if (g.monsters) for (const m of g.monsters) { if (!m.alive) continue; if (m.type === 'boss') s += .8; const d = Math.hypot(m.c.x - p.pos.x, m.c.z - p.pos.z); s += cl(1 - d / 28, 0, 1) * .22; } shots.heat *= .985; return cl(s + shots.heat * .45 + (p.hp / p.maxHp < .35 ? .2 : 0), 0, 1);
  }
  function musTick() {
    const t = mus.set == null ? danger() : mus.set; mus.d += (t - mus.d) * (t > mus.d ? .06 : .012); const k = vol.music > .01 && mus.d > .04;
    if (k && !mus.a) { mus.a = loop('mus_tension', null, 0, { in: .5, pv: 0, at: 0, pr: 20 }); mus.b = loop('mus_combat', null, 0, { in: .5, pv: 0, at: 0, pr: 20 }); mus.calm = 0; } if (!mus.a) return;
    const a = cl(mus.d * 2.2, 0, 1) * (1 - cl(mus.d - .6, 0, .4) * .8), b = cl((mus.d - .42) * 2.2, 0, 1); mus.a.v = a; mus.b.v = b; for (const [h, v] of [[mus.a, a], [mus.b, b]]) if (h.h && h.h.on) { h.h.e.vol = v * h.h.e.k; ramp(h.h.e.g.gain, h.h.e.vol, .5); }
    if (!k && ++mus.calm > 60) { mus.a.stop(1); mus.b.stop(1); mus.a = mus.b = null; }
  }

  /* ---------- 대사: 녹음한 목소리(snd/voice.json: 글 → [파일, 길이]) → 없거나 늦으면 기기의 한국어 음성 ---------- */
  const VF = { m: null, p: null, b: {} };
  function voiceMan() { return VF.p || (VF.p = fetch(DIR + 'voice.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => VF.m = j).catch(() => { setTimeout(() => VF.p = null, 15000); return null; })); }
  const voiceLen = t => { const e = VF.m && VF.m.L[t]; return e ? e[1] : 0; };
  function voiceBuf(t) {
    const e = VF.m && VF.m.L[t]; if (!e || !ctx) return Promise.resolve(null); const h = VF.b[t]; if (h) { h.t = Date.now(); return h.p; }
    const b = VF.b[t] = { t: Date.now() }, K = Object.keys(VF.b); if (K.length > 8) delete VF.b[K.filter(k => k !== t).sort((x, y) => VF.b[x].t - VF.b[y].t)[0]];
    return b.p = fetch(DIR + 'v/' + e[0] + '.mp3?v=' + VF.m.v).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(decode).catch(() => { delete VF.b[t]; return null; });
  }
  const voicePre = a => voiceMan().then(() => { if (set().voice !== false) for (const t of [].concat(a || []).slice(0, 4)) voiceBuf(t); });
  addEventListener('load', () => setTimeout(voiceMan, 1500));
  const SY = window.speechSynthesis, TALK = { q: [], now: null, warm: false, bed: null, guard: 0 }, VO = { tcell: [1, 1.08], bcell: [1.3, 1.15], macro: [.65, .98], nk: [1.2, 1.2], dend: [.9, 1.08], helix: [.8, 1], hq: [.95, 1.1] };
  function koVoice() { try { const a = SY.getVoices().filter(v => /^ko/i.test(v.lang)); return a.find(v => v.localService) || a[0] || null; } catch (e) { return null; } }
  function warmTalk() { if (TALK.warm || !SY) return; TALK.warm = true; try { SY.getVoices(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; SY.speak(u); } catch (e) {} }   // 아이폰은 손댄 순간 한 번 말해야 나중에 읽어 줌
  function voice(who, line) { if (line == null) { line = who; who = 'hq'; } line = String(line || '').replace(/<[^>]*>/g, ' ').trim(); if (!line || !on() || set().voice === false || vol.voice <= 0) return; if (TALK.q.some(q => q.line === line) || TALK.now && TALK.now.line === line) return; TALK.q.push({ who, line, t: performance.now() }); while (TALK.q.length > 2) TALK.q.shift(); nextTalk(); }
  function nextTalk() {
    if (TALK.now || !TALK.q.length) return; const q = TALK.q.shift(); if (performance.now() - q.t > 9000) return nextTalk(); TALK.now = q; const rec = voiceLen(q.line) > 0; const v = SY && koVoice(); spawn('radio_in', 1, null, { pr: 10 }); ramp(N.duck.gain, .6, .1); let done = false;
    const end = () => { if (done) return; done = true; clearTimeout(TALK.guard); if (TALK.bed) TALK.bed.stop(.08); TALK.bed = null; TALK.now = null; if (q.src) { const s = q.src; q.src = null; s.onended = null; try { s.stop(); } catch (e) {} s.disconnect(); } if (ctx && on()) { spawn('radio_out', 1, null, { pr: 10 }); ramp(N.duck.gain, 1, .3); } setTimeout(nextTalk, 350); }; q.end = end;
    if (rec) {
      TALK.bed = loop('radio_bed', null, .22, { pr: 9, in: .05 }); let late = false; const go = b => {
        if (done || late) return; late = true; clearTimeout(TALK.guard); if (!b || !on()) return synth(q, v, end, () => done);
        const s = q.src = ctx.createBufferSource(); s.buffer = b; s.connect(N.voice); s.onended = end; s.start(ctx.currentTime + .1); TALK.guard = setTimeout(end, b.duration * 1000 + 1500);
      }; TALK.guard = setTimeout(() => go(null), 3000); voiceBuf(q.line).then(go); return;   // 3초 안에 못 받으면 기기 음성으로
    }
    synth(q, v, end, () => done);
  }
  function synth(q, v, end, over) {
    if (TALK.bed) TALK.bed.stop(.05); TALK.bed = loop('radio_bed', null, v ? .35 : .6, { pr: 9, in: .05 }); if (!v) { TALK.guard = setTimeout(end, Math.min(1400, 400 + q.line.length * 30)); return; }
    TALK.guard = setTimeout(() => { try { SY.cancel(); } catch (e) {} end(); }, 2500 + q.line.length * 260); setTimeout(() => { if (over()) return; try { const u = q.u = new SpeechSynthesisUtterance(q.line), P = VO[q.who] || VO.hq; u.voice = v; u.lang = 'ko-KR'; u.pitch = P[0]; u.rate = P[1]; u.volume = cl((vol.master == null ? set().vol == null ? .7 : set().vol : vol.master) * vol.voice * 1.2, 0, 1); u.onend = u.onerror = end; SY.speak(u); } catch (e) { end(); } }, 160);
  }
  function hush() { TALK.q.length = 0; try { SY && SY.cancel(); } catch (e) {} if (TALK.now) TALK.now.end(); }

  /* ---------- 80ms 마다: 자리 옮기기·가림·잔향·배경음·음악·숨소리 ---------- */
  let tk = 0, run = 0, breathT = 0;
  function tick() {
    if (!on()) return; tk++; if (hr.a && ctx.state === 'running') hrTick(); rays = LOW() ? 5 : 12; listen(); const now = ctx.currentTime; if (amb.want !== undefined) ambient(amb.want);
    for (const e of live.slice()) { if (e.dead) continue; if (!e.loop && e.end && now > e.end + .5) { e.dead = true; live.splice(live.indexOf(e), 1); continue; } if (!e.pos) continue; if (e.live) { const p = e.live, j = Math.hypot(p.x - e.pos.x, p.y - e.pos.y, p.z - e.pos.z); if (j > 6) e.live = null; else if (j > .02) { e.pos.x = p.x; e.pos.y = p.y; e.pos.z = p.z; } } if (e.loop || e.end - now > .15) place(e); }
    for (const k in held) { const q = held[k]; if (now - q.t > .28 || !q.h.on) { const p = q.h.e.pos; q.h.stop(.12); spawn(q.n + '_off', q.v, p); delete held[k]; } }
    if (tk % 6 === 0) measure(); if (tk % 5 === 0) { ambTick(now); musTick(); }
    const g = game(), p = g.player; if (p && p.alive && g.W && tk % 5 === 1) {   // 숨소리: 오래 달렸거나 많이 다쳤을 때
      run = cl(run + (p.sprint ? .4 : -.55), 0, 12); const hurt = p.hp / p.maxHp < .3; if ((run > 7 || hurt) && now > breathT) { breathT = now + (hurt ? 2.3 : 2.8); mine('breath', hurt ? .7 : .45); }
      if (g.monsters && g.monsters.length) { for (const m of g.monsters) if (man && man.banks[m.type] && !banks[m.type]) bank(m.type); if (performance.now() - monAuto > 7000 && Math.random() < .2) { const c = g.monsters.filter(m => m.alive && Math.hypot(m.c.x - L.x, m.c.z - L.z) < 26); if (c.length) { const m = c[Math.random() * c.length | 0]; mon(m.type, 'idle', m.c, 1, { auto: 1 }); } } }
    }
  }
  const surface = m => { if (m) surf = mat(m); return surf; };
  const preload = a => Promise.all([].concat(a || []).map(k => bank(k)));
  return { init, play, setVol, setVols, group, loop, ambient, surface, voice, voicePre, voiceLen, hush, music(v) { mus.set = v == null ? null : cl(v, 0, 1); }, mon: (t, e, p, v) => on() && man ? mon(t, e, p, v) : null, preload, has,
    get names() { return man ? Object.keys(man.s) : []; }, _: { hr, tick, bank, manifest, live, banks, space, amb, mus, get man() { return man; }, get ctx() { return ctx; }, get N() { return N; }, koVoice } };
})();
