/* 바이오 오디세이 — 그림 (모두 코드로 그리는 현미경 만화풍) */
window.BOArt = (() => {
  const TAU = Math.PI * 2;
  const W = 960, H = 540, TS = 60, OX = 90, OY = 60, COLS = 13, ROWS = 7;

  function shade(hex, k) { // k>0 밝게, k<0 어둡게
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); }
  function blob(c, x, y, r, t, amp = .08, n = 7, seed = 0) {
    c.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = i / 28 * TAU;
      const rr = r * (1 + amp * Math.sin(a * n + t + seed) + amp * .6 * Math.sin(a * 3 - t * 1.3 + seed));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  }
  function body(c, fill, line = 'rgba(0,0,0,.55)', lw = 2.5) {
    c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = line; c.stroke();
  }
  function shine(c, x, y, r) {
    c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, x - r * .35, y - r * .4, r * .32, r * .18, -.5); c.fill();
  }
  // 눈 두 개 (ang: 바라보는 방향, mood: 0 보통 1 화남)
  function eyes(c, x, y, s, ang = 0, mood = 1, gap = .42) {
    const lx = Math.cos(ang) * s * .18, ly = Math.sin(ang) * s * .18;
    for (const k of [-1, 1]) {
      const ex = x + k * s * gap, ey = y;
      c.fillStyle = '#fff'; ell(c, ex, ey, s * .26, s * .3); c.fill();
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke();
      c.fillStyle = '#1a0f22'; circ(c, ex + lx, ey + ly, s * .14); c.fill();
      if (mood) {
        c.strokeStyle = '#1a0f22'; c.lineWidth = Math.max(1.5, s * .09); c.beginPath();
        c.moveTo(ex - k * s * .3, ey - s * .42); c.lineTo(ex + k * s * .18, ey - s * .26); c.stroke();
      }
    }
  }

  // ───────── 아이템 아이콘 ─────────
  function icon(c, s, col, x, y, z = 1, t = 0) {
    c.save(); c.translate(x, y); c.scale(z, z);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const dk = shade(col, -.45), lt = shade(col, .45), L = 'rgba(0,0,0,.6)';
    switch (s) {
      case 'mito':
        ell(c, 0, 0, 15, 9, -.4); body(c, col, L);
        c.strokeStyle = dk; c.lineWidth = 2; c.beginPath();
        c.moveTo(-10, 3); for (let i = 0; i < 6; i++) c.lineTo(-8 + i * 3.4, i % 2 ? 5 : -5); c.stroke();
        break;
      case 'ribo':
        ell(c, 0, -5, 11, 7); body(c, col, L); ell(c, 0, 6, 8, 5); body(c, lt, L);
        break;
      case 'flag':
        circ(c, -8, 0, 8); body(c, col, L);
        c.strokeStyle = lt; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0);
        for (let i = 1; i <= 8; i++) c.lineTo(i * 2.4, Math.sin(i * 1.2 + t * 6) * 5); c.stroke();
        break;
      case 'cilia':
        ell(c, 0, 0, 12, 8); body(c, col, L);
        c.strokeStyle = lt; c.lineWidth = 1.6;
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 8); c.lineTo(Math.cos(a + .2 + Math.sin(t * 8 + i) * .2) * 18, Math.sin(a + .2) * 13); c.stroke(); }
        break;
      case 'hex':
        c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } c.closePath(); body(c, col, L);
        c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; c.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); } c.closePath(); c.strokeStyle = dk; c.lineWidth = 2; c.stroke();
        break;
      case 'chloro':
        ell(c, 0, 0, 15, 9); body(c, col, L);
        c.fillStyle = dk; for (let i = -2; i <= 2; i++) { c.fillRect(i * 5 - 2, -4, 4, 8); }
        break;
      case 'scissor':
        c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(-12, -10); c.lineTo(10, 8); c.moveTo(-12, 10); c.lineTo(10, -8); c.stroke();
        circ(c, -13, -11, 5); body(c, lt, L); circ(c, -13, 11, 5); body(c, lt, L);
        break;
      case 'yshape':
        c.strokeStyle = L; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 0); c.lineTo(-11, -12); c.moveTo(0, 0); c.lineTo(11, -12); c.stroke();
        c.strokeStyle = col; c.lineWidth = 5; c.stroke();
        break;
      case 'split':
        circ(c, -7, 0, 9); body(c, col, L); circ(c, 7, 0, 9); body(c, col, L);
        circ(c, -7, 0, 3); c.fillStyle = dk; c.fill(); circ(c, 7, 0, 3); c.fill();
        break;
      case 'split4':
        for (const [a, b] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) { circ(c, a, b, 7); body(c, col, L); }
        break;
      case 'drop':
        c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(13, 4, 0, 13); c.quadraticCurveTo(-13, 4, 0, -15); body(c, col, L);
        break;
      case 'spore':
        circ(c, 0, 0, 9); body(c, col, L);
        c.fillStyle = lt; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; circ(c, Math.cos(a) * 14, Math.sin(a) * 14, 3); c.fill(); }
        break;
      case 'bubble':
        circ(c, 0, 0, 13); body(c, col, L); c.fillStyle = dk; circ(c, -4, 3, 4); c.fill(); circ(c, 5, -2, 3); c.fill();
        break;
      case 'centro':
        c.save(); c.rotate(.3); c.fillStyle = col; c.strokeStyle = L; c.lineWidth = 2;
        c.fillRect(-14, -4, 18, 8); c.strokeRect(-14, -4, 18, 8); c.fillRect(2, -14, 8, 18); c.strokeRect(2, -14, 8, 18); c.restore();
        break;
      case 'phage':
        c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(Math.cos(a) * 8, -8 + Math.sin(a) * 8); } c.closePath(); body(c, col, L);
        c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke();
        c.lineWidth = 2; c.beginPath(); for (const k of [-1, 1]) { c.moveTo(0, 9); c.lineTo(k * 9, 15); c.moveTo(0, 9); c.lineTo(k * 5, 16); } c.stroke();
        break;
      case 'telo':
        c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(-8, -13); c.lineTo(8, 13); c.moveTo(8, -13); c.lineTo(-8, 13); c.stroke();
        c.fillStyle = lt; for (const [a, b] of [[-8, -13], [8, 13], [8, -13], [-8, 13]]) { circ(c, a, b, 3.5); c.fill(); }
        break;
      case 'golgi':
        c.strokeStyle = col; c.lineWidth = 4;
        for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 18, 12 + i * 5, -Math.PI * .8, -Math.PI * .2); c.stroke(); }
        break;
      case 'er':
        c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -8);
        c.bezierCurveTo(-4, -16, 4, 0, 14, -8); c.moveTo(-14, 2); c.bezierCurveTo(-4, -6, 4, 10, 14, 2); c.moveTo(-14, 12); c.bezierCurveTo(-4, 4, 4, 20, 14, 12); c.stroke();
        c.fillStyle = dk; for (let i = -2; i <= 2; i++) { circ(c, i * 6, -8 + (i % 2) * 3, 1.8); c.fill(); }
        break;
      case 'ring2':
        circ(c, 0, 0, 14); c.strokeStyle = L; c.lineWidth = 7; c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
        circ(c, 0, 0, 6); body(c, lt, L);
        break;
      case 'cyto':
        c.strokeStyle = col; c.lineWidth = 2.5;
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); c.lineTo(-Math.cos(a) * 15, -Math.sin(a) * 15); c.stroke(); }
        circ(c, 0, 0, 4); body(c, lt, L);
        break;
      case 'rotor':
        c.save(); c.rotate(t * 3); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); ell(c, 9, 0, 6, 3.5); body(c, col, L, 1.5); } c.restore();
        circ(c, 0, 0, 5); body(c, lt, L);
        break;
      case 'syringe':
        c.save(); c.rotate(-.7); c.fillStyle = lt; c.strokeStyle = L; c.lineWidth = 2;
        c.fillRect(-12, -5, 20, 10); c.strokeRect(-12, -5, 20, 10); c.fillStyle = col; c.fillRect(-10, -3, 12, 6);
        c.beginPath(); c.moveTo(8, 0); c.lineTo(17, 0); c.stroke(); c.fillRect(-16, -7, 4, 14); c.restore();
        break;
      case 'bolt':
        c.beginPath(); c.moveTo(4, -16); c.lineTo(-9, 2); c.lineTo(-1, 2); c.lineTo(-5, 16); c.lineTo(9, -3); c.lineTo(1, -3); c.closePath(); body(c, col, L);
        break;
      case 'disc':
        ell(c, 0, 0, 15, 11); body(c, col, L); ell(c, 0, 0, 7, 4.5); c.fillStyle = dk; c.fill();
        break;
      case 'dna':
        for (let i = 0; i <= 10; i++) {
          const yy = -14 + i * 2.8, a = Math.sin(i * .7 + t * 3) * 9;
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-a, yy); c.lineTo(a, yy); c.stroke();
          c.fillStyle = col; circ(c, a, yy, 2.4); c.fill(); c.fillStyle = lt; circ(c, -a, yy, 2.4); c.fill();
        }
        break;
      case 'ring':
        circ(c, 0, 0, 12); c.strokeStyle = L; c.lineWidth = 6; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.5; c.stroke();
        c.fillStyle = lt; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + t; circ(c, Math.cos(a) * 12, Math.sin(a) * 12, 2.5); c.fill(); }
        break;
      case 'glow': {
        const g = c.createRadialGradient(0, 0, 2, 0, 0, 17); g.addColorStop(0, '#fff'); g.addColorStop(.4, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; circ(c, 0, 0, 17); c.fill(); break;
      }
      case 'shield':
        c.beginPath(); c.moveTo(0, -15); c.lineTo(13, -9); c.lineTo(11, 5); c.lineTo(0, 15); c.lineTo(-11, 5); c.lineTo(-13, -9); c.closePath(); body(c, col, L);
        c.strokeStyle = lt; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(0, 9); c.moveTo(-7, -2); c.lineTo(7, -2); c.stroke();
        break;
      case 'coccus':
        for (const [a, b] of [[-6, -4], [6, -4], [0, 7]]) { circ(c, a, b, 7.5); body(c, col, L); }
        break;
      case 'star':
        c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? 7 : 16; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); body(c, col, L);
        break;
      case 'stem':
        circ(c, 0, 0, 13); body(c, '#f4f0ff', L);
        c.fillStyle = '#ff9ad0'; circ(c, -4, -3, 4); c.fill(); c.fillStyle = '#9ad0ff'; circ(c, 5, -1, 3.5); c.fill(); c.fillStyle = '#a0f090'; circ(c, 0, 6, 3.5); c.fill();
        break;
      case 'eye':
        ell(c, 0, 0, 15, 9); body(c, '#fff', L); circ(c, 0, 0, 6); c.fillStyle = col; c.fill(); circ(c, 0, 0, 2.6); c.fillStyle = '#111'; c.fill();
        break;
      case 'channel':
        c.fillStyle = '#f0d0a0'; c.fillRect(-16, -12, 32, 6); c.fillRect(-16, 6, 32, 6);
        c.fillStyle = col; c.strokeStyle = L; c.lineWidth = 2; c.fillRect(-5, -15, 10, 30); c.strokeRect(-5, -15, 10, 30);
        c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { circ(c, 0, -10 + ((t * 20 + i * 8) % 20), 2); c.fill(); }
        break;
      case 'grid':
        c.fillStyle = col; c.strokeStyle = L; c.lineWidth = 2; c.fillRect(-14, -14, 28, 28); c.strokeRect(-14, -14, 28, 28);
        c.strokeStyle = dk; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-14 + i * 7, -14); c.lineTo(-14 + i * 7, 14); c.moveTo(-14, -14 + i * 7); c.lineTo(14, -14 + i * 7); c.stroke(); }
        break;
      default:
        circ(c, 0, 0, 12); body(c, col, L);
    }
    c.restore();
  }

  // ───────── 플레이어 ─────────
  function player(c, id, x, y, face, t, moving, z = 1) {
    c.save(); c.translate(x, y); c.scale(z, z);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const L = 'rgba(10,20,40,.7)';
    const fx = Math.cos(face), fy = Math.sin(face);
    if (id === 'para') {
      c.save(); c.rotate(face);
      c.strokeStyle = 'rgba(200,240,255,.8)'; c.lineWidth = 1.3;
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * TAU, w = Math.sin(t * (moving ? 18 : 8) + i * .9) * .25;
        const bx = Math.cos(a) * 19, by = Math.sin(a) * 12;
        c.beginPath(); c.moveTo(bx, by); c.lineTo(Math.cos(a + w) * 24, Math.sin(a + w) * 16); c.stroke();
      }
      c.beginPath(); c.moveTo(19, 0); c.bezierCurveTo(19, -14, -16, -15, -19, -3); c.bezierCurveTo(-21, 9, 2, 14, 12, 9); c.quadraticCurveTo(15, 5, 19, 0);
      body(c, '#9fd8ff', L);
      c.fillStyle = 'rgba(40,90,140,.35)'; ell(c, 2, 5, 7, 3, .3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; circ(c, -9, 2, 3); c.fill(); circ(c, 10, -3, 2.2); c.fill();
      c.restore();
    } else if (id === 'eugl') {
      c.save(); c.rotate(face);
      c.strokeStyle = '#c8ff8a'; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 0);
      for (let i = 1; i <= 10; i++) c.lineTo(16 + i * 2.6, Math.sin(i * .9 - t * (moving ? 20 : 9)) * 4 * i / 10); c.stroke();
      c.beginPath(); c.moveTo(18, 0); c.bezierCurveTo(10, -13, -12, -11, -20, 0); c.bezierCurveTo(-12, 11, 10, 13, 18, 0);
      body(c, '#7be07a', L);
      c.fillStyle = '#3fa548'; for (const [a, b] of [[-8, -4], [-2, 5], [4, -5], [-12, 3]]) { ell(c, a, b, 3.5, 2, .5); c.fill(); }
      c.fillStyle = '#ff3a2a'; circ(c, 12, -3, 2.4); c.fill();
      c.restore();
    } else if (id === 'amoe') {
      const px = fx * (moving ? 6 : 2), py = fy * (moving ? 6 : 2);
      blob(c, px * .4, py * .4, 19, t * 3, .11, 5, 1); body(c, '#e9a8ff', L);
      ell(c, px * 1.4, py * 1.4, 9, 7, face); c.fillStyle = 'rgba(233,168,255,.9)'; c.fill();
      c.fillStyle = 'rgba(150,80,190,.35)'; circ(c, -5, 4, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; circ(c, 6, 7, 2.5); c.fill(); circ(c, -9, -6, 2); c.fill();
    } else { // tard
      const step = moving ? Math.sin(t * 14) : 0;
      c.fillStyle = '#e0a868'; c.strokeStyle = L; c.lineWidth = 2;
      for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
        const lx = -12 + i * 8, ly = k * 13 + (i % 2 ? step : -step) * 2 * k;
        ell(c, lx, ly, 3.4, 4.4); c.fill(); c.stroke();
        c.strokeStyle = '#5a3010'; c.beginPath(); c.moveTo(lx - 2, ly + k * 4); c.lineTo(lx + 2, ly + k * 5); c.stroke(); c.strokeStyle = L;
      }
      ell(c, 0, 0, 19, 13); body(c, '#ffc98a', L);
      c.strokeStyle = 'rgba(120,70,30,.4)'; c.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 7, -12); c.quadraticCurveTo(i * 7 + 2, 0, i * 7, 12); c.stroke(); }
    }
    // 눈 (모두 귀엽게)
    const ex = fx * 7, ey = fy * 5 - 2;
    c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.2;
    for (const k of [-1, 1]) {
      const qx = ex - fy * 5 * k, qy = ey + fx * 4 * k;
      ell(c, qx, qy, 3.6, 4.2); c.fill(); c.stroke();
      c.fillStyle = '#1a1030'; circ(c, qx + fx * 1.3, qy + fy * 1.3, 2); c.fill(); c.fillStyle = '#fff';
    }
    c.restore();
  }

  // ───────── 적 ─────────
  function foe(c, f, t, flash) {
    const d = f.def, r = f.r, col = flash ? '#ffffff' : d.col, L = 'rgba(20,10,20,.7)';
    const ang = f.face || 0;
    c.save(); c.translate(f.x, f.y - (f.z || 0));
    c.lineJoin = 'round'; c.lineCap = 'round';
    switch (d.shape) {
      case 'rod': case 'flagrod': {
        c.save(); c.rotate(ang);
        if (d.shape === 'flagrod') { c.strokeStyle = shade(d.col, -.3); c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-r, (i - 1.5) * 4); for (let k = 1; k < 7; k++) c.lineTo(-r - k * 3, (i - 1.5) * 4 + Math.sin(k + t * 14 + i) * 3); c.stroke(); } }
        else { c.strokeStyle = shade(d.col, -.3); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r, 0); for (let k = 1; k < 7; k++) c.lineTo(-r - k * 3, Math.sin(k + t * 12) * 3); c.stroke(); }
        c.beginPath(); c.roundRect(-r, -r * .62, r * 2, r * 1.24, r * .62); body(c, col, L); c.restore();
        eyes(c, Math.cos(ang) * r * .3, Math.sin(ang) * r * .3 - 1, r * .8, ang);
        break;
      }
      case 'vibrio': {
        c.save(); c.rotate(ang);
        c.strokeStyle = shade(d.col, -.3); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r, 2); for (let k = 1; k < 8; k++) c.lineTo(-r - k * 3, 2 + Math.sin(k + t * 16) * 3); c.stroke();
        c.beginPath(); c.arc(0, r * 1.2, r * 1.6, -Math.PI * .72, -Math.PI * .28); c.arc(0, r * 1.2, r * .8, -Math.PI * .28, -Math.PI * .72, true); c.closePath(); body(c, col, L); c.restore();
        eyes(c, 0, -2, r * .7, ang);
        break;
      }
      case 'coccus': circ(c, 0, 0, r); body(c, col, L); shine(c, 0, 0, r); eyes(c, 0, 0, r * .9, ang); break;
      case 'blob': blob(c, 0, 0, r, t * 2, .09, 6); body(c, col, L);
        c.fillStyle = shade(d.col, -.15); for (let i = 0; i < 5; i++) { const a = i * 1.3; circ(c, Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .18); c.fill(); }
        eyes(c, 0, -2, r * .8, ang); break;
      case 'pill': {
        c.save(); c.rotate(t * 2); c.beginPath(); c.roundRect(-r, -r * .55, r * 2, r * 1.1, r * .55); body(c, col, L);
        c.fillStyle = flash ? '#fff' : '#fff6f0'; c.beginPath(); c.roundRect(0, -r * .55, r, r * 1.1, [0, r * .55, r * .55, 0]); c.fill(); c.stroke(); c.restore();
        eyes(c, 0, 0, r * .75, ang); break;
      }
      case 'mound': ell(c, 0, 4, r, r * .8); body(c, col, L); ell(c, 0, -2, r * .55, r * .4); c.fillStyle = shade(d.col, -.3); c.fill();
        circ(c, 0, -2, r * .22); c.fillStyle = '#2a1500'; c.fill(); eyes(c, 0, 8, r * .6, ang, 1, .5); break;
      case 'daphnia': {
        c.strokeStyle = shade(d.col, -.35); c.lineWidth = 2.5;
        const fl = Math.sin(t * 10) * .4;
        for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 4, -r * .6); c.quadraticCurveTo(k * r * 1.3, -r * (1.3 + fl), k * r * 1.6, -r * (.2 - fl)); c.stroke(); }
        ell(c, 0, 2, r * .8, r); body(c, flash ? '#fff' : 'rgba(255,220,140,.85)', L);
        c.fillStyle = '#ff5050'; circ(c, 0, 4, r * .2 + Math.sin(t * 12) * 1.2); c.fill();
        eyes(c, 0, -r * .35, r * .6, ang); break;
      }
      case 'rotifer': {
        ell(c, 0, 3, r * .8, r); body(c, col, L);
        c.strokeStyle = '#e8fff8'; c.lineWidth = 1.4;
        for (const k of [-1, 1]) { const cx = k * r * .45, cy = -r * .8; circ(c, cx, cy, r * .38); c.fillStyle = shade(d.col, .2); c.fill(); c.stroke();
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 10 * k; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .38, cy + Math.sin(a) * r * .38); c.lineTo(cx + Math.cos(a) * r * .6, cy + Math.sin(a) * r * .6); c.stroke(); } }
        eyes(c, 0, 2, r * .65, ang); break;
      }
      case 'chain': for (let i = -1; i <= 1; i++) { circ(c, i * r * .7, Math.sin(t * 3 + i) * 3, r * .5); body(c, col, L, 2); } eyes(c, 0, 0, r * .7, ang); break;
      case 'larva': {
        c.save(); c.rotate(Math.sin(t * 5) * .3);
        for (let i = 3; i >= 0; i--) { ell(c, 0, i * 6, r * (.7 - i * .1), r * .4); body(c, col, L, 2); }
        c.restore(); circ(c, 0, -4, r * .75); body(c, shade(d.col, -.15), L); eyes(c, 0, -5, r * .6, ang); break;
      }
      case 'worm': circ(c, 0, 0, r); body(c, col, L); c.fillStyle = '#5a2020'; circ(c, Math.cos(ang) * r * .7, Math.sin(ang) * r * .7, r * .25); c.fill(); eyes(c, Math.cos(ang) * r * .1, Math.sin(ang) * r * .1 - 3, r * .8, ang); break;
      case 'sporang': {
        c.strokeStyle = shade(d.col, -.3); c.lineWidth = 4; c.beginPath(); c.moveTo(0, r); c.lineTo(0, r * .3); c.stroke();
        const p = 1 + Math.sin(t * 4) * .06; circ(c, 0, -2, r * p); body(c, col, L);
        c.fillStyle = shade(d.col, .35); for (let i = 0; i < 9; i++) { const a = i * 2.4; circ(c, Math.cos(a) * r * .6, -2 + Math.sin(a) * r * .6, 2.6); c.fill(); }
        eyes(c, 0, -2, r * .6, ang); break;
      }
      case 'mite': {
        c.strokeStyle = shade(d.col, -.4); c.lineWidth = 2.5;
        for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const a = -1 + i * .6 + Math.sin(t * 16 + i) * .15; c.beginPath(); c.moveTo(0, 0); c.lineTo(k * Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.2); c.stroke(); }
        ell(c, 0, 0, r, r * .85); body(c, col, L); shine(c, 0, 0, r); eyes(c, 0, -3, r * .7, ang); break;
      }
      case 'spring': {
        c.save(); c.rotate(ang + Math.PI / 2);
        c.strokeStyle = shade(d.col, -.4); c.lineWidth = 2; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 3, -r); c.lineTo(k * 8, -r * 1.6); c.stroke(); }
        ell(c, 0, 0, r * .6, r * 1.1); body(c, col, L); c.restore(); eyes(c, Math.cos(ang) * 5, Math.sin(ang) * 5, r * .6, ang); break;
      }
      case 'aphid': ell(c, 0, 0, r, r * .85); body(c, col, L); c.strokeStyle = shade(d.col, -.4); c.lineWidth = 1.5;
        for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 4, -r * .7); c.lineTo(k * 9, -r * 1.4); c.stroke(); }
        eyes(c, 0, -1, r * .7, ang); break;
      case 'rodvir': {
        c.save(); c.rotate(t * 2.5); c.fillStyle = col; c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.roundRect(-r * 1.2, -r * .45, r * 2.4, r * .9, 4); c.fill(); c.stroke();
        c.strokeStyle = shade(d.col, -.35); c.lineWidth = 1.5; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * r * .25, -r * .45); c.lineTo(i * r * .25, r * .45); c.stroke(); }
        c.restore(); eyes(c, 0, 0, r * .55, ang); break;
      }
      case 'stoma': {
        const o = .4 + (Math.sin(t * 2) + 1) * .25;
        for (const k of [-1, 1]) { ell(c, k * r * .5, 0, r * .55, r); body(c, col, L); }
        ell(c, 0, 0, r * .18 * o * 2, r * .7 * o); c.fillStyle = '#103010'; c.fill();
        eyes(c, 0, -r * 1.05, r * .55, ang, 1, .9); break;
      }
      case 'thrips': {
        c.save(); c.rotate(ang);
        c.strokeStyle = 'rgba(230,230,200,.6)'; c.lineWidth = 1;
        for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-2, k * 3); c.lineTo(-r * 1.2 + i * 1.5, k * (r * .9 + i)); c.stroke(); }
        ell(c, 0, 0, r * 1.2, r * .45); body(c, flash ? '#fff' : '#4a3c28', L); c.restore();
        eyes(c, Math.cos(ang) * r * .7, Math.sin(ang) * r * .7, r * .55, ang); break;
      }
      case 'drop': c.beginPath(); c.moveTo(0, -r * 1.2); c.quadraticCurveTo(r * 1.1, r * .3, 0, r); c.quadraticCurveTo(-r * 1.1, r * .3, 0, -r * 1.2); body(c, col, L);
        shine(c, 0, 2, r); eyes(c, 0, 2, r * .7, ang); break;
      case 'neutro': {
        blob(c, 0, 0, r, t * 2.5, .1, 5); body(c, col, L);
        c.fillStyle = flash ? '#fff' : '#9a70d0'; for (const [a, b] of [[-6, -3], [0, 4], [6, -2]]) { circ(c, a, b, r * .28); c.fill(); }
        eyes(c, 0, -6, r * .65, ang); break;
      }
      case 'antibody': {
        c.save(); c.rotate(Math.sin(t * 3) * .3);
        c.strokeStyle = L; c.lineWidth = 9; c.beginPath(); c.moveTo(0, r); c.lineTo(0, 0); c.lineTo(-r * .9, -r); c.moveTo(0, 0); c.lineTo(r * .9, -r); c.stroke();
        c.strokeStyle = col; c.lineWidth = 6; c.stroke(); c.restore(); eyes(c, 0, 2, r * .55, ang); break;
      }
      case 'platelet': c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = r * (i % 2 ? .8 : 1.05); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * .75); } c.closePath(); body(c, col, L); eyes(c, 0, 0, r * .65, ang); break;
      case 'nk': circ(c, 0, 0, r); body(c, col, L); c.fillStyle = flash ? '#fff' : '#ffe060'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t; circ(c, Math.cos(a) * r * .6, Math.sin(a) * r * .6, 2.5); c.fill(); }
        eyes(c, 0, -1, r * .7, ang); break;
      default: circ(c, 0, 0, r); body(c, col, L); eyes(c, 0, 0, r * .8, ang);
    }
    c.restore();
  }

  // ───────── 보스 ─────────
  function boss(c, b, t, flash) {
    const d = b.def, r = b.r, ph2 = b.phase === 2;
    const col = flash ? '#ffffff' : (ph2 ? shade(d.col, -.12) : d.col), L = 'rgba(20,10,20,.75)';
    const ang = b.face || 0;
    c.save(); c.translate(b.x, b.y - (b.z || 0)); c.lineJoin = 'round'; c.lineCap = 'round';
    if (b.hidden) c.globalAlpha = .25;
    switch (d.shape) {
      case 'bossColony': {
        blob(c, 0, 0, r, t * 1.5, .07, 8); body(c, col, L, 3.5);
        for (let i = 0; i < 9; i++) { const a = i * 2.1 + t * .3, rr = r * (.35 + (i % 3) * .18); circ(c, Math.cos(a) * rr, Math.sin(a) * rr, r * .14); c.fillStyle = shade(d.col, -.2); c.fill(); }
        shine(c, 0, 0, r); eyes(c, 0, -6, r * .55, ang, 1, .5);
        c.fillStyle = '#3a1a00'; c.beginPath(); c.arc(0, r * .3, r * .25, 0, Math.PI); c.fill();
        break;
      }
      case 'bossHydra': {
        c.strokeStyle = col; c.lineWidth = 7;
        for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .45; c.beginPath(); c.moveTo(Math.cos(a) * r * .5, -r * .5);
          for (let k = 1; k <= 8; k++) { const aa = a + Math.sin(t * 2.5 + k * .6 + i) * .25; c.lineTo(Math.cos(aa) * (r * .5 + k * 9), -r * .5 + Math.sin(aa) * (k * 9)); } c.stroke(); }
        c.strokeStyle = L; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-r * .55, -r * .5); c.quadraticCurveTo(-r * .7, r * .6, -r * .3, r * 1.1); c.lineTo(r * .3, r * 1.1); c.quadraticCurveTo(r * .7, r * .6, r * .55, -r * .5); c.closePath(); body(c, col, L, 3);
        if (b.buds) for (let i = 0; i < b.buds; i++) { ell(c, (i % 2 ? 1 : -1) * r * .6, r * .4 - i * 8, r * .22, r * .3); body(c, shade(d.col, .2), L); }
        eyes(c, 0, -r * .1, r * .5, ang, 1, .5); break;
      }
      case 'bossFungus': {
        c.strokeStyle = shade(d.col, -.35); c.lineWidth = 3;
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.sin(t + i) * .1; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a + .4) * r, Math.sin(a + .4) * r, Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6); c.stroke(); }
        ell(c, 0, r * .35, r * .45, r * .6); body(c, '#efe0c8', L, 3);
        c.beginPath(); c.ellipse(0, -r * .1, r, r * .65, 0, Math.PI, TAU); c.quadraticCurveTo(0, r * .1, -r, -r * .1); body(c, col, L, 3);
        c.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, bb, s] of [[-.5, -.45, .14], [.3, -.55, .1], [.6, -.25, .12], [-.1, -.3, .08]]) { circ(c, a * r, bb * r, s * r); c.fill(); }
        eyes(c, 0, r * .25, r * .42, ang, 1, .5); break;
      }
      case 'bossVirus': {
        c.save(); c.rotate(b.spin || 0);
        c.fillStyle = col; c.strokeStyle = L; c.lineWidth = 3; c.beginPath(); c.roundRect(-r * 1.4, -r * .55, r * 2.8, r * 1.1, 10); c.fill(); c.stroke();
        c.strokeStyle = shade(d.col, -.35); c.lineWidth = 2; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * r * .2, -r * .55); c.lineTo(i * r * .2 + 4, r * .55); c.stroke(); }
        c.strokeStyle = ph2 ? '#ff4060' : '#ff90c0'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 24; i++) { const x = -r * 1.3 + i * r * 2.6 / 24; c.lineTo(x, Math.sin(i * .8 + t * 5) * r * .25); } c.stroke();
        c.restore(); eyes(c, 0, 0, r * .55, ang, 1, .55); break;
      }
      case 'bossWorm': {
        circ(c, 0, 0, r); body(c, col, L, 3);
        c.strokeStyle = '#7a4020'; c.lineWidth = 3;
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * .75, Math.sin(a) * r * .75); c.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); c.stroke(); }
        for (const k of [-1, 1]) { circ(c, Math.cos(ang + k * .9) * r * .55, Math.sin(ang + k * .9) * r * .55, r * .2); c.fillStyle = shade(d.col, -.25); c.fill(); }
        eyes(c, Math.cos(ang) * r * .15, Math.sin(ang) * r * .15, r * .6, ang, 1, .45); break;
      }
      case 'bossMacro': {
        blob(c, 0, 0, r, t * 1.8, ph2 ? .13 : .08, 6); body(c, col, L, 3.5);
        if (b.pull) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { circ(c, 0, 0, r + 10 + ((t * 60 + i * 25) % 70) * -1 + 70); c.stroke(); } }
        c.fillStyle = flash ? '#fff' : (ph2 ? '#b04060' : '#a080d0'); blob(c, -r * .15, r * .1, r * .32, t, .1, 4); c.fill();
        c.fillStyle = 'rgba(120,200,120,.6)'; for (let i = 0; i < 5; i++) { const a = i * 1.7 + t * .5; circ(c, Math.cos(a) * r * .6, Math.sin(a) * r * .6, r * .09); c.fill(); }
        eyes(c, 0, -r * .3, r * .5, ang, 1, .5);
        c.fillStyle = '#300818'; c.beginPath(); c.ellipse(0, r * .25, r * .3, r * (b.pull ? .22 : .1), 0, 0, TAU); c.fill(); break;
      }
    }
    c.restore();
  }
  function wormSeg(c, x, y, r, col, flash, i) {
    circ(c, x, y, r); body(c, flash ? '#fff' : (i % 2 ? col : shade(col, -.1)), 'rgba(20,10,20,.7)', 2.5);
    c.strokeStyle = 'rgba(120,60,30,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.stroke();
  }

  // ───────── 방 바탕 (층마다 한 번 그림) ─────────
  function roomBG(fl, idx, seed) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    let s = seed || 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = fl.wall; c.fillRect(0, 0, W, H);
    // 벽의 유기체 질감
    for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(0,0,0,${.05 + R() * .12})`; circ(c, R() * W, R() * H, 8 + R() * 30); c.fill(); }
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.02 + R() * .05})`; circ(c, R() * W, R() * H, 4 + R() * 18); c.fill(); }
    // 바닥
    c.save(); c.beginPath(); c.roundRect(OX - 6, OY - 6, COLS * TS + 12, ROWS * TS + 12, 28); c.clip();
    c.fillStyle = fl.floor; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(480, 270, 60, 480, 270, 480); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { c.fillStyle = fl.floor2; c.globalAlpha = .5; circ(c, OX + R() * 780, OY + R() * 420, 10 + R() * 40); c.fill(); }
    c.globalAlpha = 1;
    if (idx === 0) { // 한천: 점무늬, 군체 자국
      for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(255,240,190,${R() * .25})`; circ(c, OX + R() * 780, OY + R() * 420, 1 + R() * 2); c.fill(); }
      for (let i = 0; i < 10; i++) { c.strokeStyle = 'rgba(120,90,30,.25)'; c.lineWidth = 2; circ(c, OX + R() * 780, OY + R() * 420, 8 + R() * 16); c.stroke(); }
    } else if (idx === 1) { // 연못: 빛 무늬
      c.strokeStyle = 'rgba(200,255,255,.10)'; c.lineWidth = 3;
      for (let i = 0; i < 40; i++) { const x = OX + R() * 780, y = OY + R() * 420; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 30, y - 20, x + 50, y + 20, x + 80, y); c.stroke(); }
      for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(120,220,160,.18)'; ell(c, OX + R() * 780, OY + R() * 420, 3, 9, R() * 3); c.fill(); }
    } else if (idx === 2) { // 흙: 알갱이
      for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(${R() < .5 ? '30,15,5' : '200,160,110'},${.15 + R() * .2})`; ell(c, OX + R() * 780, OY + R() * 420, 2 + R() * 6, 2 + R() * 4, R() * 3); c.fill(); }
      c.strokeStyle = 'rgba(240,230,210,.15)'; c.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) { let x = OX + R() * 780, y = OY + R() * 420; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 60; y += (R() - .5) * 60; c.lineTo(x, y); } c.stroke(); }
    } else if (idx === 3) { // 잎: 세포 격자
      c.strokeStyle = 'rgba(20,60,10,.35)'; c.lineWidth = 3;
      for (let y = OY - 30; y < OY + 450; y += 46) for (let x = OX - 30 + ((y / 46) % 2) * 26; x < OX + 810; x += 52) { c.beginPath(); c.roundRect(x + R() * 4, y + R() * 4, 46, 40, 14); c.stroke(); c.fillStyle = 'rgba(40,140,40,.35)'; for (let k = 0; k < 3; k++) { ell(c, x + 10 + R() * 26, y + 10 + R() * 20, 4, 2.5, R() * 3); c.fill(); } }
    } else if (idx === 4) { // 장: 융털
      for (let i = 0; i < 70; i++) { const x = OX + R() * 780, y = OY + R() * 420; c.fillStyle = 'rgba(255,190,200,.16)'; c.beginPath(); c.roundRect(x - 6, y - 16, 12, 32, 6); c.fill(); }
    } else { // 혈관: 적혈구 흔적
      for (let i = 0; i < 26; i++) { const x = OX + R() * 780, y = OY + R() * 420; c.fillStyle = 'rgba(255,120,120,.12)'; ell(c, x, y, 20, 14, R() * 3); c.fill(); c.fillStyle = 'rgba(80,0,0,.12)'; ell(c, x, y, 9, 6, R() * 3); c.fill(); }
    }
    c.restore();
    // 안쪽 그림자 테두리
    c.save(); c.beginPath(); c.roundRect(OX - 6, OY - 6, COLS * TS + 12, ROWS * TS + 12, 28); c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
    c.lineWidth = 3; c.strokeStyle = shade(fl.wall, .25); c.stroke(); c.restore();
    return cv;
  }

  // ───────── 바닥 칸 (바위·벽·웅덩이) ─────────
  function tile(c, ch, x, y, fl, t, k) {
    const cx = x + TS / 2, cy = y + TS / 2;
    if (ch === 'R') {
      c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, cx + 3, cy + 10, 24, 12); c.fill();
      blob(c, cx, cy, 24, k, .1, 5, k); body(c, fl.rock, 'rgba(0,0,0,.5)', 2.5);
      c.fillStyle = 'rgba(255,255,255,.3)'; ell(c, cx - 8, cy - 9, 8, 5, -.4); c.fill();
      c.fillStyle = 'rgba(0,0,0,.15)'; circ(c, cx + 7, cy + 5, 5); c.fill();
    } else if (ch === 'M') {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.roundRect(x + 4, y + 8, TS - 6, TS - 6, 10); c.fill();
      c.beginPath(); c.roundRect(x + 3, y + 3, TS - 6, TS - 8, 10); body(c, shade(fl.wall, -.25), 'rgba(0,0,0,.6)', 2.5);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.roundRect(x + 8, y + 7, TS - 16, 10, 5); c.fill();
    } else if (ch === 'S') {
      blob(c, cx, cy, 25, k * 1.7, .12, 4, k);
      c.fillStyle = 'rgba(170,235,40,.42)'; c.fill();
      c.lineWidth = 3; c.strokeStyle = 'rgba(210,255,90,.75)'; c.setLineDash([6, 5]); c.lineDashOffset = -t * 12; c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(230,255,170,.35)'; c.lineWidth = 1.5; circ(c, cx, cy, 8 + ((t * 14 + k * 5) % 14)); c.stroke();
      c.fillStyle = 'rgba(240,255,190,.85)';
      for (let i = 0; i < 3; i++) { const ph = (t * .8 + i * .33 + k * .17) % 1; circ(c, cx - 12 + ((i * 13 + k * 7) % 24), cy + 12 - ph * 24, 1.5 + ph * 3); c.fill(); }
    }
  }

  // 미생물 떠다니는 장식 (시작 화면)
  function microbe(c, kind, x, y, s, t, col) {
    c.save(); c.translate(x, y); c.rotate(t * .2 + kind);
    c.globalAlpha = .55;
    if (kind % 3 === 0) { ell(c, 0, 0, 22 * s, 12 * s); body(c, col, 'rgba(0,0,0,.4)', 2); }
    else if (kind % 3 === 1) { blob(c, 0, 0, 18 * s, t, .12, 5, kind); body(c, col, 'rgba(0,0,0,.4)', 2); }
    else { c.beginPath(); c.roundRect(-20 * s, -7 * s, 40 * s, 14 * s, 7 * s); body(c, col, 'rgba(0,0,0,.4)', 2); }
    c.globalAlpha = 1; c.restore();
  }

  return {icon, player, foe, boss, wormSeg, roomBG, tile, microbe, shade, circ, ell, blob, body, eyes};
})();
