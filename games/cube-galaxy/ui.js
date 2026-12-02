// 큐브 갤럭시: 픽토그램 아이콘(SVG) · HUD · 메뉴(도구·펫·은하 지도·설정) · 행성 카드
import { TOOLS, PETS, PET_ABIL, HAZARDS, KINDS, RARITY, toolUpCost, toolUpRate, toolMul, petUpCost, petUpRate, petVal, SUITS, REELS, ROUL_W, ROUL_RAR, MAT_PTS, shipCost, shipMul, TICKET_PRICE, AUTO_TIME, spinReel } from './data.js';

// 24×24 선 그림 (굵기 2, 둥근 끝). 'F' 접두 = 채우기
const IC = {
  dust: ['M12 3l2.4 5.6 6 .5-4.6 3.9 1.4 5.9L12 15.8 6.8 18.9l1.4-5.9L3.6 9.1l6-.5z'], shield: ['M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z'],
  planet: ['M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z', 'M3 15c4 1.5 14-3 18-7'], rocket: ['M12 2c3 2.5 4 6 4 10l-2 4h-4l-2-4c0-4 1-7.5 4-10z', 'M10 16l-1 4 3-2 3 2-1-4', 'M12 8a1.5 1.5 0 1 0 0 .1'],
  tower: ['M8 21V9h8v12', 'M6 21h12', 'M10 9V5h4v4', 'M12 5V2l4 1.2-4 1'], gear: ['M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z', 'M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1'],
  paw: ['M8 14c-2 2-2 5 1 5 1.5 0 2-1 3-1s1.5 1 3 1c3 0 3-3 1-5-1.5-1.5-2-3-4-3s-2.5 1.5-4 3z', 'M6 10a1.5 2 0 1 0 0 .1M18 10a1.5 2 0 1 0 0 .1M9.5 6a1.5 2 0 1 0 0 .1M14.5 6a1.5 2 0 1 0 0 .1'],
  tools: ['M14 4l6 6-3 3-6-6z', 'M11 7L4 14l3 3 7-7', 'M4 20l3-3'], map: ['M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z', 'M9 4v14M15 6v14'], close: ['M6 6l12 12M18 6L6 18'],
  up: ['M12 19V5M6 11l6-6 6 6'], lock: ['M7 11V8a5 5 0 0 1 10 0v3', 'M5 11h14v10H5z'], check: ['M5 12.5l4.5 4.5L19 7'], warn: ['M12 3l10 18H2z', 'M12 10v5M12 18v.1'],
  sound: ['M4 9h4l5-4v14l-5-4H4z', 'M16 9c1.5 1.5 1.5 4.5 0 6M19 6c3 3 3 9 0 12'], mute: ['M4 9h4l5-4v14l-5-4H4z', 'M16 9l5 6M21 9l-5 6'], hand: ['M8 13V6a1.5 1.5 0 0 1 3 0v5', 'M11 11V4.5a1.5 1.5 0 0 1 3 0V11', 'M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L4 14a1.5 1.5 0 0 1 2.4-1.8L8 14'],
  flag: ['M6 21V4', 'M6 4h11l-2.5 4L17 12H6'], heart: ['M12 20C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 6.5A4.5 4.5 0 0 1 21 8.5C21 12 19 15 12 20z'], cube: ['M12 3l8 4.5v9L12 21l-8-4.5v-9z', 'M4 7.5l8 4.5 8-4.5M12 12v9'],
  dog: ['M5 8l2-4 3 3h4l3-3 2 4v5c0 4-3 7-7 7s-7-3-7-7z', 'M9.5 12v.1M14.5 12v.1', 'M11 15h2l-1 1.2z'], cat: ['M5 4l3 4h8l3-4v9c0 4-3 7-7 7s-7-3-7-7z', 'M9.5 12v.1M14.5 12v.1', 'M12 14.5v1M9 16l-4 .5M15 16l4 .5'],
  bird: ['M4 13c0-4 3-7 7-7 3 0 5 2 5 2l4-1-2 3c0 5-4 9-9 9H5l2-3c-2 0-3-1.5-3-3z', 'M13 10v.1'], star: ['M12 4l2 5 5 .5-4 3.4 1.3 5.1L12 15.3 7.7 18l1.3-5.1L5 9.5l5-.5z'],
  speed: ['M4 16a8 8 0 1 1 16 0', 'M12 16l4-5'], coin: ['M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z', 'M12 8v8M9.5 10h3.5a1.5 1.5 0 0 1 0 3h-2a1.5 1.5 0 0 0 0 3H14'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'], clover: ['M12 12c-4 0-4-6 0-6s4 6 0 6zM12 12c0 4-6 4-6 0s6-4 6 0zM12 12c4 0 4 6 0 6s-4-6 0-6zM12 12c0-4 6-4 6 0s-6 4-6 0z', 'M12 12l3 8'],
  slow: ['M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z', 'M12 8v4l2 2'], double: ['M4 8h10v10H4z', 'M10 4h10v10'], magnet: ['M6 4v8a6 6 0 0 0 12 0V4', 'M6 8h4M14 8h4'], robot: ['M6 8h12v10H6z', 'M12 4v4M9 12v.1M15 12v.1M10 15h4'],
  menu: ['M4 7h16M4 12h16M4 17h16'], back: ['M15 5l-7 7 7 7'], dice: ['M5 5h14v14H5z', 'M9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1'],
  suit: ['M7 9a5 5 0 0 1 10 0v4H7z', 'M9 9.5h6v2.5H9z', 'M6 13h12l1 8H5z', 'M10 17h4'], ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', 'M14 7v10'], bag: ['M6 8h12l1 12H5z', 'M9 8a3 3 0 0 1 6 0', 'M9 13h6'],
  skull: ['M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z', 'M9 11a1.5 1.5 0 1 0 0 .1M15 11a1.5 1.5 0 1 0 0 .1', 'M10 20v-2M14 20v-2'], wheel: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4'], ship: ['M12 2c3 2.5 4 6 4 10l-2 4h-4l-2-4c0-4 1-7.5 4-10z', 'M8 13l-3 4h3M16 13l3 4h-3', 'M12 8a1.5 1.5 0 1 0 0 .1'],
  music: ['M9 18V5l11-2v13', 'M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z'], play: ['M7 4l13 8-13 8z'], pause: ['M7 4h3v16H7zM14 4h3v16h-3z'],
  // 도구 20
  t_pick: ['M5 20L15 10', 'M9 5c4-2 8-1 11 3', 'M12 7l5 5'], t_hammer: ['M7 21l8-8', 'M11 5l8 8-3 3-8-8z'], t_laser: ['M4 14h7l2-4h3v8h-3l-2-4', 'M16 14h5M18 11l2-2M18 17l2 2'],
  t_vacuum: ['M4 18h6l4-8', 'M14 10l6-4v14l-6-4', 'M4 18v2'], t_net: ['M4 4l16 16M4 12l8 8M12 4l8 8', 'M4 4h8v8H4z'], t_boomer: ['M5 18L12 5l7 13', 'M5 18l3-1M19 18l-3-1'],
  t_whip: ['M4 20l3-3', 'M7 17c3-3 1-7 5-9s7 2 9-2'], t_scythe: ['M6 21L14 6', 'M14 6c-3-2-7-1-9 2 3-.5 6 .5 9 3'], t_drone: ['M8 11h8v4H8z', 'M4 8h5M15 8h5M6.5 8v3M17.5 8v3', 'M12 15v3'],
  t_sonic: ['M4 12h2', 'M9 8c2 2.5 2 5.5 0 8M13 5c3.5 4 3.5 10 0 14M17 3c4.5 5 4.5 13 0 18'], t_magnet: ['M7 4v8a5 5 0 0 0 10 0V4', 'M7 8h3M14 8h3', 'M10 20l2-2 2 2'],
  t_plasma: ['M3 11h12v4H3z', 'M15 12h3l3-2v6l-3-2h-3', 'M6 15v3'], t_icicle: ['M12 2l3 9-3 11-3-11z', 'M10 9h4'], t_saw: ['M12 4l2 2.5 3-.5.5 3L20 12l-2.5 2 .5 3-3 .5L12 20l-2-2.5-3 .5-.5-3L4 12l2.5-2-.5-3 3-.5z', 'M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4z'],
  t_hook: ['M12 3v9a4 4 0 1 1-4-4', 'M12 3l3 3'], t_bomb: ['M11 9a6 6 0 1 0 .1 0z', 'M14 7l3-3M17 4l2 1M17 4l1-2'], t_twister: ['M4 5h16M6 9h12M8 13h8M10 17h5M11 21h3'],
  t_saber: ['M5 19l2-2', 'M7 17L18 6', 'M5 15l4 4'], t_chain: ['M13 2L5 13h6l-2 9 9-12h-6z'], t_gravorb: ['M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12z', 'M3 12c2-4 16-4 18 0', 'M3 12c2 4 16 4 18 0'],
  // 위험 15
  h_lava: ['M4 20h16', 'M8 20l2-8 2 3 2-7 2 12', 'M10 6v.1M14 3v.1'], h_meteor: ['M14 10a4 4 0 1 0 .1 0z', 'M3 3l8 8M6 2l6 6M2 6l6 6'], h_lightning: ['M13 2L5 13h6l-2 9 9-12h-6z'],
  h_blizzard: ['M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9', 'M10 4.5l2 2 2-2M10 19.5l2-2 2 2'], h_tornado: ['M4 5h16M6 9h12M8 13h8M10 17h5M11 21h3'], h_gas: ['M7 18a4 4 0 0 1-.6-7.95A6 6 0 0 1 18 9.6 4.2 4.2 0 0 1 17.5 18z', 'M9 14v.1M13 13v.1M15 15v.1'],
  h_quicksand: ['M3 9c3-2 6 2 9 0s6-2 9 0', 'M3 14c3-2 6 2 9 0s6-2 9 0', 'M12 3v4M10 5l2 2 2-2'], h_tide: ['M2 15c3-4 6-4 8-1s5 3 7-1c1-2 3-3 5-2', 'M2 20c3-2 6 2 10 0s7-2 10 0'],
  h_acidrain: ['M7 13a4 4 0 0 1-.6-7.95A6 6 0 0 1 18 4.6 4.2 4.2 0 0 1 17.5 13z', 'M8 16l-1 3M12 16l-1 3M16 16l-1 3'], h_critter: ['M6 9l-2-4M18 9l2-4', 'M5 14a7 6 0 1 0 14 0a7 6 0 1 0-14 0z', 'M9 13l2 1M15 13l-2 1', 'M10 17h4'],
  h_spikes: ['M3 20l3-10 3 10 3-14 3 14 3-10 3 10'], h_icicle: ['M3 4h18', 'M6 4l2 9 2-9M11 4l2 13 2-13M16 4l1.5 7L19 4'], h_flare: ['M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z', 'M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5'],
  h_gravity: ['M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0', 'M12 5a7 7 0 1 1-7 7', 'M12 8.5a3.5 3.5 0 1 1-3.5 3.5'], h_efield: ['M4 12h3l2-5 3 10 3-10 2 5h3'],
  // 채집 방식 12
  k_mine: ['M4 20l7-7', 'M9 6c4-2 8-1 11 3'], k_crystal: ['M12 3l5 6-5 12-5-12z', 'M7 9h10'], k_chop: ['M12 21V11', 'M7 11h10l-5-8z'], k_pick: ['M12 8a5 5 0 1 0 .1 0z', 'M12 8V4l3-1'], k_pluck: ['M12 21v-9', 'M12 12c-3 0-5-2-5-5 3 0 5 2 5 5zM12 12c3 0 5-2 5-5-3 0-5 2-5 5z'],
  k_catch: ['M12 12a8 8 0 1 0 .1 0z', 'M9 10v.1M15 10v.1'], k_scoop: ['M4 11h16c0 5-3.5 8-8 8s-8-3-8-8z', 'M12 11V4'], k_suck: ['M12 20v-6', 'M8 10c-3 0-3-4 0-4 0-3 8-3 8 0 3 0 3 4 0 4z'], k_melt: ['M6 6h12v8H6z', 'M9 17v2M12 17v4M15 17v2'],
  k_orb: ['M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z', 'M12 2v2M12 20v2M4 12H2M22 12h-2'], k_dig: ['M12 3v11', 'M8 10l4 4 4-4', 'M4 20h16'], k_charge: ['M8 6h8v14H8z', 'M10 3h4', 'M13 9l-2 4h3l-2 4'],
};
export function icon(name, cls = '') { const ps = IC[name] || IC.cube; return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ps.map((d) => (d[0] === 'F' ? `<path d="${d.slice(1)}" class="f"/>` : `<path d="${d}"/>`)).join('')}</svg>`; }
const $ = (s) => document.querySelector(s);
const fmt = (n) => { n = Math.floor(n); if (n < 1e4) return n.toLocaleString('ko-KR'); const u = [['조', 1e12], ['억', 1e8], ['만', 1e4]]; for (const [s, v] of u) if (n >= v) return (n / v).toFixed(n / v >= 100 ? 0 : 1).replace(/\.0$/, '') + s; return String(n); };
export { fmt };
const ABIL_IC = { auto: 'robot', magnet: 'magnet', speed: 'speed', shield: 'shield', lucky: 'clover', coin: 'coin', scout: 'eye', heal: 'heart', slow: 'slow', double: 'double' };

const BONUS_N = { yield: ['채집량', '%'], dust: ['별가루', '%'], speed: ['이동', '%'], magnet: ['끌어오기', 'm'], shield: ['피해 감소', '%'], luck: ['희귀', '%'], ticket: ['티켓 추가', '%'], auto: ['자동 채집', '%'] };
const bonusTxt = (b) => Object.entries(b).map(([k, v]) => `${BONUS_N[k][0]} +${+v.toFixed(1)}${BONUS_N[k][1]}`).join(' · ');
const pct = (w) => { const t = REELS[0].items.reduce((a, it) => a + ROUL_W[it.rar], 0); return w / t; };
const grp = (k) => REELS[0].items.filter((it) => it.rar === k).length * pct(ROUL_W[k]);
const CELL = 64;

export class UI {
  constructor(G) { this.G = G; this.tab = 'tools'; this.petFam = 'dog'; this.open = false; this.spinning = false; document.addEventListener('click', (e) => this.click(e)); }
  fill() { for (const el of document.querySelectorAll('[data-ic]')) el.innerHTML = icon(el.dataset.ic); }
  hud() {
    const G = this.G, S = G.S, P = G.planet; if (!P) return;
    $('#dust').textContent = fmt(S.dust); $('#tix').textContent = fmt(S.tickets);
    const left = P.nodes.filter((n) => n.alive).length, tot = P.nodes.length;
    $('#pname').textContent = P.info.name; $('#pnum').textContent = `#${P.info.n + 1} · ${P.info.biome.name}`;
    $('#prog i').style.width = ((tot - left) / tot * 100) + '%'; $('#progt').textContent = left ? `남은 자원 ${left}/${tot}` : '모든 자원 채집 완료';
    $('#hp i').style.width = Math.max(0, G.hp / G.maxhp * 100) + '%';
    $('#shipchip').innerHTML = `${icon('ship')}<b>Lv.${S.ship}</b><span>×${fmt2(shipMul(S.ship))}</span>${S.autoOn ? `<em>${icon('robot')}자동</em>` : ''}`;
    const key = P.info.n + ':' + S.tool + ':' + (S.tools[S.tool] || 0) + ':' + S.pet + ':' + (S.pets[S.pet] ?? '');
    if (key !== this.hk) {
      this.hk = key; const T = TOOLS.find((t) => t.id === S.tool);
      $('#hz').innerHTML = P.info.hz.map((h) => `<span class="chip" title="${HAZARDS[h].name}" style="--c:${HAZARDS[h].col}">${icon('h_' + h)}<b>${HAZARDS[h].name}</b></span>`).join('');
      $('#toolbtn').innerHTML = `${icon('t_' + T.id)}<small>${T.name} +${S.tools[S.tool] || 0}</small>`;
      const pet = PETS.find((p) => p.id === S.pet); $('#petbtn').innerHTML = pet ? `${icon(pet.fam)}<small>${pet.name} +${S.pets[pet.id]}</small>` : `${icon('paw')}<small>펫 없음</small>`;
      $('#inv').innerHTML = P.info.res.map(([nm, kind, col], i) => `<span class="res" style="--c:${col}" title="${nm}">${icon('k_' + kind)}<b id="inv${i}">0</b></span>`).join('') + `<span class="res bagres hidden" id="bagres" style="--c:#ff6a7a">${icon('bag')}<b>잔해</b></span>`;
    }
    P.info.res.forEach((_, i) => { const el = $('#inv' + i); if (el) el.textContent = fmt(G.inv[i] || 0); });
    const br = $('#bagres'); if (br) br.classList.toggle('hidden', !G.bag);
  }
  toast(msg, kind = '') { const el = document.createElement('div'); el.className = 'toast ' + kind; el.innerHTML = msg; $('#toasts').prepend(el); while ($('#toasts').children.length > 4) $('#toasts').lastChild.remove(); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100); }
  banner(title, sub, icons = '') { const el = $('#banner'); el.innerHTML = `<h1>${title}</h1><p>${sub}</p>${icons ? `<div class="bi">${icons}</div>` : ''}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this.bt); this.bt = setTimeout(() => el.classList.remove('show'), 3800); }
  float(text, x, y, col = '#fff', big) { const el = document.createElement('div'); el.className = 'float' + (big ? ' big' : ''); el.innerHTML = text; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = col; $('#floats').appendChild(el); setTimeout(() => el.remove(), 1100); }
  action(label, ic) { const el = $('#actbtn'); el.classList.toggle('hidden', !label); if (label && el.dataset.l !== label) { el.dataset.l = label; el.innerHTML = `${icon(ic)}<b>${label}</b>`; } }
  died(on, msg) { const el = $('#died'); el.classList.toggle('hidden', !on); if (on) { $('#diedmsg').innerHTML = msg; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); } }
  // ---------------------------------------------------------------- 메뉴
  openMenu(tab) { this.tab = tab || this.tab; this.open = true; this.G.paused = true; $('#menu').classList.remove('hidden'); this.G.sfx('open'); this.render(); }
  close() { if (this.spinning) return; this.open = false; this.G.paused = false; $('#menu').classList.add('hidden'); this.G.sfx('close'); this.G.save(); }
  render() {
    const G = this.G, S = G.S; let h = '';
    const tabs = [['tools', '도구', 'tools'], ['suits', '수트', 'suit'], ['pets', '펫', 'paw'], ['ship', '우주선', 'ship'], ['map', '은하 지도', 'map'], ['set', '설정', 'gear']];
    h += `<header><div class="tabs">${tabs.map(([k, n, ic]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${icon(ic)}<span>${n}</span></button>`).join('')}</div><div class="wallet">${icon('dust')}${fmt(S.dust)}</div><button class="x" data-a="close">${icon('close')}</button></header><div class="body">`;
    if (this.tab === 'tools') {
      h += `<p class="hint">20가지 도구는 채집량이 모두 같고 방식·범위·속도만 달라요. 강화 성공 확률 = 1 ÷ 1.2<sup>n</sup>.</p><div class="grid">` + TOOLS.map((t) => {
        const own = S.tools[t.id] !== undefined, lv = S.tools[t.id] || 0, on = S.tool === t.id, cost = toolUpCost(lv, t.price), rate = toolUpRate(lv);
        return `<div class="card ${on ? 'on' : ''} ${own ? '' : 'locked'}"><div class="ci">${icon('t_' + t.id)}</div><div class="cb"><b>${t.name}${own ? ` <i>+${lv}</i>` : ''}</b><span>${t.desc}</span><small>${MODE[t.mode]} · 범위 ${t.range}m · ${t.n > 1 ? '여러 개' : '하나씩'} · 간격 ${t.cd}s</small></div><div class="cbtn">${own ? `${on ? `<em>${icon('check')}장착 중</em>` : `<button data-eq="${t.id}">장착</button>`}<button class="up" data-up="${t.id}" ${S.dust < cost ? 'disabled' : ''}>${icon('up')}${fmt(cost)}<small>${(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}%</small></button>` : `<button class="buy" data-buy="${t.id}" ${S.dust < t.price ? 'disabled' : ''}>${icon('dust')}${fmt(t.price)}</button>`}</div></div>`;
      }).join('') + '</div>';
    } else if (this.tab === 'suits') {
      h += `<p class="hint">수트는 모습만 바꿔요. 산 수트는 언제든 갈아입을 수 있어요.</p><div class="grid">` + SUITS.map((s) => {
        const own = !!S.suits[s.id], on = S.suit === s.id;
        return `<div class="card ${on ? 'on' : ''} ${own ? '' : 'locked'}"><div class="ci suit" style="--a:${s.suit};--b:${s.trim};--v:${s.visor}"><i class="hm"></i><i class="vz"></i><i class="bd"></i></div><div class="cb"><b>${s.name}</b><span>${s.desc}</span><small>헬멧 ${HELM[s.helm]} · 등짐 ${PACK[s.pack]}</small></div><div class="cbtn">${own ? (on ? `<em>${icon('check')}입는 중</em>` : `<button data-suit="${s.id}">입기</button>`) : `<button class="buy" data-sbuy="${s.id}" ${S.dust < s.price ? 'disabled' : ''}>${icon('dust')}${fmt(s.price)}</button>`}</div></div>`;
      }).join('') + '</div>';
    } else if (this.tab === 'pets') {
      const fams = [['dog', '강아지'], ['cat', '고양이'], ['bird', '새']];
      h += `<div class="seg">${fams.map(([k, n]) => `<button data-fam="${k}" class="${this.petFam === k ? 'on' : ''}">${icon(k)}${n}</button>`).join('')}</div><p class="hint">펫은 한 마리를 데리고 다녀요. 강화 성공 확률 = 1 ÷ 1.4<sup>n</sup>.</p><div class="grid">` + PETS.filter((p) => p.fam === this.petFam).map((p) => {
        const own = S.pets[p.id] !== undefined, lv = S.pets[p.id] || 0, on = S.pet === p.id, A = PET_ABIL[p.abil], cost = petUpCost(lv, p.price), rate = petUpRate(lv);
        return `<div class="card ${on ? 'on' : ''} ${own ? '' : 'locked'}"><div class="ci pet" style="--a:${p.look.a};--b:${p.look.b}">${icon(p.fam)}</div><div class="cb"><b>${p.name}${own ? ` <i>+${lv}</i>` : ''}</b><span class="ab">${icon(ABIL_IC[p.abil])}${A.name} <strong>${petVal(p, lv)}${A.unit === '%' ? '%' : ' ' + A.unit}</strong></span></div><div class="cbtn">${own ? `${on ? `<button data-uneq="1">해제</button>` : `<button data-peq="${p.id}">데려가기</button>`}<button class="up" data-pup="${p.id}" ${S.dust < cost ? 'disabled' : ''}>${icon('up')}${fmt(cost)}<small>${(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}%</small></button>` : `<button class="buy" data-pbuy="${p.id}" ${S.dust < p.price ? 'disabled' : ''}>${icon('dust')}${fmt(p.price)}</button>`}</div></div>`;
      }).join('') + '</div>';
    } else if (this.tab === 'ship') {
      const L = S.ship, c = shipCost(L), tp = TICKET_PRICE(S.tBought), B = G.bonusAll(), at = Math.min(1, S.playTime / AUTO_TIME);
      h += `<div class="shipbox"><div class="shiplv"><div class="big2">${icon('ship')}<b>Lv.${L}</b></div><div><span>채집량 배율</span><strong>×${fmt2(shipMul(L))}</strong><small>다음 단계 ×${fmt2(shipMul(L + 1))} (1.2<sup>${L + 1}</sup>)</small></div></div>
        <div class="shipup"><div><span>강화 재료 점수</span><b>${fmt(S.pts)} / ${fmt(c.pts)}</b><div class="bar"><i style="width:${Math.min(100, S.pts / c.pts * 100)}%"></i></div></div><button class="buy" data-ship ${S.pts < c.pts || S.dust < c.dust ? 'disabled' : ''}>${icon('up')}강화 · ${icon('dust')}${fmt(c.dust)}</button></div>
        <p class="hint">강화는 무제한이에요. 단계마다 채집량이 1.2배씩 거듭제곱으로 늘어나요. 재료 점수는 룰렛의 <b>재료</b> 줄에서 얻어요.</p></div>
        <h3 class="sh">${icon('wheel')}우주선 강화 룰렛 <span class="tixn">${icon('ticket')}${fmt(S.tickets)}</span></h3>
        <div class="roul" id="roul">${REELS.map((rl, i) => `<div class="reel"><div class="rlab">${icon(rl.ic)}${rl.name}</div><div class="win"><div class="strip" id="strip${i}">${cellHtml(this.last ? this.last[i] : rl.items[0])}</div><i class="mark"></i></div></div>`).join('')}</div>
        <div class="rbtns"><button class="spin" data-spin ${S.tickets < 1 ? 'disabled' : ''}>${icon('wheel')}돌리기 <small>티켓 1</small></button><button data-tbuy ${S.dust < tp ? 'disabled' : ''}>${icon('ticket')}티켓 사기 · ${icon('dust')}${fmt(tp)}</button></div>
        <div id="rres" class="rres">${this.lastMsg || ''}</div>
        <p class="hint">행성을 정복하면 티켓 3장. 줄마다 22종 · 희귀도별 확률: ${ROUL_RAR.map((r, k) => `<span style="color:${r.col}">${r.name} ${(grp(k) * 100).toFixed(k === 5 ? 4 : k === 4 ? 2 : 1)}%</span>`).join(' · ')} (★ 최종은 줄마다 약 ${fmt(Math.round(1 / pct(ROUL_W[5])))}분의 1)</p>
        <h3 class="sh">${icon('robot')}행성 자동 채집</h3>
        <div class="row auto">${at < 1 ? `<span>2시간 플레이하면 해금돼요 · 남은 시간 <b>${hms(AUTO_TIME - S.playTime)}</b></span><div class="bar wide"><i style="width:${at * 100}%"></i></div>` : `<span>드론 편대가 행성 곳곳의 자원을 알아서 채집해요${B.auto ? ` (속도 +${Math.round(B.auto)}%)` : ''}.</span><button data-auto class="tg ${S.autoOn ? 'on' : ''}">${icon(S.autoOn ? 'pause' : 'play')}${S.autoOn ? '켜짐' : '꺼짐'}</button>`}</div>
        <h3 class="sh">${icon('tools')}보유 장비·파츠 <small>${Object.keys(B).length ? bonusTxt(B) : '아직 없어요'}</small></h3>
        <div class="gear">${REELS.slice(1).flatMap((rl) => rl.items).filter((it) => S.gear[it.id]).sort((a, b) => b.rar - a.rar).map((it) => `<span class="gi" style="--c:${ROUL_RAR[it.rar].col}" title="${bonusTxt(it.b)}">${icon(it.ic)}<b>${it.name}</b><i>×${S.gear[it.id]}</i></span>`).join('') || '<p class="hint">룰렛에서 장비와 파츠를 모아 보세요.</p>'}</div>`;
    } else if (this.tab === 'map') {
      h += `<p class="hint">정복한 행성 ${S.conquered.length}개 · 현재 #${G.planet ? G.planet.info.n + 1 : '-'} · 플레이 시간 ${hms(S.playTime)}</p><div class="list">${S.conquered.slice().reverse().map((c) => `<div class="row">${icon('flag')}<b>${c.name}</b><span>#${c.n + 1} · ${c.biome} · 위험 ${c.hz}</span></div>`).join('') || '<p class="hint">아직 정복한 행성이 없어요.</p>'}</div>`;
    } else if (this.tab === 'set') {
      const p = G.prefs;
      h += `<div class="list"><div class="row"><b>화질</b><div class="seg sm">${['auto:자동', 'low:낮음', 'high:높음'].map((s) => { const [v, n] = s.split(':'); return `<button data-q="${v}" class="${p.q === v ? 'on' : ''}">${n}</button>`; }).join('')}</div></div>
        <div class="row"><b>효과음</b><button data-snd class="tg ${p.snd ? 'on' : ''}">${icon(p.snd ? 'sound' : 'mute')}${p.snd ? '켜짐' : '꺼짐'}</button></div>
        <div class="row"><b>배경음악</b><button data-bgm class="tg ${p.bgm ? 'on' : ''}">${icon(p.bgm ? 'music' : 'mute')}${p.bgm ? '켜짐' : '꺼짐'}</button></div>
        <div class="row"><b>조작</b><span>${G.touch ? '왼쪽 화면 끌기 = 이동 · 오른쪽 화면 끌기 = 시점 · 손 버튼 길게 = 채집' : 'WASD 이동 · 마우스 끌기/Q·E 시점 · Space(길게) 채집 · 1~0 도구 · F 타워/우주선 · I 인벤토리 · Esc 메뉴'}</span></div>
        <div class="row"><b>처음부터</b><span>모든 기록이 지워져요</span><button data-reset class="danger">${this.confirmReset ? '한 번 더 누르면 초기화' : '초기화'}</button></div></div>`;
    }
    $('#mbox').innerHTML = h + '</div>';
  }
  click(e) {
    const b = e.target.closest('button'); if (!b) return; const G = this.G, S = G.S, d = b.dataset;
    if (b.id === 'menubtn') return this.openMenu();
    if (b.id === 'toolbtn') return this.openMenu('tools');
    if (b.id === 'petbtn') return this.openMenu('pets');
    if (b.id === 'shipchip') return this.openMenu('ship');
    if (!b.closest('#mbox')) return;
    if (b.disabled || this.spinning) return; G.sfx('ui');
    if (d.a === 'close') return this.close();
    if (d.tab) { this.tab = d.tab; return this.render(); }
    if (d.fam) { this.petFam = d.fam; return this.render(); }
    if (d.buy) { const t = TOOLS.find((x) => x.id === d.buy); if (S.dust < t.price) return; S.dust -= t.price; S.tools[t.id] = 0; S.tool = t.id; G.equipTool(); G.sfx('buy'); G.sfx('equip'); this.toast(`${icon('t_' + t.id)} ${t.name} 획득!`); }
    if (d.eq) { S.tool = d.eq; G.equipTool(); G.sfx('equip'); }
    if (d.up) { const t = TOOLS.find((x) => x.id === d.up), lv = S.tools[t.id], cost = toolUpCost(lv, t.price); if (S.dust < cost) return; S.dust -= cost; if (Math.random() < toolUpRate(lv)) { S.tools[t.id]++; G.sfx('success'); this.toast(`${icon('up')} ${t.name} +${S.tools[t.id]} 강화 성공! (채집량 ×${toolMul(S.tools[t.id]).toFixed(2)})`, 'good'); } else { G.sfx('fail'); this.toast(`${icon('close')} ${t.name} 강화 실패…`, 'bad'); } }
    if (d.sbuy) { const s = SUITS.find((x) => x.id === d.sbuy); if (S.dust < s.price) return; S.dust -= s.price; S.suits[s.id] = 1; S.suit = s.id; G.equipSuit(); G.sfx('buy'); G.sfx('suit'); this.toast(`${icon('suit')} ${s.name} 수트를 입었어요!`, 'good'); }
    if (d.suit) { S.suit = d.suit; G.equipSuit(); G.sfx('suit'); }
    if (d.pbuy) { const p = PETS.find((x) => x.id === d.pbuy); if (S.dust < p.price) return; S.dust -= p.price; S.pets[p.id] = 0; S.pet = p.id; G.equipPet(); G.sfx('buy'); this.toast(`${icon(p.fam)} ${p.name}이(가) 함께해요!`); }
    if (d.peq) { S.pet = d.peq; G.equipPet(); G.sfx('equip'); }
    if (d.uneq) { S.pet = null; G.equipPet(); }
    if (d.pup) { const p = PETS.find((x) => x.id === d.pup), lv = S.pets[p.id], cost = petUpCost(lv, p.price); if (S.dust < cost) return; S.dust -= cost; if (Math.random() < petUpRate(lv)) { S.pets[p.id]++; G.sfx('success'); this.toast(`${icon('up')} ${p.name} +${S.pets[p.id]} 강화 성공!`, 'good'); } else { G.sfx('fail'); this.toast(`${icon('close')} ${p.name} 강화 실패…`, 'bad'); } }
    if (d.ship !== undefined) { const c = shipCost(S.ship); if (S.pts < c.pts || S.dust < c.dust) return; S.pts -= c.pts; S.dust -= c.dust; S.ship++; G.sfx('success'); G.sfx('build', { i: S.ship % 8 }); G.shipUp && G.shipUp(); this.toast(`${icon('ship')} 우주선 Lv.${S.ship}! 채집량 ×${fmt2(shipMul(S.ship))}`, 'good'); }
    if (d.tbuy !== undefined) { const tp = TICKET_PRICE(S.tBought); if (S.dust < tp) return; S.dust -= tp; S.tBought++; S.tickets++; G.sfx('buy'); }
    if (d.auto !== undefined) { S.autoOn = !S.autoOn; G.sfx(S.autoOn ? 'equip' : 'close'); }
    if (d.spin !== undefined) { if (S.tickets < 1) return; S.tickets--; return this.spin(); }
    if (d.q) { G.prefs.q = d.q; G.savePrefs(); G.save(); location.reload(); return; }
    if (d.snd !== undefined) { G.prefs.snd = !G.prefs.snd; G.savePrefs(); G.snd.setVol(); }
    if (d.bgm !== undefined) { G.prefs.bgm = !G.prefs.bgm; G.savePrefs(); G.snd.setVol(); }
    if (d.reset !== undefined) { if (!this.confirmReset) { this.confirmReset = true; return this.render(); } G.reset(); return; }
    this.hk = ''; G.save(); this.render();
  }
  // ---------------------------------------------------------------- 룰렛: 3줄이 차례로 멈춤
  spin() {
    const G = this.G, S = G.S, luck = (G.bonusAll().luck || 0) / 100;
    const res = REELS.map((rl) => { let it = spinReel(rl); if (luck > 0 && Math.random() < Math.min(0.5, luck) && it.rar < 4) { const it2 = spinReel(rl); if (it2.rar > it.rar) it = it2; } return it; });
    this.spinning = true; this.lastMsg = ''; this.render(); $('#rres').innerHTML = '';
    const N = 34, times = [1.6, 2.3, 3.0];
    REELS.forEach((rl, i) => {
      const st = $('#strip' + i), cells = []; for (let k = 0; k < N - 1; k++) cells.push(rl.items[Math.floor(Math.random() * rl.items.length)]); cells.push(res[i]);
      st.innerHTML = cells.map(cellHtml).join(''); st.style.transition = 'none'; st.style.transform = 'translateY(0)'; void st.offsetWidth;
      st.style.transition = `transform ${times[i]}s cubic-bezier(.15,.75,.2,1)`; st.style.transform = `translateY(${-(N - 1) * CELL}px)`;
      setTimeout(() => { G.sfx('reel'); st.parentElement.classList.add('stop'); if (res[i].rar >= 3) st.parentElement.classList.add('hi' + res[i].rar); }, times[i] * 1000);
    });
    let t = 0; const tk = () => { if (t > 2.9) return; G.sfx('tick'); const gap = 40 + t * t * 55; t += gap / 1000; setTimeout(tk, gap); }; tk();
    setTimeout(() => {
      this.spinning = false; this.last = res; const msgs = [];
      let best = 0;
      res.forEach((it, i) => {
        best = Math.max(best, it.rar);
        if (i === 0) { const pts = MAT_PTS[it.rar]; S.pts += pts; msgs.push(`<span class="gi" style="--c:${ROUL_RAR[it.rar].col}">${icon(it.ic)}<b>${it.name}</b><i>재료 +${fmt(pts)}</i></span>`); }
        else { S.gear[it.id] = (S.gear[it.id] || 0) + 1; msgs.push(`<span class="gi" style="--c:${ROUL_RAR[it.rar].col}">${icon(it.ic)}<b>${it.name}</b><i>${bonusTxt(it.b)}</i></span>`); }
      });
      if (best >= 5) { G.sfx('jackpot'); this.toast(`${icon('star')} ★ 최종 등급 획득! 믿을 수 없는 행운!`, 'good'); $('#mbox').classList.add('jack'); setTimeout(() => $('#mbox').classList.remove('jack'), 2400); }
      else if (best >= 3) G.sfx('win2'); else if (best >= 1) G.sfx('win1'); else G.sfx('pickup');
      if (res[1].id === res[2].id) {} // (줄마다 다른 목록이라 같은 칸은 없음)
      this.lastMsg = msgs.join(''); G.save(); this.render();
    }, times[2] * 1000 + 250);
  }
  // ---------------------------------------------------------------- 우주 여행: 다음 행성 카드
  choices(list, onPick) {
    const el = $('#choose'); el.classList.remove('hidden');
    el.innerHTML = `<h2>${icon('planet')}다음 행성을 고르세요</h2><div class="cards">${list.map((p, i) => `<button class="pcard" data-pick="${i}" style="--g:${p.biome.g[0]};--g2:${p.biome.g[1]};--s:${p.biome.sky[1]}"><div class="orb"></div><b>${p.name}</b><span>${p.biome.name} · 지름 ${p.R * 2}m</span><div class="hzl">${p.hz.map((h) => `<i title="${HAZARDS[h].name}" style="--c:${HAZARDS[h].col}">${icon('h_' + h)}</i>`).join('')}</div><div class="stars">${[0, 1, 2, 3, 4].map((k) => `<i class="${k <= p.rare ? 'on' : ''}">${icon('star')}</i>`).join('')}</div><small>위험 ${p.hz.length}개 · 자원 ${p.res.length}종</small></button>`).join('')}</div>`;
    el.onclick = (e) => { const b = e.target.closest('[data-pick]'); if (!b) return; this.G.sfx('ui'); el.classList.add('hidden'); el.onclick = null; onPick(list[+b.dataset.pick]); };
  }
}
const cellHtml = (it) => `<div class="cell" style="--c:${ROUL_RAR[it.rar].col}">${icon(it.ic)}<b>${it.name}</b><small>${ROUL_RAR[it.rar].name}</small></div>`;
const fmt2 = (x) => (x < 100 ? x.toFixed(2).replace(/\.?0+$/, '') : fmt(x));
const hms = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const HELM = { round: '둥근형', square: '각진형', fin: '지느러미', antenna: '안테나', horn: '뿔', crown: '왕관' }, PACK = { tank: '산소통', jet: '추진기', wing: '날개', pack: '배낭' };
const MODE = { melee: '근접', slam: '원형 내려치기', beam: '지속 광선', cone: '부채꼴 흡입', proj: '투사체', boomer: '왕복 관통', line: '일직선', drone: '자동 드론', pulse: '맥동 고리', pull: '끌어당김', pierce: '관통', grind: '갈아내기', hook: '끌어오기', bomb: '범위 폭발', twister: '소용돌이', combo: '3연타', chain: '연쇄', place: '설치형' };
