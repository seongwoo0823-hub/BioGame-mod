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

// 그림 기반 (Specimen-09B, 최종체)
const IMAGE = {
  stalker: { fw: 168, fh: 200, H: 196, img: 'mob', glow: '#7cff6b', boss: 0 },
  apex: { fw: 280, fh: 280, H: 270, img: 'apex', glow: '#ff3030', boss: 1 }
};
function drawImageMob(g, def, anim, f, seed, img) {
  const cx = def.fw / 2, gy = def.fh - 4;
  if (!img) return;
  const s = def.H / Math.max(img.width, img.height);
  const w = img.width * s, h = img.height * s;
  let rot = 0, sx = 1, sy = 1, dy = 0, tint = 0, lie = 0, poolT = 0, gib = -1, skew = 0, glowE = 0;
  if (anim === 'walk') { rot = [0.03, 0, -0.03, 0][f]; sy = [1, 0.97, 1, 0.97][f]; dy = [0, 2, 0, 2][f]; }
  if (anim === 'atk' || anim === 'atk2') { sx = sy = [1.04, 1.1, 1.02][f]; skew = [0, 0.08, 0.03][f] * (anim === 'atk2' ? -1 : 1); glowE = [0.6, 1, 0.3][f]; }
  if (anim === 'pain') { tint = 1; rot = -0.08; dy = 2; }
  if (anim === 'die') { lie = Math.min(1, f / 4.5); poolT = Math.min(1, f / 5); tint = 0.4 * (1 - f / 5); }
  if (anim === 'gib') { gib = f / 5; poolT = Math.min(1, f / 4); }
  if (poolT) pool(g, cx, gy - 2, def.H * 0.45 * poolT);
  if (gib >= 0) {
    // 그림을 조각내 흩뿌림
    const n = 4, r = rng(seed);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const pw = img.width / n, ph = img.height / n;
      const a = (r() - 0.5) * TAU, sp = 30 + r() * 60, t = gib;
      const x = cx - w / 2 + (i + 0.5) * w / n + Math.cos(a) * sp * t, y = Math.min(gy - 6, gy - h + (j + 0.5) * h / n + Math.sin(a) * sp * t + 140 * t * t);
      g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 6 * t); g.drawImage(img, i * pw, j * ph, pw, ph, -w / n / 2, -h / n / 2, w / n, h / n); g.restore();
    }
    droplets(g, cx, gy - h * 0.6, 60, 90, seed, gib + 0.1);
    return;
  }
  g.save();
  g.translate(cx, gy);
  if (lie) { g.scale(1, 1 - 0.55 * lie); g.rotate(lie * Math.PI / 2 * 0.95); }
  g.rotate(rot); g.transform(1, 0, skew, 1, 0, 0); g.scale(sx, sy);
  g.drawImage(img, -w / 2, -h + dy, w, h);
  if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,40,40,${0.35 * tint})`; g.fillRect(-w, -h * 1.2, w * 2, h * 1.4); }
  g.restore();
  if (glowE) { glowDot(g, cx - w * 0.06, gy - h * 0.82, 5 * glowE, def.glow); glowDot(g, cx + w * 0.06, gy - h * 0.82, 5 * glowE, def.glow); }
}

// ---------------------------------------------------------------------------
// 아틀라스 만들기
// ---------------------------------------------------------------------------
const ANIMS = [['walk', 4], ['atk', 3], ['atk2', 3], ['pain', 1], ['die', 6], ['gib', 6]];
function buildMob(type, images) {
  const def = HUMAN[type] || CUSTOM[type] || IMAGE[type];
  if (!def) throw new Error('mob ' + type);
  def.blood = type === 'spitter' ? 'rgba(130,140,10,0.85)' : type === 'colossus' ? 'rgba(60,140,200,0.8)' : undefined;
  def.dropCol = type === 'spitter' ? '#8a9a10' : type === 'colossus' ? '#5ab0e0' : undefined;
  if (HUMAN[type] && !def._thick) { def._thick = 1; def.armW *= 1.35; def.legW *= 1.3; def.torso *= 1.18; def.hip *= 1.15; def.head *= 1.12; }
  const cols = 6, rows = 4, fw = def.fw, fh = def.fh;
  const cv = mk(() => {}, fw * cols, fh * rows);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = true;
  const frames = {}; let n = 0;
  const seed = type.length * 97 + type.charCodeAt(0);
  for (const [anim, cnt] of ANIMS) {
    frames[anim] = [];
    for (let f = 0; f < cnt; f++) {
      const x = (n % cols) * fw, y = Math.floor(n / cols) * fh;
      g.save(); g.beginPath(); g.rect(x, y, fw, fh); g.clip(); g.translate(x, y);
      if (HUMAN[type]) drawHuman(g, def, humanPose(def, anim, f), seed);
      else if (type === 'crawler') drawCrawler(g, def, anim, f, seed);
      else if (type === 'floater') drawFloater(g, def, anim, f, seed, false);
      else if (type === 'mother') drawFloater(g, def, anim, f, seed, true);
      else if (type === 'queen') drawQueen(g, def, anim, f, seed);
      else if (type === 'overmind') drawOvermind(g, def, anim, f, seed);
      else if (IMAGE[type]) drawImageMob(g, def, anim, f, seed, images && images[def.img]);
      g.restore();
      frames[anim].push({ u0: x / cv.width, v0: 1 - (y + fh) / cv.height, u1: (x + fw) / cv.width, v1: 1 - y / cv.height });
      n++;
    }
  }
  return { canvas: cv, frames, fw, fh, H: def.H, aspect: fw / fh, def, worldScale: fh / def.H };
}

// ---------------------------------------------------------------------------
// 아이템·장식·효과 (64×64 칸 아틀라스)
// ---------------------------------------------------------------------------
const ITEMS = ['vial', 'medkit', 'armor1', 'armor2', 'mega', 'berserk', 'invis', 'suit', 'backpack', 'clip', 'clipbox', 'shells', 'shells4', 'rocket', 'rocketbox', 'cells', 'cellpack', 'keyB', 'keyY', 'keyR', 'log', 'ammobox',
  'w_shotgun', 'w_sshotgun', 'w_chaingun', 'w_launcher', 'w_plasma', 'w_sterilizer', 'barrel', 'barrel2', 'barrel3',
  'd_lamp', 'd_body', 'd_body2', 'd_cart', 'd_cone', 'd_gore', 'd_chair', 'd_pod', 'd_tendril', 'd_icicle', 'd_cryo', 'd_terminal', 'd_beacon', 'd_skel'];
// 크기(m) · 바닥에서 높이 · 단단함
const ITEM_INFO = {
  vial: [0.45, 0.5], medkit: [0.7, 0.5], armor1: [0.9, 0.8], armor2: [0.9, 0.8], mega: [0.8, 0.8], berserk: [0.6, 0.6], invis: [0.7, 0.7], suit: [0.9, 1.1], backpack: [0.7, 0.6],
  clip: [0.45, 0.35], clipbox: [0.7, 0.45], shells: [0.45, 0.3], shells4: [0.7, 0.4], rocket: [0.45, 0.6], rocketbox: [0.9, 0.55], cells: [0.6, 0.45], cellpack: [0.8, 0.6], ammobox: [0.8, 0.55],
  keyB: [0.5, 0.5], keyY: [0.5, 0.5], keyR: [0.5, 0.5], log: [0.6, 0.55],
  w_shotgun: [1.2, 0.5], w_sshotgun: [1.2, 0.5], w_chaingun: [1.3, 0.6], w_launcher: [1.4, 0.6], w_plasma: [1.3, 0.6], w_sterilizer: [1.6, 0.8],
  barrel: [0.8, 1.1, 1], barrel2: [0.8, 1.1, 1], barrel3: [1.0, 0.6],
  d_lamp: [0.8, 2.2, 1], d_body: [1.6, 0.6], d_body2: [1.4, 0.5], d_cart: [1.2, 1.1, 1], d_cone: [0.5, 0.6], d_gore: [1.2, 0.5], d_chair: [0.8, 1.0, 1], d_pod: [1.0, 2.0, 1], d_tendril: [0.8, 2.4, 1], d_icicle: [0.6, 1.6, 1], d_cryo: [1.0, 2.0, 1], d_terminal: [0.9, 1.4, 1], d_beacon: [0.5, 1.6, 1], d_skel: [1.2, 0.5]
};
function drawItem(g, name, s) {
  const c = s / 2;
  const card = (col) => { TX.bevel(g, 14, 22, 36, 24, col, shade(col, 1.4), shade(col, 0.5)); g.fillStyle = '#111'; g.fillRect(18, 26, 10, 7); g.fillStyle = '#fff'; g.fillRect(31, 27, 14, 2); g.fillRect(31, 31, 10, 2); g.fillStyle = shade(col, 1.6); g.fillRect(14, 40, 36, 2); glowDot(g, 46, 25, 2, '#fff'); };
  const box = (x, y, w, h, col, label, lc) => { TX.bevel(g, x, y, w, h, col, shade(col, 1.4), shade(col, 0.5)); if (label) { g.fillStyle = lc || '#ffd21a'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText(label, x + w / 2, y + h / 2 + 3); } };
  const shell = (x, y) => { g.fillStyle = '#c01a1a'; g.fillRect(x, y, 5, 11); g.fillStyle = '#e8c040'; g.fillRect(x, y + 9, 5, 4); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + 1, y, 1, 9); };
  const gun = (len, h, col, extra) => { g.save(); g.translate(c, c + 8); g.fillStyle = col; g.fillRect(-len / 2, -h / 2, len, h); g.fillStyle = shade(col, 1.5); g.fillRect(-len / 2, -h / 2, len, 1); g.fillStyle = '#3a2a1a'; g.fillRect(len / 2 - 14, h / 2 - 1, 8, 9); if (extra) extra(); g.restore(); };
  switch (name) {
    case 'vial': g.fillStyle = '#ccc'; g.fillRect(28, 26, 8, 4); blob(g, 32, 42, 9, 11, '#3a8aff'); glowDot(g, 29, 38, 2, '#aaf'); break;
    case 'medkit': box(14, 26, 36, 24, '#e8eaec'); g.fillStyle = '#e01a1a'; g.fillRect(29, 29, 6, 18); g.fillRect(23, 35, 18, 6); g.fillStyle = '#888'; g.fillRect(26, 22, 12, 4); break;
    case 'armor1': case 'armor2': {
      const col = name === 'armor1' ? '#3aa83a' : '#3a6cff';
      g.fillStyle = shade(col, 0.6); g.beginPath(); g.moveTo(16, 22); g.lineTo(26, 16); g.lineTo(38, 16); g.lineTo(48, 22); g.lineTo(46, 54); g.lineTo(18, 54); g.fill();
      blob(g, 32, 36, 13, 16, col); g.fillStyle = '#111'; g.fillRect(27, 16, 10, 6); g.fillStyle = '#ffd21a'; g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillText('☣', 32, 40); break;
    }
    case 'mega': glowDot(g, 32, 36, 9, '#4aa8ff'); blob(g, 32, 36, 14, 14, 'rgba(90,170,255,0.9)'); g.fillStyle = '#fff'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText('+', 32, 40); break;
    case 'berserk': box(16, 24, 32, 26, '#2a2a2a'); g.fillStyle = '#e01a1a'; g.fillRect(29, 28, 6, 18); g.fillRect(23, 34, 18, 6); g.fillStyle = '#ff5a1a'; g.font = 'bold 7px monospace'; g.textAlign = 'center'; g.fillText('ADR', 32, 22); break;
    case 'invis': glowDot(g, 32, 36, 10, '#c0c0ff'); blob(g, 32, 36, 14, 14, 'rgba(200,200,255,0.4)'); break;
    case 'suit': g.fillStyle = '#d8c020'; g.beginPath(); g.moveTo(20, 18); g.lineTo(44, 18); g.lineTo(48, 58); g.lineTo(16, 58); g.fill(); blob(g, 32, 16, 9, 9, '#e8d040'); g.fillStyle = '#2a4a6a'; g.fillRect(26, 13, 12, 6); g.fillStyle = '#111'; g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillText('☣', 32, 42); break;
    case 'backpack': blob(g, 32, 40, 16, 16, '#6a5a3a'); box(22, 30, 20, 8, '#4a3e28'); g.fillStyle = '#2a2014'; g.fillRect(20, 24, 4, 26); g.fillRect(40, 24, 4, 26); break;
    case 'clip': box(26, 34, 12, 20, '#3a3e42', null); g.fillStyle = '#d8b040'; g.fillRect(28, 30, 8, 5); break;
    case 'clipbox': box(14, 32, 36, 20, '#4a5a3a', 'AMMO'); break;
    case 'ammobox': box(10, 28, 44, 26, '#4a4a3a', 'SUPPLY', '#ff8a3a'); break;
    case 'shells': for (let k = 0; k < 4; k++) shell(21 + k * 6, 40); break;
    case 'shells4': box(14, 32, 36, 20, '#7a2a1a', 'SHELL'); for (let k = 0; k < 5; k++) shell(18 + k * 6, 22); break;
    case 'rocket': g.fillStyle = '#5a6a4a'; g.fillRect(28, 20, 8, 32); g.fillStyle = '#c03a1a'; g.beginPath(); g.moveTo(28, 20); g.lineTo(32, 12); g.lineTo(36, 20); g.fill(); g.fillStyle = '#333'; g.fillRect(25, 46, 14, 6); break;
    case 'rocketbox': box(10, 30, 44, 24, '#4a5a3a', 'RKT'); for (let k = 0; k < 4; k++) { g.fillStyle = '#c03a1a'; g.fillRect(16 + k * 9, 22, 5, 9); } break;
    case 'cells': box(20, 30, 24, 22, '#2a3a5a'); glowDot(g, 32, 41, 4, '#5af0ff'); break;
    case 'cellpack': box(12, 24, 40, 30, '#2a3a5a', null); glowDot(g, 24, 39, 4, '#5af0ff'); glowDot(g, 40, 39, 4, '#5af0ff'); break;
    case 'keyB': card('#3a6cff'); break;
    case 'keyY': card('#ffd21a'); break;
    case 'keyR': card('#ff2a2a'); break;
    case 'log': box(16, 24, 32, 26, '#e07a1a'); g.fillStyle = '#111'; g.fillRect(20, 28, 24, 10); g.fillStyle = '#ff5a2a'; g.fillRect(22, 30, 6, 2); glowDot(g, 40, 44, 2.5, '#ff3a1a'); g.fillStyle = '#111'; g.font = 'bold 6px monospace'; g.textAlign = 'center'; g.fillText('REC', 30, 47); break;
    case 'w_shotgun': gun(46, 6, '#3a3e42', () => { g.fillStyle = '#6a4a2a'; g.fillRect(-6, 3, 14, 4); }); break;
    case 'w_sshotgun': gun(42, 8, '#2a2e32', () => { g.fillStyle = '#111'; g.fillRect(-21, -1, 30, 1); g.fillStyle = '#6a4a2a'; g.fillRect(10, -3, 12, 10); }); break;
    case 'w_chaingun': gun(48, 10, '#3a3e42', () => { for (let k = -1; k <= 1; k++) { g.fillStyle = '#1a1c1e'; g.fillRect(-26, k * 3 - 1, 14, 2); } g.fillStyle = '#c8a030'; g.fillRect(0, 5, 8, 6); }); break;
    case 'w_launcher': gun(50, 12, '#4a5a3a', () => { g.fillStyle = '#111'; g.beginPath(); g.arc(-25, 0, 5, 0, TAU); g.fill(); g.fillStyle = '#e0b020'; g.fillRect(-4, -6, 10, 3); }); break;
    case 'w_plasma': gun(46, 12, '#2a3a5a', () => { glowDot(g, -6, 0, 4, '#5af0ff'); g.fillStyle = '#5af0ff'; g.fillRect(-22, -2, 10, 4); }); break;
    case 'w_sterilizer': gun(52, 16, '#3a2a4a', () => { glowDot(g, 0, 0, 7, '#c070ff'); g.fillStyle = '#c070ff'; g.fillRect(-26, -4, 6, 8); }); break;
    case 'barrel': case 'barrel2': {
      const x = 18, w = 28;
      for (let xx = 0; xx < w; xx++) { const f = 0.5 + 0.7 * Math.sin(xx / w * Math.PI); g.fillStyle = shade(name === 'barrel' ? '#5a8a2a' : '#8a6a2a', f); g.fillRect(x + xx, 14, 1, 46); }
      g.fillStyle = '#2a2a1a'; g.fillRect(x, 22, w, 2); g.fillRect(x, 50, w, 2);
      g.fillStyle = '#ffd21a'; g.beginPath(); g.moveTo(32, 30); g.lineTo(40, 44); g.lineTo(24, 44); g.fill(); g.fillStyle = '#111'; g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillText('!', 32, 43);
      g.fillStyle = '#7cff3a'; g.beginPath(); g.ellipse(32, 14, 13, 3, 0, 0, TAU); g.fill(); glowDot(g, 32, 13, 3, '#c6ff6a'); break;
    }
    case 'barrel3': for (let k = 0; k < 6; k++) { const r = rng(k + 3); g.fillStyle = shade('#5a8a2a', 0.5 + r() * 0.4); g.fillRect(14 + r() * 30, 44 + r() * 12, 6 + r() * 6, 3 + r() * 3); } pool(g, 32, 56, 18, 'rgba(90,200,40,0.6)'); break;
    case 'd_lamp': g.fillStyle = '#2a2e32'; g.fillRect(30, 18, 4, 44); g.fillRect(22, 58, 20, 4); glowDot(g, 32, 14, 6, '#cfefff'); g.fillStyle = '#4a5056'; g.fillRect(24, 16, 16, 4); break;
    case 'd_body': case 'd_body2': {
      pool(g, 32, 54, 24);
      const col = name === 'd_body' ? '#d6d8d0' : '#2c3a5a';
      limb(g, 12, 50, 46, 48, 7, 6, col); blob(g, 50, 46, 6, 5, '#8a9a88');
      limb(g, 20, 48, 14, 40, 3, 2, col); limb(g, 30, 52, 38, 58, 3, 2, col);
      g.fillStyle = 'rgba(120,10,14,0.85)'; g.beginPath(); g.ellipse(30, 48, 8, 4, 0, 0, TAU); g.fill(); break;
    }
    case 'd_cart': TX.bevel(g, 12, 30, 40, 4, '#c8ccd0', '#fff', '#888'); TX.bevel(g, 12, 44, 40, 4, '#c8ccd0', '#fff', '#888'); g.fillStyle = '#888'; g.fillRect(14, 30, 2, 26); g.fillRect(48, 30, 2, 26); g.fillStyle = '#222'; g.beginPath(); g.arc(16, 58, 3, 0, TAU); g.arc(48, 58, 3, 0, TAU); g.fill(); blob(g, 26, 26, 5, 4, '#3a8aff'); g.fillStyle = '#e0e0e0'; g.fillRect(34, 22, 8, 8); break;
    case 'd_cone': g.fillStyle = '#ff6a1a'; g.beginPath(); g.moveTo(32, 30); g.lineTo(42, 58); g.lineTo(22, 58); g.fill(); g.fillStyle = '#fff'; g.fillRect(27, 44, 10, 4); break;
    case 'd_gore': pool(g, 32, 52, 26); for (let k = 0; k < 6; k++) { const r = rng(k + 11); blob(g, 14 + r() * 36, 44 + r() * 10, 3 + r() * 5, 2 + r() * 4, k % 2 ? '#7a1a1a' : '#a03a2a', r() * 3); } g.fillStyle = '#e8e0c8'; g.fillRect(24, 46, 10, 2); break;
    case 'd_chair': g.fillStyle = '#3a3e42'; g.fillRect(20, 20, 24, 22); g.fillStyle = '#2a2e32'; g.fillRect(18, 40, 28, 6); g.fillStyle = '#555'; g.fillRect(30, 46, 4, 10); g.fillRect(20, 56, 24, 3); break;
    case 'd_pod': case 'd_cryo': {
      const liq = name === 'd_pod' ? 'rgba(80,220,120,0.55)' : 'rgba(120,200,255,0.55)';
      TX.bevel(g, 18, 6, 28, 6, '#5a6068', '#8a9098', '#2a2e32'); TX.bevel(g, 16, 54, 32, 8, '#5a6068', '#8a9098', '#2a2e32');
      g.fillStyle = liq; g.fillRect(20, 12, 24, 42);
      g.fillStyle = 'rgba(20,30,20,0.8)'; blob(g, 32, 26, 5, 6, 'rgba(40,40,40,0.9)'); limb(g, 32, 31, 32, 46, 4, 3, 'rgba(40,40,40,0.9)');
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(22, 12, 2, 42); break;
    }
    case 'd_tendril': g.strokeStyle = '#7a2a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(32, 62); g.bezierCurveTo(20, 40, 44, 26, 30, 4); g.stroke(); g.strokeStyle = '#a04a3a'; g.lineWidth = 2; g.stroke(); for (let k = 0; k < 4; k++) glowDot(g, 28 + (k % 2) * 8, 14 + k * 12, 2, '#ffb05a'); break;
    case 'd_icicle': g.fillStyle = 'rgba(200,240,255,0.9)'; g.beginPath(); g.moveTo(20, 62); g.lineTo(28, 6); g.lineTo(34, 62); g.fill(); g.beginPath(); g.moveTo(32, 62); g.lineTo(40, 20); g.lineTo(46, 62); g.fill(); break;
    case 'd_terminal': TX.bevel(g, 16, 14, 32, 48, '#2a2e34', '#4a5058', '#0a0c0e'); g.fillStyle = '#031008'; g.fillRect(20, 18, 24, 16); g.fillStyle = '#ff5a4a'; for (let y = 20; y < 32; y += 3) g.fillRect(22, y, 4 + (y * 7) % 16, 1); break;
    case 'd_beacon': g.fillStyle = '#2a2e32'; g.fillRect(29, 20, 6, 42); glowDot(g, 32, 14, 6, '#ff3a2a'); g.fillStyle = '#a02020'; g.fillRect(27, 10, 10, 8); break;
    case 'd_skel': pool(g, 32, 54, 20, 'rgba(60,10,10,0.7)'); g.strokeStyle = '#e8e0c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 50); g.lineTo(44, 50); for (let k = 0; k < 4; k++) { g.moveTo(22 + k * 5, 46); g.lineTo(22 + k * 5, 54); } g.stroke(); blob(g, 48, 48, 6, 5, '#e8e0c8'); g.fillStyle = '#111'; g.fillRect(46, 47, 2, 2); g.fillRect(50, 47, 2, 2); break;
  }
}
function buildItems() {
  const cell = 64, cols = 8, rows = Math.ceil(ITEMS.length / cols);
  const cv = mk(() => {}, cell * cols, cell * rows);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = true;
  const map = {};
  ITEMS.forEach((name, n) => {
    const x = (n % cols) * cell, y = Math.floor(n / cols) * cell;
    g.save(); g.beginPath(); g.rect(x, y, cell, cell); g.clip(); g.translate(x, y); drawItem(g, name, cell); g.restore();
    map[name] = { u0: x / cv.width, v0: 1 - (y + cell) / cv.height, u1: (x + cell) / cv.width, v1: 1 - y / cv.height, info: ITEM_INFO[name] || [0.6, 0.6] };
  });
  return { canvas: cv, map };
}

// 효과 아틀라스: 이름 → 프레임들
const FX = { puff: 4, spark: 3, blood: 4, gblood: 4, boom: 6, acidball: 2, plasma: 2, bolt: 2, gball: 2, rocket: 2, shard: 2, homing: 2, tfog: 5, bfg: 3, smoke: 4, splash: 4, gib: 4, flame: 3, wave: 2 };
function drawFx(g, name, f, n, s) {
  const c = s / 2, t = f / Math.max(1, n - 1);
  switch (name) {
    case 'puff': g.fillStyle = `rgba(200,200,200,${0.9 - t * 0.6})`; g.beginPath(); g.arc(c, c, 4 + t * 10, 0, TAU); g.fill(); if (f < 2) glowDot(g, c, c, 3, '#ffd25a'); break;
    case 'spark': for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + f; g.strokeStyle = '#ffe08a'; g.lineWidth = 2 - t; g.beginPath(); g.moveTo(c + Math.cos(a) * 3 * (1 + f), c + Math.sin(a) * 3 * (1 + f)); g.lineTo(c + Math.cos(a) * (8 + f * 6), c + Math.sin(a) * (8 + f * 6)); g.stroke(); } glowDot(g, c, c, 4 - f, '#fff0a0'); break;
    case 'blood': case 'gblood': { const col = name === 'blood' ? '#a00c14' : '#7aa00c'; const r = rng(7); for (let k = 0; k < 10; k++) { const a = r() * TAU, d = (4 + r() * 14) * (0.4 + t); g.fillStyle = col; g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d + t * 10, 2.5 - t * 1.5 + r(), 0, TAU); g.fill(); } break; }
    case 'boom': { const R = 8 + t * 22; const gr = g.createRadialGradient(c, c, 0, c, c, R); gr.addColorStop(0, f < 4 ? '#fffbe0' : '#ff9a3a'); gr.addColorStop(0.4, f < 3 ? '#ffb030' : '#c04010'); gr.addColorStop(0.8, `rgba(80,20,0,${0.8 - t * 0.5})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill(); const r = rng(f + 3); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(40,30,30,${0.6 * t})`; g.beginPath(); g.arc(c + (r() - 0.5) * R, c + (r() - 0.5) * R, 3 + r() * 6 * t, 0, TAU); g.fill(); } break; }
    case 'acidball': glowDot(g, c, c, 9 + f, '#b6ff2a'); blob(g, c, c, 7, 7, '#9ae01a'); break;
    case 'plasma': glowDot(g, c, c, 9 + f * 2, '#5af0ff'); break;
    case 'bolt': glowDot(g, c, c, 10 + f * 2, '#ff5aff'); blob(g, c, c, 6, 6, '#c03ac0'); break;
    case 'gball': glowDot(g, c, c, 11 + f * 2, '#5aff8a'); blob(g, c, c, 7, 7, '#2ac05a'); break;
    case 'rocket': glowDot(g, c, c + 6, 7 + f * 3, '#ffb030'); g.fillStyle = '#5a6a4a'; g.fillRect(c - 3, c - 10, 6, 14); g.fillStyle = '#c03a1a'; g.beginPath(); g.moveTo(c - 3, c - 10); g.lineTo(c, c - 15); g.lineTo(c + 3, c - 10); g.fill(); break;
    case 'shard': g.fillStyle = 'rgba(200,245,255,0.95)'; g.beginPath(); g.moveTo(c, c - 12); g.lineTo(c + 5, c); g.lineTo(c, c + 12); g.lineTo(c - 5, c); g.fill(); glowDot(g, c, c, 4 + f, '#9ff0ff'); break;
    case 'homing': glowDot(g, c, c, 10 + f * 3, '#ff3030'); g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, 3, 0, TAU); g.fill(); break;
    case 'tfog': for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + t * 2; glowDot(g, c + Math.cos(a) * (6 + t * 18), c + Math.sin(a) * (6 + t * 18) - t * 10, 3 * (1 - t) + 1, '#7cff9a'); } break;
    case 'bfg': glowDot(g, c, c, 18 + f * 4, '#c070ff'); glowDot(g, c, c, 8, '#ffffff'); break;
    case 'smoke': g.fillStyle = `rgba(90,90,90,${0.55 - t * 0.45})`; g.beginPath(); g.arc(c, c - t * 8, 6 + t * 16, 0, TAU); g.fill(); break;
    case 'splash': for (let k = 0; k < 8; k++) { const a = -Math.PI * (k / 7); g.fillStyle = '#9aff3a'; g.beginPath(); g.arc(c + Math.cos(a) * (4 + t * 16), c + 10 + Math.sin(a) * (4 + t * 16) + t * t * 20, 2.5 - t * 1.5, 0, TAU); g.fill(); } break;
    case 'gib': { const r = rng(f * 5 + 1); for (let k = 0; k < 3; k++) blob(g, c + (r() - 0.5) * 20, c + (r() - 0.5) * 12, 4 + r() * 6, 3 + r() * 4, k % 2 ? '#7a1a1a' : '#a04a3a', r() * 3); break; }
    case 'flame': glowDot(g, c, c, 12 + f * 3, '#ff8a2a'); glowDot(g, c, c - 4, 6, '#ffe08a'); break;
    case 'wave': g.strokeStyle = 'rgba(160,240,255,0.95)'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, 24 - f * 3, 0, TAU); g.stroke(); break;
  }
}
function buildFx() {
  const cell = 64; const names = Object.keys(FX); let total = 0; names.forEach((n) => { total += FX[n]; });
  const cols = 10, rows = Math.ceil(total / cols);
  const cv = mk(() => {}, cell * cols, cell * rows);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = true;
  const map = {}; let k = 0;
  for (const n of names) {
    map[n] = [];
    for (let f = 0; f < FX[n]; f++) {
      const x = (k % cols) * cell, y = Math.floor(k / cols) * cell;
      g.save(); g.beginPath(); g.rect(x, y, cell, cell); g.clip(); g.translate(x, y); drawFx(g, n, f, FX[n], cell); g.restore();
      map[n].push({ u0: x / cv.width, v0: 1 - (y + cell) / cv.height, u1: (x + cell) / cv.width, v1: 1 - y / cv.height });
      k++;
    }
  }
  return { canvas: cv, map };
}

// ---------------------------------------------------------------------------
// 1인칭 무기 (가상 해상도 320×200 기준, 각 프레임은 캔버스)
// ---------------------------------------------------------------------------
// 원근: 화면 아래(가까운 쪽)는 넓고, 위(먼 쪽)는 좁게
function tube(g, nx, ny, nw, fx, fy, fw, col, ring) {
  const gr = g.createLinearGradient(nx - nw / 2, 0, nx + nw / 2, 0);
  gr.addColorStop(0, shade(col, 0.35)); gr.addColorStop(0.28, shade(col, 1.55)); gr.addColorStop(0.42, shade(col, 1.1)); gr.addColorStop(0.8, shade(col, 0.6)); gr.addColorStop(1, shade(col, 0.3));
  g.fillStyle = gr; g.beginPath(); g.moveTo(nx - nw / 2, ny); g.lineTo(fx - fw / 2, fy); g.lineTo(fx + fw / 2, fy); g.lineTo(nx + nw / 2, ny); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.6; g.stroke();
  if (ring !== false) {
    g.fillStyle = shade(col, 0.8); g.beginPath(); g.ellipse(fx, fy, fw / 2, fw / 5, 0, 0, TAU); g.fill();
    g.fillStyle = '#050505'; g.beginPath(); g.ellipse(fx, fy, fw / 2 * 0.62, fw / 5 * 0.62, 0, 0, TAU); g.fill();
  }
}
// 위에서 본 상자: 윗면(사다리꼴) + 뒷면(가까운 면)
function boxP(g, x, ny, nw, fy, fw, h, col, fx) {
  fx = fx === undefined ? x : fx;
  const gr = g.createLinearGradient(x - nw / 2, 0, x + nw / 2, 0);
  gr.addColorStop(0, shade(col, 0.6)); gr.addColorStop(0.35, shade(col, 1.35)); gr.addColorStop(1, shade(col, 0.55));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - nw / 2, ny); g.lineTo(fx - fw / 2, fy); g.lineTo(fx + fw / 2, fy); g.lineTo(x + nw / 2, ny); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 0.6; g.stroke();
  if (h > 0) {
    const g2 = g.createLinearGradient(0, ny, 0, ny + h); g2.addColorStop(0, shade(col, 0.85)); g2.addColorStop(1, shade(col, 0.4));
    g.fillStyle = g2; g.fillRect(x - nw / 2, ny, nw, h); g.strokeRect(x - nw / 2, ny, nw, h);
    g.fillStyle = shade(col, 1.6); g.fillRect(x - nw / 2, ny, nw, 0.8);
  }
}
const SLEEVE = '#d9b21c', GLOVE = '#26282a';
// 방호복 소매: 화면 가장자리(ex,ey)에서 손목(hx,hy)까지
function sleeve(g, ex, ey, hx, hy, w) {
  const a = Math.atan2(hy - ey, hx - ex), nx = -Math.sin(a), ny = Math.cos(a), w2 = w * 0.62;
  const gr = g.createLinearGradient(ex + nx * w / 2, ey + ny * w / 2, ex - nx * w / 2, ey - ny * w / 2);
  gr.addColorStop(0, shade(SLEEVE, 0.45)); gr.addColorStop(0.35, shade(SLEEVE, 1.15)); gr.addColorStop(0.65, SLEEVE); gr.addColorStop(1, shade(SLEEVE, 0.5));
  g.fillStyle = gr; g.beginPath();
  g.moveTo(ex + nx * w / 2, ey + ny * w / 2); g.lineTo(hx + nx * w2 / 2, hy + ny * w2 / 2); g.lineTo(hx - nx * w2 / 2, hy - ny * w2 / 2); g.lineTo(ex - nx * w / 2, ey - ny * w / 2); g.closePath(); g.fill();
  // 주름
  g.strokeStyle = 'rgba(80,50,0,0.45)'; g.lineWidth = 0.9;
  for (let k = 1; k < 4; k++) { const t = k / 4, cx = ex + (hx - ex) * t, cy = ey + (hy - ey) * t, ww = (w + (w2 - w) * t) / 2; g.beginPath(); g.moveTo(cx + nx * ww * 0.8, cy + ny * ww * 0.8); g.quadraticCurveTo(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, cx - nx * ww * 0.5, cy - ny * ww * 0.5); g.stroke(); }
  // 소맷부리
  g.fillStyle = '#1a1a1a'; g.beginPath();
  const cx = hx - Math.cos(a) * 4, cy = hy - Math.sin(a) * 4;
  g.moveTo(cx + nx * w2 / 2, cy + ny * w2 / 2); g.lineTo(hx + nx * w2 / 2, hy + ny * w2 / 2); g.lineTo(hx - nx * w2 / 2, hy - ny * w2 / 2); g.lineTo(cx - nx * w2 / 2, cy - ny * w2 / 2); g.fill();
}
// 장갑 낀 주먹 (손등이 보임). rot: 손가락 방향
function fist(g, x, y, w, rot, side) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); if (side < 0) g.scale(-1, 1);
  const gr = g.createRadialGradient(-w * 0.15, -w * 0.25, 1, 0, 0, w * 0.8); gr.addColorStop(0, '#5a5e62'); gr.addColorStop(0.5, GLOVE); gr.addColorStop(1, '#0c0c0c');
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, w * 0.55, w * 0.42, 0, 0, TAU); g.fill();
  // 손가락 마디
  for (let k = 0; k < 4; k++) { const fx = -w * 0.38 + k * w * 0.25; g.fillStyle = '#1a1c1e'; g.beginPath(); g.ellipse(fx, -w * 0.32, w * 0.13, w * 0.16, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,170,180,0.35)'; g.beginPath(); g.ellipse(fx - 1, -w * 0.38, w * 0.06, w * 0.05, 0, 0, TAU); g.fill(); }
  // 엄지
  g.fillStyle = '#202224'; g.beginPath(); g.ellipse(-w * 0.5, w * 0.05, w * 0.15, w * 0.26, -0.5, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(-w * 0.3, -w * 0.1, w * 0.5, 1);
  g.restore();
}
function flash(g, x, y, r, col) {
  glowDot(g, x, y, r * 0.42, col || '#ffb040');
  g.fillStyle = 'rgba(255,240,190,0.95)';
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.36 + Math.sin(k * 7.1) * 0.1, rr = r * (0.7 + 0.3 * Math.abs(Math.sin(k * 3.3))); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - 0.09) * rr * 0.35, y + Math.sin(a - 0.09) * rr * 0.35); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); g.lineTo(x + Math.cos(a + 0.09) * rr * 0.35, y + Math.sin(a + 0.09) * rr * 0.35); g.fill(); }
  glowDot(g, x, y, r * 0.3, '#fffbe8');
}
function bands(g, nx, ny, nw, fx, fy, fw, ts, col) { // 원통 둘레 띠
  for (const t of ts) { const x = nx + (fx - nx) * t, y = ny + (fy - ny) * t, w = nw + (fw - nw) * t; g.strokeStyle = col; g.lineWidth = Math.max(1, w * 0.07); g.beginPath(); g.ellipse(x, y, w / 2, w / 6, 0, 0, Math.PI); g.stroke(); }
}
const WEAPON_FRAMES = {
  baton: 4, pistol: 3, shotgun: 5, sshotgun: 6, chaingun: 4, launcher: 3, plasma: 3, sterilizer: 4
};
function drawWeapon(g, w, f) {
  // 원점: 화면 아래 가운데 (160, 200), 가상 해상도 320×200
  g.save(); g.translate(160, 200); g.scale(0.74, 0.74);
  switch (w) {
    case 'baton': {
      const P = [[0, 0, 0], [-0.55, -30, -18], [-1.05, -80, -4], [-0.3, -30, 10]][f];
      g.save(); g.translate(78 + P[1], -18 + P[2]); g.rotate(-0.28 + P[0]);
      sleeve(g, 50, 60, 6, 4, 44);
      tube(g, 0, -8, 11, 0, -128, 7, '#2a2e33', false);
      for (let k = 0; k < 5; k++) { g.fillStyle = '#111'; g.fillRect(-5.5 + k * 0.1, -30 - k * 6, 11 - k * 0.3, 2); }
      g.fillStyle = '#e8b020'; g.fillRect(-4.6, -96, 9.2, 3);
      boxP(g, 0, -126, 10, -136, 8, 0, '#6a7078');
      g.strokeStyle = '#c8d0d8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3, -136); g.lineTo(-3, -142); g.moveTo(3, -136); g.lineTo(3, -142); g.stroke();
      const hot = f === 1 || f === 2;
      glowDot(g, 0, -142, hot ? 14 : 5, '#7ad8ff');
      if (hot) for (let k = 0; k < 7; k++) { g.strokeStyle = k % 2 ? '#e8f8ff' : '#7ad8ff'; g.lineWidth = 1.1; g.beginPath(); let px = 0, py = -142; g.moveTo(px, py); for (let s = 0; s < 4; s++) { px += Math.sin(k * 4.1 + s * 2.3) * 7; py -= 4 + s * 1.5; g.lineTo(px, py); } g.stroke(); }
      fist(g, 2, -2, 26, -0.1, 1);
      g.restore();
      break;
    }
    case 'pistol': {
      const up = [0, 9, 3][f], slide = f === 1 ? 5 : 0;
      g.translate(8, -up);
      sleeve(g, 118, 40, 22, -34, 58);
      sleeve(g, -118, 52, -22, -30, 56);
      // 손잡이
      boxP(g, 4, -50, 20, -56, 18, 26, '#24272a');
      // 슬라이드
      boxP(g, 3, -66 + slide, 26, -122 + slide * 0.5, 12, 14, '#3a3e44');
      g.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 0; k < 5; k++) g.fillRect(-7 + k * 0.6, -62 + slide - k * 1.6, 20 - k * 1.2, 0.7);
      g.fillStyle = '#050505'; g.beginPath(); g.ellipse(3, -122 + slide * 0.5, 3.2, 1.6, 0, 0, TAU); g.fill();
      g.fillStyle = '#ff3a2a'; g.fillRect(1.6, -121, 2.8, 2); // 가늠쇠
      g.fillStyle = '#18191b'; g.fillRect(-7, -67 + slide, 5, 4); g.fillRect(10, -67 + slide, 5, 4); // 가늠자
      fist(g, 14, -40, 30, -0.25, 1);
      fist(g, -8, -36, 28, 0.35, -1);
      if (f === 1) flash(g, 3, -128, 30);
      break;
    }
    case 'shotgun': {
      const up = [0, 9, 4, 0, 0][f], pump = [0, 0, 0, 20, 10][f];
      g.translate(4, -up);
      sleeve(g, 128, 50, 34, -14, 62);
      sleeve(g, -110, 40, -22, -60 + pump * 0.6, 50);
      tube(g, 6, -40, 13, 1, -134, 6, '#2a2d31'); // 탄창관
      tube(g, -4, -40, 15, -2, -136, 7, '#31353a'); // 총열
      boxP(g, 0, -64 + pump, 34, -90 + pump * 0.8, 22, 10, '#6a4424'); // 펌프
      for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-12 + k, -70 + pump - k * 4.5, 24 - k * 2, 0.9); }
      boxP(g, 0, -34, 46, -48, 30, 34, '#3a3d42'); // 기관부
      g.fillStyle = '#121212'; g.fillRect(-4, -46, 8, 2.2);
      fist(g, 24, -14, 34, -0.35, 1);
      fist(g, -14, -62 + pump * 0.9, 30, 0.25, -1);
      if (f === 1) flash(g, -2, -142, 46);
      if (f === 3) { g.fillStyle = '#c42020'; g.save(); g.translate(30, -54); g.rotate(0.8); g.fillRect(-3, -6, 6, 12); g.fillStyle = '#d8b040'; g.fillRect(-3, 4, 6, 3); g.restore(); }
      break;
    }
    case 'sshotgun': {
      const up = [0, 16, 6, 0, 0, 0][f], open = [0, 0, 0, 1, 1, 0.45][f];
      g.translate(0, -up + open * 34); g.rotate(open * 0.32);
      sleeve(g, 130, 60, 32, -10, 64);
      sleeve(g, -126, 52, -30, -40, 58);
      tube(g, -11, -36, 22, -4.5, -130, 10, '#23262a');
      tube(g, 11, -36, 22, 4.5, -130, 10, '#2b2f33');
      g.fillStyle = '#4a2a14'; g.beginPath(); g.moveTo(-24, -40); g.lineTo(-10, -96); g.lineTo(10, -96); g.lineTo(24, -40); g.fill(); // 앞손잡이(나무)
      g.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 5; k++) g.fillRect(-20 + k * 2.2, -46 - k * 10, 40 - k * 4.4, 1);
      boxP(g, 0, -30, 54, -42, 44, 30, '#5a3a1a');
      fist(g, 24, -14, 36, -0.3, 1);
      fist(g, -16, -54, 34, 0.35, -1);
      if (f === 1) { flash(g, -5, -136, 52); flash(g, 5, -136, 52); }
      if (f === 3 || f === 4) { // 약실이 열림 · 탄피
        g.fillStyle = '#050505'; g.beginPath(); g.ellipse(-11, -36, 8, 3.5, 0, 0, TAU); g.ellipse(11, -36, 8, 3.5, 0, 0, TAU); g.fill();
        if (f === 4) { g.fillStyle = '#c42020'; g.fillRect(-46, -66, 8, 18); g.fillRect(-36, -72, 8, 18); g.fillStyle = '#d8b040'; g.fillRect(-46, -50, 8, 4); g.fillRect(-36, -56, 8, 4); fist(g, -40, -46, 30, 0.2, -1); }
      }
      break;
    }
    case 'chaingun': {
      const spin = f % 2, kick = f === 1 || f === 3 ? 3 : 0;
      g.translate(kick * (f === 1 ? 1 : -1), -kick);
      sleeve(g, 130, 40, 36, -26, 62);
      sleeve(g, -130, 40, -36, -26, 62);
      tube(g, 0, -40, 50, 0, -132, 26, '#3a3e43', false);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + spin * 0.52; const bx = Math.cos(a), by = Math.sin(a); if (by < -0.2) continue; tube(g, bx * 15, -60 + by * 4, 9, bx * 8, -138 + by * 2.5, 5, '#2a2d31', false); }
      g.fillStyle = '#1a1c1f'; g.beginPath(); g.ellipse(0, -136, 14, 5, 0, 0, TAU); g.fill();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + spin * 0.52; g.fillStyle = '#000'; g.beginPath(); g.arc(Math.cos(a) * 8.5, -136 + Math.sin(a) * 3, 2.2, 0, TAU); g.fill(); }
      bands(g, 0, -40, 50, 0, -132, 26, [0.2, 0.55, 0.85], '#1a1c1f');
      boxP(g, 0, -30, 60, -46, 50, 30, '#2e3135');
      g.fillStyle = '#c8a030'; g.fillRect(28, -40, 12, 26); g.fillStyle = '#8a6a18'; for (let k = 0; k < 5; k++) g.fillRect(29, -38 + k * 5, 10, 1.5); // 탄띠
      fist(g, -32, -20, 34, 0.25, -1); fist(g, 32, -20, 34, -0.25, 1);
      if (f === 1 || f === 3) flash(g, 0, -142, 40);
      break;
    }
    case 'launcher': {
      const up = [0, 15, 5][f];
      g.translate(6, -up);
      sleeve(g, 132, 50, 40, -14, 64);
      sleeve(g, -130, 50, -40, -24, 62);
      tube(g, 0, -24, 76, 0, -138, 40, '#4f5e3c');
      bands(g, 0, -24, 76, 0, -138, 40, [0.12, 0.5], '#e0b020');
      bands(g, 0, -24, 76, 0, -138, 40, [0.3, 0.72], '#2a3220');
      boxP(g, 30, -84, 14, -108, 10, 10, '#24272a', 22); // 조준경
      glowDot(g, 22, -108, 2.5, '#ff4030');
      fist(g, 34, -12, 34, -0.35, 1); fist(g, -36, -22, 34, 0.3, -1);
      if (f === 1) { flash(g, 0, -146, 56, '#ff9a30'); g.fillStyle = 'rgba(170,170,170,0.55)'; g.beginPath(); g.arc(-34, -150, 16, 0, TAU); g.arc(36, -152, 14, 0, TAU); g.arc(0, -160, 12, 0, TAU); g.fill(); }
      break;
    }
    case 'plasma': {
      const up = [0, 6, 2][f], hot = f === 1;
      g.translate(4, -up);
      sleeve(g, 132, 46, 38, -16, 62);
      sleeve(g, -130, 46, -38, -20, 62);
      boxP(g, 0, -36, 68, -128, 30, 30, '#2a3550');
      g.fillStyle = '#0a1420'; g.beginPath(); g.moveTo(-14, -60); g.lineTo(-8, -122); g.lineTo(8, -122); g.lineTo(14, -60); g.fill();
      for (let k = 0; k < 5; k++) { const y = -66 - k * 12, w = 26 - k * 3.4; g.fillStyle = hot ? '#d8fcff' : '#4ae8ff'; g.fillRect(-w / 2, y, w, 3); glowDot(g, 0, y + 1.5, hot ? 9 : 5, '#5af0ff'); }
      boxP(g, 0, -126, 30, -134, 22, 0, '#4a5a7a');
      glowDot(g, 0, -134, hot ? 20 : 8, '#5af0ff');
      fist(g, 34, -18, 34, -0.3, 1); fist(g, -34, -20, 34, 0.3, -1);
      break;
    }
    case 'sterilizer': {
      const ch = [0, 0.5, 1, 0.2][f];
      g.translate(Math.sin(f * 7) * ch * 2, -ch * 6);
      sleeve(g, 136, 50, 42, -20, 64);
      sleeve(g, -136, 50, -42, -20, 64);
      boxP(g, 0, -34, 100, -126, 46, 34, '#3a2a4a');
      g.fillStyle = '#120a1a'; g.beginPath(); g.moveTo(-26, -56); g.lineTo(-14, -112); g.lineTo(14, -112); g.lineTo(26, -56); g.fill();
      const cg = g.createLinearGradient(0, -112, 0, -56); cg.addColorStop(0, `rgba(230,170,255,${0.3 + ch * 0.7})`); cg.addColorStop(1, `rgba(120,40,200,${0.2 + ch * 0.5})`);
      g.fillStyle = cg; g.beginPath(); g.moveTo(-20, -60); g.lineTo(-11, -108); g.lineTo(11, -108); g.lineTo(20, -60); g.fill();
      for (let k = 0; k < 3; k++) { g.fillStyle = ch > k / 3 ? '#f0c8ff' : '#4a2a5a'; g.fillRect(-36 + k * 26, -30, 20, 6); }
      g.fillStyle = '#0a0612'; g.beginPath(); g.ellipse(0, -128, 22, 8, 0, 0, TAU); g.fill();
      glowDot(g, 0, -128, 8 + ch * 26, '#c070ff');
      fist(g, 40, -16, 36, -0.3, 1); fist(g, -40, -16, 36, 0.3, -1);
      break;
    }
  }
  g.restore();
}
function buildWeapons() {
  const out = {};
  for (const w in WEAPON_FRAMES) {
    out[w] = [];
    for (let f = 0; f < WEAPON_FRAMES[w]; f++) out[w].push(mk((g) => { g.imageSmoothingEnabled = true; g.scale(3, 3); drawWeapon(g, w, f); }, 960, 600));
  }
  return out;
}

function drawFace(g, hurt, look, mood) {
  // hurt 0..4, look -1/0/1, mood: 'n','ouch','grin','angry','dead','god'
  const s = 48, c = 24;
  g.fillStyle = '#d8c020'; g.beginPath(); g.ellipse(c, c + 2, 23, 24, 0, 0, TAU); g.fill();
  g.fillStyle = '#8a7a10'; g.beginPath(); g.ellipse(c, c + 2, 23, 24, 0, 0.2, Math.PI - 0.2); g.fill();
  // 바이저
  g.fillStyle = '#0c1418'; g.beginPath(); g.ellipse(c, c, 17, 16, 0, 0, TAU); g.fill();
  const skin = mood === 'dead' ? '#7a8a80' : ['#e8c4a8', '#e0b494', '#d6a080', '#c88a6a', '#b87458'][hurt];
  g.fillStyle = skin; g.beginPath(); g.ellipse(c, c + 1, 13, 14, 0, 0, TAU); g.fill();
  g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(c, c - 11, 13, 5, 0, Math.PI, TAU); g.fill();
  const ex = look * 2;
  if (mood === 'dead') { g.strokeStyle = '#300'; g.lineWidth = 1.5; for (const x of [c - 5, c + 5]) { g.beginPath(); g.moveTo(x - 2, c - 3); g.lineTo(x + 2, c + 1); g.moveTo(x + 2, c - 3); g.lineTo(x - 2, c + 1); g.stroke(); } }
  else {
    const eh = mood === 'ouch' ? 3 : 2;
    for (const x of [c - 5, c + 5]) { g.fillStyle = '#fff'; g.fillRect(x - 2, c - 2, 4, eh); g.fillStyle = mood === 'god' ? '#ffd21a' : '#1a2a3a'; g.fillRect(x - 1 + ex * 0.5, c - 2, 2, eh); }
    g.strokeStyle = '#3a2010'; g.lineWidth = 1.2;
    const by = mood === 'angry' ? 1 : mood === 'ouch' ? -2 : 0;
    g.beginPath(); g.moveTo(c - 8, c - 5 - (mood === 'angry' ? -1 : 0)); g.lineTo(c - 2, c - 4 + by); g.moveTo(c + 8, c - 5 - (mood === 'angry' ? -1 : 0)); g.lineTo(c + 2, c - 4 + by); g.stroke();
  }
  g.fillStyle = '#5a2a1a';
  if (mood === 'grin') { g.fillStyle = '#fff'; g.fillRect(c - 5, c + 6, 10, 3); g.strokeStyle = '#5a2a1a'; g.strokeRect(c - 5, c + 6, 10, 3); }
  else if (mood === 'ouch' || mood === 'dead') { g.beginPath(); g.ellipse(c, c + 8, 3, 3.5, 0, 0, TAU); g.fill(); }
  else if (mood === 'angry') { g.fillRect(c - 5, c + 7, 10, 2); }
  else g.fillRect(c - 4, c + 7, 8, 1.5);
  // 상처·피
  const r = rng(hurt * 11 + 3);
  for (let k = 0; k < hurt * 3; k++) { g.fillStyle = `rgba(${150 + r() * 60},10,10,0.85)`; g.beginPath(); g.arc(c - 10 + r() * 20, c - 8 + r() * 20, 1 + r() * 1.8, 0, TAU); g.fill(); }
  if (hurt >= 2) { g.fillStyle = 'rgba(160,10,10,0.8)'; g.fillRect(c + 6, c - 6, 2, 10); }
  // 바이저 금 + 반사
  g.strokeStyle = 'rgba(220,240,255,0.7)'; g.lineWidth = 1;
  for (let k = 0; k < hurt; k++) { g.beginPath(); let x = c - 12 + r() * 24, y = c - 12 + r() * 10; g.moveTo(x, y); for (let q = 0; q < 3; q++) { x += (r() - 0.5) * 12; y += r() * 8; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(c - 7, c - 8, 6, 3, -0.5, 0, TAU); g.fill();
  if (mood === 'god') { g.strokeStyle = '#ffd21a'; g.lineWidth = 2; g.beginPath(); g.ellipse(c, c, 18, 17, 0, 0, TAU); g.stroke(); }
}
function buildFaces() {
  const out = {};
  for (let h = 0; h < 5; h++) for (const look of [-1, 0, 1]) out[`${h}_${look}_n`] = mk((g) => drawFace(g, h, look, 'n'), 48, 48);
  for (let h = 0; h < 5; h++) for (const m of ['ouch', 'grin', 'angry']) out[`${h}_0_${m}`] = mk((g) => drawFace(g, h, 0, m), 48, 48);
  out.dead = mk((g) => drawFace(g, 4, 0, 'dead'), 48, 48);
  out.god = mk((g) => drawFace(g, 0, 0, 'god'), 48, 48);
  return out;
}

window.MF_SPR = { buildMob, buildItems, buildFx, buildWeapons, buildFaces, WEAPON_FRAMES, ITEM_INFO, HUMAN, CUSTOM, IMAGE };
})();
