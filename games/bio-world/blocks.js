// 바이오 월드 · 블록 정의 + 16×16 픽셀 텍스처 아틀라스 (모두 코드로 직접 그림)
import * as THREE from 'three';

export const TILE = 16, COLS = 16, ROWS = 8;
const tiles = {}; let tileN = 0;
const atlas = document.createElement('canvas'); atlas.width = TILE * COLS; atlas.height = TILE * ROWS;
const AX = atlas.getContext('2d');

// 작은 난수 (텍스처마다 같은 모양이 나오게)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function shade([r, g, b], k) { return [Math.max(0, Math.min(255, r * k)), Math.max(0, Math.min(255, g * k)), Math.max(0, Math.min(255, b * k))]; }

function tile(name, fn) {
  const i = tileN++, ox = (i % COLS) * TILE, oy = Math.floor(i / COLS) * TILE;
  const img = AX.createImageData(TILE, TILE), r = rng(i * 9301 + 49297);
  const set = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= TILE || y >= TILE) return; const k = (y * TILE + x) * 4; img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = a; };
  const get = (x, y) => { const k = (y * TILE + x) * 4; return [img.data[k], img.data[k + 1], img.data[k + 2]]; };
  fn(set, r, get);
  AX.putImageData(img, ox, oy); tiles[name] = i; return i;
}
// 바탕 + 얼룩
const noisy = (base, amt = .12) => (set, r) => { const b = hex(base); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, shade(b, 1 + (r() - .5) * amt * 2)); };
const blobs = (set, r, col, n, sz = 2) => { const c = hex(col); for (let i = 0; i < n; i++) { const x = Math.floor(r() * 14) + 1, y = Math.floor(r() * 14) + 1; for (let dy = 0; dy < sz; dy++) for (let dx = 0; dx < sz; dx++) if (r() < .85) set(x + dx, y + dy, shade(c, .85 + r() * .3)); set(x, y, shade(c, 1.25)); } };

