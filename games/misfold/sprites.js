/* MISFOLD : RESISTANCE — 스프라이트 화가
   몬스터·보스: 관절 인형을 그려 걷기 4 · 공격 3 · 공격2 3 · 피격 1 · 사망 6 · 산산조각 6 프레임을 만든다. (마지막 사망 프레임 = 시체)
   아이템·효과·무기(1인칭)·얼굴 초상도 여기서 그린다. */
(function () {
'use strict';
const TX = window.MF_TEX;
const { mk, rng, shade } = TX;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// 공통 붓
// ---------------------------------------------------------------------------
function limb(g, x1, y1, x2, y2, w1, w2, col, dark, hi) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.beginPath();
  g.moveTo(x1 + nx * w1, y1 + ny * w1); g.lineTo(x2 + nx * w2, y2 + ny * w2);
  g.arc(x2, y2, w2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, dx * ny - dy * nx > 0);
  g.lineTo(x1 - nx * w1, y1 - ny * w1);
  g.arc(x1, y1, w1, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, dx * ny - dy * nx > 0);
  g.closePath();
  const gr = g.createLinearGradient(x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1);
  gr.addColorStop(0, hi || shade(col, 1.35)); gr.addColorStop(0.45, col); gr.addColorStop(1, dark || shade(col, 0.45));
  g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 1.5; g.stroke();
}
function blob(g, x, y, rx, ry, col, rot) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot);
  const gr = g.createRadialGradient(-rx * 0.35, -ry * 0.4, 0, 0, 0, Math.max(rx, ry) * 1.1);
  gr.addColorStop(0, shade(col, 1.5)); gr.addColorStop(0.5, col); gr.addColorStop(1, shade(col, 0.35));
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.stroke();
  g.restore();
}
function glowDot(g, x, y, r, col) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.6);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, TAU); g.fill();
}
function veins(g, x, y, w, h, col, n, seed) {
  const r = rng(seed);
  g.save(); g.strokeStyle = col; g.lineWidth = 1; g.shadowColor = col; g.shadowBlur = 3;
  for (let k = 0; k < n; k++) {
    let px = x + r() * w, py = y + r() * h; g.beginPath(); g.moveTo(px, py);
    for (let s = 0; s < 4; s++) { px += (r() - 0.5) * w * 0.4; py += (r() - 0.3) * h * 0.3; g.lineTo(px, py); }
    g.stroke();
  }
  g.restore();
}
function teeth(g, x, y, w, h, n) {
  g.fillStyle = '#1a0306'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill();
  g.fillStyle = '#efe6c8';
  for (let k = 0; k < n; k++) {
    const tx = x - w + (2 * w) * (k + 0.5) / n;
    g.beginPath(); g.moveTo(tx - w / n, y - h * 0.9); g.lineTo(tx + w / n, y - h * 0.9); g.lineTo(tx, y - h * 0.1); g.fill();
    g.beginPath(); g.moveTo(tx - w / n, y + h * 0.9); g.lineTo(tx + w / n, y + h * 0.9); g.lineTo(tx, y + h * 0.15); g.fill();
  }
}
function pool(g, x, y, rx, col) {
  g.save(); g.fillStyle = col || 'rgba(110,6,10,0.85)';
  g.beginPath(); g.ellipse(x, y, rx, rx * 0.28, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,120,120,0.18)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - rx * 0.05, rx * 0.35, rx * 0.07, 0, 0, TAU); g.fill();
  g.restore();
}
function droplets(g, cx, cy, n, spread, seed, t, col) {
  const r = rng(seed);
  g.fillStyle = col || '#8a0a10';
  for (let k = 0; k < n; k++) {
    const a = r() * TAU, sp = (0.4 + r()) * spread;
    const x = cx + Math.cos(a) * sp * t, y = cy + Math.sin(a) * sp * t * 0.7 + 60 * t * t * (0.5 + r());
    const s = 1 + r() * 2.5;
    g.fillRect(Math.round(x), Math.round(y), s, s);
  }
}

// ---------------------------------------------------------------------------
// 인간형 몬스터 정의
// ---------------------------------------------------------------------------
const HUMAN = {
  husk: { fw: 96, fh: 128, H: 116, torso: 26, hip: 18, head: 11, armW: 5, legW: 6, hunch: 0.22, skin: '#7a8678', cloth: '#b8bab2', clothD: '#6a6c64', glow: '#7cff6b', headT: 'skull', torsoT: 'coat', hand: 'claw', atk: 'melee', foot: 'bare', armLen: 1.25 },
  guard: { fw: 96, fh: 128, H: 116, torso: 26, hip: 18, head: 10, armW: 5, legW: 6, hunch: 0.05, skin: '#9aa08e', cloth: '#2c3a5a', clothD: '#161e30', glow: '#a6ff5a', headT: 'cap', torsoT: 'uniform', hand: 'pistol', atk: 'gun', foot: 'boot' },
  trooper: { fw: 96, fh: 128, H: 114, torso: 29, hip: 19, head: 10, armW: 6, legW: 7, hunch: 0.05, skin: '#6a6e66', cloth: '#2a2e30', clothD: '#121416', glow: '#ff3a2a', headT: 'mask', torsoT: 'armor', hand: 'shotgun', atk: 'gun', foot: 'boot' },
  spitter: { fw: 104, fh: 128, H: 116, torso: 32, hip: 20, head: 12, armW: 4, legW: 5, hunch: 0.12, skin: '#8a8a3a', cloth: '#5a5a20', clothD: '#3a3a10', glow: '#c6ff2a', headT: 'maw', torsoT: 'sacs', hand: 'claw', atk: 'throw', foot: 'bare', belly: 1.25 },
  brute: { fw: 128, fh: 140, H: 128, torso: 44, hip: 26, head: 9, armW: 11, legW: 10, hunch: 0.3, skin: '#a8463a', cloth: '#5a1a18', clothD: '#2a0808', glow: '#ffb02a', headT: 'small', torsoT: 'muscle', hand: 'fist', atk: 'melee', foot: 'hoof', armLen: 1.15, spikes: 1 },
  gunner: { fw: 112, fh: 128, H: 116, torso: 32, hip: 20, head: 10, armW: 7, legW: 7, hunch: 0.08, skin: '#7a6a5a', cloth: '#3a3226', clothD: '#1a160e', glow: '#ff5a2a', headT: 'helmet', torsoT: 'armor', hand: 'minigun', atk: 'gun', foot: 'boot', fused: 1 },
  knight: { fw: 128, fh: 176, H: 162, torso: 40, hip: 24, head: 12, armW: 9, legW: 10, hunch: 0.1, skin: '#4a6a42', cloth: '#2a3a26', clothD: '#101a0e', glow: '#5aff8a', headT: 'horned', torsoT: 'chitin', hand: 'orb', atk: 'throw', foot: 'hoof', spikes: 1, core: 1 },
  // 보스 (인간형)
  warden: { fw: 200, fh: 232, H: 210, torso: 70, hip: 40, head: 16, armW: 17, legW: 17, hunch: 0.15, skin: '#7a5a4a', cloth: '#2a3442', clothD: '#10141a', glow: '#ff4a2a', headT: 'visor', torsoT: 'riot', hand: 'cannon', atk: 'gun', foot: 'boot', spikes: 1, pod: 1, boss: 1 },
  colossus: { fw: 232, fh: 264, H: 244, torso: 84, hip: 46, head: 16, armW: 22, legW: 20, hunch: 0.25, skin: '#7aa8c8', cloth: '#3a5a78', clothD: '#162636', glow: '#7af0ff', headT: 'ice', torsoT: 'ice', hand: 'fist', atk: 'melee', foot: 'hoof', armLen: 1.2, spikes: 1, crystal: 1, boss: 1 }
};

// 자세 계산 (애니메이션 이름, 프레임 번호)
function humanPose(def, anim, f) {
  const P = { bob: 0, lean: 0, drop: 0, head: 0, aL: [0.15, 0.25], aR: [0.15, 0.25], lL: [0.05, 0], lR: [0.05, 0], mouth: 0.2, flash: 0, muzzle: 0, lie: 0, lieDir: 1, gib: -1, pool: 0, hold: 0, glow: 1 };
  const gun = def.atk === 'gun';
  if (gun) { P.aL = [0.5, -0.9]; P.aR = [0.5, -0.9]; P.hold = 1; }
  if (anim === 'walk') {
    const s = [1, 0, -1, 0][f];
    P.bob = (f % 2 ? 0 : -2) * def.H / 112;
    P.lL = [0.05 + 0.1 * s, Math.max(0, s) * 0.9]; P.lR = [0.05 - 0.1 * s, Math.max(0, -s) * 0.9];
    if (!gun) { P.aL = [0.15 - 0.25 * s, 0.35]; P.aR = [0.15 + 0.25 * s, 0.35]; }
    P.mouth = 0.2 + 0.15 * (f % 2);
  } else if (anim === 'atk' || anim === 'atk2') {
    const alt = anim === 'atk2';
    if (def.atk === 'melee' || (alt && def.atk !== 'gun')) {
      if (f === 0) { P.aL = [2.5, 0.6]; P.aR = [2.5, 0.6]; P.lean = -0.08; P.mouth = 0.9; }
      if (f === 1) { P.aL = [-0.3, -0.2]; P.aR = [-0.3, -0.2]; P.lean = 0.12; P.mouth = 1; P.drop = 3; }
      if (f === 2) { P.aL = [0.4, 0.4]; P.aR = [0.4, 0.4]; P.mouth = 0.5; }
    } else if (def.atk === 'throw') {
      if (f === 0) { P.aR = [2.7, 0.9]; P.aL = [0.6, 0.4]; P.lean = -0.06; P.mouth = 0.9; P.glow = 2; P.orb = 1; }
      if (f === 1) { P.aR = [0.9, -0.6]; P.aL = [0.3, 0.2]; P.lean = 0.12; P.mouth = 1; P.orb = 2; }
      if (f === 2) { P.aR = [0.3, 0.2]; P.mouth = 0.4; }
    } else {
      // 총: 조준 → 발사 → 반동
      if (alt && def.pod) { P.aL = [0.4, 0.3]; P.aR = [0.4, 0.3]; P.podFire = f === 1 ? 1 : 0.4; P.lean = f === 1 ? -0.06 : 0; }
      else {
        P.aL = [0.3, -1.25]; P.aR = [0.3, -1.25]; P.hold = 2;
        if (f === 1) { P.muzzle = 1; P.lean = -0.04; }
        if (f === 2) { P.lean = -0.07; P.aL = [0.45, -1.1]; P.aR = [0.45, -1.1]; }
      }
    }
  } else if (anim === 'pain') {
    P.lean = -0.22; P.head = -0.3; P.aL = [1.4, 0.8]; P.aR = [1.2, 1.0]; P.mouth = 1; P.flash = 1; P.hold = 0;
  } else if (anim === 'die') {
    P.hold = 0; P.mouth = 1;
    const T = [[-0.25, 0, 0, 0], [-0.4, 0.12, 0, 0.1], [-0.2, 0.34, 0, 0.3], [0, 0.4, 0.55, 0.55], [0, 0.4, 0.92, 0.8], [0, 0.4, 1, 1]][f];
    P.lean = T[0]; P.drop = T[1] * def.H; P.lie = T[2]; P.pool = T[3]; P.head = -0.5; P.aL = [1.6 - f * 0.2, 0.9]; P.aR = [1.9 - f * 0.25, 0.7];
    P.lL = [0.2, f >= 2 ? 1 : 0.3]; P.lR = [0.1, f >= 2 ? 1 : 0.2]; P.glow = Math.max(0, 1 - f * 0.25);
  } else if (anim === 'gib') {
    P.gib = f / 5; P.pool = Math.min(1, f / 4); P.mouth = 1; P.glow = Math.max(0, 1 - f * 0.3);
  }
  return P;
}

