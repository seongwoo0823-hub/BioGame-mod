// 바이오 오빗 세포 11종: 코드로 그리는 도트(픽셀) 그림
//   단계마다 한 번만 작은 캔버스에 그려 두고(PX = 세계 단위 3칸 = 1픽셀), 화면에는 부드럽게 만들지 않고 키워서 그림
import { radiusOf, LEVELS } from './physics.js';
export const PX = 3;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// 생명과학 설명은 도감에서 씀
export const CELLS = [null,
  { name: '아미노산', info: '단백질을 이루는 가장 작은 블록이에요. 20가지가 있어요.', pal: ['#2b2b36', '#6f7184', '#a3a6b8', '#d7d9e4', '#ffffff'], face: 'dot' },
  { name: '바이러스', info: '스스로는 번식하지 못해 다른 세포 안에서만 늘어나요.', pal: ['#2a0f3d', '#6a2fa0', '#9b5bd6', '#c792f2', '#f3dcff'], face: 'angry' },
  { name: '대장균', info: '장 속에 사는 막대 모양 세균. 편모로 헤엄쳐요.', pal: ['#12361a', '#3f8f3a', '#74c25a', '#b2e889', '#effbd8'], face: 'happy' },
  { name: '미토콘드리아', info: '세포의 발전소. 포도당으로 ATP를 만들어요.', pal: ['#4a1a08', '#c2531c', '#ec8a35', '#ffbf6e', '#fff0d0'], face: 'big' },
  { name: '엽록체', info: '빛 에너지로 광합성을 하는 식물 세포의 공장이에요.', pal: ['#0b3320', '#1f7a43', '#36ad5e', '#7fd88a', '#d8ffd8'], face: 'big' },
  { name: '효모', info: '빵과 술을 만드는 균류. 몸에서 싹이 터서 늘어나요.', pal: ['#5a3a05', '#c48a12', '#f0bd2e', '#ffe27a', '#fffbe0'], face: 'wink' },
  { name: '적혈구', info: '헤모글로빈으로 온몸에 산소를 날라요. 핵이 없어요.', pal: ['#4a0610', '#a3142a', '#de2f45', '#ff7a86', '#ffd8dc'], face: 'big' },
  { name: '백혈구', info: '몸에 들어온 병원체를 잡아먹는 면역 세포예요.', pal: ['#1b3c58', '#5a9ccc', '#93cbef', '#cdeaff', '#ffffff'], face: 'brave' },
  { name: '신경세포', info: '전기 신호로 정보를 빠르게 전달하는 세포예요.', pal: ['#0c1a4f', '#2440b8', '#3f6ee6', '#86a9ff', '#e0e9ff'], face: 'sleepy' },
  { name: '짚신벌레', info: '섬모로 헤엄치는 단세포 생물. 입처럼 생긴 구멍으로 먹어요.', pal: ['#063a3a', '#14857f', '#2fc0b0', '#86ecd9', '#e2fff8'], face: 'happy' },
  { name: '수정란', info: '난자와 정자가 만나 생긴 첫 세포. 모든 생명의 시작이에요!', pal: ['#5a3200', '#c7801a', '#f3b53a', '#ffe08a', '#fffbe6'], face: 'big' },
];

