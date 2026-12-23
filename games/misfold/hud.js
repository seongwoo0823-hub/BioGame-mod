/* MISFOLD : RESISTANCE — 화면 표시(HUD)
   1인칭 무기 · 하단 상태바(탄약·체력·무기·얼굴·방어구·카드·탄약표) · 자동지도 · 화면 색 · 메시지 · 보스 체력 */
(function () {
'use strict';
const KEYCOL = { B: '#3a7cff', Y: '#ffd21a', R: '#ff3030' };
const AMMO_NAME = { bullets: '탄환', shells: '산탄', rockets: '로켓', cells: '셀' };

function digits(g, txt, x, y, size, col, align) {
  g.save();
  g.font = `900 ${size}px "Arial Black", Impact, "Malgun Gothic", sans-serif`;
  g.textAlign = align || 'center'; g.textBaseline = 'alphabetic';
  g.lineWidth = Math.max(2, size * 0.12); g.strokeStyle = '#120404'; g.strokeText(txt, x, y);
  const gr = g.createLinearGradient(0, y - size, 0, y);
  gr.addColorStop(0, col === 'red' ? '#ff6a4a' : col); gr.addColorStop(1, col === 'red' ? '#a80e0e' : col);
  g.fillStyle = gr; g.fillText(txt, x, y);
  g.restore();
}
function label(g, txt, x, y, size, col) {
  g.save(); g.font = `700 ${size}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`; g.textAlign = 'center'; g.fillStyle = col || '#c8c0b0'; g.fillText(txt, x, y); g.restore();
}
function panel(g, x, y, w, h) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3a3c3e'); gr.addColorStop(1, '#202224');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, w, 2);
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h);
  // 리벳
  g.fillStyle = '#6a6c6e'; for (const [rx, ry] of [[4, 4], [w - 6, 4], [4, h - 6], [w - 6, h - 6]]) { g.beginPath(); g.arc(x + rx + 1, y + ry + 1, 1.6, 0, 7); g.fill(); }
}