// ── 지형
tile('grass_top', (s, r) => { noisy('#ea8aa8', .1)(s, r); for (let i = 0; i < 26; i++) s(Math.floor(r() * 16), Math.floor(r() * 16), shade(hex('#f7b3c8'), .95 + r() * .1)); for (let i = 0; i < 14; i++) s(Math.floor(r() * 16), Math.floor(r() * 16), hex('#c9607f')); });
tile('soil', (s, r) => { noisy('#8e5048', .14)(s, r); blobs(s, r, '#6e3a36', 7, 1); blobs(s, r, '#b07062', 4, 1); });
tile('grass_side', (s, r, g) => { noisy('#8e5048', .14)(s, r); blobs(s, r, '#6e3a36', 6, 1); const top = hex('#ea8aa8'); for (let x = 0; x < 16; x++) { const d = 3 + Math.floor(r() * 3); for (let y = 0; y < d; y++) s(x, y, shade(top, .9 + r() * .2)); } });
tile('rock', (s, r) => { noisy('#8f879a', .1)(s, r); blobs(s, r, '#6f687a', 9, 2); blobs(s, r, '#a9a1b3', 5, 1); });
tile('deeprock', (s, r) => { noisy('#4f4860', .12)(s, r); blobs(s, r, '#3a3448', 10, 2); for (let y = 3; y < 16; y += 5) for (let x = 0; x < 16; x++) if (r() < .5) s(x, y, hex('#5e5672')); });
tile('basement', (s, r) => { noisy('#24182e', .2)(s, r); for (let i = 0; i < 16; i++) { s(i, (i * 5) % 16, hex('#4a2f5e')); s((i * 7) % 16, i, hex('#3a2350')); } });
tile('sand', (s, r) => { noisy('#efe4cc', .07)(s, r); blobs(s, r, '#d8caa8', 10, 1); });
tile('limestone', (s, r) => { noisy('#dcd2b8', .06)(s, r); for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) s(x, y, hex('#bfb396')); for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 12) + 2, y = Math.floor(r() * 3) * 4 + 2; s(x, y, hex('#f5efe0')); s(x + 1, y, hex('#f5efe0')); s(x + 1, y - 1, hex('#f5efe0')); } });
tile('mycel_top', (s, r) => { noisy('#8a5bb0', .14)(s, r); blobs(s, r, '#c49ae0', 8, 1); blobs(s, r, '#5e3a80', 6, 1); });
tile('mycel_side', (s, r) => { noisy('#8e5048', .14)(s, r); const t = hex('#8a5bb0'); for (let x = 0; x < 16; x++) { const d = 2 + Math.floor(r() * 4); for (let y = 0; y < d; y++) s(x, y, shade(t, .9 + r() * .2)); } blobs(s, r, '#6e3a36', 5, 1); });
tile('ice', (s, r) => { noisy('#bfe4f7', .05)(s, r); for (let i = 0; i < 3; i++) { let x = Math.floor(r() * 16), y = Math.floor(r() * 16); for (let k = 0; k < 6; k++) { s(x, y, hex('#e8f8ff')); x += r() < .5 ? 1 : 0; y += 1; } } });
tile('fluid', (s, r) => { noisy('#4aa8d8', .06)(s, r); for (let i = 0; i < 10; i++) { const x = Math.floor(r() * 14), y = Math.floor(r() * 16); s(x, y, hex('#7cc8ec')); s(x + 1, y, hex('#7cc8ec')); } });
tile('lysis', (s, r) => { noisy('#a8e83a', .12)(s, r); blobs(s, r, '#e8ff7a', 7, 2); blobs(s, r, '#6fae1c', 5, 2); });
tile('log_side', (s, r) => { noisy('#6f8f3e', .08)(s, r); for (let x = 0; x < 16; x += 4) for (let y = 0; y < 16; y++) s(x, y, hex('#4a6428')); for (let x = 0; x < 16; x += 4) for (let y = (x * 3) % 7; y < 16; y += 7) { s(x + 1, y, hex('#4a6428')); s(x + 2, y, hex('#4a6428')); s(x + 3, y, hex('#4a6428')); } for (let i = 0; i < 6; i++) s(Math.floor(r() * 16), Math.floor(r() * 16), hex('#9cbf5e')); });
tile('log_top', (s, r) => { noisy('#c9d68a', .06)(s, r); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (Math.abs(d - 3) < .6 || Math.abs(d - 6) < .6) s(x, y, hex('#8ea04e')); if (d > 7) s(x, y, hex('#4a6428')); } });
tile('planks', (s, r) => { noisy('#cfc48c', .06)(s, r); for (let y = 0; y < 16; y += 4) { for (let x = 0; x < 16; x++) s(x, y, hex('#a49a62')); const o = (y / 4 % 2) * 8; s(o + 3, y + 2, hex('#a49a62')); } for (let i = 0; i < 10; i++) s(Math.floor(r() * 16), Math.floor(r() * 16), hex('#e2d8a2')); });
tile('leaves', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r(); if (v < .14) s(x, y, [0, 0, 0], 0); else s(x, y, shade(hex('#3f9e4a'), .75 + r() * .45)); } for (let i = 0; i < 5; i++) { const x = Math.floor(r() * 13) + 1, y = Math.floor(r() * 14) + 1; s(x, y, hex('#9be08a')); s(x + 1, y, hex('#9be08a')); s(x + 2, y, hex('#7cc86a')); } });
const ore = (name, col, n = 6) => tile(name, (s, r) => { noisy('#8f879a', .1)(s, r); blobs(s, r, '#6f687a', 5, 2); blobs(s, r, col, n, 2); });
ore('ore_carbon', '#26222c', 7); ore('ore_calcium', '#f7f5ee'); ore('ore_iron', '#c8423a'); ore('ore_phos', '#f2a531'); ore('ore_copper', '#3fb8a0'); ore('ore_fluor', '#ff5ad8', 5); ore('ore_enzyme', '#5ef2ff', 4);
tile('lamp', (s, r) => { noisy('#fff3a0', .08)(s, r); for (let i = 0; i < 16; i++) { s(i, 0, hex('#c9a03a')); s(i, 15, hex('#c9a03a')); s(0, i, hex('#c9a03a')); s(15, i, hex('#c9a03a')); } blobs(s, r, '#ffffff', 4, 2); blobs(s, r, '#c8ff7a', 4, 1); });
tile('glass', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0); for (let i = 0; i < 16; i++) { s(i, 0, hex('#bfe9ff')); s(i, 15, hex('#bfe9ff')); s(0, i, hex('#bfe9ff')); s(15, i, hex('#bfe9ff')); } s(3, 3, hex('#ffffff')); s(4, 3, hex('#ffffff')); s(3, 4, hex('#ffffff')); s(11, 11, hex('#e0f6ff')); });
tile('craft_top', (s, r) => { noisy('#cfc48c', .06)(s, r); for (let i = 0; i < 16; i++) { s(i, 5, hex('#7a6e3e')); s(i, 10, hex('#7a6e3e')); s(5, i, hex('#7a6e3e')); s(10, i, hex('#7a6e3e')); s(i, 0, hex('#8a7a40')); s(i, 15, hex('#8a7a40')); s(0, i, hex('#8a7a40')); s(15, i, hex('#8a7a40')); } });
tile('craft_side', (s, r) => { noisy('#cfc48c', .06)(s, r); for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) s(x, y, hex('#a49a62')); for (const [x, y] of [[3, 6], [4, 6], [3, 7], [4, 7], [3, 8], [4, 8], [2, 9], [3, 9], [4, 9], [5, 9]]) s(x, y, hex('#5ec8e8')); for (let y = 6; y < 11; y++) { s(10, y, hex('#e05a6a')); s(11, y, hex('#e05a6a')); } s(10, 5, hex('#ffffff')); s(11, 5, hex('#ffffff')); });
tile('incub_front', (s, r) => { noisy('#8f879a', .1)(s, r); for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) s(x, y, hex('#3a2a30')); for (let y = 8; y < 12; y++) for (let x = 5; x < 11; x++) if (r() < .7) s(x, y, hex('#ff9a3a')); for (let i = 3; i < 13; i++) { s(i, 3, hex('#5f5868')); s(i, 12, hex('#5f5868')); s(3, i, hex('#5f5868')); s(12, i, hex('#5f5868')); } });
tile('incub_side', (s, r) => { noisy('#8f879a', .1)(s, r); for (let i = 0; i < 16; i++) { s(i, 0, hex('#5f5868')); s(i, 15, hex('#5f5868')); } blobs(s, r, '#6f687a', 4, 2); });
tile('box_side', (s, r) => { noisy('#b9a46a', .07)(s, r); for (let i = 0; i < 16; i++) { s(i, 0, hex('#6e5a2a')); s(i, 15, hex('#6e5a2a')); s(0, i, hex('#6e5a2a')); s(15, i, hex('#6e5a2a')); s(i, 6, hex('#6e5a2a')); } for (const [x, y] of [[7, 6], [8, 6], [7, 7], [8, 7], [7, 8], [8, 8]]) s(x, y, hex('#d8d8e8')); });
tile('box_top', (s, r) => { noisy('#b9a46a', .07)(s, r); for (let i = 0; i < 16; i++) { s(i, 0, hex('#6e5a2a')); s(i, 15, hex('#6e5a2a')); s(0, i, hex('#6e5a2a')); s(15, i, hex('#6e5a2a')); } });
tile('mush_stem', (s, r) => { noisy('#efe0d0', .06)(s, r); for (let x = 2; x < 16; x += 4) for (let y = 0; y < 16; y++) if (r() < .8) s(x, y, hex('#d6c2ae')); });
tile('mush_cap', (s, r) => { noisy('#a8407a', .1)(s, r); blobs(s, r, '#f2d6ea', 6, 2); });
tile('coral', (s, r) => { noisy('#ff8a6a', .12)(s, r); for (let i = 0; i < 5; i++) { let x = Math.floor(r() * 16), y = 15; for (let k = 0; k < 10; k++) { s(x, y, hex('#ffd0a8')); y--; x += Math.floor(r() * 3) - 1; } } });
tile('canyon', (s, r) => { const c = ['#b5473f', '#c8604a', '#9a3a36', '#d27a5a']; for (let y = 0; y < 16; y++) { const b = hex(c[Math.floor(y / 4) % 4]); for (let x = 0; x < 16; x++) s(x, y, shade(b, .92 + r() * .16)); } });
tile('cilia', (s) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0); for (const x0 of [2, 5, 8, 11, 13]) { let x = x0; for (let y = 15; y > 4 + (x0 % 3) * 2; y--) { s(Math.round(x), y, y < 8 ? hex('#ffc2d6') : hex('#e98aa8')); x += Math.sin(y * .7 + x0) * .35; } } });
tile('flower', (s) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0); for (let y = 8; y < 16; y++) s(7, y, hex('#3f9e4a')); s(6, 11, hex('#3f9e4a')); s(8, 12, hex('#3f9e4a')); for (const [x, y] of [[7, 3], [6, 4], [8, 4], [5, 5], [9, 5], [6, 6], [8, 6], [7, 7]]) s(x, y, hex('#5a8cff')); s(7, 5, hex('#ffe066')); s(6, 5, hex('#3a62d0')); s(8, 5, hex('#3a62d0')); });
tile('neuron', (s, r) => { noisy('#3a2f6a', .1)(s, r); for (let i = 0; i < 4; i++) { let x = Math.floor(r() * 16), y = 0; for (let k = 0; k < 16; k++) { s(x, y, hex('#b8a8ff')); y++; x += Math.floor(r() * 3) - 1; } } blobs(s, r, '#f0e8ff', 3, 1); });
tile('capsule_top', (s, r) => { noisy('#f4f0ff', .05)(s, r); for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) s(x, y, shade(hex('#bfe6ff'), .9 + r() * .15)); for (let i = 2; i < 14; i++) { s(i, 2, hex('#8fb8e0')); s(i, 13, hex('#8fb8e0')); s(2, i, hex('#8fb8e0')); s(13, i, hex('#8fb8e0')); } s(5, 5, hex('#ffffff')); s(6, 5, hex('#ffffff')); s(5, 6, hex('#ffffff')); for (let x = 4; x < 12; x++) for (let y = 9; y < 12; y++) s(x, y, hex('#ff9ec0')); });
tile('capsule_side', (s, r) => { noisy('#e9e4f7', .05)(s, r); for (let x = 0; x < 16; x++) { for (let y = 0; y < 5; y++) s(x, y, shade(hex('#bfe6ff'), .9 + r() * .1)); s(x, 5, hex('#8fb8e0')); for (let y = 12; y < 16; y++) s(x, y, hex('#a49a62')); } for (let x = 2; x < 14; x += 3) s(x, 8, hex('#5ef2ff')); });
tile('sapling', (s) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0); for (let y = 7; y < 16; y++) s(7, y, hex('#6f8f3e')); for (const [x, y, c] of [[5, 6, '#3f9e4a'], [6, 5, '#3f9e4a'], [4, 7, '#2f7e3a'], [8, 4, '#3f9e4a'], [9, 5, '#3f9e4a'], [10, 6, '#2f7e3a'], [7, 3, '#7cc86a'], [6, 4, '#7cc86a'], [8, 6, '#2f7e3a'], [6, 9, '#3f9e4a'], [8, 10, '#3f9e4a'], [9, 9, '#7cc86a']]) s(x, y, hex(c)); });
tile('incub_lit', (s, r) => { noisy('#8f879a', .1)(s, r); for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) s(x, y, hex('#5a2a20')); for (let y = 5; y < 12; y++) for (let x = 5; x < 11; x++) if (r() < .8) s(x, y, hex(y < 8 ? '#ffe27a' : '#ff8a2a')); for (let i = 3; i < 13; i++) { s(i, 3, hex('#5f5868')); s(i, 12, hex('#5f5868')); s(3, i, hex('#5f5868')); s(12, i, hex('#5f5868')); } });
// ── 4단계: 신경 회로 장치
const clear = s => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0); };
const frame = (s, c) => { for (let i = 0; i < 16; i++) { s(i, 0, hex(c)); s(i, 15, hex(c)); s(0, i, hex(c)); s(15, i, hex(c)); } };
const wireTile = on => (s, r) => { clear(s); const c = on ? '#ffe46a' : '#7a4a9a', g = on ? '#fff6c0' : '#a878c8';
  for (let i = 0; i < 16; i++) { const w = Math.round(Math.sin(i * .9) * .8); s(i, 7 + w, hex(c)); s(i, 8 + w, hex(c)); s(7 + w, i, hex(c)); s(8 + w, i, hex(c)); }
  for (let y = 6; y < 10; y++) for (let x = 6; x < 10; x++) s(x, y, hex(g)); if (on) for (let i = 0; i < 6; i++) s(Math.floor(r() * 16), 7 + Math.floor(r() * 2), hex('#ffffff')); };