class Pix {
  constructor(n) { this.n = n; this.d = new Uint8ClampedArray(n * n * 4); }
  set(x, y, c, a = 255) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.n || y >= this.n) return; const i = (y * this.n + x) * 4, k = typeof c === 'string' ? rgb(c) : c; this.d[i] = k[0]; this.d[i + 1] = k[1]; this.d[i + 2] = k[2]; this.d[i + 3] = a; }
  has(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n && this.d[(y * this.n + x) * 4 + 3] > 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) this.set(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c); }
  // 모양(mask) 채우기: 왼쪽 위에서 빛이 오는 3단 명암 + 디더링
  shape(inside, pal, cx, cy, R, o = {}) {
    const n = this.n, lx = cx - R * 0.38, ly = cy - R * 0.42;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue;
      const t = 1 - Math.hypot(x + 0.5 - lx, y + 0.5 - ly) / (R * 1.55);
      const v = Math.max(0, Math.min(2.999, t * 3.1 + (o.bias || 0))) + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.38;
      this.set(x, y, pal[1 + Math.max(0, Math.min(2, Math.floor(v)))]);
    }
  }
  outline(c) {   // 안쪽 가장자리 1픽셀
    const n = this.n, edge = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (this.has(x, y) && (!this.has(x - 1, y) || !this.has(x + 1, y) || !this.has(x, y - 1) || !this.has(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.set(x, y, c);
  }
  canvas() {
    const c = document.createElement('canvas'); c.width = c.height = this.n;
    const g = c.getContext('2d'); g.putImageData(new ImageData(this.d, this.n, this.n), 0, 0); return c;
  }
}
const disc = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ellipse = (cx, cy, rx, ry, a = 0) => (x, y) => { const dx = x - cx, dy = y - cy, c = Math.cos(a), s = Math.sin(a), u = dx * c + dy * s, v = -dx * s + dy * c; return (u / rx) ** 2 + (v / ry) ** 2 <= 1; };
// 간단한 결정적 난수 (단계마다 그림이 늘 같게)
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- 얼굴 (단계마다 다른 표정)
function face(P, cx, cy, R, style, pal) {
  const s = Math.max(1, Math.round(R / 7));            // 눈 크기 단위
  const gap = Math.max(2, Math.round(R * 0.34)), ey = Math.round(cy - R * 0.05);
  const L = Math.round(cx - gap), Rr = Math.round(cx + gap) - (s > 1 ? s - 1 : 0);
  const dark = '#1a1020', white = '#ffffff';
  const eye = (x, wink) => {
    if (style === 'dot' || s === 1) { P.rect(x, ey, s, s + (style === 'dot' ? 0 : 1), dark); return; }
    if (style === 'happy' || wink) { for (let i = 0; i < s * 2; i++) P.set(x - Math.floor(s / 2) + i, ey + (i === 0 || i === s * 2 - 1 ? 1 : 0), dark); return; }
    if (style === 'sleepy') { P.rect(x - 1, ey + 1, s + 2, Math.max(1, s - 1), dark); P.rect(x - 1, ey, s + 2, 1, pal[0]); return; }
    // 흰자 + 눈동자
    const w = s + 2, h = s + 3;
    P.rect(x - 1, ey - 1, w, h, white); P.rect(x - 1, ey - 1, w, 1, pal[0]);
    P.rect(x + (style === 'brave' ? 0 : 1) - 1 + Math.floor(w / 3), ey + Math.floor(h / 3), Math.max(1, s - 1), Math.max(1, s), dark);
    if (style === 'angry') { P.line(x - 2, ey - 3, x + w - 2, ey - 1, dark); }
    if (style === 'brave') { P.rect(x - 1, ey - 2, w, 1, dark); }
  };
  eye(L, false); eye(Rr, style === 'wink');
  if (style === 'angry') { P.line(Rr + s + 1, ey - 3, Rr - 1, ey - 1, dark); }
  // 입
  const my = ey + s + Math.max(2, Math.round(R * 0.2)), mx = Math.round(cx);
  if (R >= 6) {
    if (style === 'big' || style === 'brave') { P.rect(mx - s, my, s * 2, Math.max(1, Math.round(s * 0.8)), dark); if (s > 1) P.rect(mx - s + 1, my + 1, s * 2 - 2, 1, '#ff6b8a'); }
    else if (style === 'angry') P.rect(mx - s, my + 1, s * 2, 1, dark);
    else { P.set(mx - s, my, dark); P.rect(mx - s + 1, my + 1, s * 2 - 2 || 1, 1, dark); P.set(mx + s - 1, my, dark); }
  }
  // 볼 터치
  if (R >= 9) { P.rect(L - s - 1, my - 1, s, Math.max(1, s - 1), '#ff8fa8'); P.rect(Rr + s + 1, my - 1, s, Math.max(1, s - 1), '#ff8fa8'); }
}

// ---------- 단계별 그림
function draw(lv) {
  const C = CELLS[lv], pal = C.pal, Rw = radiusOf(lv), R = Rw / PX;      // 픽셀 반지름
  const pad = Math.ceil(R * 0.35) + 2, n = Math.ceil(R * 2 + pad * 2), cx = n / 2, cy = n / 2;
  const P = new Pix(n), r = rnd(lv * 7919 + 13);
  const fx = { cx, cy, R };
  switch (lv) {
    case 1: { // 아미노산: 울퉁불퉁 작은 알갱이 + 곁사슬 혹
      P.shape(disc(cx, cy, R), pal, cx, cy, R); P.outline(pal[0]);
      P.rect(Math.round(cx + R * 0.55), Math.round(cy - R - 1), 2, 2, pal[2]); P.set(Math.round(cx + R * 0.55), Math.round(cy - R - 1), pal[0]);
      break;
    }
    case 2: { // 바이러스: 정이십면체 머리 + 꼬리 다리
      const hr = R * 0.86, hy = cy - R * 0.12;
      const hex = (x, y) => { const dx = Math.abs(x - cx), dy = Math.abs(y - hy); return dy <= hr * 0.866 && dx <= hr - dy * 0.577; };
      P.shape(hex, pal, cx, hy, hr); P.outline(pal[0]);
      P.line(cx - hr * 0.5, hy - hr * 0.86, cx, hy, pal[1]); P.line(cx + hr * 0.5, hy - hr * 0.86, cx, hy, pal[1]);
      const ty = Math.round(hy + hr * 0.866);
      P.rect(Math.round(cx) - 1, ty, 2, Math.round(R * 0.4), pal[0]);
      const fy = Math.round(ty + R * 0.4); P.line(cx - 1, fy, cx - R * 0.55, fy + R * 0.3, pal[0]); P.line(cx, fy, cx + R * 0.55, fy + R * 0.3, pal[0]);
      fx.cy = hy;
      break;
    }
    case 3: { // 대장균: 막대(캡슐) + 편모
      const a = -0.35, rx = R * 0.98, ry = R * 0.62;
      const cap = (x, y) => { const dx = x - cx, dy = y - cy, c = Math.cos(a), s = Math.sin(a), u = dx * c + dy * s, v = -dx * s + dy * c, h = rx - ry; const uu = Math.max(0, Math.abs(u) - h); return uu * uu + v * v <= ry * ry; };
      // 편모(꼬불한 선)
      for (let k = 0; k < 3; k++) { let px = cx - Math.cos(a) * rx, py = cy - Math.sin(a) * rx + (k - 1) * 2; for (let i = 0; i < R * 1.1; i++) { P.set(px - i * 0.9, py + Math.sin(i * 0.9 + k) * 1.6 + i * 0.25, pal[0]); } }
      P.shape(cap, pal, cx, cy, R); P.outline(pal[0]);
      for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * rx * 1.4; P.set(cx + Math.cos(a) * t + 1, cy + Math.sin(a) * t - ry * 0.45, pal[4]); }
      break;
    }
    case 4: { // 미토콘드리아: 타원 + 안쪽 주름(크리스타)
      const a = 0.25, rx = R, ry = R * 0.7, ins = ellipse(cx, cy, rx, ry, a);
      P.shape(ins, pal, cx, cy, R); P.outline(pal[0]);
      const inner = ellipse(cx, cy, rx - 3, ry - 3, a);
      for (let x = 0; x < n; x++) { const u = (x - cx) / (rx - 3); const amp = (ry - 4) * 0.75; for (let k = -1; k <= 1; k += 2) { const yy = cy + Math.sin(a) * (x - cx) + k * (Math.sin(u * 9) * 0.5 + 0.5) * amp * 0.9; if (inner(x, yy)) P.set(x, yy, pal[1]); } }
      for (let x = 0; x < n; x++) { const yy = cy + Math.sin(a) * (x - cx) + Math.sin((x - cx) * 0.9) * 1.2; if (inner(x, yy)) P.set(x, yy, pal[0]); }
      fx.cy = cy - 1;
      break;
    }
    case 5: { // 엽록체: 타원 + 그라나(동전 더미)
      const a = -0.2, rx = R, ry = R * 0.72, ins = ellipse(cx, cy, rx, ry, a);
      P.shape(ins, pal, cx, cy, R); P.outline(pal[0]);
      const gr = [[-0.6, 0.42], [-0.05, 0.62], [0.5, 0.45], [0.72, 0.05], [-0.74, 0.0]];
      for (const [u, v] of gr) { const gx = Math.round(cx + u * rx), gy = Math.round(cy + v * ry); const w = Math.max(3, Math.round(R * 0.28)); for (let k = 0; k < 3; k++) { P.rect(gx - (w >> 1), gy - k * 2, w, 1, pal[0]); P.rect(gx - (w >> 1), gy - k * 2 + 1, w, 1, pal[2]); } }
      
      fx.cy = cy - R * 0.2;
      break;
    }
    case 6: { // 효모: 둥근 몸 + 오른쪽 위 싹 + 흉터
      const br = R * 0.42, bx = cx + R * 0.78, by = cy - R * 0.62;
      P.shape(disc(bx, by, br), pal, bx, by, br, { bias: 0.3 });
      P.shape(disc(cx, cy, R), pal, cx, cy, R); P.outline(pal[0]);
      for (let k = 0; k < 4; k++) { const ax = cx + (r() - 0.5) * R * 1.1, ay = cy + R * 0.35 + (r() - 0.3) * R * 0.5; P.rect(ax, ay, 2, 1, pal[1]); P.set(ax, ay + 1, pal[3]); }
      break;
    }
    case 7: { // 적혈구: 원반 + 가운데 오목
      P.shape(disc(cx, cy, R), pal, cx, cy, R); P.outline(pal[0]);
      const ir = R * 0.48;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < ir) { const t = (x - cx + y - cy) / ir; P.set(x, y, pal[t < -0.2 ? 1 : t < 0.5 ? 2 : 3]); } else if (d < ir + 1.2) P.set(x, y, pal[1]); }
      fx.cy = cy - R * 0.05;
      break;
    }
    case 8: { // 백혈구: 울퉁불퉁한 몸 + 보라 여러 갈래 핵
      const bump = a => R * (0.9 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11));
      P.shape((x, y) => Math.hypot(x - cx, y - cy) <= bump(Math.atan2(y - cy, x - cx)), pal, cx, cy, R); P.outline(pal[0]);
      const np = ['#3a1460', '#7b3fb5', '#a86ee0', '#d4b0ff'];
      for (const [u, v, k] of [[-0.45, 0.38, 0.3], [0.02, 0.5, 0.28], [0.45, 0.36, 0.3]]) { const nx = cx + u * R, ny = cy + v * R, nr = R * k; P.shape(disc(nx, ny, nr), np, nx, ny, nr, { bias: -0.2 }); }
      for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = r() * R * 0.7; P.set(cx + Math.cos(a) * d, cy - R * 0.1 + Math.sin(a) * d * 0.6, pal[3]); }
      fx.cy = cy - R * 0.25;
      break;
    }
    case 9: { // 신경세포: 몸체 + 둘레의 가지 돌기 + 축삭
      const arms = 7;
      for (let k = 0; k < arms; k++) {
        const a = k / arms * 6.283 + 0.3, len = R * (1.12 + 0.12 * r());
        let x = cx + Math.cos(a) * R * 0.6, y = cy + Math.sin(a) * R * 0.6;
        for (let i = 0; i < len * 0.55; i++) { const t = i / (len * 0.55); x = cx + Math.cos(a + Math.sin(t * 3) * 0.15) * (R * 0.6 + i); y = cy + Math.sin(a + Math.sin(t * 3) * 0.15) * (R * 0.6 + i); P.rect(x, y, 2, 2, pal[1]); }
        P.line(x, y, x + Math.cos(a + 0.6) * 3, y + Math.sin(a + 0.6) * 3, pal[1]); P.line(x, y, x + Math.cos(a - 0.6) * 3, y + Math.sin(a - 0.6) * 3, pal[1]);
      }
      P.shape(disc(cx, cy, R * 0.82), pal, cx, cy, R * 0.82);
      P.outline(pal[0]);
      const nr = R * 0.17; P.shape(disc(cx, cy + R * 0.58, nr), ['#1a0d3d', '#4b2aa8', '#7653d8', '#a98cff'], cx, cy + R * 0.58, nr);
      fx.R = R * 0.82; fx.cy = cy - R * 0.1;
      break;
    }
    case 10: { // 짚신벌레: 긴 타원 + 섬모 + 입 홈 + 수축포
      const a = 0.5, rx = R, ry = R * 0.72, ins = ellipse(cx, cy, rx, ry, a);
      for (let k = 0; k < 90; k++) { const t = k / 90 * 6.283, c = Math.cos(a), s = Math.sin(a), u = Math.cos(t) * (rx + 1.5), v = Math.sin(t) * (ry + 1.5); P.set(cx + u * c - v * s, cy + u * s + v * c, pal[(k & 1) ? 0 : 2]); }
      P.shape(ins, pal, cx, cy, R); P.outline(pal[0]);
      const c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < R * 0.55; i++) { const u = R * 0.15 + i * 0.9, v = R * 0.35 - i * 0.18; P.set(cx + u * c - v * s, cy + u * s + v * c, pal[0]); }
      for (const [u, v] of [[-0.6, 0], [0.62, -0.1]]) { const px = cx + u * rx * c - v * ry * s, py = cy + u * rx * s + v * ry * c, pr = R * 0.13; for (let k = 0; k < 10; k++) { const t = k / 10 * 6.283; P.set(px + Math.cos(t) * pr, py + Math.sin(t) * pr, pal[4]); } P.set(px, py, pal[3]); }
      fx.cy = cy - R * 0.12;
      break;
    }
    case 11: { // 수정란: 투명막(투명대) 고리 + 금빛 세포 + 두 개의 전핵
      const zr = R, cr = R * 0.82;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= zr && d > cr) P.set(x, y, (x + y) & 1 ? pal[3] : pal[4], 200); }
      for (let k = 0; k < 120; k++) { const t = k / 120 * 6.283; P.set(cx + Math.cos(t) * (zr - 0.5), cy + Math.sin(t) * (zr - 0.5), pal[1]); }
      const P2 = new Pix(n); P2.shape(disc(cx, cy, cr), pal, cx, cy, cr); P2.outline(pal[0]);
      for (let i = 0; i < P2.d.length; i += 4) if (P2.d[i + 3]) { P.d[i] = P2.d[i]; P.d[i + 1] = P2.d[i + 1]; P.d[i + 2] = P2.d[i + 2]; P.d[i + 3] = 255; }
      for (const [u, v] of [[-0.3, 0.42], [0.3, 0.42]]) { const px = cx + u * cr, py = cy + v * cr, pr = cr * 0.16; P.shape(disc(px, py, pr), ['#5a3200', '#e08a2c', '#ffbe55', '#fff1b8'], px, py, pr, { bias: 0.4 }); }
      for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283; P.rect(cx + Math.cos(t) * (zr + 2), cy + Math.sin(t) * (zr + 2), 1, 1, pal[4]); }
      fx.R = cr; fx.cy = cy - cr * 0.12;
      break;
    }
  }
  face(P, fx.cx, fx.cy, fx.R, C.face, pal);
  return { canvas: P.canvas(), size: n * PX, n };
}

const cache = [];
export function sprite(lv) { return cache[lv] || (cache[lv] = draw(lv)); }
export function prepareAll() { for (let lv = 1; lv <= LEVELS; lv++) sprite(lv); }
