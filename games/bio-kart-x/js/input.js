// 조작: 키보드 · 터치 버튼 · 게임패드 → 하나의 입력 상태
// 키 설정: 동작마다 키 2개까지 (설정 창에서 바꿈, localStorage 'bkxKeys'에 저장)
export const ACTIONS = [
  ['accel', '가속'], ['brake', '브레이크 · 후진'], ['left', '왼쪽'], ['right', '오른쪽'], ['drift', '드리프트'],
  ['item', '아이템 · 부스터'], ['item2', '두 번째 아이템'], ['exceed', '익시드'], ['rescue', '복귀'], ['pause', '일시정지'],
];
export const DEFAULT_KEYS = {
  accel: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  drift: ['ShiftLeft', 'Space'], item: ['ControlLeft', 'KeyZ'], item2: ['KeyX', ''], exceed: ['KeyE', 'KeyC'], rescue: ['KeyR', ''], pause: ['Escape', 'KeyP'],
};
const ONCE = ['item', 'item2', 'rescue', 'pause', 'exceed'];
// 오른쪽 Shift·Ctrl·Alt 도 왼쪽과 같은 키로 봄
const normCode = c => /^(Shift|Control|Alt|Meta)Right$/.test(c) ? c.replace('Right', 'Left') : c;
const NAMES = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: '스페이스', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', MetaLeft: 'Win/⌘',
  Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: '⌫', CapsLock: 'Caps', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', NumpadEnter: '숫자 Enter' };
export function keyName(code) {
  if (!code) return '';
  if (NAMES[code]) return NAMES[code];
  let m = /^Key([A-Z])$/.exec(code) || /^Digit(\d)$/.exec(code); if (m) return m[1];
  m = /^Numpad(.+)$/.exec(code); if (m) return '숫자 ' + m[1];
  return code.replace(/Left$|Right$/, '');
}
export const input = {
  k: {}, t: {}, pad: {},
  autoAccel: true,              // 터치 자동 가속
  touchUsed: false,
  press: [],                    // 한 번 누름 이벤트: 'item','item2','pause','rescue','exceed'
  keys: null, map: {},
  capture: null,               // 키 설정 중: 다음에 누른 키를 이 함수로 넘김
  loadKeys() {
    let saved = null; try { saved = JSON.parse(localStorage.getItem('bkxKeys') || 'null'); } catch (e) {}
    const k = {}; for (const [a] of ACTIONS) { const v = saved && Array.isArray(saved[a]) ? saved[a] : DEFAULT_KEYS[a]; k[a] = [v[0] || '', v[1] || '']; }
    this.setKeys(k, false);
  },
  setKeys(k, store = true) {
    this.keys = k; this.map = {};
    for (const [a] of ACTIONS) for (const c of k[a]) if (c && !this.map[c]) this.map[c] = a;
    if (!this.map.Escape) this.map.Escape = 'pause';      // Esc 는 늘 일시정지 (키를 잘못 바꿔도 나갈 수 있게)
    if (store) { try { localStorage.setItem('bkxKeys', JSON.stringify(k)); } catch (e) {} }
    this.k = {};
  },
  // 동작 하나에 키 넣기 (다른 동작에 있던 같은 키는 빼서 겹치지 않게)
  bind(action, slot, code) {
    const k = {}; for (const [a] of ACTIONS) k[a] = [...this.keys[a]];
    code = normCode(code);
    for (const [a] of ACTIONS) for (let i = 0; i < 2; i++) if (k[a][i] === code) k[a][i] = '';
    k[action][slot] = code;
    this.setKeys(k);
  },
  resetKeys() { const k = {}; for (const [a] of ACTIONS) k[a] = [...DEFAULT_KEYS[a]]; this.setKeys(k); },
  keyLabel(action) { const ks = (this.keys && this.keys[action] || []).filter(Boolean).map(keyName); return ks.join('/') || '(없음)'; },
  init(tcRoot) {
    this.loadKeys();
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); e.stopPropagation(); const f = this.capture; this.capture = null; f(e.code === 'Escape' ? null : e.code); return; }
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const a = this.map[normCode(e.code)]; if (!a) return;
      if (ONCE.includes(a)) { if (!e.repeat) this.press.push(a); }
      else this.k[a] = true;
      if (/^Arrow|^Space$|^Tab$|^Backspace$/.test(e.code) || e.code.startsWith('Control') || e.code.startsWith('Alt')) e.preventDefault();
    }, true);
    addEventListener('keyup', e => { const a = this.map[normCode(e.code)]; if (a) this.k[a] = false; });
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
