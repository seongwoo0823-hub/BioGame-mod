// 바이오 월드 · 블록 정의 + 16×16 픽셀 텍스처 아틀라스 (모두 코드로 직접 그림)
import * as THREE from 'three';

export const TILE = 16, COLS = 16, ROWS = 4;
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
export const BLOCKS = B;
export const BCOUNT = B.length;
export const isSolid = id => id && B[id] && (B[id].kind === 'solid' || B[id].kind === 'cut');
export const isOpaque = id => id && B[id] && B[id].kind === 'solid';
export const isLiquid = id => id && B[id] && B[id].kind === 'liquid';
export const CRACK = [0, 1, 2, 3, 4, 5].map(k => T['crack' + k]);
// 창작 모드·단축칸 목록에 보일 블록
export const PALETTE = [1, 2, 3, 4, 6, 7, 8, 9, 12, 13, 14, 35, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 34, 27, 28, 29, 30, 31, 32, 33, 10, 11];

// 블록 아이콘(입체 그림) — 단축칸에 씀
const iconCache = {};
export function blockIcon(id, size = 48) {
  const k = id + ':' + size; if (iconCache[k]) return iconCache[k];
  const b = B[id], c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const src = i => [(i % COLS) * TILE, Math.floor(i / COLS) * TILE];
  if (b.kind === 'plant') { const [sx, sy] = src(b.side); x.drawImage(atlas, sx, sy, 16, 16, size * .1, size * .1, size * .8, size * .8); }
  else {
    const cx = size / 2, w = size * .45, h = size * .5, y0 = size * .025;
    const face = (t, O, U, V, shade) => { const [sx, sy] = src(t); x.save(); x.setTransform(U[0], U[1], V[0], V[1], O[0], O[1]); x.drawImage(atlas, sx, sy, 16, 16, 0, 0, 1, 1); if (shade) { x.fillStyle = `rgba(0,0,0,${shade})`; x.fillRect(0, 0, 1, 1); } x.restore(); };
    face(b.top, [cx - w, y0 + w / 2], [w, -w / 2], [w, w / 2], 0);
    face(b.side, [cx - w, y0 + w / 2], [w, w / 2], [0, h], .18);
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