tile('wire_off', wireTile(false)); tile('wire_on', wireTile(true));
const switchTile = on => (s, r) => { noisy('#8f879a', .08)(s, r); frame(s, '#5f5868'); for (let y = 10; y < 14; y++) for (let x = 4; x < 12; x++) s(x, y, hex('#4a4058')); const top = on ? 3 : 9; for (let y = Math.min(top, 10); y <= Math.max(top, 10); y++) { s(7, y, hex('#d8c88a')); s(8, y, hex('#a49a62')); } for (let y = top - 1; y <= top; y++) for (let x = 6; x < 10; x++) s(x, y, hex(on ? '#5aff8a' : '#ff6a7a')); };
tile('switch_off', switchTile(false)); tile('switch_on', switchTile(true));
const plateTile = on => (s, r) => { clear(s); for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) s(x, y, shade(hex(on ? '#b8a0c8' : '#d8c8e0'), .92 + r() * .14)); for (let i = 2; i < 14; i++) { s(i, 2, hex('#8a7a98')); s(i, 13, hex('#8a7a98')); s(2, i, hex('#8a7a98')); s(13, i, hex('#8a7a98')); } for (let i = 5; i < 11; i++) { s(i, 8, hex(on ? '#ffe46a' : '#a878c8')); s(8, i, hex(on ? '#ffe46a' : '#a878c8')); } };
tile('plate', plateTile(false)); tile('plate_on', plateTile(true));
// 시냅스: 화살표 방향(위=+x, 아래=-x, 왼쪽=+z, 오른쪽=-z)
const synTile = (dir, on) => (s, r) => { noisy('#cfc8d8', .06)(s, r); frame(s, '#6a5a7a'); const c = hex(on ? '#ffe46a' : '#9a5ac8'), k = hex(on ? '#ff9a3a' : '#5a2a8a');
  const P = (u, v) => { const [x, y] = dir === 'up' ? [u, v] : dir === 'down' ? [u, 15 - v] : dir === 'left' ? [v, u] : [15 - v, u]; s(x, y, c); };
  for (let v = 5; v < 13; v++) { P(7, v); P(8, v); } for (let i = 0; i < 4; i++) for (let u = 7 - i; u <= 8 + i; u++) P(u, 2 + i);
  const Q = (u, v) => { const [x, y] = dir === 'up' ? [u, v] : dir === 'down' ? [u, 15 - v] : dir === 'left' ? [v, u] : [15 - v, u]; s(x, y, k); }; for (let u = 4; u < 12; u++) Q(u, 13); };