function drawHuman(g, def, P, seed) {
  const H = def.H, cx = def.fw / 2, gy = def.fh - 6;
  const sc = H / 112;
  const legL = 0.47 * H, hipY = gy - legL, torsoL = 0.30 * H * (def.belly ? 1.05 : 1);
  // 사망 시 눕히기 전 웅덩이
  if (P.pool > 0) pool(g, cx + (P.lie ? P.lieDir * H * 0.08 : 0), gy - 2, H * 0.42 * P.pool, def.blood);
  g.save();
  if (P.lie > 0) {
    g.translate(cx, gy);
    g.scale(1, 1 - 0.55 * P.lie);
    g.rotate(P.lieDir * P.lie * Math.PI / 2 * 0.98);
    g.translate(-cx, -gy);
    g.translate(0, -P.lie * 4);
  }
  const drop = P.drop || 0;
  const hx = cx, hy = hipY + drop + P.bob;
  const lean = P.lean + def.hunch;
  const shX = hx + Math.sin(lean) * torsoL, shY = hy - Math.cos(lean) * torsoL;
  const gib = P.gib;
  const part = (k, pivotY) => {
    if (gib < 0) return { dx: 0, dy: 0, r: 0 };
    const r = rng(seed * 31 + k * 7);
    const t = gib;
    const vx = (r() - 0.5) * 2 * def.fw * 0.42, vy = -(40 + r() * 50) * sc;
    const y = Math.min(gy - 8 * sc - (k === 1 ? 6 * sc : 0), pivotY + vy * t * 1.6 + 170 * sc * t * t);
    const rot = (r() - 0.5) * 3 * Math.min(1, t * 1.4) + (k === 1 ? Math.PI / 2 * Math.min(1, t * 1.5) : 0);
    return { dx: vx * Math.min(1, t * 1.2), dy: y - pivotY, r: rot };
  };
  const withPart = (k, pivotX, pivotY, fn) => {
    const o = part(k, pivotY); g.save(); g.translate(pivotX + o.dx, pivotY + o.dy); g.rotate(o.r); g.translate(-pivotX, -pivotY);
    if (gib >= 0 && k !== 1) g.globalAlpha = 1;
    fn(); g.restore();
  };
  const skin = def.skin, cloth = def.cloth;
  // 다리
  const legs = [[-1, P.lL], [1, P.lR]];
  for (const [side, [a, bend]] of legs) withPart(side < 0 ? 4 : 5, hx, hy, () => {
    const hipX = hx + side * def.hip * 0.45;
    const thigh = legL * 0.5, shin = legL * 0.5 * (1 - bend * 0.5);
    const kx = hipX + side * Math.sin(a) * thigh, ky = hy + Math.cos(a) * thigh * (1 - bend * 0.15);
    const fx = kx + side * Math.sin(a * 0.3) * shin, fy = Math.min(gy - 2, ky + shin);
    const lc = def.torsoT === 'muscle' || def.torsoT === 'ice' ? skin : def.torsoT === 'coat' ? '#4a4e56' : shade(cloth, 0.9);
    limb(g, hipX, hy, kx, ky, def.legW, def.legW * 0.85, lc);
    limb(g, kx, ky, fx, fy, def.legW * 0.85, def.legW * 0.6, def.foot === 'bare' ? skin : lc);
    if (def.foot === 'boot') { g.fillStyle = '#16181a'; g.beginPath(); g.ellipse(fx, fy + 1, def.legW * 1.1, def.legW * 0.55, 0, 0, TAU); g.fill(); }
    else if (def.foot === 'hoof') { g.fillStyle = shade(skin, 0.4); g.beginPath(); g.moveTo(fx - def.legW, fy + 2); g.lineTo(fx + def.legW, fy + 2); g.lineTo(fx, fy - def.legW); g.fill(); }
    else { g.fillStyle = shade(skin, 0.7); for (let t = -1; t <= 1; t++) { g.fillRect(fx + t * 3 * sc - 1, fy, 2 * sc, 3 * sc); } }
  });
  // 팔 그리기 함수
  const armUL = 0.19 * H * (def.armLen || 1), armFL = 0.19 * H * (def.armLen || 1);
  const drawArm = (side, ang, back) => {
    const [a1, a2] = ang;
    const sx = shX + side * def.torso * 0.5, sy = shY + 3 * sc;
    let ex, ey, hx2, hy2;
    if (P.hold && (def.atk === 'gun')) {
      // 총 잡은 팔: 앞으로 모아 쥠
      ex = sx + side * 4 * sc; ey = sy + armUL * 0.75;
      hx2 = shX + side * 3 * sc; hy2 = sy + armUL * (P.hold === 2 ? 0.55 : 0.95);
    } else {
      ex = sx + side * Math.sin(a1) * armUL; ey = sy + Math.cos(a1) * armUL;
      const fa = a1 + a2;
      hx2 = ex + side * Math.sin(fa) * armFL; hy2 = ey + Math.cos(fa) * armFL;
    }
    const ac = (def.torsoT === 'muscle' || def.torsoT === 'ice' || def.torsoT === 'sacs') ? skin : def.torsoT === 'coat' ? def.cloth : cloth;
    limb(g, sx, sy, ex, ey, def.armW, def.armW * 0.85, ac);
    limb(g, ex, ey, hx2, hy2, def.armW * 0.85, def.armW * 0.7, def.torsoT === 'coat' ? skin : ac);
    if (def.spikes && !back) { g.fillStyle = '#e6dcc0'; g.beginPath(); g.moveTo(sx - 3 * sc, sy - 2 * sc); g.lineTo(sx + side * 10 * sc, sy - 14 * sc); g.lineTo(sx + 4 * sc, sy + 1); g.fill(); }
    // 손
    if (def.hand === 'claw' || def.hand === 'fist' || def.hand === 'orb' || (!P.hold && def.atk === 'gun')) {
      if (def.hand === 'fist') blob(g, hx2, hy2, def.armW * 1.25, def.armW * 1.1, shade(skin, 0.9));
      else {
        g.strokeStyle = '#e8e0c8'; g.lineWidth = Math.max(1, 1.5 * sc);
        for (let t = -1; t <= 1; t++) { g.beginPath(); g.moveTo(hx2, hy2); g.lineTo(hx2 + t * 4 * sc + side * 2, hy2 + 9 * sc); g.stroke(); }
      }
      if (def.hand === 'orb' && (P.orb || 0) !== 2) glowDot(g, hx2, hy2 - 2, 4 * sc * (P.orb ? 1.6 : 1), def.glow);
    }
    if (P.orb && def.atk === 'throw' && side > 0 && P.orb === 1) glowDot(g, hx2, hy2 - 4 * sc, 5 * sc, def.glow);
  };
  // 뒤쪽 팔 먼저 (오른쪽을 뒤로)
  withPart(3, shX, shY, () => drawArm(1, P.aR, true));
  // 몸통
  withPart(1, hx, hy, () => {
    const tw = def.torso, hw = def.hip;
    g.beginPath();
    g.moveTo(shX - tw / 2, shY); g.quadraticCurveTo(shX, shY - 5 * sc, shX + tw / 2, shY);
    g.lineTo(hx + hw / 2 + (def.belly ? tw * 0.22 : 0), (shY + hy) / 2 + 4 * sc);
    g.lineTo(hx + hw / 2, hy + 4 * sc); g.lineTo(hx - hw / 2, hy + 4 * sc);
    g.lineTo(hx - hw / 2 - (def.belly ? tw * 0.22 : 0), (shY + hy) / 2 + 4 * sc); g.closePath();
    const base = def.torsoT === 'muscle' || def.torsoT === 'ice' || def.torsoT === 'sacs' ? skin : cloth;
    const gr = g.createLinearGradient(shX - tw / 2, 0, shX + tw / 2, 0);
    gr.addColorStop(0, shade(base, 1.3)); gr.addColorStop(0.5, base); gr.addColorStop(1, shade(base, 0.45));
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1; g.stroke();
    g.save(); g.clip();
    const midY = (shY + hy) / 2;
    if (def.torsoT === 'coat') {
      // 찢어진 실험복 + 드러난 살
      g.fillStyle = shade(skin, 0.75); g.beginPath(); g.moveTo(shX - 4 * sc, shY); g.lineTo(shX + 5 * sc, shY); g.lineTo(hx + 2 * sc, hy); g.lineTo(hx - 6 * sc, hy); g.fill();
      for (let k = 0; k < 4; k++) { g.fillStyle = shade(skin, 0.55); g.fillRect(shX - 3 * sc, shY + (6 + k * 6) * sc, 7 * sc, 2 * sc); }
      g.fillStyle = 'rgba(120,10,14,0.85)'; g.beginPath(); g.ellipse(hx + 7 * sc, midY + 6 * sc, 6 * sc, 9 * sc, 0.3, 0, TAU); g.fill();
      g.fillStyle = '#2a3a8a'; g.fillRect(shX + 7 * sc, shY + 8 * sc, 5 * sc, 2 * sc);
    } else if (def.torsoT === 'uniform') {
      g.fillStyle = shade(cloth, 0.6); g.fillRect(shX - 1, shY, 2, hy - shY);
      g.fillStyle = '#d8c050'; g.beginPath(); g.moveTo(shX - 9 * sc, shY + 9 * sc); g.lineTo(shX - 5 * sc, shY + 7 * sc); g.lineTo(shX - 5 * sc, shY + 13 * sc); g.fill();
      g.fillStyle = '#111'; g.fillRect(hx - hw / 2, hy - 3 * sc, hw, 4 * sc);
      g.fillStyle = 'rgba(120,10,14,0.8)'; g.beginPath(); g.ellipse(shX + 6 * sc, midY, 5 * sc, 7 * sc, 0, 0, TAU); g.fill();
    } else if (def.torsoT === 'armor' || def.torsoT === 'riot') {
      for (const [ox, oy, w, h] of [[-0.42, 0.1, 0.38, 0.35], [0.04, 0.1, 0.38, 0.35], [-0.3, 0.52, 0.6, 0.3]]) {
        const x = shX + ox * tw, y = shY + oy * (hy - shY);
        TX.bevel(g, x, y, w * tw, h * (hy - shY), shade(cloth, 1.2), shade(cloth, 1.7), shade(cloth, 0.5));
      }
      if (def.torsoT === 'riot') { g.fillStyle = '#e8c020'; g.font = `bold ${Math.round(10 * sc)}px monospace`; g.textAlign = 'center'; g.fillText('SEC', shX, midY + 14 * sc); }
      if (def.fused) { g.fillStyle = shade(skin, 0.8); g.beginPath(); g.ellipse(shX + tw * 0.3, shY + 6 * sc, 9 * sc, 12 * sc, 0.4, 0, TAU); g.fill(); veins(g, shX, shY, tw / 2, hy - shY, def.glow, 4, seed); }
    } else if (def.torsoT === 'muscle') {
      g.strokeStyle = shade(skin, 0.45); g.lineWidth = 2 * sc;
      g.beginPath(); g.moveTo(shX, shY + 4 * sc); g.lineTo(hx, hy); g.stroke();
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(shX - tw * 0.3, midY + (k - 0.5) * 9 * sc); g.lineTo(shX + tw * 0.3, midY + (k - 0.5) * 9 * sc); g.stroke(); }
      blob(g, shX - tw * 0.2, shY + 10 * sc, tw * 0.22, 9 * sc, shade(skin, 1.1));
      blob(g, shX + tw * 0.2, shY + 10 * sc, tw * 0.22, 9 * sc, shade(skin, 0.95));
      veins(g, shX - tw / 2, shY, tw, hy - shY, '#ff7a3a', 5, seed);
    } else if (def.torsoT === 'sacs') {
      for (let k = 0; k < 5; k++) { const r = rng(seed + k); blob(g, shX + (r() - 0.5) * tw, shY + (0.2 + r() * 0.7) * (hy - shY), (5 + r() * 6) * sc, (5 + r() * 6) * sc, '#b8c83a'); }
      veins(g, shX - tw / 2, shY, tw, hy - shY, def.glow, 6, seed);
    } else if (def.torsoT === 'chitin') {
      for (let k = 0; k < 4; k++) { const y = shY + (k * 0.24 + 0.05) * (hy - shY); g.fillStyle = shade(cloth, 1.2 - k * 0.1); g.beginPath(); g.ellipse(shX, y + 5 * sc, tw * 0.48, 6 * sc, 0, 0, Math.PI); g.fill(); g.strokeStyle = shade(cloth, 0.4); g.stroke(); }
    } else if (def.torsoT === 'ice') {
      g.fillStyle = 'rgba(220,250,255,0.5)';
      for (let k = 0; k < 6; k++) { const r = rng(seed + k * 3); const x = shX + (r() - 0.5) * tw, y = shY + r() * (hy - shY); g.beginPath(); g.moveTo(x, y - 9 * sc); g.lineTo(x + 5 * sc, y); g.lineTo(x, y + 7 * sc); g.lineTo(x - 5 * sc, y); g.fill(); }
    }
    if (def.core) glowDot(g, shX, midY - 2 * sc, 5 * sc * P.glow, def.glow);
    g.restore();
    if (P.flash) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,60,60,0.25)'; g.fillRect(0, 0, def.fw, def.fh); g.restore(); }
    // 어깨 포드 (경비대장)
    if (def.pod) {
      const px = shX - tw * 0.45, py = shY - 12 * sc;
      TX.bevel(g, px - 14 * sc, py - 10 * sc, 22 * sc, 18 * sc, '#3a4250', '#5a6474', '#1a1e26');
      for (let k = 0; k < 4; k++) { g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(px - 8 * sc + (k % 2) * 9 * sc, py - 4 * sc + (k >> 1) * 7 * sc, 2.4 * sc, 0, TAU); g.fill(); }
      if (P.podFire) glowDot(g, px - 4 * sc, py - 1 * sc, 6 * sc * P.podFire, '#ffb030');
    }
    if (def.crystal) for (let k = 0; k < 5; k++) { const r = rng(seed * 3 + k); const x = shX + (r() - 0.5) * tw * 1.1, y = shY - 4 * sc + r() * 8 * sc; g.fillStyle = 'rgba(190,245,255,0.9)'; g.beginPath(); g.moveTo(x - 4 * sc, y); g.lineTo(x, y - (16 + r() * 18) * sc); g.lineTo(x + 4 * sc, y); g.fill(); g.strokeStyle = 'rgba(40,90,120,0.8)'; g.stroke(); }
  });
  // 머리
  withPart(0, shX, shY, () => {
    const r = def.head * sc;
    const hx3 = shX + Math.sin(lean + P.head) * r * 1.1, hy3 = shY - r * 0.9 + (def.headT === 'small' ? r * 0.6 : 0);
    g.save(); g.translate(hx3, hy3); g.rotate(P.head * 0.6);
    const eye = def.glow;
    const eyes = (ex, ey, er) => { glowDot(g, -ex, ey, er, eye); glowDot(g, ex, ey, er, eye); };
    switch (def.headT) {
      case 'skull':
        blob(g, 0, 0, r * 0.95, r * 1.15, shade(def.skin, 0.95));
        g.fillStyle = '#1a0a0a'; g.beginPath(); g.ellipse(-r * 0.38, -r * 0.15, r * 0.26, r * 0.3, 0, 0, TAU); g.ellipse(r * 0.38, -r * 0.15, r * 0.26, r * 0.3, 0, 0, TAU); g.fill();
        eyes(r * 0.38, -r * 0.15, r * 0.12);
        teeth(g, 0, r * (0.65 + P.mouth * 0.15), r * 0.5, r * (0.18 + P.mouth * 0.32), 5);
        veins(g, -r, -r, r * 2, r, '#7cff6b', 2, seed + 5);
        break;
      case 'cap':
        blob(g, 0, 0, r * 0.9, r * 1.05, def.skin);
        g.fillStyle = '#1e2840'; g.beginPath(); g.ellipse(0, -r * 0.55, r * 1.0, r * 0.55, 0, Math.PI, TAU); g.fill(); g.fillRect(-r * 1.2, -r * 0.6, r * 2.4, r * 0.25);
        g.fillStyle = '#d8c050'; g.fillRect(-r * 0.15, -r * 0.9, r * 0.3, r * 0.25);
        eyes(r * 0.35, -r * 0.05, r * 0.13);
        g.fillStyle = '#3a0a0a'; g.fillRect(-r * 0.3, r * 0.45, r * 0.6, r * (0.12 + P.mouth * 0.2));
        break;
      case 'mask':
        blob(g, 0, 0, r * 0.95, r * 1.05, '#2a2e30');
        g.fillStyle = '#121416'; g.beginPath(); g.ellipse(0, r * 0.55, r * 0.45, r * 0.4, 0, 0, TAU); g.fill();
        g.fillStyle = '#3a3e40'; for (let k = -1; k <= 1; k++) g.fillRect(k * r * 0.22 - 1, r * 0.4, 2, r * 0.35);
        eyes(r * 0.4, -r * 0.1, r * 0.22);
        g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.arc(-r * 0.4, -r * 0.1, r * 0.3, 0, TAU); g.arc(r * 0.4, -r * 0.1, r * 0.3, 0, TAU); g.stroke();
        break;
      case 'maw':
        blob(g, 0, 0, r * 1.1, r * 0.95, def.skin);
        teeth(g, 0, r * 0.2, r * 0.85, r * (0.3 + P.mouth * 0.45), 7);
        if (P.mouth > 0.8) { glowDot(g, 0, r * 0.25, r * 0.25, def.glow); }
        eyes(r * 0.55, -r * 0.55, r * 0.11); glowDot(g, 0, -r * 0.7, r * 0.09, def.glow);
        break;
      case 'small':
        blob(g, 0, 0, r * 1.0, r * 0.9, shade(def.skin, 0.9));
        eyes(r * 0.4, -r * 0.2, r * 0.14);
        teeth(g, 0, r * 0.45, r * 0.6, r * (0.2 + P.mouth * 0.25), 5);
        g.fillStyle = '#e6dcc0'; g.beginPath(); g.moveTo(-r * 0.9, -r * 0.3); g.lineTo(-r * 1.4, -r * 1.3); g.lineTo(-r * 0.5, -r * 0.6); g.fill(); g.beginPath(); g.moveTo(r * 0.9, -r * 0.3); g.lineTo(r * 1.4, -r * 1.3); g.lineTo(r * 0.5, -r * 0.6); g.fill();
        break;
      case 'helmet':
        blob(g, 0, 0, r * 1.0, r * 1.05, '#3a3226');
        g.fillStyle = '#0a0806'; g.fillRect(-r * 0.8, -r * 0.3, r * 1.6, r * 0.4);
        glowDot(g, r * 0.25, -r * 0.1, r * 0.2, def.glow);
        g.fillStyle = shade(def.skin, 0.8); g.beginPath(); g.ellipse(-r * 0.3, r * 0.5, r * 0.45, r * 0.35, 0, 0, TAU); g.fill();
        veins(g, -r, 0, r, r, def.glow, 2, seed + 9);
        break;
      case 'horned':
        g.fillStyle = '#d8d0b0';
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.6, -r * 0.6); g.quadraticCurveTo(s * r * 1.8, -r * 1.3, s * r * 1.4, -r * 2.4); g.quadraticCurveTo(s * r * 1.2, -r * 1.2, s * r * 0.2, -r * 0.8); g.fill(); }
        blob(g, 0, 0, r * 0.95, r * 1.15, def.skin);
        eyes(r * 0.38, -r * 0.15, r * 0.16);
        teeth(g, 0, r * 0.6, r * 0.5, r * (0.18 + P.mouth * 0.28), 6);
        break;
      case 'visor':
        blob(g, 0, 0, r * 1.05, r * 1.1, '#2a3442');
        g.fillStyle = '#0a0a0a'; g.fillRect(-r * 0.85, -r * 0.35, r * 1.7, r * 0.5);
        g.fillStyle = def.glow; g.shadowColor = def.glow; g.shadowBlur = 6; g.fillRect(-r * 0.75, -r * 0.25, r * 1.5, r * 0.22); g.shadowBlur = 0;
        g.fillStyle = shade(def.skin, 0.9); g.beginPath(); g.ellipse(0, r * 0.65, r * 0.55, r * 0.35, 0, 0, TAU); g.fill();
        teeth(g, 0, r * 0.7, r * 0.4, r * (0.12 + P.mouth * 0.2), 5);
        break;
      case 'ice':
        blob(g, 0, 0, r * 1.0, r * 1.1, def.skin);
        for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(210,250,255,0.95)'; g.beginPath(); g.moveTo(-r * 0.8 + k * r * 0.4, -r * 0.5); g.lineTo(-r * 0.6 + k * r * 0.4, -r * (1.6 + (k % 2) * 0.6)); g.lineTo(-r * 0.4 + k * r * 0.4, -r * 0.5); g.fill(); }
        eyes(r * 0.38, -r * 0.05, r * 0.16);
        teeth(g, 0, r * 0.6, r * 0.55, r * (0.15 + P.mouth * 0.3), 6);
        break;
    }
    if (P.flash) { g.fillStyle = 'rgba(255,80,80,0.25)'; g.beginPath(); g.arc(0, 0, r * 1.2, 0, TAU); g.fill(); }
    g.restore();
  });
  // 앞쪽 팔 + 총
  withPart(2, shX, shY, () => {
    drawArm(-1, P.aL, false);
    if (def.atk === 'gun' && P.hold) {
      const gx = shX, gyy = shY + 0.19 * H * (P.hold === 2 ? 0.55 : 0.95);
      const w = def.hand === 'minigun' ? 15 : def.hand === 'cannon' ? 22 : def.hand === 'shotgun' ? 9 : 6;
      g.save(); g.translate(gx, gyy);
      if (P.hold === 2) {
        // 정면으로 겨눈 총: 총구가 보이는 원
        g.fillStyle = '#1a1c1e'; g.beginPath(); g.ellipse(0, 0, w * sc, w * 0.85 * sc, 0, 0, TAU); g.fill();
        g.strokeStyle = '#4a5054'; g.lineWidth = 2; g.stroke();
        if (def.hand === 'minigun') for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.fillStyle = '#050505'; g.beginPath(); g.arc(Math.cos(a) * w * 0.55 * sc, Math.sin(a) * w * 0.55 * sc, 2.2 * sc, 0, TAU); g.fill(); }
        else { g.fillStyle = '#050505'; g.beginPath(); g.arc(def.hand === 'shotgun' ? -3 * sc : 0, 0, w * 0.4 * sc, 0, TAU); if (def.hand === 'shotgun') g.arc(3 * sc, 0, w * 0.4 * sc, 0, TAU); g.fill(); }
        if (P.muzzle) { glowDot(g, 0, 0, w * 1.1 * sc, '#ffd25a'); g.fillStyle = 'rgba(255,240,180,0.95)'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w * 2.2 * sc, Math.sin(a) * w * 2.2 * sc); g.lineTo(Math.cos(a + 0.25) * w * 0.9 * sc, Math.sin(a + 0.25) * w * 0.9 * sc); g.fill(); } }
      } else {
        g.fillStyle = '#1a1c1e'; g.fillRect(-w * 0.6 * sc, -3 * sc, w * 1.2 * sc, (def.hand === 'pistol' ? 9 : 22) * sc);
        g.fillStyle = '#4a5054'; g.fillRect(-w * 0.6 * sc, -3 * sc, 2, (def.hand === 'pistol' ? 9 : 22) * sc);
      }
      g.restore();
    }
  });
  g.restore();
  // 산산조각: 피 방울
  if (gib >= 0 && gib < 1) droplets(g, cx, hy - 20 * sc, 40, 70 * sc, seed, gib + 0.15, def.dropCol);
}

