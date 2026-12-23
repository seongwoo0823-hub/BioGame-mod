/* 비커 감자 탈출기 · 지형. 옆에서 본 모양(poly)이 그대로 충돌 모양이고, v는 3D 그림 종류 */
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rbox = (cx, cy, w, h, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]); };
const sym = (cx, y, pr) => [...pr.map(([r, z]) => [cx + r, y + z]), ...pr.slice().reverse().map(([r, z]) => [cx - r, y + z])];
export const FLASK = [[.62, 0], [.7, .06], [.68, .16], [.24, 1.12], [.24, 1.42], [.29, 1.46], [.29, 1.5]];
export const BOTTLE = [[.4, 0], [.42, .04], [.42, .8], [.36, .92], [.2, 1], [.2, 1.08]];
export const S = [];
const add = (id, mat, poly, v) => S.push({id, mat, poly, v});
const B = (id, x, y, w, h, mat, t, o) => add(id, mat, box(x, y, w, h), {t, x, y, w, h, ...o});

// ---- 실험대 상판과 벽
B('desk', -4.6, -.6, 21.2, .6, 'wood', 'desk');
B('wallL', -4.9, -.6, .5, 22, 'plastic', 'wall');
B('wallR', 16.1, -.6, .5, 9, 'plastic', 'wall');
// ---- 1. 지우개와 책 더미 (걸고 당기기 연습)
B('eraser', 1.9, 0, 1.1, .34, 'rubber', 'eraser');
B('bk1', 4, 0, 2.4, .42, 'book', 'book', {c: 0x8c2f39, n: '세포생물학'});
B('bk2', 4.35, .42, 2.1, .36, 'book', 'book', {c: 0x2f5d62, n: '유전학'});
B('bk3', 4.7, .78, 1.65, .48, 'book', 'book', {c: 0xd9a441, n: '생화학'});
// ---- 2. 삼각플라스크 (비탈이 미끄러움)
add('flask', 'glass', sym(8.1, 0, FLASK), {t: 'flask', x: 8.1, y: 0, c: 0x58c7a8});
B('cork', 7.87, 1.5, .46, .2, 'rubber', 'cork');
// ---- 3. 현미경
B('msBase', 9.95, 0, 2.6, .3, 'metal', 'ms');
B('msArm', 12.05, .3, .42, 2.5, 'metal', 'ms');
B('msStage', 10.05, 1.18, 2, .13, 'metal', 'ms');
add('msTube', 'metal', [[11.3, 1.95], [11.62, 1.95], [11.62, 2.5], [12.05, 2.6], [12.47, 2.8], [12.47, 3.02], [11.5, 3.02], [11.3, 2.8]], {t: 'msTube'});
add('msEye', 'metal', rbox(11.5, 3.16, .26, .5, 32), {t: 'msEye'});
// ---- 4. 시약 선반
B('shelf1', 5.1, 4.35, 5.5, .16, 'wood', 'shelf', {});
add('btl1', 'glass', sym(8.95, 4.51, BOTTLE), {t: 'bottle', x: 8.95, y: 4.51, c: 0x6b3410, n: '에탄올'});
B('btlCap', 8.68, 5.59, .54, .2, 'plastic', 'cap');
B('petri1', 7.1, 4.51, .95, .2, 'plastic', 'petri'); B('petri2', 7.16, 4.71, .83, .2, 'plastic', 'petri'); B('petri3', 7.12, 4.91, .87, .2, 'plastic', 'petri');
B('rackA', 5.35, 4.51, .95, .12, 'plastic', 'rack'); B('rackB', 5.35, 5.02, .95, .1, 'plastic', 'rack'); B('rackC', 5.35, 5.5, .95, .1, 'plastic', 'rack', {top: 1});
B('rackL', 5.35, 4.63, .09, .9, 'plastic', 'rack'); B('rackR', 6.21, 4.63, .09, .9, 'plastic', 'rack');
// ---- 5. 위 선반과 메스실린더
B('shelf2', 1.1, 6.75, 3.75, .16, 'wood', 'shelf', {});
B('pbox', 3.35, 6.91, .8, .52, 'plastic', 'tipbox');
add('cyl', 'glass', [[1.55, 6.91], [2.25, 6.91], [2.25, 6.99], [2.08, 7.03], [2.08, 8.25], [2.14, 8.32], [1.66, 8.32], [1.72, 8.25], [1.72, 7.03], [1.55, 6.99]], {t: 'cyl', x: 1.9, y: 6.91, c: 0xe86aa6});
// ---- 6. 벽에 붙은 클램프 말뚝 (걸어서 오르기)
const peg = (n, x, y, w = .55) => B('peg' + n, x, y, w, .13, 'metal', 'peg');
peg(1, -.2, 8.35, .65); peg(2, -1.65, 9.15, .65); peg(3, -.4, 9.98, .7); peg(4, -1.75, 10.8, .65); peg(5, -.4, 11.6, .7);
// ---- 7. 후드 지붕 (미끄러운 유리 비탈)과 환풍구
B('shelf3', .95, 12.3, 2.1, .16, 'wood', 'shelf', {});
add('hood', 'glass', [[3.05, 12.15], [7.6, 13.6], [7.6, 13.75], [3.05, 12.3]], {t: 'hood'});
B('clip1', 4.25, 12.55, .16, .3, 'metal', 'clip'); B('clip2', 5.75, 13.03, .16, .3, 'metal', 'clip');
B('sponge', 7.6, 12.95, 1.1, .5, 'sponge', 'sponge');
B('ledge', 8.7, 13.95, 3.4, .22, 'metal', 'ledge');
B('ventWall', 12.1, 13.95, .5, 4, 'plastic', 'wall');
export const START = [0, .02];
export const GOAL = {x: 10.9, y: 14.17, w: 1.2, h: 1.6};
export const ZONES = [[-1, '실험대 바닥'], [.8, '책 더미'], [1.9, '현미경'], [4.3, '시약 선반'], [6.7, '위 선반'], [8.2, '클램프 벽'], [12.2, '후드 지붕'], [14, '환풍구']];
export const zoneAt = y => { let n = ZONES[0][1]; for (const [h, t] of ZONES) if (y >= h) n = t; return n; };
