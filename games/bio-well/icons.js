'use strict';
/* 생명 유전 — 도구 아이콘 · 제목 그림 (12×12 도트) */
(() => {
  const ICON = {
    tDog: ['............', '.........bb.', '........bbbb', '.bb....bbbkb', 'b.bbbbbbbbbb', '..bbbbbbbb..', '..bbbbbbb...', '..b.b..b.b..', '..b.b..b.b..', '............', '............', '............'],
    tMole: ['............', '....gggg....', '...gggggg...', '..gkggggkg..', '..gggppggg..', '..ggggggggw.', '.wggggggggw.', '..gggggggg..', '...gggggg...', 'ssssssssssss', 'ssssssssssss', '............'],
    tScan: ['....cccc....', '..cc....cc..', '.c..cccc..c.', '.c.c....c.c.', 'c.c..cc..c.c', 'c.c.cwwc.c.c', 'c.c.cwwc.c.c', 'c.c..cc..c.c', '.c.c....c.c.', '.c..cccc..c.', '..cc....cc..', '....cccc....'],
    tRig: ['.....rr.....', '....rwwr....', '....rwwr....', '....r..r....', '...r.rr.r...', '...rr..rr...', '..r.r..r.r..', '..rr....rr..', '.r..r..r..r.', '.rrrrrrrrrr.', '.....yy.....', '.....yy.....'],
    tTank: ['............', '...wwwwww...', '..wyyyyyyw..', '.wyyyyyyyyw.', '.wwwwwwwwww.', '.wyyyyyyyyw.', '.wyyyyyyyyw.', '.wwwwwwwwww.', '.wyyyyyyyyw.', '.wyyyyyyyyw.', '.wwwwwwwwww.', '..k......k..'],
    tCart: ['............', '..yyyyyy....', '.wwwwwwww...', '.wyyyyyyw.gg', '.wyyyyyywggg', '.wwwwwwwwggk', '..k....k.gg.', '.kkk..kkk...', '..k....k....', '............', '......+.....', '............'],
    tAuto: ['............', '....wwww....', '...w....w...', '..w......w..', '..w..yy..w..', '..w..yy..ww.', '..w......www', '...w....w...', '....wwww....', '............', '............', '............'],
    tSpd: ['............', '............', '.w...w......', '.ww..ww.....', '.www.www....', '.wwwwwwww...', '.wwwwwwww...', '.www.www....', '.ww..ww.....', '.w...w......', '............', '............'],
    icMenu: ['............', '............', '..ww....ww..', '..ww....ww..', '..ww....ww..', '..ww....ww..', '..ww....ww..', '..ww....ww..', '..ww....ww..', '..ww....ww..', '............', '............']};
  const COL = {b: '#c08040', k: '#1a1010', g: '#8a6a5a', p: '#f08aa0', w: '#f4eefa', s: '#7a5030', c: '#7ae8ff', r: '#d84a4a', y: '#e8b838', '+': '#6dff8a'};
  for (const id in ICON) { const el = document.getElementById(id); if (!el) continue; const c = el.tagName === 'CANVAS' ? el : el.querySelector('canvas'); if (!c) continue; const x = c.getContext('2d');
    ICON[id].forEach((row, y) => [...row].forEach((ch, i) => { if (ch !== '.' && COL[ch]) { x.fillStyle = COL[ch]; x.fillRect(i, y, 1, 1); } })); }
  // 제목 그림
  const L = document.getElementById('logo'); if (L) { const x = L.getContext('2d'), W = L.width, H = L.height;
    for (let y = 0; y < H; y++) { x.fillStyle = mixC('#2a1838', '#4a2a1a', y / H); x.fillRect(0, y, W, 1); }
    x.fillStyle = '#6b432c'; x.fillRect(0, 44, W, 20); x.fillStyle = '#5cb14a'; x.fillRect(0, 44, W, 3);
    for (let i = 0; i < 6; i++) { x.fillStyle = '#d8a428'; x.fillRect(20 + i * 30, 52 + (i % 2) * 4, 12, 4); x.fillStyle = '#ffe9a0'; x.fillRect(22 + i * 30, 52 + (i % 2) * 4, 2, 1); }
    x.fillStyle = '#a8b0b8'; x.fillRect(30, 30, 1, 22); x.fillRect(170, 30, 1, 26);
    drawRig(x, {x: 30, store: 200, cap: 400, tier: 2, pumping: true, drill: false}, 0, '#5ee07a'); drawRig(x, {x: 170, store: 300, cap: 400, tier: 3, pumping: true, drill: true}, 400, '#5ee07a');
    x.font = '900 26px system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#000'; x.fillText('생명 유전', W / 2 + 2, 24); x.fillStyle = '#ffe066'; x.fillText('생명 유전', W / 2, 22); }
})();