for (const d of ['up', 'down', 'left', 'right']) { tile('syn_' + d, synTile(d, false)); tile('syn_on_' + d, synTile(d, true)); }
tile('syn_side', (s, r) => { noisy('#cfc8d8', .06)(s, r); frame(s, '#6a5a7a'); for (let x = 2; x < 14; x++) s(x, 8, hex('#9a5ac8')); });
tile('muscle_side', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, shade(hex(y % 4 === 0 ? '#a83a4a' : '#d85a6a'), .9 + r() * .15)); for (let y = 0; y < 16; y++) { s(0, y, hex('#6a2030')); s(15, y, hex('#6a2030')); } });
tile('muscle_front', (s, r) => { noisy('#e8d8c8', .06)(s, r); frame(s, '#8a7a6a'); for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) s(x, y, hex((x + y) % 2 ? '#d85a6a' : '#b84a5a')); });
tile('muscle_ext', (s, r) => { noisy('#e8d8c8', .06)(s, r); frame(s, '#8a7a6a'); for (let y = 6; y < 10; y++) for (let x = 6; x < 10; x++) s(x, y, hex('#f2e6d8')); });
tile('muscle_arm', (s, r) => { noisy('#f2e6d8', .06)(s, r); frame(s, '#b8a898'); for (let i = 2; i < 14; i += 3) for (let x = 2; x < 14; x++) s(x, i, hex('#d8c8b8')); });
tile('nlamp_off', (s, r) => { noisy('#6a5a7a', .1)(s, r); frame(s, '#3a2a4a'); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.5) s(x, y, hex('#8a7a9a')); });
tile('nlamp_on', (s, r) => { noisy('#fff0b0', .08)(s, r); frame(s, '#c8902a'); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.5) s(x, y, hex(Math.hypot(x - 7.5, y - 7.5) < 2 ? '#ffffff' : '#ffe46a')); });
tile('door', (s, r) => { noisy('#e8c8d8', .05)(s, r); frame(s, '#a86a8a'); for (let y = 3; y < 8; y++) for (let x = 3; x < 13; x++) s(x, y, [0, 0, 0], 0); for (let i = 3; i < 13; i++) s(i, 5, hex('#c890b0')); for (let y = 9; y < 14; y++) { s(4, y, hex('#c890b0')); s(11, y, hex('#c890b0')); } s(12, 10, hex('#ffe46a')); });
tile('disp_front', (s, r) => { noisy('#8f879a', .1)(s, r); frame(s, '#5f5868'); for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) s(x, y, hex('#2a2030')); for (let y = 6; y < 10; y++) for (let x = 6; x < 10; x++) s(x, y, hex('#f2eee2')); });
// ── 4단계: 구조물 재료
tile('vwall', (s, r) => { noisy('#f4c8d8', .05)(s, r); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const cx = (Math.floor(x / 8) * 8 + 4 + (Math.floor(y / 8) % 2) * 2), cy = Math.floor(y / 8) * 8 + 4; const d = Math.hypot(x - cx, y - cy); if (d > 3.6 && d < 4.6) s(x, y, hex('#d890b0')); if (d < 1.2) s(x, y, hex('#b0607a')); } });
tile('vfloor', (s, r) => { noisy('#f2e2b8', .06)(s, r); for (let i = 0; i < 16; i++) { s(i, 0, hex('#d8c08a')); s(0, i, hex('#d8c08a')); s(i, 8, hex('#e2cc98')); s(8, i, hex('#e2cc98')); } });
tile('farm_top', (s, r) => { noisy('#6e3a36', .14)(s, r); for (let y = 1; y < 16; y += 4) for (let x = 0; x < 16; x++) s(x, y, hex('#4e2a26')); blobs(s, r, '#3f9e4a', 3, 1); });
tile('crop', (s, r) => { clear(s); for (const x0 of [3, 7, 11]) { for (let y = 6; y < 16; y++) s(x0, y, hex('#3f9e4a')); s(x0 - 1, 10, hex('#5fbf5a')); s(x0 + 1, 8, hex('#5fbf5a')); s(x0, 5, hex('#e0304a')); s(x0 + 1, 6, hex('#e0304a')); s(x0 - 1, 6, hex('#ff6a7a')); } });
tile('fbrick', (s, r) => { noisy('#7a5a98', .1)(s, r); for (let y = 0; y < 16; y += 5) for (let x = 0; x < 16; x++) s(x, y, hex('#4a3068')); for (let y = 0; y < 16; y++) { const o = Math.floor(y / 5) % 2 ? 4 : 11; s(o, y, hex('#4a3068')); } blobs(s, r, '#b8f0a0', 3, 1); });
tile('fossil_brick', (s, r) => { noisy('#e8dcc0', .06)(s, r); for (let y = 0; y < 16; y += 8) for (let x = 0; x < 16; x++) s(x, y, hex('#b8a888')); for (let y = 0; y < 16; y++) s(Math.floor(y / 8) % 2 ? 4 : 12, y, hex('#b8a888')); blobs(s, r, '#cbbd9c', 5, 1); });
tile('bone_side', (s, r) => { noisy('#f2ece0', .05)(s, r); for (let x = 0; x < 16; x += 5) for (let y = 0; y < 16; y++) s(x, y, hex('#d8ccb4')); });
tile('bone_top', (s, r) => { noisy('#f2ece0', .05)(s, r); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 3) s(x, y, hex('#c8b898')); if (d > 6.8) s(x, y, hex('#d8ccb4')); } });
tile('vent_rock', (s, r) => { noisy('#2e2a3a', .12)(s, r); for (let i = 0; i < 3; i++) { let x = Math.floor(r() * 16), y = 0; for (let k = 0; k < 16; k++) { s(x, y, hex('#ff7a3a')); y++; x += Math.floor(r() * 3) - 1; } } });
tile('vent_brick', (s, r) => { noisy('#3ab0a0', .08)(s, r); for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) s(x, y, hex('#1f7a70')); for (let y = 0; y < 16; y++) s((Math.floor(y / 4) % 2) * 8 + 3, y, hex('#1f7a70')); blobs(s, r, '#9af2e2', 4, 1); });
tile('bench_top', (s, r) => { noisy('#e8eef2', .04)(s, r); frame(s, '#8a9aa8'); for (let y = 3; y < 9; y++) for (let x = 3; x < 7; x++) s(x, y, hex('#bfe9ff')); s(4, 2, hex('#7aa8c8')); s(5, 2, hex('#7aa8c8')); for (let y = 9; y < 13; y++) for (let x = 9; x < 13; x++) s(x, y, hex(y < 11 ? '#ffe46a' : '#f2a531')); for (let x = 8; x < 14; x++) s(x, 4, hex('#3a2a4a')); for (let x = 8; x < 12; x++) s(x, 6, hex('#3a2a4a')); });
tile('bench_side', (s, r) => { noisy('#c8d0d8', .05)(s, r); for (let x = 0; x < 16; x++) { s(x, 0, hex('#f2f6f8')); s(x, 1, hex('#f2f6f8')); s(x, 2, hex('#8a9aa8')); } for (let y = 3; y < 16; y++) { s(1, y, hex('#6a7a88')); s(14, y, hex('#6a7a88')); } for (let x = 3; x < 13; x++) s(x, 8, hex('#6a7a88')); s(8, 10, hex('#ffe46a')); });
tile('nest', (s, r) => { clear(s); for (let i = 0; i < 16; i++) { s(i, 0, hex('#4a2a3a')); s(i, 15, hex('#4a2a3a')); s(0, i, hex('#4a2a3a')); s(15, i, hex('#4a2a3a')); } for (let k = 3; k < 16; k += 4) for (let i = 0; i < 16; i++) { s(k, i, hex('#6a3a4a')); s(i, k, hex('#6a3a4a')); } for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) if (Math.hypot(x - 7.5, y - 7.5) < 3) s(x, y, hex(r() < .5 ? '#8a9a5a' : '#c84a6a')); });
tile('vent', (s, r) => { noisy('#2e2a3a', .12)(s, r); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.5) s(x, y, hex(d < 2 ? '#fff6c0' : d < 3.3 ? '#ffb03a' : '#ff6a2a')); } });
tile('fossil_ore', (s, r) => { noisy('#dcd2b8', .06)(s, r); const c = hex('#f8f4ea'), d = hex('#a89878'); for (let i = 3; i < 13; i++) { s(i, 8, c); s(i, 9, d); } for (const x of [5, 8, 11]) { s(x, 6, c); s(x, 7, c); s(x - 1, 5, c); s(x, 10, c); s(x, 11, c); s(x + 1, 12, c); } s(2, 7, c); s(2, 8, c); s(13, 9, c); s(14, 10, c); });
// ── 5단계: 혈류 차원
tile('calcium_block', (s, r) => { noisy('#f4f0e6', .05)(s, r); frame(s, '#cfc6b0'); for (let i = 3; i < 13; i += 3) for (let k = 3; k < 13; k++) if (r() < .5) s(k, i, hex('#e2dccc')); });
tile('plasma', (s, r) => { noisy('#c8203a', .1)(s, r); blobs(s, r, '#ff5a6a', 6, 2); blobs(s, r, '#8a0a20', 5, 2); for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 12) + 2, y = Math.floor(r() * 12) + 2; s(x, y, hex('#ffd0d4')); } });
tile('platelet_top', (s, r) => { noisy('#f2d88a', .08)(s, r); for (let i = 0; i < 6; i++) { const x = Math.floor(r() * 12) + 2, y = Math.floor(r() * 12) + 2; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) < 2) s(x + a, y + b, hex('#d8b860')); s(x, y, hex('#fff2c0')); } });
tile('platelet_side', (s, r) => { noisy('#7a1a2a', .12)(s, r); blobs(s, r, '#5a0e1e', 6, 2); const t = hex('#f2d88a'); for (let x = 0; x < 16; x++) { const d = 2 + Math.floor(r() * 3); for (let y = 0; y < d; y++) s(x, y, shade(t, .9 + r() * .2)); } });
tile('vessel_rock', (s, r) => { noisy('#7a1a2a', .12)(s, r); blobs(s, r, '#5a0e1e', 8, 2); blobs(s, r, '#a83a4a', 5, 1); });
tile('ore_nucleic', (s, r) => { noisy('#7a1a2a', .12)(s, r); blobs(s, r, '#5a0e1e', 5, 2); for (let k = 0; k < 3; k++) { const x0 = 3 + Math.floor(r() * 9), y0 = 2 + Math.floor(r() * 4); for (let y = 0; y < 9; y++) { const o = Math.round(Math.sin(y * .9) * 1.5); s(x0 + o, y0 + y, hex('#7af2c8')); s(x0 - o, y0 + y, hex('#c87aff')); } } });
tile('ore_hemo', (s, r) => { noisy('#7a1a2a', .12)(s, r); blobs(s, r, '#5a0e1e', 5, 2); blobs(s, r, '#ff3a3a', 6, 2); blobs(s, r, '#ffb0a0', 3, 1); });
tile('heat_crystal', (s, r) => { noisy('#ffb04a', .12)(s, r); blobs(s, r, '#fff0a0', 7, 2); blobs(s, r, '#e86a1a', 5, 2); });
tile('fort_brick', (s, r) => { noisy('#4a1420', .1)(s, r); for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) s(x, y, hex('#24080e')); for (let y = 0; y < 16; y += 4) { const o = (y / 4) % 2 ? 4 : 0; for (let k = 0; k < 4; k++) { s((o + 0) % 16, y + k, hex('#24080e')); s((o + 8) % 16, y + k, hex('#24080e')); } } blobs(s, r, '#6a2030', 4, 1); });
tile('portal', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = Math.sin(x * .7 + y * .4) + Math.sin(y * .9 - x * .3) + r() * .6; s(x, y, v > .9 ? hex('#ffb0c0') : v > -.2 ? hex('#e8304a') : hex('#8a0a2a'), 230); } });
tile('portal_frame', (s, r) => { noisy('#c83a50', .08)(s, r); for (let y = 0; y < 16; y += 3) for (let x = 0; x < 16; x++) s(x, y, shade(hex('#8a1a30'), .9 + r() * .2)); frame(s, '#5a0a1a'); for (let k = 0; k < 4; k++) s(4 + k * 2, 8, hex('#ffd0d8')); });
tile('vseed', (s) => { clear(s); for (let y = 6; y < 16; y++) { s(7, y, hex('#a8203a')); s(8, y, hex('#c83a50')); } for (const [x, y] of [[5, 8], [10, 10], [4, 12], [11, 6]]) { s(x, y, hex('#e85a6a')); s(x + (x < 8 ? 1 : -1), y, hex('#c83a50')); } s(7, 4, hex('#ff8a9a')); s(8, 5, hex('#ff8a9a')); s(7, 5, hex('#ffd0d8')); });
// ── 6단계: 유전자 편집대 · 핵막 제단 · 원형질 심연
tile('editor_top', (s, r) => { noisy('#3a2a5a', .08)(s, r); frame(s, '#1e1430'); for (let y = 3; y < 13; y++) { const t = y * .8, a = Math.round(7.5 + Math.sin(t) * 3), b = Math.round(7.5 - Math.sin(t) * 3); s(a, y, hex('#7af2c8')); s(b, y, hex('#c87aff')); if (y % 2) for (let x = Math.min(a, b) + 1; x < Math.max(a, b); x++) s(x, y, hex('#e8e0ff')); } });
tile('editor_side', (s, r) => { noisy('#4a3a6a', .08)(s, r); for (let x = 0; x < 16; x++) { s(x, 0, hex('#c8b8ff')); s(x, 1, hex('#8a78c8')); } for (let y = 5; y < 11; y++) for (let x = 4; x < 12; x++) s(x, y, (x + y) % 3 ? hex('#1e1430') : hex('#7af2c8')); frame(s, '#2a1e44'); });
tile('membrane_brick', (s, r) => { noisy('#4a2a6a', .1)(s, r); for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) s(x, y, hex('#2a1640')); for (let y = 0; y < 16; y += 4) { const o = (y / 4) % 2 ? 4 : 0; for (let k = 1; k < 4; k++) { s(o % 16, y + k, hex('#2a1640')); s((o + 8) % 16, y + k, hex('#2a1640')); } } blobs(s, r, '#6a4a8a', 4, 1); });
tile('altar_top', (s, r) => { noisy('#5a3a7a', .06)(s, r); frame(s, '#2a1640'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.5 && d > 3.2) s(x, y, hex('#b88aff')); if (d < 2) s(x, y, hex('#14081e')); } });
tile('altar_key', (s, r) => { noisy('#5a3a7a', .06)(s, r); frame(s, '#2a1640'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.5 && d > 3.2) s(x, y, hex('#ffe46a')); if (d < 2.4) s(x, y, (x + y) % 2 ? hex('#7af2c8') : hex('#c87aff')); } });
tile('altar_side', (s, r) => { noisy('#4a2a6a', .08)(s, r); for (let x = 0; x < 16; x++) { s(x, 0, hex('#b88aff')); s(x, 15, hex('#2a1640')); } for (let k = 0; k < 4; k++) for (let y = 5; y < 11; y++) s(2 + k * 4, y, hex('#8a5ac8')); });
tile('pore', (s, r) => { noisy('#4a2a6a', .08)(s, r); frame(s, '#2a1640'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 5) s(x, y, d < 3 ? hex('#0e0616') : hex('#8a5ac8')); } });
tile('pore_lit', (s, r) => { noisy('#4a2a6a', .08)(s, r); frame(s, '#2a1640'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 5) s(x, y, d < 3 ? (d < 1.5 ? hex('#f0fff4') : hex('#6aff8a')) : hex('#b88aff')); } });
tile('abyss_gate', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r(); s(x, y, v > .97 ? hex('#ffffff') : v > .9 ? hex('#c8a0ff') : v > .5 ? hex('#1a0a30') : hex('#0a0418'), 240); } });
tile('proto_rock', (s, r) => { noisy('#cfc0e8', .08)(s, r); blobs(s, r, '#b0a0d0', 7, 2); blobs(s, r, '#e8e0f8', 4, 1); });
tile('proto_top', (s, r) => { noisy('#a87ad8', .1)(s, r); blobs(s, r, '#d8b0ff', 6, 1); blobs(s, r, '#7a4aa8', 5, 2); });
tile('factory_wall', (s, r) => { noisy('#4a4662', .1)(s, r); for (let y = 0; y < 16; y += 5) for (let x = 0; x < 16; x++) s(x, y, hex('#24223a')); for (let y = 2; y < 16; y += 5) for (let x = 2; x < 14; x += 4) s(x, y, hex('#ff4aa0')); });
tile('factory_core', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); s(x, y, d < 3 ? hex('#ffffff') : d < 6 ? hex('#ff8ad0') : d < 8 ? hex('#c83a9a') : hex('#5a1a4a')); } });
tile('torch', (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0);
  for (let y = 6; y < 16; y++) { s(7, y, hex(y < 8 ? '#ffd23a' : y < 9 ? '#3a2418' : y % 3 ? '#a8763e' : '#8f6030')); s(8, y, hex(y < 8 ? '#ff9a2a' : y < 9 ? '#2a1810' : y % 3 ? '#7c5228' : '#6a4420')); }
  for (const [x, y, c] of [[7, 5, '#fff2b0'], [8, 5, '#ffd23a'], [7, 4, '#ffd23a'], [8, 4, '#ff9a2a'], [7, 3, '#ff9a2a'], [6, 5, '#ff9a2a'], [9, 5, '#ff7a1a'], [9, 4, '#ff7a1a'], [6, 6, '#ff7a1a'], [9, 6, '#ff5a1a'], [8, 2, '#ff7a1a']]) s(x, y, hex(c)); });