// ---------------------------------------------------------------------------
// 비인간형
// ---------------------------------------------------------------------------
const CUSTOM = {
  crawler: { fw: 96, fh: 72, H: 50, glow: '#ff4a2a' },
  floater: { fw: 128, fh: 128, H: 110, glow: '#ff5aff' },
  mother: { fw: 144, fh: 144, H: 130, glow: '#ffb02a' },
  queen: { fw: 272, fh: 208, H: 190, glow: '#c6ff2a', boss: 1 },
  overmind: { fw: 240, fh: 240, H: 220, glow: '#ff3030', boss: 1 }
};

function drawCrawler(g, def, anim, f, seed) {
  const cx = def.fw / 2, gy = def.fh - 6;
  let bob = 0, mouth = 0.3, legPh = 0, flash = 0, lie = 0, gib = -1, poolT = 0, leap = 0;
  if (anim === 'walk') { bob = f % 2 ? -2 : 0; legPh = f; mouth = 0.3 + 0.2 * (f % 2); }
  if (anim === 'atk' || anim === 'atk2') { leap = [0.3, 1, 0.5][f]; mouth = [0.8, 1, 0.6][f]; bob = -[4, 14, 6][f]; }
  if (anim === 'pain') { flash = 1; mouth = 1; bob = -3; }
  if (anim === 'die') { lie = Math.min(1, f / 4); poolT = Math.min(1, f / 5); mouth = 1; }
  if (anim === 'gib') { gib = f / 5; poolT = Math.min(1, f / 4); }
  if (poolT) pool(g, cx, gy - 1, 34 * poolT, 'rgba(120,90,10,0.85)');
  if (gib >= 0) {
    const r = rng(seed);
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 3, sp = 20 + r() * 30;
      const t = gib; const x = cx + Math.cos(a) * sp * t * 1.4, y = Math.min(gy - 3, gy - 18 + Math.sin(a) * sp * t + 90 * t * t);
      blob(g, x, y, 5 + r() * 6, 4 + r() * 5, k % 2 ? '#6a3a2a' : '#8a5a3a', r() * 3);
    }
    droplets(g, cx, gy - 20, 30, 50, seed, gib + 0.1, '#9a7a10');
    return;
  }
  g.save();
  if (lie) { g.translate(cx, gy); g.scale(1, 1 - 0.5 * lie); g.translate(-cx, -gy); }
  const by = gy - 18 + bob;
  // 다리 6개
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const ph = (legPh + k + (s > 0 ? 2 : 0)) % 4;
    const lift = (ph === 0 ? 5 : 0) + leap * 6;
    const kx = cx + s * (18 + k * 7), ky = by - 10 - lift - (lie ? -8 : 0);
    const fx = cx + s * (28 + k * 9), fy = gy - 2 - lift * 0.5 - (lie ? 2 : 0);
    limb(g, cx + s * 8, by, kx, ky, 3, 2.5, '#5a3a2e');
    limb(g, kx, ky, fx, fy, 2.5, 1.2, '#4a2e24');
  }
  blob(g, cx, by, 26, 15, '#7a4a38');
  for (let k = 0; k < 5; k++) { const r = rng(seed + k); blob(g, cx - 16 + r() * 32, by - 8 + r() * 6, 3 + r() * 3, 3 + r() * 3, '#9a6a48'); }
  teeth(g, cx, by + 3, 14, 3 + mouth * 7, 7);
  for (const [ex, ey] of [[-9, -6], [-4, -9], [4, -9], [9, -6], [0, -11]]) glowDot(g, cx + ex, by + ey, 1.6, def.glow);
  if (flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,80,80,0.3)'; g.fillRect(0, 0, def.fw, def.fh); }
  g.restore();
}

