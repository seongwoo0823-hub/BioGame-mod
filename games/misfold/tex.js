/* MISFOLD — 벽 텍스처·물건 그림 (코드로 그린 64×64 도트) */
(function () {
'use strict';
const TEX_SIZE = 64;
const WALL_TEX = {};
const ITEM_TEX = {};
function buildWallTextures() {
  const mk = (fn) => {
    const c = document.createElement('canvas');
    c.width = TEX_SIZE; c.height = TEX_SIZE;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    fn(g, TEX_SIZE);
    return c;
  };

  // 1: BSL-4 Steel Bulkhead + Hazard Stripes
  WALL_TEX[1] = mk((g, S) => {
    g.fillStyle = '#1b272c'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#10181b'; g.fillRect(0, 0, S, 3); g.fillRect(0, 31, S, 2); g.fillRect(0, 0, 2, S); g.fillRect(31, 0, 2, S);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = i % 3 === 0 ? '#2b221b' : '#24363d';
      g.fillRect((i * 29) % S, (i * 19) % 50, 2, 2);
    }
    g.fillStyle = '#48626b';
    [5, 26, 36, 58].forEach((x) => { g.fillRect(x, 6, 2, 2); g.fillRect(x, 25, 2, 2); });
    g.fillStyle = '#141718'; g.fillRect(0, 52, S, 12);
    g.fillStyle = '#a87d1a';
    for (let x = -12; x < S + 12; x += 12) {
      g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 6, 64); g.lineTo(x + 12, 52); g.lineTo(x + 6, 52); g.fill();
    }
  });

  // 2: Neurobiology Green Specimen Tank Wall
  WALL_TEX[2] = mk((g, S) => {
    g.fillStyle = '#152225'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#25393e'; g.fillRect(4, 4, S - 8, S - 8);
    const gr = g.createLinearGradient(0, 8, 0, 56);
    gr.addColorStop(0, '#0f3d28'); gr.addColorStop(0.5, '#1f824b'); gr.addColorStop(1, '#0b2b1b');
    g.fillStyle = gr; g.fillRect(10, 8, S - 20, S - 16);
    g.fillStyle = '#091a12'; g.fillRect(21, 17, 22, 16); g.fillRect(25, 33, 4, 15); g.fillRect(35, 33, 3, 13);
    g.fillStyle = '#7cff9b'; g.fillRect(15, 14, 2, 2); g.fillRect(45, 22, 2, 2); g.fillRect(19, 44, 2, 2);
  });

  // 3: Cryo Freezer Frosted Wall
  WALL_TEX[3] = mk((g, S) => {
    g.fillStyle = '#182b36'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#244152'; g.fillRect(5, 5, S - 10, S - 10);
    g.fillStyle = '#12222c'; g.fillRect(9, 9, S - 18, 22);
    g.fillStyle = '#4ad8ff'; g.fillRect(14, 14, 18, 6);
    g.fillStyle = '#9ef0ff'; g.fillRect(16, 16, 10, 2);
    g.fillStyle = '#7bb8cc';
    for (let x = 2; x < S; x += 6) { g.fillRect(x, 0, 3, 4 + (x % 7)); g.fillRect(x, 56, 4, 8); }
    g.fillStyle = '#89a8b5'; g.fillRect(46, 36, 4, 14);
  });

  // 4: Control Room CRT Wall
  WALL_TEX[4] = mk((g, S) => {
    g.fillStyle = '#151c20'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#071811'; g.fillRect(6, 8, 24, 18); g.fillRect(34, 8, 24, 18);
    g.fillStyle = '#3ef58c';
    g.fillRect(9, 16, 18, 1); g.fillRect(16, 12, 2, 8);
    g.fillRect(37, 12, 16, 2); g.fillRect(37, 16, 12, 2); g.fillRect(37, 20, 18, 2);
    g.fillStyle = '#ff3b4e'; g.fillRect(10, 34, 4, 4);
    g.fillStyle = '#ffb84d'; g.fillRect(18, 34, 4, 4);
    g.fillStyle = '#2d3f47'; g.fillRect(6, 44, S - 12, 14);
  });

  // 5: Crimson Blast Exit Gate / Airlock Door
  WALL_TEX[5] = mk((g, S) => {
    g.fillStyle = '#2e161a'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#402529'; g.fillRect(4, 4, S - 8, S - 8);
    g.fillStyle = '#ff2a3c'; g.fillRect(26, 5, 12, 6);
    g.fillStyle = '#0c181c'; g.fillRect(16, 15, 32, 14);
    g.strokeStyle = '#9aa8ad'; g.lineWidth = 3;
    g.beginPath(); g.arc(32, 44, 11, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(21, 44); g.lineTo(43, 44); g.moveTo(32, 33); g.lineTo(32, 55); g.stroke();
  });

  // 6: Unlocked Green Blast Exit Gate
  WALL_TEX[6] = mk((g, S) => {
    g.fillStyle = '#132b22'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#1d4033'; g.fillRect(4, 4, S - 8, S - 8);
    g.fillStyle = '#4ef2d2'; g.fillRect(24, 5, 16, 6);
    g.fillStyle = '#0a1c17'; g.fillRect(16, 16, 32, 36);
    g.fillStyle = '#7cff6b'; g.fillRect(28, 28, 8, 12);
  });
}

function buildItemSprites() {
  const mk = (glow, accent, shape) => {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const gr = g.createRadialGradient(16, 16, 2, 16, 16, 15);
    gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);

    if (shape === 'vial') {
      g.fillStyle = '#d4e8ed'; g.fillRect(12, 6, 8, 4);
      g.fillStyle = '#18282d'; g.fillRect(11, 10, 10, 16);
      g.fillStyle = accent; g.fillRect(13, 14, 6, 10);
    } else if (shape === 'console') {
      g.fillStyle = '#24353c'; g.fillRect(6, 9, 20, 19);
      g.fillStyle = accent; g.fillRect(9, 12, 14, 8);
      g.fillStyle = '#081214'; g.fillRect(11, 14, 10, 4);
    } else if (shape === 'log') {
      g.fillStyle = '#2d1842'; g.fillRect(8, 7, 16, 18);
      g.fillStyle = accent; g.fillRect(10, 10, 12, 3); g.fillRect(10, 15, 9, 2); g.fillRect(10, 19, 11, 2);
    } else if (shape === 'valve') {
      g.strokeStyle = accent; g.lineWidth = 3;
      g.beginPath(); g.arc(16, 16, 9, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(7, 16); g.lineTo(25, 16); g.moveTo(16, 7); g.lineTo(16, 25); g.stroke();
    } else if (shape === 'tank') {
      g.fillStyle = '#3b6a7a'; g.fillRect(10, 8, 12, 18);
      g.fillStyle = accent; g.fillRect(13, 5, 6, 3);
      g.fillStyle = '#9ef5ff'; g.fillRect(12, 12, 3, 10);
    } else {
      g.fillStyle = '#2d3d42'; g.fillRect(8, 11, 16, 14);
      g.fillStyle = accent; g.fillRect(14, 13, 4, 10); g.fillRect(11, 16, 10, 4);
    }
    return c;
  };

  ITEM_TEX.breaker     = mk('rgba(255,184,77,0.48)', '#ffb84d', 'console');
  ITEM_TEX.vialGreen   = mk('rgba(110,255,140,0.48)', '#6eff8c', 'vial');
  ITEM_TEX.vialBlue    = mk('rgba(74,216,255,0.48)', '#4ad8ff', 'vial');
  ITEM_TEX.valve       = mk('rgba(255,120,60,0.48)', '#ff783c', 'valve');
  ITEM_TEX.terminal    = mk('rgba(255,60,78,0.52)', '#ff3b4e', 'console');
  ITEM_TEX.truthLog    = mk('rgba(200,100,255,0.55)', '#d988ff', 'log');
  ITEM_TEX.o2          = mk('rgba(78,242,210,0.42)', '#4ef2d2', 'tank');
  ITEM_TEX.suppressant = mk('rgba(180,100,255,0.45)', '#c864ff', 'box');
  ITEM_TEX.tape        = mk('rgba(255,184,77,0.42)', '#ffb84d', 'box');
}
window.MF_TEX = { TEX_SIZE, WALL_TEX, ITEM_TEX, buildWallTextures, buildItemSprites };
})();