for (let k = 0; k < 6; k++) tile('crack' + k, (s, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s(x, y, [0, 0, 0], 0); const rr = rng(77); for (let i = 0; i < 3 + k * 2; i++) { let x = 8, y = 8; const dx = rr() - .5, dy = rr() - .5; for (let j = 0; j < 2 + k; j++) { x += dx * 3 + (rr() - .5); y += dy * 3 + (rr() - .5); s(Math.round(x), Math.round(y), [20, 10, 20], 200); } } });

export const atlasTexture = new THREE.CanvasTexture(atlas);
atlasTexture.magFilter = THREE.NearestFilter; atlasTexture.minFilter = THREE.NearestFilter; atlasTexture.generateMipmaps = false; atlasTexture.colorSpace = THREE.SRGBColorSpace;
export const atlasCanvas = atlas, TILES = tiles;
export function tileUV(i) { const u0 = (i % COLS) / COLS, v0 = 1 - (Math.floor(i / COLS) + 1) / ROWS, e = .5 / (TILE * COLS), ev = .5 / (TILE * ROWS); return [u0 + e, v0 + ev, u0 + 1 / COLS - e, v0 + 1 / ROWS - ev]; }

// ── 블록 정의
// t: [위, 옆, 아래] 타일 이름 · h: 단단함(맨손으로 캐는 초) · kind: solid/cut(잘라 그림)/liquid/plant
const T = tiles;
const B = [];
function def(id, name, tex, o = {}) { const [t, s, b] = Array.isArray(tex) ? tex : [tex, tex, tex]; B[id] = Object.assign({id, name, top: T[t], side: T[s], bot: T[b ?? t], kind: 'solid', h: 1, light: 0, drop: id, tool: null, tier: 0, xp: 0, fact: ''}, o); }
export const AIR = 0;
def(1, '상피 잔디', ['grass_top', 'grass_side', 'soil'], {h: .6, tool: 'shovel', drop: 2, fact: '몸 겉을 덮는 상피 세포가 빽빽하게 모인 층'});
def(2, '조직토', 'soil', {h: .5, tool: 'shovel', fact: '세포와 세포 사이를 채우는 결합 조직 덩어리'});
def(3, '기질암', 'rock', {h: 1.5, tool: 'pick', tier: 1, fact: '세포 바깥의 단단한 바탕 물질(세포외 기질)이 굳은 암석'});
def(4, '심층 기질암', 'deeprock', {h: 3, tool: 'pick', tier: 1, fact: '깊은 곳에서 압력을 받아 더 단단해진 기질암'});
def(5, '기저막', 'basement', {h: Infinity, fact: '조직 맨 아래를 받치는 얇지만 아주 질긴 막. 부술 수 없어요.'});
def(6, '석회 모래', 'sand', {h: .5, tool: 'shovel', fact: '조개·산호 껍데기의 탄산 칼슘이 부서진 모래'});
def(7, '석회암', 'limestone', {h: .8, tool: 'pick', tier: 1, fact: '탄산 칼슘이 쌓여 굳은 돌'});
def(8, '균사토', ['mycel_top', 'mycel_side', 'soil'], {h: .6, tool: 'shovel', drop: 2, fact: '곰팡이의 실 같은 균사가 그물처럼 덮인 흙'});
def(9, '얼음 세포질', 'ice', {h: .5, tool: 'pick', fact: '추위에 얼어붙은 세포질. 미끄러워요.'});
def(10, '체액', 'fluid', {kind: 'liquid', h: Infinity, drop: 0, fact: '세포를 둘러싼 물 같은 액체'});
def(11, '용해액', 'lysis', {kind: 'liquid', h: Infinity, drop: 0, light: 12, fact: '리소좀 효소가 가득해 닿으면 녹아요. 위험!'});
def(12, '세포벽 줄기', ['log_top', 'log_side'], {h: 2, tool: 'axe', fact: '셀룰로스 세포벽이 층층이 쌓인 식물 줄기'});
def(13, '섬유판', 'planks', {h: 2, tool: 'axe', fact: '셀룰로스 섬유를 눌러 만든 판'});
def(14, '엽록 잎', 'leaves', {kind: 'cut', h: .2, drop: 0, fact: '엽록체가 가득해 광합성을 하는 잎'});
def(15, '탄소 광맥', 'ore_carbon', {h: 3, tool: 'pick', tier: 1, drop: 257, xp: 1, fact: '오래된 생물이 묻혀 생긴 탄소 덩어리. 연료가 돼요.'});
def(16, '칼슘 광맥', 'ore_calcium', {h: 3, tool: 'pick', tier: 1, drop: 258, xp: 1, fact: '뼈와 껍데기의 재료인 칼슘'});
def(17, '철분 광맥', 'ore_iron', {h: 3, tool: 'pick', tier: 2, fact: '헤모글로빈이 산소를 붙잡는 데 꼭 필요한 철'});
def(18, '인 광맥', 'ore_phos', {h: 3, tool: 'pick', tier: 2, drop: 261, dropN: [2, 4], xp: 2, fact: 'DNA와 ATP를 이루는 인산의 재료'});
def(19, '구리 효소 광맥', 'ore_copper', {h: 3, tool: 'pick', tier: 2, fact: '여러 효소가 일할 때 돕는 구리'});
def(20, '형광 단백질 광맥', 'ore_fluor', {h: 3, tool: 'pick', tier: 3, light: 5, drop: 262, dropN: [1, 2], xp: 3, fact: '빛을 받으면 형광을 내는 단백질 결정'});
def(21, '효소 결정 광맥', 'ore_enzyme', {h: 3, tool: 'pick', tier: 3, light: 3, drop: 263, xp: 5, fact: '반응을 엄청 빠르게 하는 효소가 결정으로 굳은 귀한 광석'});
def(22, '생물 발광등', 'lamp', {h: .3, fact: '루시페린이 산소와 반응해 빛을 내는 등'});
def(23, '세포막 유리', 'glass', {kind: 'cut', h: .3, drop: 0, fact: '투명한 인지질 막을 굳힌 유리'});
def(24, '조립대', ['craft_top', 'craft_side', 'planks'], {h: 2.5, tool: 'axe', fact: '여러 재료를 3×3으로 조립하는 작업대'});
def(25, '배양기', ['incub_side', 'incub_front', 'incub_side'], {h: 3.5, tool: 'pick', tier: 1, fact: '열을 가해 재료를 바꾸는 장치'});
def(26, '시료 보관함', ['box_top', 'box_side', 'box_top'], {h: 2.5, tool: 'axe', fact: '시료를 넣어 두는 상자'});
def(27, '버섯 기둥', 'mush_stem', {h: .2, tool: 'axe', fact: '버섯의 대. 균사가 뭉쳐 자라요.'});
def(28, '버섯 갓', 'mush_cap', {h: .2, tool: 'axe', drop: 266, dropN: [0, 2], fact: '포자를 만드는 버섯의 갓'});
def(29, '산호 블록', 'coral', {h: 1, tool: 'pick', tier: 1, fact: '작은 산호충이 탄산 칼슘으로 지은 집'});
def(30, '적혈암', 'canyon', {h: 1.25, tool: 'pick', tier: 1, fact: '철이 산화되어 붉어진 지층'});
def(31, '섬모 풀', 'cilia', {kind: 'plant', h: 0, drop: 0, fact: '세포 겉의 털, 섬모가 풀처럼 자랐어요.'});
def(32, '효소 꽃', 'flower', {kind: 'plant', h: 0, fact: '파란 색소를 지닌 꽃. 염료 재료.'});
def(33, '신경 섬유', 'neuron', {h: 1.5, tool: 'pick', tier: 1, light: 6, fact: '전기 신호를 전달하는 신경 세포의 긴 돌기'});
def(34, '휴면 캡슐', ['capsule_top', 'capsule_side', 'planks'], {h: .2, tool: 'axe', fact: '세포가 대사를 줄이고 쉬는 휴면 상태처럼 잠드는 캡슐. 밤을 건너뛰고 부활 지점이 돼요.'});
def(35, '엽록 새싹', 'sapling', {kind: 'plant', h: 0, fact: '심으면 시간이 지나 세포벽 나무로 자라요. 식물 세포는 분열해 키가 커져요.'});
def(36, '배양기(작동 중)', ['incub_side', 'incub_lit', 'incub_side'], {h: 3.5, tool: 'pick', tier: 1, light: 9, drop: 25, fact: '열을 가해 재료를 바꾸는 장치'});
// ── 5단계: 혈류 차원
def(66, '칼슘 블록', 'calcium_block', {h: 2, tool: 'pick', tier: 1, fact: '칼슘 결정 9개를 단단히 뭉친 블록. 뼈와 이의 주성분이에요. 혈관 씨앗을 심는 받침이 돼요.'});
def(67, '뜨거운 혈장', 'plasma', {kind: 'liquid', h: Infinity, drop: 0, light: 9, fact: '혈액에서 세포를 뺀 노란빛 액체지만, 이 차원의 혈장은 펄펄 끓어요. 닿으면 데요!'});
def(68, '혈소판 덩어리', ['platelet_top', 'platelet_side', 'vessel_rock'], {h: .8, tool: 'shovel', fact: '피를 굳게 해 상처를 막는 혈소판이 뭉쳐 섬이 되었어요.'});
def(69, '혈관벽 암', 'vessel_rock', {h: 1, tool: 'pick', tier: 1, fact: '혈관 벽의 근육과 결합 조직이 굳은 붉은 바위'});
def(70, '핵산 결정 광맥', 'ore_nucleic', {h: 4, tool: 'pick', tier: 3, light: 4, drop: 336, xp: 5, fact: 'DNA·RNA를 이루는 뉴클레오타이드가 결정으로 굳었어요. 이중 나선 무늬가 보여요.'});
def(71, '헤모 결정 광맥', 'ore_hemo', {h: 3, tool: 'pick', tier: 2, drop: 337, dropN: [1, 2], xp: 2, fact: '헤모글로빈의 철이 모여 붉게 빛나는 결정'});
def(72, '열 결정', 'heat_crystal', {kind: 'cut', h: .5, tool: 'pick', light: 15, drop: 262, dropN: [1, 3], fact: '열을 머금고 환하게 빛나는 결정. 부수면 형광 단백질이 나와요.'});
def(73, '요새 벽돌', 'fort_brick', {h: 4, tool: 'pick', tier: 1, fact: '혈류 요새를 이루는 검붉은 벽돌. 굳은 피떡(혈전)처럼 단단해요.'});
def(74, '혈관 관문', 'portal', {kind: 'portal', h: Infinity, drop: 0, light: 11, fact: '다른 차원으로 이어진 혈관 통로. 안에 잠시 서 있으면 이동해요.'});
def(75, '관문 테', 'portal_frame', {h: 25, tool: 'pick', tier: 3, light: 4, fact: '혈관 씨앗이 자라 만든 둥근 관 벽. 아주 질겨요.'});
def(76, '혈관 싹', 'vseed', {kind: 'plant', h: .2, drop: 339, light: 6, fact: '혈관 씨앗이 칼슘 받침에서 자라는 중이에요. 30초 뒤 관문이 열려요.'});
// ── 6단계: 최종
def(77, '유전자 편집대', ['editor_top', 'editor_side', 'membrane_brick'], {h: 3, tool: 'pick', tier: 1, light: 5, fact: 'DNA를 자르고 붙이는 편집 효소(유전자 가위)를 담은 작업대. 게놈 열쇠·약물·핵산 합금을 만들어요.'});
def(78, '핵막 제단', ['altar_top', 'altar_side', 'membrane_brick'], {h: Infinity, light: 6, fact: '아주 오래된 세포핵의 중심. 완전 게놈 열쇠를 꽂는 자리가 있어요.'});
def(79, '핵공 기둥', ['pore', 'membrane_brick', 'membrane_brick'], {h: Infinity, fact: '핵막에 뚫린 구멍(핵공). 형광 결정을 넣으면 빛나요.'});
def(80, '빛나는 핵공 기둥', ['pore_lit', 'membrane_brick', 'membrane_brick'], {h: Infinity, light: 13, fact: '형광 결정이 들어가 빛나는 핵공. 네 기둥이 모두 빛나야 길이 열려요.'});
def(81, '핵막 벽돌', 'membrane_brick', {h: 6, tool: 'pick', tier: 2, fact: '세포핵을 감싸는 두 겹의 막(핵막)이 굳은 벽돌'});
def(82, '열쇠 꽂힌 제단', ['altar_key', 'altar_side', 'membrane_brick'], {h: Infinity, light: 12, fact: '완전 게놈 열쇠가 꽂혀 빛나는 제단'});
def(83, '심연 입구', 'abyss_gate', {kind: 'portal', h: Infinity, drop: 0, light: 12, fact: '원형질 심연으로 떨어지는 구멍. 들어가면 바로 이동해요.'});
def(84, '원형질 바위', 'proto_rock', {h: 3, tool: 'pick', tier: 1, fact: '세포 안을 채운 원형질이 굳은 창백한 바위'});
def(85, '원형질 이끼', ['proto_top', 'proto_rock', 'proto_rock'], {h: 2, tool: 'pick', drop: 84, fact: '원형질 심연의 섬을 덮은 보랏빛 이끼'});
def(86, '복제 공장 벽', 'factory_wall', {h: 30, tool: 'pick', tier: 3, fact: '바이러스를 찍어 내는 복제 공장의 벽'});
def(87, '복제 핵', 'factory_core', {kind: 'cut', h: .3, drop: 0, light: 15, fact: '캡시드 여왕에게 보호막을 주는 복제 공장의 핵. 부수면(주사총으로 맞혀도 돼요) 보호막이 약해져요.'});
def(88, '횃불', 'torch', {kind: 'torch', h: 0, light: 14, fact: '탄소가 산소와 만나 타면서 빛과 열을 내요. 우리 세포도 포도당을 산소로 천천히 태워 에너지(ATP)를 얻어요. 바닥과 벽에 붙일 수 있고, 어두운 곳을 밝히면 위험한 생물이 덜 나와요.'});
// ── 4단계: 신경 회로 (kind flat = 바닥에 얇게, panel = 얇은 판(열린 문))
const CIRC = '신호 강도는 8칸까지 전해지고 한 칸마다 1씩 약해져요.';
def(37, '신경 섬유선', 'wire_off', {kind: 'flat', h: 0, fact: '신경 세포의 축삭처럼 전기 신호를 옮기는 선. ' + CIRC});
def(38, '신경 섬유선(신호)', 'wire_on', {kind: 'flat', h: 0, drop: 37, fact: '신호가 흐르는 중이에요. ' + CIRC});
def(39, '감각 스위치', 'switch_off', {h: .4, fact: '눌러서 켜고 끄는 감각 수용기. 켜면 주변에 신호 8을 보내요.'});
def(40, '감각 스위치(켜짐)', 'switch_on', {h: .4, drop: 39, fact: '켜져서 신호를 보내는 중이에요.'});
def(41, '압력 감지판', 'plate', {kind: 'flat', h: .3, tool: 'pick', fact: '피부의 압력 감각점처럼, 무언가 올라서면 신호를 보내요.'});
def(42, '압력 감지판(눌림)', 'plate_on', {kind: 'flat', h: .3, tool: 'pick', drop: 41, fact: '눌려서 신호를 보내는 중이에요.'});
def(43, '시냅스 블록', ['syn_up', 'syn_side', 'syn_side'], {h: .3, fact: '신호를 한쪽 방향으로만 넘기고 다시 세기 8로 키워요. 눌러서 지연(1~4)을 바꿔요. 화살표 = 신호가 가는 쪽.', topDir: {0: 'syn_up', 1: 'syn_down', 4: 'syn_left', 5: 'syn_right'}});
def(44, '시냅스 블록(전달 중)', ['syn_on_up', 'syn_side', 'syn_side'], {h: .3, drop: 43, fact: '신호를 넘기는 중이에요.', topDir: {0: 'syn_on_up', 1: 'syn_on_down', 4: 'syn_on_left', 5: 'syn_on_right'}});
def(45, '근육 블록', ['muscle_side', 'muscle_side', 'muscle_side'], {h: 1.2, tool: 'pick', front: 'muscle_front', fact: '신호를 받으면 근육이 수축하듯 앞의 블록을 밀어내요(최대 12개). 놓을 때 나를 바라보는 쪽이 앞.'});
def(46, '근육 블록(늘어남)', ['muscle_side', 'muscle_side', 'muscle_side'], {h: 1.2, tool: 'pick', drop: 45, front: 'muscle_ext', fact: '앞으로 밀어낸 상태예요.'});
def(47, '근육 팔', 'muscle_arm', {h: 1.2, drop: 0, fact: '근육 블록이 내민 부분'});
def(48, '신경 램프', 'nlamp_off', {h: .3, fact: '신호를 받으면 빛나는 램프'});
def(49, '신경 램프(켜짐)', 'nlamp_on', {h: .3, drop: 48, light: 14, fact: '신호를 받아 빛나는 중이에요.'});
def(50, '세포막 문', 'door', {kind: 'cut', h: 1, tool: 'axe', fact: '눌러서 열고 닫아요. 신호를 받으면 저절로 열려요. 두 칸 높이.'});
def(51, '세포막 문(열림)', 'door', {kind: 'panel', h: 1, tool: 'axe', drop: 50, fact: '열린 문'});
def(52, '가시 발사기', ['incub_side', 'incub_side', 'incub_side'], {h: 2, tool: 'pick', tier: 1, front: 'disp_front', fact: '신호가 들어올 때마다 앞으로 바늘 가시를 쏴요. 놓을 때 나를 바라보는 쪽이 앞.'});
// ── 4단계: 구조물 재료
def(53, '세포 군락 벽', 'vwall', {h: 1.2, tool: 'axe', fact: '세포 군락 주민들이 막 단백질로 지은 말랑한 벽'});
def(54, '세포질 바닥', 'vfloor', {h: 1, tool: 'axe', fact: '마을 길과 집 바닥에 까는 판'});
def(55, '배양토', ['farm_top', 'soil', 'soil'], {h: .5, tool: 'shovel', drop: 2, fact: '영양분이 많은 흙. 당분 덤불이 자라요.'});
def(56, '당분 덤불', 'crop', {kind: 'plant', h: 0, drop: 265, dropN: [1, 3], fact: '포도당 열매가 열리는 덤불. 광합성으로 당을 만들어요.'});
def(57, '균사 벽돌', 'fbrick', {h: 2, tool: 'pick', tier: 1, fact: '곰팡이 실을 단단히 엮어 구운 벽돌'});
def(58, '화석 벽돌', 'fossil_brick', {h: 2, tool: 'pick', tier: 1, fact: '오래된 뼈가 돌처럼 굳은 화석을 다듬은 벽돌'});
def(59, '거대 뼈 블록', ['bone_top', 'bone_side'], {h: 2, tool: 'pick', tier: 1, fact: '먼 옛날 거대 생물의 뼈. 뼈는 인산 칼슘으로 단단해요.'});
def(60, '열수 현무암', 'vent_rock', {h: 2.5, tool: 'pick', tier: 1, fact: '깊은 바닷속 뜨거운 물이 솟는 곳의 검은 바위'});
def(61, '열수 결정 벽돌', 'vent_brick', {h: 2, tool: 'pick', tier: 1, fact: '열수구 주변에서 자란 광물 결정을 다듬은 벽돌. 원시 생명이 여기서 시작됐다는 가설이 있어요.'});
def(62, '실험대', ['bench_top', 'bench_side', 'planks'], {h: 2, tool: 'axe', fact: '버려진 연구소의 실험대. 눌러서 연구 일지를 읽어요.'});
def(63, '감염 둥지', 'nest', {kind: 'cut', h: 5, tool: 'pick', tier: 1, drop: 0, xp: 12, fact: '병원체가 계속 생겨나는 둥지. 부수면 더 나오지 않아요.'});
def(64, '열수 분출구', 'vent', {h: 2.5, tool: 'pick', tier: 1, light: 10, fact: '350℃ 넘는 뜨거운 물이 솟아요. 밟으면 데요!'});
def(65, '화석 광맥', 'fossil_ore', {h: 3, tool: 'pick', tier: 1, drop: 258, dropN: [2, 3], xp: 2, fact: '옛 생물의 뼈가 남은 화석. 칼슘을 얻을 수 있어요.'});
for (const b of B) if (b) { if (b.front) b.front = T[b.front]; if (b.topDir) for (const k in b.topDir) b.topDir[k] = T[b.topDir[k]]; }
export const DEVICES = new Set([37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52]);
export const BLOCKS = B;
export const BCOUNT = B.length;
export const isSolid = id => id && B[id] && (B[id].kind === 'solid' || B[id].kind === 'cut');
export const isOpaque = id => id && B[id] && B[id].kind === 'solid';
export const isLiquid = id => id && B[id] && B[id].kind === 'liquid';
export const isPortal = id => id === 74;
export const CRACK = [0, 1, 2, 3, 4, 5].map(k => T['crack' + k]);
// 창작 모드·단축칸 목록에 보일 블록
export const PALETTE = [1, 2, 3, 4, 6, 7, 8, 9, 12, 13, 14, 35, 88, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 34, 27, 28, 29, 30, 31, 32, 33, 10, 11, 37, 39, 41, 43, 45, 48, 50, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 75, 77, 81, 84, 85, 86, 87];