function drawFloater(g, def, anim, f, seed, mother) {
  const cx = def.fw / 2, gy = def.fh - 4;
  const R = mother ? 50 : 40;
  let cy = def.fh * 0.42, mouth = 0.2, flash = 0, fall = 0, gib = -1, poolT = 0, squash = 1, eyeOpen = 1;
  if (anim === 'walk') { cy += [0, -2, 0, 2][f]; mouth = 0.2 + 0.1 * (f % 2); }
  if (anim === 'atk' || anim === 'atk2') { mouth = [0.6, 1, 0.5][f]; squash = [1.06, 0.92, 1][f]; }
  if (anim === 'pain') { flash = 1; mouth = 0.9; eyeOpen = 0.3; }
  if (anim === 'die') { fall = f / 5; mouth = 1; eyeOpen = 1 - fall; poolT = Math.max(0, (f - 2) / 3); }
  if (anim === 'gib') { gib = f / 5; poolT = Math.min(1, f / 4); }
  const body = mother ? '#8a4a32' : '#8a3a7a', bodyD = mother ? '#4a2014' : '#4a1440';
  if (poolT) pool(g, cx, gy - 2, R * 0.9 * poolT, mother ? 'rgba(120,60,10,0.85)' : 'rgba(110,20,90,0.85)');
  if (gib >= 0) {
    const r = rng(seed);
    for (let k = 0; k < 9; k++) {
      const a = (r() - 0.5) * TAU, sp = 30 + r() * 40, t = gib;
      const x = cx + Math.cos(a) * sp * t * 1.3, y = Math.min(gy - 4, cy + Math.sin(a) * sp * t + 110 * t * t);
      blob(g, x, y, 5 + r() * 9, 4 + r() * 7, k % 3 ? body : bodyD, r() * 3);
    }
    droplets(g, cx, cy, 40, 60, seed, gib + 0.1, mother ? '#8a5010' : '#8a1070');
    return;
  }
  if (fall > 0) { cy = cy + (gy - R * 0.5 - cy) * Math.min(1, fall * 1.3); squash = 1 - Math.min(0.5, fall * 0.6); }
  g.save(); g.translate(cx, cy); g.scale(1 / Math.sqrt(squash), squash); g.translate(-cx, -cy);
  // 촉수
  if (fall < 0.6) for (let k = 0; k < (mother ? 6 : 5); k++) {
    const r = rng(seed + k); const x0 = cx + (k - 2) * R * 0.3;
    g.strokeStyle = shade(body, 0.6); g.lineWidth = 4 - k % 2; g.beginPath(); g.moveTo(x0, cy + R * 0.6);
    const sw = Math.sin(f * 1.6 + k) * 8;
    g.quadraticCurveTo(x0 + sw, cy + R * 1.0, x0 - sw * 0.5 + (r() - 0.5) * 10, cy + R * (1.3 + r() * 0.3)); g.stroke();
  }
  blob(g, cx, cy, R, R * 0.92, body);
  // 막 무늬
  veins(g, cx - R, cy - R, R * 2, R * 1.8, mother ? '#ffb05a' : '#ff8aff', 7, seed);
  if (mother) {
    // 구멍 3개 (새끼가 나옴)
    for (const [ox, oy] of [[-0.45, 0.1], [0.45, 0.1], [0, 0.45]]) { g.fillStyle = '#1a0604'; g.beginPath(); g.ellipse(cx + ox * R, cy + oy * R, R * 0.17, R * 0.13 * (0.6 + mouth), 0, 0, TAU); g.fill(); g.strokeStyle = '#c06a3a'; g.lineWidth = 2; g.stroke(); }
    glowDot(g, cx, cy - R * 0.35, R * 0.12 * eyeOpen + 1, def.glow);
  } else {
    // 큰 눈 하나 + 입
    g.fillStyle = '#efe8d8'; g.beginPath(); g.ellipse(cx, cy - R * 0.2, R * 0.42, R * 0.38 * eyeOpen + 1, 0, 0, TAU); g.fill();
    g.fillStyle = '#c01818'; g.beginPath(); g.arc(cx, cy - R * 0.2, R * 0.22 * Math.min(1, eyeOpen + 0.2), 0, TAU); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy - R * 0.2, R * 0.1 * eyeOpen, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(cx - R * 0.12, cy - R * 0.34, 3, 3);
    teeth(g, cx, cy + R * 0.45, R * 0.48, R * (0.08 + mouth * 0.25), 8);
    if (mouth > 0.9) glowDot(g, cx, cy + R * 0.45, R * 0.18, def.glow);
  }
  if (flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,80,80,0.3)'; g.fillRect(0, 0, def.fw, def.fh); }
  g.restore();
}

