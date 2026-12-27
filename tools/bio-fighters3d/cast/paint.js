// Seams, folds, prints and cut edges: drawn as vectors in the drawing's own pixels, then laid on the model from the front or the back.
import * as THREE from 'three';
const W = 4096, H = 3400, X0 = 388;
export const INKC = '#23232e', WHITE = '#f3f5f9', TEAL = '#6fcad8', FOLD = '#b3b8cb', DARK = '#474c59';
export function makePaint() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  const layer = (ax, ay, x0, y0, x1, y1, k, bg, draw) => {
    g.save(); g.beginPath(); g.rect(ax, ay, (x1 - x0) * k, (y1 - y0) * k); g.clip(); g.translate(ax - x0 * k, ay - y0 * k); g.scale(k, k); if (bg) { g.fillStyle = bg; g.fillRect(x0, y0, x1 - x0, y1 - y0); } draw && draw(); g.restore();
    const cl = (v, a, b) => Math.min(b - .5, Math.max(a + .5, v));
    return { uv: (x, y) => [(ax + (cl(x, x0, x1) - x0) * k) / W, 1 - (ay + (cl(y, y0, y1) - y0) * k) / H] };
  };
  // helpers in sheet x (0 = middle line)
  const P = s => { const p = new Path2D(s); return p; };
  const line = (d, w = 1, c = INKC) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(d)); }, area = (d, c) => { g.fillStyle = c; g.fill(P(d)); };
  const both = fn => { fn(); g.save(); g.scale(-1, 1); fn(); g.restore(); }; // page left, then mirrored
  const L = {};
  L.shirt = layer(8, 2400, -62, 370, 62, 730, 2.7, WHITE, () => {
    area('M-62 370H62V436L46 437L15 455L0 474L-12 455L-46 437L-62 436Z', '#f6d3b6'); // skin
    area('M-34 370H34V404Q24 424 0 424Q-24 424 -34 404Z', '#c39a90'); // shade of the chin
    line('M-24 406Q-16 428 -8 446M24 406Q16 428 8 446', .9, '#a87f77'); line('M-44 442Q-22 440 -9 449M44 442Q22 440 9 449', .9, '#a87f77');
    area('M-62 440L-46 437L-12 455L0 474L15 455L46 437L62 440V452L48 449L0 487L-48 449L-62 452Z', DARK); line('M-46 437L-12 455L0 474L15 455L46 437', 1.3); line('M-50 448L0 487L50 448', 1.3);
    line('M-43 462L0 498L43 462', .7, '#6a6d80');
    area('M-55 640Q-30 645 22 620Q-8 650 -30 652Q0 648 52 640L55 672H-62Z', FOLD); area('M-46 652Q-10 660 44 650L42 668H-46Z', WHITE);
    area('M-62 440H-50V730H-62Z', FOLD);
    // the cell: a ring of drops, traced
    const drop = () => { g.beginPath(); g.ellipse(4, 514, 15, 14, 0, 0, 7); g.ellipse(-32, 555, 14.5, 17, .1, 0, 7); g.moveTo(16, 584); g.ellipse(-2, 583, 16, 14, 0, 0, 7); g.moveTo(45, 562); g.ellipse(31, 562, 14, 15, 0, 0, 7); g.fill(); g.lineWidth = 11; g.stroke(P('M-8 519Q-28 526 -30 548M-29 562Q-24 580 -8 582M4 580Q20 576 28 566')); };
    const small = [[-32, 515, 5, 6, .5], [34, 532, 6, 8.5, -.35], [13, 539, 4, 4.6, 0], [-4, 554.5, 2.8, 2.8, 0]];
    g.fillStyle = g.strokeStyle = '#2b7f98'; g.save(); g.translate(0, 0); drop(); g.lineWidth = 2.6; g.beginPath(); g.ellipse(4, 514, 15, 14, 0, 0, 7); g.moveTo(-17.5, 555); g.ellipse(-32, 555, 14.5, 17, .1, 0, 7); g.moveTo(14, 583); g.ellipse(-2, 583, 16, 14, 0, 0, 7); g.moveTo(45, 562); g.ellipse(31, 562, 14, 15, 0, 0, 7); g.stroke(); g.lineWidth = 13.4; g.stroke(P('M-8 519Q-28 526 -30 548M-29 562Q-24 580 -8 582M4 580Q20 576 28 566')); g.restore();
    small.forEach(e => { g.beginPath(); g.ellipse(e[0], e[1], e[2] + 1.2, e[3] + 1.2, e[4], 0, 7); g.fill(); });
    g.fillStyle = g.strokeStyle = '#62c4d4'; drop(); small.forEach(e => { g.beginPath(); g.ellipse(...e, 0, 7); g.fill(); });
    g.strokeStyle = '#4cabc0'; g.lineWidth = 3; g.stroke(P('M-15 588Q-2 600 12 588M22 572Q34 579 42 568M-43 563Q-36 574 -24 569M-8 522Q6 530 16 520'));
    g.fillStyle = '#a5e6ee'; [[-1, 509, 6, 4.5, -.5], [-36, 548, 5, 6.5, .3], [-5, 577, 6, 3.6, -.3], [27, 556, 5, 4.5, -.4], [-33.5, 513, 1.6, 2, 0], [32.5, 528, 1.8, 2.6, 0]].forEach(e => { g.beginPath(); g.ellipse(...e, 0, 7); g.fill(); });
  });
  const cut = 'M-60 400H60V462H51V600L56 640L62 672L68 720H-70L-67 670L-60 655L-55 625L-51 600V462H-60Z';
  L.coatF = layer(8, 8, -200, 420, 200, 720, 5, WHITE, () => {
    both(() => {
      line('M-62 590L-68 640L-72 662', .9); area('M-94 470L-102 560L-98 600L-90 640L-95 668H-80Q-88 600 -92 540Z', FOLD); // side of the chest
      line('M-138 448L-100 436', .8, '#6a6d80'); line('M-137 455Q-128 500 -107 548', .9); area('M-122 490Q-124 526 -106 546L-112 505Z', FOLD);
      area('M-158 535L-130 531L-146 540ZM-128 520L-112 512L-120 524ZM-170 604Q-142 612 -128 632Q-158 628 -170 604ZM-140 584L-122 628L-134 612ZM-108 552L-130 572L-104 566Z', FOLD); line('M-170 604Q-142 612 -128 632', .7);
    });
    g.lineWidth = .9; g.strokeStyle = '#6a6d80'; [0, 4, 8].forEach(d => line(`M${150 - d * .3} ${488 + d}L${142 + d * .4} ${503}L${147 + d * .3} ${519 - d * .6}L${160} ${526 - d}`, .9, '#74778c'));
    line(cut, 5); g.globalCompositeOperation = 'destination-out'; g.fill(P(cut)); g.globalCompositeOperation = 'source-over';
  });
  L.coatB = layer(2016, 8, -200, 420, 200, 720, 5, WHITE, () => {
    line('M0 440V670', .9); both(() => {
      line('M-120 505Q-60 516 0 514', .8, '#6a6d80'); line('M-73 522Q-62 600 -54 640Q-54 655 -48 668', .8, '#6a6d80'); line('M-138 448L-100 436', .8, '#6a6d80'); line('M-137 455Q-128 500 -107 548', .9);
      area('M-20 640Q20 640 52 620Q30 650 -10 648ZM-98 610L-70 632L-84 646L-60 668H-96Z', FOLD); area('M-108 500L-124 524L-108 552L-112 524Z', FOLD); area('M-164 536Q-140 560 -132 600Q-146 570 -164 536ZM-168 610Q-150 640 -124 632L-126 648H-160Z', FOLD);
    });
  });
  const trousers = back => () => {
    both(() => {
      line(back ? 'M-88 1040Q-94 1090 -92 1130' : 'M-70 780Q-80 860 -92 975M-104 1070Q-112 1100 -110 1140', .8, '#262a36');
      area('M-22 830L-60 880Q-40 850 -8 834ZM-12 826L-60 812L-14 832ZM-6 836L-22 870L-2 842Z', '#30343f');
      area('M-126 1085L-116 1105L-132 1122Q-110 1118 -98 1132L-70 1128L-52 1120L-58 1108L-84 1118L-108 1112Z', '#363b47');
      if (back) { g.beginPath(); g.ellipse(-94, 1092, 25, 26, 0, 0, 7); g.fillStyle = '#525866'; g.fill(); }
    });
    if (!back) { line('M-6 740V805Q0 812 8 805V740', .9, '#262a36'); line('M0 808V836', .9, '#262a36'); }
  };
  L.legF = layer(360, 2400, -150, 690, 150, 1160, 2.1, DARK, trousers(false)); L.legB = layer(1000, 2400, -150, 690, 150, 1160, 2.1, DARK, trousers(true));
  // coat tails, unrolled: x 0 front edge ... 1000 back vent, y 0 belt ... 1000 hem
  L.tail = layer(1650, 1520, 0, 0, 1000, 1000, 1.5, WHITE, () => {
    area('M250 0L360 0Q420 500 470 1000H330Q300 500 250 0Z', '#dfe3ec'); line('M640 0Q640 500 630 1000', 1.8, '#6a6d80'); line('M360 0Q350 300 330 600', 1.6, '#a4a9bc');
    g.save(); g.beginPath(); g.rect(52, 0, 880, 945); g.clip();
    area('M0 1000V760Q40 690 95 640Q90 760 130 800Q180 780 215 700Q250 780 300 840Q360 850 420 800Q500 700 600 720Q670 730 700 790Q650 760 600 790Q560 840 640 850Q740 850 780 740Q830 670 1000 690V1000Z', TEAL);
    area('M52 1000V850Q70 880 110 900Q200 870 230 800Q260 880 330 890Q430 870 480 800Q520 770 560 775Q500 830 560 880Q700 930 800 800Q850 740 932 750V790Q860 780 820 850Q740 960 600 930Q500 900 440 900Q340 950 230 890Q190 940 120 945Q80 945 52 910Z', WHITE);
    line('M560 905Q700 960 850 830', 22, TEAL); line('M340 925Q440 930 500 915', 16, TEAL);
    g.restore();
    line('M50 0L50 945H934V560', 2.2, '#4d5064'); 
  });
  L.buckle = layer(1650, 3040, -40, 668, 40, 722, 6, '#c3c6cc', () => {
    g.fillStyle = '#aeb1b9'; g.beginPath(); g.roundRect(-29, 675, 58, 38, 4); g.fill(); line('M-29 713V679Q-29 675 -25 675H29', 1, '#7f828c'); g.fillStyle = '#4b4e58'; g.font = '900 28px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WBC', 0, 695.5, 53);
  });
  L.core = layer(2200, 3040, -20, -20, 20, 20, 8, '#e4fbfd', () => { g.fillStyle = '#4fbdd2'; g.beginPath(); g.ellipse(7, -5, 9, 11, .4, 0, 7); g.fill(); g.beginPath(); g.ellipse(-10, 5, 7, 7, 0, 0, 7); g.fill(); line('M-2 -14Q-6 -4 2 0Q8 4 2 12', 1.6, '#2b7f98'); g.strokeStyle = '#2b7f98'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 18.4, 0, 7); g.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false;
  return { texture: t, L };
}