// 블록 아이콘(입체 그림) — 단축칸에 씀
const iconCache = {};
export function blockIcon(id, size = 48) {
  const k = id + ':' + size; if (iconCache[k]) return iconCache[k];
  const b = B[id], c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const src = i => [(i % COLS) * TILE, Math.floor(i / COLS) * TILE];
  if (b.kind === 'plant' || b.kind === 'flat' || b.kind === 'panel' || b.kind === 'torch') { const [sx, sy] = src(b.kind === 'flat' ? b.top : b.side); x.drawImage(atlas, sx, sy, 16, 16, size * .1, size * .1, size * .8, size * .8); }
  else {
    const cx = size / 2, w = size * .45, h = size * .5, y0 = size * .025;
    const face = (t, O, U, V, shade) => { const [sx, sy] = src(t); x.save(); x.setTransform(U[0], U[1], V[0], V[1], O[0], O[1]); x.drawImage(atlas, sx, sy, 16, 16, 0, 0, 1, 1); if (shade) { x.fillStyle = `rgba(0,0,0,${shade})`; x.fillRect(0, 0, 1, 1); } x.restore(); };
    face(b.top, [cx - w, y0 + w / 2], [w, -w / 2], [w, w / 2], 0);
    face(b.front ?? b.side, [cx - w, y0 + w / 2], [w, w / 2], [0, h], .18);
    face(b.side, [cx, y0 + w], [w, -w / 2], [0, h], .36);
  }
  return (iconCache[k] = c.toDataURL());
}
// 블록 평균 색 (부서질 때 조각 색)
const avgCache = {};
export function blockColor(id) {
  if (avgCache[id]) return avgCache[id]; if (!B[id]) return new THREE.Color('#c8b0d0'); const i = B[id].side, d = AX.getImageData((i % COLS) * TILE, Math.floor(i / COLS) * TILE, 16, 16).data; let r = 0, g = 0, b = 0, n = 0;
  for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 100) { r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
  return (avgCache[id] = new THREE.Color(r / n / 255, g / n / 255, b / n / 255));
}