function drawQueen(g, def, anim, f, seed) {
  const cx = def.fw / 2, gy = def.fh - 6;
  let bob = 0, mouth = 0.3, flash = 0, lie = 0, gib = -1, poolT = 0, rear = 0, legPh = 0;
  if (anim === 'walk') { bob = f % 2 ? -3 : 0; legPh = f; }
  if (anim === 'atk') { rear = [0.4, 1, 0.5][f]; mouth = [0.7, 1, 0.5][f]; }
  if (anim === 'atk2') { mouth = [0.5, 1, 0.6][f]; bob = [-2, 2, 0][f]; }
  if (anim === 'pain') { flash = 1; rear = 0.5; mouth = 1; }
  if (anim === 'die') { lie = Math.min(1, f / 4); poolT = Math.min(1, f / 5); mouth = 1; }
  if (anim === 'gib') { lie = Math.min(1, f / 3); poolT = Math.min(1, f / 4); mouth = 1; gib = f / 5; }
  if (poolT) pool(g, cx, gy - 2, 110 * poolT, 'rgba(110,130,10,0.85)');
  g.save();
  if (lie) { g.translate(cx, gy); g.scale(1, 1 - 0.45 * lie); g.translate(-cx, -gy); }
  // 배(알주머니) 뒤쪽
  const ay = gy - 70 + bob;
  blob(g, cx, ay, 92, 52, '#7a8a2a');
  for (let k = 0; k < 14; k++) { const r = rng(seed + k); glowDot(g, cx - 70 + r() * 140, ay - 30 + r() * 55, 3 + r() * 3, '#d6ff6a'); }
  veins(g, cx - 90, ay - 50, 180, 100, '#e6ff8a', 8, seed);
  // 다리 8개
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const ph = (legPh + k + (s > 0 ? 2 : 0)) % 4, lift = ph === 0 ? 8 : 0;
    const kx = cx + s * (60 + k * 18), ky = ay - 40 - k * 6 - lift;
    const fx = cx + s * (80 + k * 22), fy = gy - 2 - lift * 0.3;
    limb(g, cx + s * 30, ay + 10, kx, ky, 7, 5, '#3a3a10');
    limb(g, kx, ky, fx, fy, 5, 2, '#2a2a08');
  }
  // 상체 + 머리
  const ty = ay - 30 - rear * 30;
  blob(g, cx, ty, 46, 38, '#5a6a1a');
  // 큰 집게 팔
  for (const s of [-1, 1]) {
    const ex = cx + s * (60 + rear * 10), ey = ty - 20 - rear * 30;
    limb(g, cx + s * 30, ty - 10, ex, ey, 9, 7, '#4a5a14');
    g.fillStyle = '#e8e0b0'; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + s * 30, ey + 30 + rear * 10); g.lineTo(ex + s * 6, ey + 6); g.fill();
  }
  const hy = ty - 40 - rear * 10;
  blob(g, cx, hy, 30, 24, '#6a7a1e');
  teeth(g, cx, hy + 10, 20, 5 + mouth * 12, 8);
  for (const [ex, ey] of [[-14, -10], [14, -10], [-6, -14], [6, -14]]) glowDot(g, cx + ex, hy + ey, 3, def.glow);
  // 큰 턱
  for (const s of [-1, 1]) { g.fillStyle = '#d8d0a0'; g.beginPath(); g.moveTo(cx + s * 14, hy + 8); g.quadraticCurveTo(cx + s * (34 + mouth * 10), hy + 20, cx + s * 8, hy + 34); g.lineTo(cx + s * 10, hy + 18); g.fill(); }
  if (flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,80,80,0.3)'; g.fillRect(0, 0, def.fw, def.fh); }
  g.restore();
  if (gib >= 0 && gib < 1) droplets(g, cx, ay, 70, 120, seed, gib + 0.1, '#9aaa20');
}

function drawOvermind(g, def, anim, f, seed) {
  const cx = def.fw / 2, gy = def.fh - 4;
  let cy = def.fh * 0.42, flash = 0, fall = 0, gib = -1, poolT = 0, eye = 1, arm = 0, laser = 0;
  if (anim === 'walk') cy += [0, -3, 0, 3][f];
  if (anim === 'atk') { arm = [0.4, 1, 0.5][f]; }
  if (anim === 'atk2') { laser = [0.5, 1, 0.6][f]; }
  if (anim === 'pain') { flash = 1; eye = 0.4; }
  if (anim === 'die' || anim === 'gib') { fall = f / 5; eye = 1 - fall; poolT = Math.max(0, (f - 2) / 3); if (anim === 'gib') gib = f / 5; }
  const R = 70;
  if (poolT) pool(g, cx, gy - 2, 90 * poolT, 'rgba(120,10,30,0.85)');
  if (fall) cy = cy + (gy - R * 0.55 - cy) * Math.min(1, fall * 1.2);
  g.save();
  if (fall) { g.translate(cx, cy); g.scale(1 + fall * 0.15, 1 - fall * 0.35); g.translate(-cx, -cy); }
  // 기계 팔 4개
  for (let k = 0; k < 4; k++) {
    const s = k < 2 ? -1 : 1, up = k % 2 === 0;
    const ex = cx + s * (R + 20 + arm * 20), ey = cy + (up ? -20 : 40) - arm * (up ? 20 : -10);
    limb(g, cx + s * R * 0.6, cy + (up ? -10 : 20), ex, ey, 7, 5, '#5a5e66', '#20242a', '#9aa0aa');
    limb(g, ex, ey, ex + s * 26, ey + (up ? -24 : 30), 5, 3, '#4a4e56', '#20242a', '#9aa0aa');
    g.fillStyle = '#c8ccd2'; g.beginPath(); g.moveTo(ex + s * 26, ey + (up ? -24 : 30)); g.lineTo(ex + s * 40, ey + (up ? -30 : 44)); g.lineTo(ex + s * 30, ey + (up ? -18 : 34)); g.fill();
  }
  // 뇌
  blob(g, cx, cy, R, R * 0.85, '#c46a7a');
  g.strokeStyle = 'rgba(90,20,40,0.75)'; g.lineWidth = 3;
  const r = rng(seed);
  for (let k = 0; k < 14; k++) { g.beginPath(); let x = cx + (r() - 0.5) * R * 1.6, y = cy + (r() - 0.5) * R * 1.3; g.moveTo(x, y); for (let s = 0; s < 3; s++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 24; g.quadraticCurveTo(x + 10, y - 10, x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(90,20,40,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy - R * 0.8); g.lineTo(cx, cy + R * 0.6); g.stroke();
  // 케이블
  for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? '#2a2e34' : '#3a4048'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 40 + k * 20, cy + R * 0.7); g.quadraticCurveTo(cx - 50 + k * 25, cy + R * 1.2, cx - 60 + k * 30, gy - (fall ? 4 : 30)); g.stroke(); }
  // 렌즈 눈
  TX.bevel(g, cx - 26, cy + 4, 52, 30, '#2a2e34', '#5a6068', '#0a0c0e');
  g.fillStyle = '#100204'; g.beginPath(); g.arc(cx, cy + 19, 12, 0, TAU); g.fill();
  glowDot(g, cx, cy + 19, 6 * eye + laser * 5, def.glow);
  if (laser > 0.9) { g.fillStyle = 'rgba(255,60,60,0.85)'; g.fillRect(cx - 4, cy + 19, 8, gy - cy); }
  if (flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 0, def.fw, def.fh); }
  g.restore();
  if (gib >= 0 && gib < 1) droplets(g, cx, cy, 60, 110, seed, gib + 0.1, '#a01030');
}

