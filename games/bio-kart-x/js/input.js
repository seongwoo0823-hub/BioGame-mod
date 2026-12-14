// 조작: 키보드 · 터치 버튼 · 게임패드 → 하나의 입력 상태
export const input = {
  k: {}, t: {}, pad: {},
  autoAccel: true,              // 터치 자동 가속
  touchUsed: false,
  press: [],                    // 한 번 누름 이벤트: 'item','item2','pause','rescue','exceed'
  init(tcRoot) {
    const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'accel', KeyW: 'accel', ArrowDown: 'brake', KeyS: 'brake',
      ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift', ControlLeft: 'item', ControlRight: 'item', KeyZ: 'item', KeyX: 'item2', KeyR: 'rescue', KeyE: 'exceed', KeyC: 'exceed', Escape: 'pause', KeyP: 'pause' };
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const a = map[e.code]; if (!a) return;
      if (['item', 'item2', 'rescue', 'pause', 'exceed'].includes(a)) { if (!e.repeat) this.press.push(a); }
      else this.k[a] = true;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', e => { const a = map[e.code]; if (a) this.k[a] = false; });
    addEventListener('blur', () => { this.k = {}; this.t = {}; });
    // 터치 버튼 (여러 손가락 동시에)
    const btns = [...tcRoot.querySelectorAll('[data-k]')];
    const owner = new Map();       // pointerId → button
    const set = (b, on) => {
      const a = b.dataset.k; b.classList.toggle('on', on);
      if (a === 'item' || a === 'exceed') { if (on) this.press.push(a); return; }
      this.t[a] = on;
    };
    const hit = (x, y) => { for (const b of btns) { if (b.dataset.k === 'exceed' && !tcRoot.classList.contains('exrdy')) continue; const r = b.getBoundingClientRect(); const pad = 8; if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return b; } return null; };
    const down = e => { this.touchUsed = true; const b = hit(e.clientX, e.clientY); if (!b) return; e.preventDefault(); owner.set(e.pointerId, b); set(b, true); };
    const move = e => {
      if (!owner.has(e.pointerId)) return;
      const cur = owner.get(e.pointerId), b = hit(e.clientX, e.clientY);
      // 왼쪽/오른쪽 버튼 사이를 손가락으로 미끄러지면 바뀜
      if (b && b !== cur && /left|right/.test(b.dataset.k) && /left|right/.test(cur.dataset.k)) { set(cur, false); set(b, true); owner.set(e.pointerId, b); }
    };
    const up = e => { const b = owner.get(e.pointerId); if (b) { set(b, false); owner.delete(e.pointerId); } };
    tcRoot.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    tcRoot.addEventListener('contextmenu', e => e.preventDefault());
  },
  // 게임패드
  pollPad() {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
    if (!gp) { this.pad = {}; return; }
    const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes[0] || 0;
    const prev = this.pad;
    const now = { left: ax < -0.3 || b(14), right: ax > 0.3 || b(15), accel: b(0) || b(7), brake: b(1) || b(6), drift: b(5) || b(2), item: b(3) || b(4), start: b(9), rescue: b(8), exceed: b(10) || b(11) };
    if (now.item && !prev.item) this.press.push('item');
    if (now.start && !prev.start) this.press.push('pause');
    if (now.rescue && !prev.rescue) this.press.push('rescue');
    if (now.exceed && !prev.exceed) this.press.push('exceed');
    this.pad = now;
  },
  state() {
    this.pollPad();
    const k = this.k, t = this.t, p = this.pad;
    const accelTouch = this.touchUsed && this.autoAccel && !t.brake;
    return {
      left: !!(k.left || t.left || p.left), right: !!(k.right || t.right || p.right),
      throttle: !!(k.accel || t.accel || p.accel || accelTouch), brake: !!(k.brake || t.brake || p.brake),
      drift: !!(k.drift || t.drift || p.drift),
    };
  },
  take() { const a = this.press; this.press = []; return a; },
  clear() { this.k = {}; this.t = {}; this.press = []; },
};