class HUD {
  constructor(canvas, spr) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.spr = spr;
    this.msgs = []; this.faceT = 0; this.faceLook = 0; this.faceMood = 'n'; this.faceMoodT = 0;
    this.big = null; this.bigT = 0;
  }
  resize(w, h, dpr) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.W = this.cv.width; this.H = this.cv.height; this.dpr = dpr; }
  msg(t, col) { this.msgs.unshift({ t, col: col || '#ffd8a0', life: 3.6 }); if (this.msgs.length > 4) this.msgs.length = 4; }
  bigMsg(t, sub, dur) { this.big = { t, sub }; this.bigT = dur || 3; }
  mood(m, dur) { this.faceMood = m; this.faceMoodT = dur || 1; }
  barH() { return Math.round(Math.max(54 * this.dpr, Math.min(this.H * 0.13, 104 * this.dpr))); }

  draw(G, dt) {
    const g = this.g, W = this.W, H = this.H, P = G.player;
    g.clearRect(0, 0, W, H);
    const bh = G.opt.bar ? this.barH() : 0;
    const vh = H - bh;
    // --- 무기 ---
    if (P && !P.dead && G.state === 'play') this.drawWeapon(G, vh);
    // --- 화면 색 ---
    if (P) {
      let tint = null;
      if (P.dmgFlash > 0) tint = `rgba(200,0,0,${Math.min(0.55, P.dmgFlash * 0.6)})`;
      if (tint) { g.fillStyle = tint; g.fillRect(0, 0, W, vh); }
      if (P.bonusFlash > 0) { g.fillStyle = `rgba(255,220,90,${P.bonusFlash * 0.35})`; g.fillRect(0, 0, W, vh); }
      if (P.pw.berserk > 0 && P.weapon === 'baton') { g.fillStyle = 'rgba(160,0,0,0.12)'; g.fillRect(0, 0, W, vh); }
      if (P.pw.suit > 0 && (P.pw.suit > 4 || (P.pw.suit * 4 | 0) % 2)) { g.fillStyle = 'rgba(40,200,60,0.13)'; g.fillRect(0, 0, W, vh); }
      if (P.pw.invis > 0) { g.fillStyle = 'rgba(120,120,200,0.08)'; g.fillRect(0, 0, W, vh); }
      if (P.acidFlash > 0) { g.fillStyle = `rgba(90,255,40,${P.acidFlash * 0.25})`; g.fillRect(0, 0, W, vh); }
      // 피격 방향 표시
      if (P.hurtDir && P.hurtDirT > 0) {
        const a = P.hurtDir, cx = W / 2, cy = vh / 2, r = Math.min(W, vh) * 0.32;
        g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = `rgba(255,40,30,${Math.min(0.8, P.hurtDirT)})`;
        g.beginPath(); g.moveTo(0, -r - 22 * this.dpr); g.lineTo(-18 * this.dpr, -r); g.lineTo(18 * this.dpr, -r); g.fill(); g.restore();
      }
      // 낮은 체력 비네트
      if (P.hp < 30 && !P.dead) { const k = (30 - P.hp) / 30 * (0.6 + 0.4 * Math.sin(G.time * 5)); const gr = g.createRadialGradient(W / 2, vh / 2, vh * 0.3, W / 2, vh / 2, vh * 0.85); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(120,0,0,${0.55 * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, vh); }
    }
    // --- 조준점 ---
    if (G.state === 'play' && P && !P.dead && G.opt.cross) {
      // 화면 크기에 맞춘 크기, 검은 테두리 + 밝은 선 + 가운데 점 → 어떤 배경·총 그림 위에서도 보임
      const cx = Math.round(W / 2), cy = Math.round(vh / 2), u = Math.max(this.dpr, Math.min(W, vh) / 360);
      const s = 7 * u, gap = 4 * u + (P.spreadKick || 0) * 40 * u, lw = Math.max(1.5, 1.6 * u);
      const col = G.aimMob ? '#ff4030' : '#d8ffd0';
      const arms = () => { g.beginPath(); g.moveTo(cx - gap - s, cy); g.lineTo(cx - gap, cy); g.moveTo(cx + gap, cy); g.lineTo(cx + gap + s, cy); g.moveTo(cx, cy - gap - s); g.lineTo(cx, cy - gap); g.moveTo(cx, cy + gap); g.lineTo(cx, cy + gap + s); g.stroke(); };
      g.save(); g.lineCap = 'square';
      g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = lw + 2 * u; arms();
      g.strokeStyle = col; g.lineWidth = lw; arms();
      const d = Math.max(1.5, 1.4 * u);
      g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(cx - d - u, cy - d - u, (d + u) * 2, (d + u) * 2);
      g.fillStyle = col; g.fillRect(cx - d, cy - d, d * 2, d * 2);
      if (G.hitMarkT > 0) { g.strokeStyle = `rgba(255,255,255,${Math.min(1, G.hitMarkT * 6)})`; g.lineWidth = lw; const k = 13 * u, k2 = 7 * u; g.beginPath(); g.moveTo(cx - k, cy - k); g.lineTo(cx - k2, cy - k2); g.moveTo(cx + k, cy - k); g.lineTo(cx + k2, cy - k2); g.moveTo(cx - k, cy + k); g.lineTo(cx - k2, cy + k2); g.moveTo(cx + k, cy + k); g.lineTo(cx + k2, cy + k2); g.stroke(); }
      g.restore();
    }
    // --- 보스 체력 ---
    if (G.bossBar && G.bossBar.hp > 0) {
      const b = G.bossBar, w = Math.min(W * 0.6, 640 * this.dpr), x = (W - w) / 2, y = 14 * this.dpr, h = 12 * this.dpr;
      g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      g.fillStyle = '#3a0808'; g.fillRect(x, y, w, h);
      const f = Math.max(0, b.hp / b.max);
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ff5a3a'); gr.addColorStop(1, '#8a0a0a'); g.fillStyle = gr; g.fillRect(x, y, w * f, h);
      if (b.ghost > f) { g.fillStyle = 'rgba(255,230,180,0.6)'; g.fillRect(x + w * f, y, w * (b.ghost - f), h); }
      b.ghost = Math.max(f, (b.ghost || f) - dt * 0.25);
      label(g, b.name, W / 2, y + h + 15 * this.dpr, 13 * this.dpr, '#ffd8c0');
    }
    // --- 메시지 ---
    let my = (G.bossBar && G.bossBar.hp > 0 ? 52 : 12) * this.dpr;
    g.textAlign = 'left'; g.font = `700 ${Math.round(15 * this.dpr)}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
    for (const m of this.msgs) {
      m.life -= dt; if (m.life <= 0) continue;
      g.globalAlpha = Math.min(1, m.life * 1.5);
      g.lineWidth = 3 * this.dpr; g.strokeStyle = '#000'; g.strokeText(m.t, 14 * this.dpr, my + 15 * this.dpr);
      g.fillStyle = m.col; g.fillText(m.t, 14 * this.dpr, my + 15 * this.dpr);
      my += 20 * this.dpr;
    }
    g.globalAlpha = 1;
    this.msgs = this.msgs.filter((m) => m.life > 0);
    if (this.big && this.bigT > 0) {
      this.bigT -= dt; const a = Math.min(1, this.bigT * 1.5);
      g.globalAlpha = a; g.textAlign = 'center';
      g.font = `900 ${Math.round(Math.min(W * 0.05, 40 * this.dpr))}px "Malgun Gothic", sans-serif`;
      g.lineWidth = 5 * this.dpr; g.strokeStyle = '#000'; g.strokeText(this.big.t, W / 2, vh * 0.3); g.fillStyle = '#ff5a3a'; g.fillText(this.big.t, W / 2, vh * 0.3);
      if (this.big.sub) { g.font = `700 ${Math.round(16 * this.dpr)}px "Malgun Gothic", sans-serif`; g.lineWidth = 3 * this.dpr; g.strokeText(this.big.sub, W / 2, vh * 0.3 + 30 * this.dpr); g.fillStyle = '#ffe0c0'; g.fillText(this.big.sub, W / 2, vh * 0.3 + 30 * this.dpr); }
      g.globalAlpha = 1;
    }
    // --- 자동지도 ---
    if (G.mapOpen) this.drawMap(G, vh);
    // --- 상태바 ---
    if (bh && P) this.drawBar(G, vh, bh, dt);
    else if (P && !bh) this.drawMini(G, vh);
  }

  drawWeapon(G, vh) {
    const g = this.g, W = this.W, P = G.player, wp = G.weapons[P.weapon];
    const frames = this.spr.weapons[P.weapon]; if (!frames) return;
    const f = frames[Math.min(frames.length - 1, P.wFrame | 0)];
    const sc = Math.min(vh / 200, W / 320) * (G.touch ? 1.05 : 1.15);
    const bob = P.bob || 0;
    const bx = Math.cos(bob) * 10 * P.bobAmt * sc, by = Math.abs(Math.sin(bob)) * 9 * P.bobAmt * sc;
    const swap = P.wSwap || 0;
    const x = W / 2 - 160 * sc + bx, y = vh - 200 * sc + by + swap * 140 * sc + 6 * sc;
    g.save();
    g.imageSmoothingEnabled = false;
    // 무기 밝기: 지금 칸 밝기
    const lv = Math.min(1, (G.playerLight || 0.6) + (P.flashT > 0 ? 0.6 : 0));
    g.filter = `brightness(${(0.45 + lv * 0.75).toFixed(2)})`;
    g.drawImage(f, x, y, 320 * sc, 200 * sc);
    g.filter = 'none';
    g.restore();
    void wp;
  }

  drawBar(G, y, h, dt) {
    const g = this.g, W = this.W, P = G.player, d = this.dpr;
    // 바탕
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#4a4c4e'); gr.addColorStop(0.08, '#2c2e30'); gr.addColorStop(1, '#141516');
    g.fillStyle = gr; g.fillRect(0, y, W, h);
    g.fillStyle = '#d8a21c'; g.fillRect(0, y, W, 2 * d);
    // 칸 나누기 (비율)
    const cols = [['ammo', 1.25], ['hp', 1.35], ['arms', 1.25], ['face', 0.9], ['armor', 1.35], ['keys', 0.55], ['table', 1.75]];
    const tot = cols.reduce((s, c) => s + c[1], 0);
    const maxW = Math.min(W, h * 12.5);
    let x = (W - maxW) / 2;
    const pad = 4 * d, ih = h - pad * 2;
    const fs = ih * 0.58, ls = Math.max(9 * d, ih * 0.16);
    const wp = G.weapons[P.weapon];
    for (const [k, wr] of cols) {
      const w = maxW * wr / tot;
      const cx = x + w / 2, top = y + pad;
      if (k !== 'face') panel(g, x + 2, top, w - 4, ih);
      if (k === 'ammo') { digits(g, wp.ammo ? String(P.ammo[wp.ammo]) : '—', cx, top + ih * 0.68, fs, 'red'); label(g, wp.ammo ? AMMO_NAME[wp.ammo] : '근접', cx, top + ih - 4 * d, ls); }
      if (k === 'hp') { digits(g, Math.max(0, Math.ceil(P.hp)) + '%', cx, top + ih * 0.68, fs, P.hp > 100 ? '#6ab8ff' : 'red'); label(g, '체력', cx, top + ih - 4 * d, ls); }
      if (k === 'armor') { digits(g, Math.ceil(P.armor) + '%', cx, top + ih * 0.68, fs, P.armorType === 2 ? '#6ab8ff' : P.armor > 0 ? '#7ae05a' : 'red'); label(g, '방어구', cx, top + ih - 4 * d, ls); }
      if (k === 'arms') {
        const gw = (w - 12 * d) / 4, gh = (ih - 18 * d) / 2;
        const slots = [2, 3, 4, 5, 6, 7];
        slots.forEach((s, n) => {
          const has = G.slotOwned(s), cur = G.weapons[P.weapon].slot === s;
          const xx = x + 6 * d + (n % 3) * gw * 1.33, yy = top + 3 * d + Math.floor(n / 3) * gh;
          g.font = `900 ${Math.round(gh * 0.8)}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center';
          g.fillStyle = cur ? '#ffd21a' : has ? '#e8e0c8' : '#4a4a48'; g.fillText(String(s), xx + gw * 0.66, yy + gh * 0.85);
        });
        label(g, '무기', cx, top + ih - 4 * d, ls);
      }
      if (k === 'face') {
        const fsz = Math.min(w - 4 * d, ih);
        const fx = cx - fsz / 2, fy = top + (ih - fsz) / 2;
        g.fillStyle = '#101112'; g.fillRect(fx - 2, fy - 2, fsz + 4, fsz + 4);
        g.imageSmoothingEnabled = false;
        g.drawImage(this.faceImg(G, dt), fx, fy, fsz, fsz);
        g.imageSmoothingEnabled = true;
      }
      if (k === 'keys') {
        const ks = ['B', 'Y', 'R'], kh = (ih - 8 * d) / 3;
        ks.forEach((kk, n) => {
          const yy = top + 4 * d + n * kh, kw = Math.min(w - 14 * d, kh * 1.5);
          if (P.keys[kk]) { g.fillStyle = KEYCOL[kk]; g.fillRect(cx - kw / 2, yy + kh * 0.15, kw, kh * 0.7); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(cx - kw / 2, yy + kh * 0.15, kw, 2); g.fillStyle = '#111'; g.fillRect(cx - kw / 2 + 2, yy + kh * 0.3, kw * 0.3, kh * 0.3); }
          else { g.strokeStyle = 'rgba(255,255,255,0.12)'; g.strokeRect(cx - kw / 2, yy + kh * 0.15, kw, kh * 0.7); }
        });
      }
      if (k === 'table') {
        const rows = ['bullets', 'shells', 'rockets', 'cells'], rh = (ih - 6 * d) / 4;
        g.font = `700 ${Math.round(rh * 0.62)}px "Malgun Gothic", sans-serif`;
        rows.forEach((a, n) => {
          const yy = top + 3 * d + rh * (n + 0.78);
          g.textAlign = 'left'; g.fillStyle = wp.ammo === a ? '#ffd21a' : '#bdb6a6'; g.fillText(AMMO_NAME[a], x + 8 * d, yy);
          g.textAlign = 'right'; g.fillStyle = '#ffd21a'; g.fillText(String(P.ammo[a]), x + w * 0.72, yy);
          g.fillStyle = '#8a8478'; g.fillText('/' + P.maxAmmo[a], x + w - 8 * d, yy);
        });
      }
      x += w;
    }
  }
  // 상태바를 끈 경우: 아래 구석에 작게
  drawMini(G, vh) {
    const g = this.g, P = G.player, d = this.dpr, wp = G.weapons[P.weapon];
    digits(g, Math.max(0, Math.ceil(P.hp)) + '', 70 * d, vh - 18 * d, 38 * d, 'red', 'center');
    label(g, '체력', 70 * d, vh - 58 * d, 11 * d);
    digits(g, Math.ceil(P.armor) + '', 160 * d, vh - 18 * d, 30 * d, P.armor ? '#7ae05a' : '#666', 'center');
    if (wp.ammo) digits(g, String(P.ammo[wp.ammo]), this.W - 80 * d, vh - 18 * d, 38 * d, 'red', 'center');
  }

  faceImg(G, dt) {
    const P = G.player, F = this.spr.faces;
    if (P.dead) return F.dead;
    if (P.pw.invul > 0) return F.god;
    this.faceT -= dt; if (this.faceT <= 0) { this.faceT = 0.7 + Math.random() * 1.3; this.faceLook = [-1, 0, 0, 1][(Math.random() * 4) | 0]; }
    this.faceMoodT -= dt; if (this.faceMoodT <= 0) this.faceMood = 'n';
    const hurt = Math.max(0, Math.min(4, 4 - Math.floor(Math.max(0, P.hp) / 20)));
    if (this.faceMood !== 'n') return F[`${hurt}_0_${this.faceMood}`] || F[`${hurt}_0_n`];
    if (G.firingT > 1.2) return F[`${hurt}_0_angry`];
    return F[`${hurt}_${this.faceLook}_n`];
  }

  drawMap(G, vh) {
    const g = this.g, W = this.W, L = G.L, P = G.player, d = this.dpr, S = L.S;
    g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(0, 0, W, vh);
    const sc = (G.mapZoom || 7) * d;
    const ox = W / 2 - (P.x / S) * sc, oz = vh / 2 - (P.z / S) * sc;
    const seen = G.seen, Wd = L.W;
    g.lineWidth = Math.max(1, d * 1.4);
    const line = (x1, z1, x2, z2, col) => { g.strokeStyle = col; g.beginPath(); g.moveTo(ox + x1 * sc, oz + z1 * sc); g.lineTo(ox + x2 * sc, oz + z2 * sc); g.stroke(); };
    const all = G.pw && G.pw.map;
    for (let z = 1; z < L.H - 1; z++) for (let x = 1; x < Wd - 1; x++) {
      const i = z * Wd + x; if (L.solid[i] === 1) continue;
      if (!seen[i] && !G.fullMap) continue;
      const dim = !seen[i];
      if (L.haz[i] === 1) { g.fillStyle = dim ? 'rgba(60,140,30,0.25)' : 'rgba(80,200,40,0.4)'; g.fillRect(ox + x * sc, oz + z * sc, sc, sc); }
      if (L.exitc[i]) { g.fillStyle = 'rgba(255,60,60,0.5)'; g.fillRect(ox + x * sc, oz + z * sc, sc, sc); }
      if (L.sec[i] >= 0 && L.secrets[L.sec[i]].found) { g.fillStyle = 'rgba(200,80,255,0.3)'; g.fillRect(ox + x * sc, oz + z * sc, sc, sc); }
      const nbs = [[1, 0, x + 1, z, x + 1, z + 1], [-1, 0, x, z, x, z + 1], [0, 1, x, z + 1, x + 1, z + 1], [0, -1, x, z, x + 1, z]];
      for (const [dx, dz, x1, z1, x2, z2] of nbs) {
        const j = i + dx + dz * Wd;
        if (L.solid[j] === 1) { const sd = L.door[i] >= 0 && L.doors[L.door[i]].secret; line(x1, z1, x2, z2, dim ? '#7a2020' : sd ? '#e0303a' : '#ff3a30'); continue; }
        if (dx < 0 || dz < 0) continue;
        if (L.door[j] >= 0 && L.door[i] < 0 || L.door[i] >= 0 && L.door[j] < 0) {
          const D = L.doors[L.door[j] >= 0 ? L.door[j] : L.door[i]];
          if (!D.secret) { line(x1, z1, x2, z2, D.key ? KEYCOL[D.key] : D.boss ? '#c040ff' : '#ffd21a'); continue; }
        }
        const dh = Math.abs(L.fl[i] - L.fl[j]);
        if (dh > 0.3) line(x1, z1, x2, z2, dim ? '#5a4a20' : '#c89a3a');
        else if (Math.abs(L.ce[i] - L.ce[j]) > 0.3) line(x1, z1, x2, z2, dim ? '#333' : '#777');
      }
    }
    // 아이템 (지도 강화 시) / 열쇠
    for (const it of G.items) {
      if (it.gone) continue;
      if (it.kind === 'key' && (seen[G.world.cellOf(it.x, it.z)] || G.fullMap)) { g.fillStyle = KEYCOL[it.key]; g.fillRect(ox + it.x / S * sc - 3 * d, oz + it.z / S * sc - 3 * d, 6 * d, 6 * d); }
    }
    // 플레이어 화살표
    const px = ox + P.x / S * sc, pz = oz + P.z / S * sc;
    g.save(); g.translate(px, pz); g.rotate(-P.yaw + Math.PI);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -9 * d); g.lineTo(6 * d, 7 * d); g.lineTo(0, 3 * d); g.lineTo(-6 * d, 7 * d); g.fill(); g.restore();
    label(g, `${G.chData.short} · 처치 ${G.stats.kills}/${G.stats.killsTotal} · 아이템 ${G.stats.items}/${G.stats.itemsTotal} · 비밀 ${G.stats.secrets}/${G.stats.secretsTotal}`, W / 2, vh - 14 * d, 13 * d, '#ffd8a0');
    void all;
  }
}
window.MF_HUD = HUD;
})();