// 그림 기반 (전 몬스터·보스 고퀄리티 도트 스프라이트)
const IMAGE = {
  stalker: { fw: 168, fh: 200, H: 196, img: 'mob', glow: '#7cff6b', boss: 0 },
  apex: { fw: 280, fh: 280, H: 270, img: 'apex', glow: '#ff3030', boss: 1 }
};
const MOB_STYLE = {
  husk:     { kind: 'melee', glow: '#7cff6b', eyeY: 0.84, fw: 160, fh: 160, H: 146 },
  guard:    { kind: 'gun',   glow: '#a6ff5a', eyeY: 0.84, muz: [-0.28, 0.72], fw: 160, fh: 160, H: 146 },
  trooper:  { kind: 'gun',   glow: '#ff3a2a', eyeY: 0.84, muz: [0.26, 0.62],  fw: 160, fh: 160, H: 146 },
  spitter:  { kind: 'throw', glow: '#c6ff2a', eyeY: 0.76, fw: 168, fh: 168, H: 150 },
  brute:    { kind: 'melee', glow: '#ffb02a', eyeY: 0.78, fw: 192, fh: 192, H: 174 },
  gunner:   { kind: 'gun',   glow: '#ff5a2a', eyeY: 0.84, muz: [0.34, 0.44],  fw: 184, fh: 184, H: 164 },
  knight:   { kind: 'throw', glow: '#5aff8a', eyeY: 0.80, fw: 200, fh: 200, H: 184 },
  crawler:  { kind: 'melee', glow: '#ff4a2a', eyeY: 0.48, fw: 144, fh: 112, H: 88 },
  floater:  { kind: 'float', glow: '#ff5aff', eyeY: 0.56, fw: 168, fh: 168, H: 142 },
  mother:   { kind: 'float', glow: '#ffb02a', eyeY: 0.76, fw: 184, fh: 184, H: 158 },
  warden:   { kind: 'gun',   glow: '#ff4a2a', eyeY: 0.82, muz: [-0.36, 0.40], fw: 256, fh: 256, H: 238 },
  queen:    { kind: 'throw', glow: '#c6ff2a', eyeY: 0.56, fw: 272, fh: 240, H: 218 },
  colossus: { kind: 'melee', glow: '#7af0ff', eyeY: 0.78, fw: 264, fh: 264, H: 246 },
  overmind: { kind: 'float', glow: '#ff3030', eyeY: 0.58, fw: 256, fh: 256, H: 232 },
  stalker:  { kind: 'melee', glow: '#7cff6b', eyeY: 0.82, fw: 168, fh: 200, H: 196 },
  apex:     { kind: 'throw', glow: '#ff3030', eyeY: 0.78, fw: 280, fh: 280, H: 270 }
};

function pixelPool(g, x, y, rx, col) {
  const c = col || '#72080c', hi = col ? '#c8ff6a' : '#b81c22';
  const ry = Math.max(3, Math.round(rx * 0.24));
  g.fillStyle = c;
  for (let dy = -ry; dy <= ry; dy += 2) {
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 1))));
    g.fillRect(Math.round(x - span), Math.round(y + dy), span * 2, 2);
  }
  g.fillStyle = hi;
  g.fillRect(Math.round(x - rx * 0.45), Math.round(y - ry * 0.25), Math.max(4, Math.round(rx * 0.35)), 2);
}

function drawImageMob(g, def, anim, f, seed, img, type, images) {
  const st = MOB_STYLE[type] || { kind: 'melee', glow: def.glow || '#ff4040', eyeY: 0.8 };
  const cx = def.fw / 2, gy = def.fh - 4;
  if (!img) return;
  g.imageSmoothingEnabled = false;
  const s = def.H / Math.max(img.width, img.height);
  const w = Math.round(img.width * s), h = Math.round(img.height * s);
  const isFloat = st.kind === 'float';
  let rot = 0, sx = 1, sy = 1, dx = 0, dy = isFloat ? -Math.round(def.fh * 0.08) : 0;
  let tint = 0, lie = 0, poolT = 0, gib = -1, skew = 0, glowE = 0, muzzle = 0;

  if (anim === 'walk') {
    if (isFloat) {
      dy += [0, -5, 0, 5][f];
      rot = [0.02, 0, -0.02, 0][f];
    } else {
      rot = [0.035, 0, -0.035, 0][f];
      sy = [1, 0.96, 1, 0.96][f];
      dy = [0, 3, 0, 3][f];
      dx = [-2, 0, 2, 0][f];
    }
  } else if (anim === 'atk' || anim === 'atk2') {
    const alt = anim === 'atk2';
    if (st.kind === 'gun') {
      sx = sy = [1.03, 1.08, 1.01][f];
      dy = [0, -3, -1][f];
      rot = [0, -0.04, -0.02][f];
      muzzle = f === 1 ? 1 : 0;
      glowE = [0.4, 1, 0.2][f];
    } else {
      sx = sy = [1.04, 1.12, 1.02][f];
      skew = [0, 0.08, 0.03][f] * (alt ? -1 : 1);
      dy += [0, -4, 0][f];
      glowE = [0.6, 1, 0.3][f];
    }
  } else if (anim === 'pain') {
    tint = 1; rot = -0.09; dy += 2; sx = 0.96; sy = 1.03;
  } else if (anim === 'die') {
    lie = Math.min(1, f / 4.5);
    poolT = Math.min(1, f / 5);
    tint = 0.4 * (1 - f / 5);
    if (isFloat) dy = Math.round(lie * def.fh * 0.06);
  } else if (anim === 'gib') {
    gib = f / 5; poolT = Math.min(1, f / 4);
  }

  if (poolT) pixelPool(g, cx, gy - 2, Math.round(def.H * 0.42 * poolT), def.blood);
  if (gib >= 0) {
    const n = 5, r = rng(seed);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const pw = img.width / n, ph = img.height / n;
      const a = (r() - 0.5) * TAU, sp = 28 + r() * 64, t = gib;
      const x = cx - w / 2 + (i + 0.5) * w / n + Math.cos(a) * sp * t;
      const y = Math.min(gy - 6, gy - h + (j + 0.5) * h / n + Math.sin(a) * sp * t + 145 * t * t);
      g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate((r() - 0.5) * 6 * t);
      g.drawImage(img, i * pw, j * ph, pw, ph, -w / n / 2, -h / n / 2, w / n, h / n);
      g.restore();
    }
    droplets(g, cx, gy - h * 0.55, 55, 85, seed, gib + 0.1, def.dropCol);
    return;
  }

  g.save();
  g.translate(Math.round(cx + dx), gy);
  if (lie) {
    if (isFloat) { g.scale(1 + 0.18 * lie, 1 - 0.55 * lie); }
    else { g.scale(1, 1 - 0.55 * lie); g.rotate(lie * Math.PI / 2 * 0.94); }
  }
  g.rotate(rot); g.transform(1, 0, skew, 1, 0, 0); g.scale(sx, sy);
  g.drawImage(img, Math.round(-w / 2), Math.round(-h + dy), w, h);
  if (tint) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,40,40,${(0.38 * tint).toFixed(2)})`;
    g.fillRect(-w, -h * 1.2, w * 2, h * 1.4);
  }
  g.restore();

  if (muzzle && images && images.fx_flash) {
    const mx = cx + (st.muz ? st.muz[0] * w : 0), my = gy - (st.muz ? st.muz[1] * h : h * 0.55);
    const fs = Math.round(w * 0.38);
    g.drawImage(images.fx_flash, Math.round(mx - fs / 2), Math.round(my - fs / 2), fs, fs);
  } else if (glowE > 0.45) {
    const ey = gy - Math.round(h * (st.eyeY || 0.8));
    g.fillStyle = st.glow || '#ff5050';
    g.globalAlpha = 0.45 * glowE;
    g.fillRect(Math.round(cx - w * 0.12), ey - 2, 4, 4);
    g.fillRect(Math.round(cx + w * 0.08), ey - 2, 4, 4);
    g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// 아틀라스 만들기
// ---------------------------------------------------------------------------
const ANIMS = [['walk', 4], ['atk', 3], ['atk2', 3], ['pain', 1], ['die', 6], ['gib', 6]];
function buildMob(type, images) {
  const baseDef = HUMAN[type] || CUSTOM[type] || IMAGE[type];
  if (!baseDef) throw new Error('mob ' + type);
  const imgKey = IMAGE[type] ? IMAGE[type].img : type;
  const img = images && images[imgKey];
  const st = MOB_STYLE[type];
  const def = Object.assign({}, baseDef, img && st ? { fw: st.fw, fh: st.fh, H: st.H } : {});
  def.blood = (type === 'spitter' || type === 'queen') ? '#748a10' : type === 'colossus' ? '#3a90c8' : undefined;
  def.dropCol = (type === 'spitter' || type === 'queen') ? '#8aaa14' : type === 'colossus' ? '#5ab8f0' : undefined;
  if (!img && HUMAN[type] && !baseDef._thick) { baseDef._thick = 1; def.armW *= 1.35; def.legW *= 1.3; def.torso *= 1.18; def.hip *= 1.15; def.head *= 1.12; }
  const cols = 6, rows = 4, fw = def.fw, fh = def.fh;
  const cv = mk(() => {}, fw * cols, fh * rows);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = !img;
  const frames = {}; let n = 0;
  const seed = type.length * 97 + type.charCodeAt(0);
  for (const [anim, cnt] of ANIMS) {
    frames[anim] = [];
    for (let f = 0; f < cnt; f++) {
      const x = (n % cols) * fw, y = Math.floor(n / cols) * fh;
      g.save(); g.beginPath(); g.rect(x, y, fw, fh); g.clip(); g.translate(x, y);
      if (img) drawImageMob(g, def, anim, f, seed, img, type, images);
      else if (HUMAN[type]) drawHuman(g, def, humanPose(def, anim, f), seed);
      else if (type === 'crawler') drawCrawler(g, def, anim, f, seed);
      else if (type === 'floater') drawFloater(g, def, anim, f, seed, false);
      else if (type === 'mother') drawFloater(g, def, anim, f, seed, true);
      else if (type === 'queen') drawQueen(g, def, anim, f, seed);
      else if (type === 'overmind') drawOvermind(g, def, anim, f, seed);
      g.restore();
      frames[anim].push({ u0: x / cv.width, v0: 1 - (y + fh) / cv.height, u1: (x + fw) / cv.width, v1: 1 - y / cv.height });
      n++;
    }
  }
  return { canvas: cv, frames, fw, fh, H: def.H, aspect: fw / fh, def, worldScale: fh / def.H };
}

// ---------------------------------------------------------------------------
// 아이템·장식·효과 (고퀄리티 도트 아틀라스)
// ---------------------------------------------------------------------------
const ITEMS = ['vial', 'medkit', 'armor1', 'armor2', 'mega', 'berserk', 'invis', 'suit', 'backpack', 'clip', 'clipbox', 'shells', 'shells4', 'rocket', 'rocketbox', 'cells', 'cellpack', 'keyB', 'keyY', 'keyR', 'log', 'ammobox',
  'w_shotgun', 'w_sshotgun', 'w_chaingun', 'w_launcher', 'w_plasma', 'w_sterilizer', 'barrel', 'barrel2', 'barrel3',
  'd_lamp', 'd_body', 'd_body2', 'd_cart', 'd_cone', 'd_gore', 'd_chair', 'd_pod', 'd_tendril', 'd_icicle', 'd_cryo', 'd_terminal', 'd_beacon', 'd_skel'];
const ITEM_INFO = {
  vial: [0.45, 0.5], medkit: [0.7, 0.5], armor1: [0.9, 0.8], armor2: [0.9, 0.8], mega: [0.8, 0.8], berserk: [0.6, 0.6], invis: [0.7, 0.7], suit: [0.9, 1.1], backpack: [0.7, 0.6],
  clip: [0.45, 0.35], clipbox: [0.7, 0.45], shells: [0.45, 0.3], shells4: [0.7, 0.4], rocket: [0.45, 0.6], rocketbox: [0.9, 0.55], cells: [0.6, 0.45], cellpack: [0.8, 0.6], ammobox: [0.8, 0.55],
  keyB: [0.5, 0.5], keyY: [0.5, 0.5], keyR: [0.5, 0.5], log: [0.6, 0.55],
  w_shotgun: [1.2, 0.5], w_sshotgun: [1.2, 0.5], w_chaingun: [1.3, 0.6], w_launcher: [1.4, 0.6], w_plasma: [1.3, 0.6], w_sterilizer: [1.6, 0.8],
  barrel: [0.8, 1.1, 1], barrel2: [0.8, 1.1, 1], barrel3: [1.0, 0.6],
  d_lamp: [0.8, 2.2, 1], d_body: [1.6, 0.6], d_body2: [1.4, 0.5], d_cart: [1.2, 1.1, 1], d_cone: [0.5, 0.6], d_gore: [1.2, 0.5], d_chair: [0.8, 1.0, 1], d_pod: [1.0, 2.0, 1], d_tendril: [0.8, 2.4, 1], d_icicle: [0.6, 1.6, 1], d_cryo: [1.0, 2.0, 1], d_terminal: [0.9, 1.4, 1], d_beacon: [0.5, 1.6, 1], d_skel: [1.2, 0.5]
};

function buildItems(images) {
  const cols = 8, rows = Math.ceil(ITEMS.length / cols);
  if (images && images.items) {
    const cell = 128;
    const cv = mk((g) => { g.imageSmoothingEnabled = false; g.drawImage(images.items, 0, 0, cell * cols, cell * rows); }, cell * cols, cell * rows);
    const map = {};
    ITEMS.forEach((name, n) => {
      const x = (n % cols) * cell, y = Math.floor(n / cols) * cell;
      map[name] = { u0: x / cv.width, v0: 1 - (y + cell) / cv.height, u1: (x + cell) / cv.width, v1: 1 - y / cv.height, info: ITEM_INFO[name] || [0.6, 0.6] };
    });
    return { canvas: cv, map };
  }
  const cell = 64;
  const cv = mk(() => {}, cell * cols, cell * rows);
  const map = {};
  ITEMS.forEach((name, n) => {
    const x = (n % cols) * cell, y = Math.floor(n / cols) * cell;
    map[name] = { u0: x / cv.width, v0: 1 - (y + cell) / cv.height, u1: (x + cell) / cv.width, v1: 1 - y / cv.height, info: ITEM_INFO[name] || [0.6, 0.6] };
  });
  return { canvas: cv, map };
}

// 효과 아틀라스: 도트 스타일 픽셀 효과 + 고퀄리티 폭발/화염/산성 스프라이트
const FX = { puff: 4, spark: 3, blood: 4, gblood: 4, boom: 6, acidball: 2, plasma: 2, bolt: 2, gball: 2, rocket: 2, shard: 2, homing: 2, tfog: 5, bfg: 3, smoke: 4, splash: 4, gib: 4, flame: 3, wave: 2 };
function pxDisk(g, cx, cy, r, col) {
  g.fillStyle = col;
  const ir = Math.round(r);
  for (let dy = -ir; dy <= ir; dy++) {
    const dx = Math.floor(Math.sqrt(Math.max(0, ir * ir - dy * dy)));
    g.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
  }
}
function pxOrb(g, c, r, core, mid, outer) {
  pxDisk(g, c, c, r, outer);
  pxDisk(g, c, c, Math.max(2, r * 0.68), mid);
  pxDisk(g, c - 1, c - 1, Math.max(1, r * 0.36), core);
}
function drawFxPixel(g, name, f, n, images) {
  const s = 32, c = 16, t = f / Math.max(1, n - 1);
  g.imageSmoothingEnabled = false;
  if (name === 'boom' && images && images.fx_boom) {
    const sc = 0.45 + 0.55 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.72);
    const sz = Math.round(s * sc * 1.15);
    g.globalAlpha = f >= 4 ? Math.max(0.25, 1 - (f - 3) * 0.35) : 1;
    g.drawImage(images.fx_boom, Math.round(c - sz / 2), Math.round(c - sz / 2), sz, sz);
    g.globalAlpha = 1;
    return;
  }
  if (name === 'splash' && images && images.fx_splash) {
    const sc = 0.55 + 0.45 * Math.sin((0.2 + t * 0.8) * Math.PI * 0.7);
    const sz = Math.round(s * sc);
    g.globalAlpha = 1 - t * 0.45;
    g.drawImage(images.fx_splash, Math.round(c - sz / 2), Math.round(c - sz / 2 + t * 3), sz, sz);
    g.globalAlpha = 1;
    return;
  }
  if (name === 'spark' && images && images.fx_flash) {
    const sz = Math.round(14 + f * 6);
    g.globalAlpha = 1 - t * 0.35;
    g.drawImage(images.fx_flash, Math.round(c - sz / 2), Math.round(c - sz / 2), sz, sz);
    g.globalAlpha = 1;
    return;
  }
  switch (name) {
    case 'puff': pxDisk(g, c, c, 3 + t * 7, f < 2 ? '#c8ccd0' : '#7a7e82'); if (f < 2) pxDisk(g, c, c, 3 - f, '#ffe88a'); break;
    case 'spark': pxOrb(g, c, 5 + f * 2, '#ffffff', '#ffe066', '#ff8820'); break;
    case 'blood': case 'gblood': {
      const col = name === 'blood' ? '#a80e16' : '#78b812', hi = name === 'blood' ? '#e82830' : '#c6ff4a';
      const r = rng(7);
      for (let k = 0; k < 10; k++) {
        const a = r() * TAU, d = (2 + r() * 8) * (0.4 + t);
        const px = Math.round(c + Math.cos(a) * d), py = Math.round(c + Math.sin(a) * d + t * 5);
        g.fillStyle = k % 3 ? col : hi; g.fillRect(px, py, f < 2 ? 2 : 1, f < 2 ? 2 : 1);
      }
      break;
    }
    case 'boom': pxOrb(g, c, 5 + t * 10, '#fffce0', '#ff9a20', '#a82208'); break;
    case 'acidball': pxOrb(g, c, 6 + f, '#f0ffb0', '#9aff20', '#2a7a0c'); break;
    case 'plasma': pxOrb(g, c, 6 + f, '#ffffff', '#5af0ff', '#1a68c8'); break;
    case 'bolt': pxOrb(g, c, 6 + f, '#ffe8ff', '#ff5aff', '#881898'); break;
    case 'gball': pxOrb(g, c, 7 + f, '#e8ffe8', '#4aff78', '#147a32'); break;
    case 'rocket':
      pxDisk(g, c, c + 4, 3 + f, '#ff9a20');
      g.fillStyle = '#4a5a3a'; g.fillRect(c - 2, c - 5, 4, 8);
      g.fillStyle = '#d03018'; g.fillRect(c - 2, c - 8, 4, 3); g.fillRect(c - 1, c - 10, 2, 2);
      g.fillStyle = '#ffd21a'; g.fillRect(c - 2, c - 4, 4, 1);
      break;
    case 'shard':
      g.fillStyle = '#4ab8e8'; g.fillRect(c - 3, c - 4, 6, 8);
      g.fillStyle = '#b8f4ff'; g.fillRect(c - 2, c - 7, 4, 14);
      g.fillStyle = '#ffffff'; g.fillRect(c - 1, c - 9, 2, 18);
      break;
    case 'homing': pxOrb(g, c, 6 + f * 2, '#ffffff', '#ff3828', '#8a0808'); break;
    case 'tfog':
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * TAU + t * 2, d = 3 + t * 9;
        pxDisk(g, c + Math.cos(a) * d, c + Math.sin(a) * d - t * 4, Math.max(1, 2 - t), k % 2 ? '#80ff9a' : '#e8fff0');
      }
      break;
    case 'bfg': pxOrb(g, c, 9 + f * 2, '#ffffff', '#d078ff', '#5818a8'); break;
    case 'smoke': pxDisk(g, c, c - t * 4, 4 + t * 8, f < 2 ? '#5a5e62' : '#3a3e42'); break;
    case 'splash': pxOrb(g, c, 5 + t * 5, '#d6ff7a', '#78e020', '#2a700c'); break;
    case 'gib': {
      const r = rng(f * 5 + 1);
      for (let k = 0; k < 4; k++) pxDisk(g, c + (r() - 0.5) * 12, c + (r() - 0.5) * 8, 2 + r() * 2, k % 2 ? '#7a1216' : '#b8382a');
      break;
    }
    case 'flame': pxOrb(g, c, 7 + f * 2, '#fff8c0', '#ff8a20', '#b82808'); break;
    case 'wave':
      g.fillStyle = '#90f0ff';
      const R = 12 - f * 2;
      for (let a = 0; a < 32; a++) {
        const ang = a / 32 * TAU;
        g.fillRect(Math.round(c + Math.cos(ang) * R) - 1, Math.round(c + Math.sin(ang) * R) - 1, 2, 2);
      }
      break;
  }
}

function buildFx(images) {
  const cell = 64; const names = Object.keys(FX); let total = 0; names.forEach((n) => { total += FX[n]; });
  const cols = 10, rows = Math.ceil(total / cols);
  const cv = mk(() => {}, cell * cols, cell * rows);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const tmp = mk(() => {}, 32, 32);
  const tg = tmp.getContext('2d');
  const map = {}; let k = 0;
  for (const n of names) {
    map[n] = [];
    for (let f = 0; f < FX[n]; f++) {
      const x = (k % cols) * cell, y = Math.floor(k / cols) * cell;
      tg.clearRect(0, 0, 32, 32);
      drawFxPixel(tg, n, f, FX[n], images);
      g.drawImage(tmp, 0, 0, 32, 32, x, y, cell, cell);
      map[n].push({ u0: x / cv.width, v0: 1 - (y + cell) / cv.height, u1: (x + cell) / cv.width, v1: 1 - y / cv.height });
      k++;
    }
  }
  return { canvas: cv, map };
}

// ---------------------------------------------------------------------------
// 1인칭 도트 무기 (384×240, hud.js의 320×200 비율에 정확히 1.6:1 맞춤)
// ---------------------------------------------------------------------------
const WEAPON_FRAMES = {
  baton: 4, pistol: 3, shotgun: 5, sshotgun: 6, chaingun: 4, launcher: 3, plasma: 3, sterilizer: 4
};
function drawPixelWeaponFrame(g, w, f, img, images) {
  const W = 384, H = 240;
  g.imageSmoothingEnabled = false;
  // 4:3 원본 무기 이미지를 1:1 픽셀 비율로 하단 중앙에 배치
  const dw = 336, dh = 252;
  const bx = Math.round((W - dw) / 2), by = H - dh + 8;
  const fl = images && images.fx_flash;
  const bm = images && images.fx_boom;

  g.save();
  switch (w) {
    case 'baton': {
      const poses = [[16, 4, 0], [42, -14, 0.24], [-64, 18, -0.45], [-16, 12, -0.15]][f];
      g.translate(W * 0.68 + poses[0], H * 0.85 + poses[1]);
      g.rotate(poses[2]);
      g.drawImage(img, -dw * 0.68, -dh * 0.85, dw, dh);
      if (f === 1 || f === 2) {
        g.strokeStyle = '#d8f8ff'; g.lineWidth = 3;
        for (let k = 0; k < 5; k++) {
          g.beginPath(); let px = -140, py = -120; g.moveTo(px, py);
          for (let s = 0; s < 4; s++) { px += Math.sin(k * 3.7 + s * 2.1) * 18; py -= 10 + s * 4; g.lineTo(Math.round(px), Math.round(py)); }
          g.stroke();
        }
      }
      break;
    }
    case 'pistol': {
      const dy = [0, 14, 6][f], sc = [1, 1.05, 1.02][f];
      if (f === 1 && fl) g.drawImage(fl, W / 2 - 44, 34, 88, 88);
      g.translate(W / 2, H); g.scale(sc, sc);
      g.drawImage(img, Math.round(-dw / 2), Math.round(-dh + 8 + dy), dw, dh);
      break;
    }
    case 'shotgun': {
      const dy = [0, 16, 6, 20, 10][f], rot = [0, 0.03, 0.01, -0.14, -0.06][f], dx = [0, 0, 0, -14, -6][f];
      if (f === 1 && fl) g.drawImage(fl, W / 2 - 58, 22, 116, 116);
      g.translate(W / 2 + dx, H + dy); g.rotate(rot);
      g.drawImage(img, Math.round(-dw / 2), Math.round(-dh + 8), dw, dh);
      if (f === 3) { g.fillStyle = '#c82020'; g.fillRect(36, -120, 10, 18); g.fillStyle = '#e8c040'; g.fillRect(36, -104, 10, 5); }
      break;
    }
    case 'sshotgun': {
      const dy = [0, 22, 10, 44, 52, 22][f], rot = [0, 0.04, 0.01, 0.22, 0.28, 0.1][f], dx = [0, 0, 0, 18, 24, 8][f];
      if (f === 1 && fl) { g.drawImage(fl, W / 2 - 78, 12, 104, 104); g.drawImage(fl, W / 2 - 26, 12, 104, 104); }
      g.translate(W / 2 + dx, H + dy); g.rotate(rot);
      g.drawImage(img, Math.round(-dw / 2), Math.round(-dh + 8), dw, dh);
      if (f === 3 || f === 4) { g.fillStyle = '#c82020'; g.fillRect(-52, -138, 10, 20); g.fillRect(-38, -144, 10, 20); g.fillStyle = '#e8c040'; g.fillRect(-52, -120, 10, 5); g.fillRect(-38, -126, 10, 5); }
      break;
    }
    case 'chaingun': {
      const dx = [0, 4, 0, -4][f], dy = [0, 8, 2, 8][f];
      if ((f === 1 || f === 3) && fl) g.drawImage(fl, W / 2 - 56 + dx, 18, 112, 112);
      g.drawImage(img, bx + dx, by + dy, dw, dh);
      break;
    }
    case 'launcher': {
      const dy = [0, 24, 10][f], sc = [1, 1.07, 1.02][f];
      if (f === 1 && bm) g.drawImage(bm, W / 2 - 68, 4, 136, 136);
      g.translate(W / 2, H); g.scale(sc, sc);
      g.drawImage(img, Math.round(-dw / 2), Math.round(-dh + 8 + dy), dw, dh);
      break;
    }
    case 'plasma': {
      const dy = [0, 12, 4][f];
      if (f === 1) {
        pxOrb(g, W / 2, 48, '#ffffff', '#6af4ff', '#1870d8');
        g.fillStyle = 'rgba(120,245,255,0.28)'; g.fillRect(W / 2 - 36, 54, 72, 110);
      }
      g.drawImage(img, bx, by + dy, dw, dh);
      break;
    }
    case 'sterilizer': {
      const ch = [0, 0.5, 1, 0.25][f];
      const dx = Math.round(Math.sin(f * 7) * ch * 6), dy = Math.round(ch * 10);
      if (ch > 0.3) {
        const r = Math.round(28 + ch * 36);
        pxOrb(g, W / 2 + dx, 68, '#ffffff', '#e080ff', '#6a18c8');
        void r;
      }
      g.drawImage(img, bx + dx, by + dy, dw, dh);
      if (f === 2) {
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(210,130,255,0.28)'; g.fillRect(0, 0, W, H);
      }
      break;
    }
  }
  g.restore();
}

function buildWeapons(images) {
  const out = {};
  for (const w in WEAPON_FRAMES) {
    out[w] = [];
    const img = images && images['wp_' + w];
    for (let f = 0; f < WEAPON_FRAMES[w]; f++) {
      if (img) {
        out[w].push(mk((g) => drawPixelWeaponFrame(g, w, f, img, images), 384, 240));
      } else {
        out[w].push(mk(() => {}, 384, 240));
      }
    }
  }
  return out;
}

function buildFaces(images) {
  const out = {};
  if (images && images.faces) {
    const strip = images.faces;
    const mkFace = (idx, look, hurt, mood) => mk((g) => {
      g.imageSmoothingEnabled = false;
      const ox = look ? look * 2 : 0;
      g.fillStyle = '#18222a'; g.fillRect(0, 0, 64, 64);
      g.drawImage(strip, idx * 64, 0, 64, 64, ox, 0, 64, 64);
      if (hurt === 2 || hurt === 4) {
        g.fillStyle = 'rgba(170,12,16,0.45)';
        g.fillRect(18, 22, 4, 14); g.fillRect(42, 26, 3, 12);
      }
      if (mood === 'god') {
        g.fillStyle = 'rgba(255,220,60,0.22)'; g.fillRect(14, 14, 36, 36);
        g.strokeStyle = '#ffd21a'; g.lineWidth = 3; g.strokeRect(2, 2, 60, 60);
      }
    }, 64, 64);
    for (let h = 0; h < 5; h++) {
      const idx = h === 0 ? 0 : h <= 2 ? 1 : 2;
      for (const look of [-1, 0, 1]) out[`${h}_${look}_n`] = mkFace(idx, look, h, 'n');
      out[`${h}_0_ouch`] = mkFace(4, 0, h, 'ouch');
      out[`${h}_0_grin`] = mkFace(3, 0, h, 'grin');
      out[`${h}_0_angry`] = mkFace(h >= 3 ? 2 : 3, 0, h, 'angry');
    }
    out.dead = mkFace(5, 0, 4, 'dead');
    out.god = mkFace(0, 0, 0, 'god');
    return out;
  }
  for (let h = 0; h < 5; h++) for (const look of [-1, 0, 1]) out[`${h}_${look}_n`] = mk((g) => ((g, h, l, m) => { g.fillStyle='#d8c020'; g.fillRect(0,0,48,48); })(g, h, look, 'n'), 48, 48);
  for (let h = 0; h < 5; h++) for (const m of ['ouch', 'grin', 'angry']) out[`${h}_0_${m}`] = mk((g) => ((g, h, l, m) => { g.fillStyle='#d8c020'; g.fillRect(0,0,48,48); })(g, h, 0, m), 48, 48);
  out.dead = mk((g) => ((g, h, l, m) => { g.fillStyle='#d8c020'; g.fillRect(0,0,48,48); })(g, 4, 0, 'dead'), 48, 48);
  out.god = mk((g) => ((g, h, l, m) => { g.fillStyle='#d8c020'; g.fillRect(0,0,48,48); })(g, 0, 0, 'god'), 48, 48);
  return out;
}

window.MF_SPR = { buildMob, buildItems, buildFx, buildWeapons, buildFaces, WEAPON_FRAMES, ITEM_INFO, HUMAN, CUSTOM, IMAGE };
})();
