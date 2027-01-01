// 부스터 · 아이템 · 메뉴 그림 (모두 직접 그린 SVG). 아이템은 실제 모형처럼 빛과 그늘이 있는 그림
let uid = 0;
// 그라데이션: L(이름, 각도, 색들) · R(이름, 색들)
const stops = c => c.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
const L = (id, c, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(c)}</linearGradient>`;
const R = (id, c, cx = 0.38, cy = 0.3, r = 0.75) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(c)}</radialGradient>`;
const u = (i, k) => `url(#${i}${k})`;
const SHADE = i => `<ellipse cx="50" cy="88" rx="27" ry="5" fill="${u(i, 'z')}"/>`, SHD = i => R(i + 'z', [[0, '#000', 0.45], [1, '#000', 0]], 0.5, 0.5, 0.5);
export const PICTO = {
  // ATP 부스터: 번개가 든 에너지 캡슐
  atp: i => `<defs>${SHD(i)}${L(i + 'a', [[0, '#ffe9a0'], [0.45, '#ffb21c'], [1, '#c46a00']], 1, 0)}${L(i + 'b', [[0, '#f5f8fc'], [0.5, '#aab4c2'], [1, '#5d6776']], 1, 0)}${L(i + 'c', [[0, '#fff'], [1, '#ffe27a']])}</defs>${SHADE(i)}<g transform="rotate(18 50 50)"><rect x="32" y="20" width="36" height="58" rx="16" fill="${u(i, 'a')}"/><path d="M32 34V33a13 13 0 0 1 13-13h10a13 13 0 0 1 13 13v1z" fill="${u(i, 'b')}"/><path d="M32 65h36v0a13 13 0 0 1-13 13H45a13 13 0 0 1-13-13z" fill="${u(i, 'b')}"/><path d="M53 36 41 53h8l-3 12 13-18h-8z" fill="${u(i, 'c')}"/><path d="M37 30q-2 20 0 38" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
  // 니트로(스피드전 부스터): 파란 불꽃을 뿜는 가스통
  nitro: i => `<defs>${SHD(i)}${L(i + 'a', [[0, '#9fd4ff'], [0.4, '#2a7be8'], [1, '#0c2f78']], 1, 0)}${L(i + 'b', [[0, '#f5f8fc'], [0.5, '#a3adbc'], [1, '#566070']], 1, 0)}${L(i + 'c', [[0, '#eafaff'], [0.4, '#58c4ff'], [1, '#1f6dff', 0]])}</defs><g transform="rotate(42 50 50)"><path d="M41 74q-4 12 9 26 13-14 9-26z" fill="${u(i, 'c')}"/><path d="M46 74q0 9 4 15 4-6 4-15z" fill="#fff"/><rect x="33" y="24" width="34" height="48" rx="13" fill="${u(i, 'a')}"/><path d="M42 24v-5a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v5z" fill="${u(i, 'b')}"/><path d="M42 72h16l3 7H39z" fill="${u(i, 'b')}"/><path d="M33 42h34v12H33z" fill="#fff" fill-opacity=".92"/><path d="m40 44 5 4-5 4M49 44l5 4-5 4" stroke="#1a5fd0" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 30q-1 18 0 36" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
  // 익시드: 위로 겹친 세 화살표
  exceed: i => `<defs>${R(i + 'a', [[0, '#d99bff'], [0.55, '#8a35e8'], [1, '#3a1180']], 0.5, 0.25, 0.85)}${L(i + 'c', [[0, '#fff'], [1, '#f3c8ff']])}</defs><circle cx="50" cy="50" r="46" fill="${u(i, 'a')}"/><path d="M30 44 50 26l20 18M30 60 50 42l20 18M30 76 50 58l20 18" fill="none" stroke="${u(i, 'c')}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  // 항체 미사일
  missile: i => `<defs>${L(i + 'a', [[0, '#fff'], [0.45, '#d5dbe4'], [1, '#77818f']], 1, 0)}${L(i + 'b', [[0, '#ff9a8c'], [0.4, '#e0382f'], [1, '#7c120e']], 1, 0)}${L(i + 'c', [[0, '#fff6d0'], [0.4, '#ffae3a'], [1, '#ff4a10', 0]])}</defs><g transform="rotate(45 50 50)"><path d="M42 78q-3 12 8 24 11-12 8-24z" fill="${u(i, 'c')}"/><path d="M38 52 24 68q-3 10 4 14l11-12zM62 52l14 16q3 10-4 14L61 70z" fill="${u(i, 'b')}"/><path d="M50 2c9 8 12 18 12 28H38c0-10 3-20 12-28z" fill="${u(i, 'b')}"/><path d="M38 30h24v40l-4 8H42l-4-8z" fill="${u(i, 'a')}"/><path d="M38 30h24v4H38zM38 62h24v4H38z" fill="#39424f" fill-opacity=".7"/><circle cx="50" cy="15" r="4.5" fill="#12161f"/><path d="M43 36v24" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`,
  // 점액 버블
  bubble: i => `<defs>${R(i + 'a', [[0, '#eaf8ff', 0.25], [0.62, '#9fd8ff', 0.35], [0.88, '#5fb4ff', 0.85], [1, '#dff4ff', 0.95]], 0.5, 0.5, 0.5)}${L(i + 'b', [[0, '#ffb8ec', 0.7], [0.5, '#b8ffe8', 0.1], [1, '#ffe49a', 0.6]], 1, 1)}</defs><circle cx="50" cy="50" r="38" fill="${u(i, 'a')}"/><circle cx="50" cy="50" r="35" fill="none" stroke="${u(i, 'b')}" stroke-width="6"/><path d="M25 42a27 27 0 0 1 17-18" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/><ellipse cx="66" cy="70" rx="9" ry="4" transform="rotate(-38 66 70)" fill="#fff" fill-opacity=".65"/><circle cx="84" cy="22" r="8" fill="${u(i, 'a')}"/>`,
  // 세포막 조각: 벗겨져 말린 막
  peel: i => `<defs>${SHD(i)}${L(i + 'a', [[0, '#ffe08a'], [0.5, '#eba51a'], [1, '#9a5c00']])}${L(i + 'b', [[0, '#fffbe8'], [1, '#f2cf86']])}</defs>${SHADE(i)}<path d="M50 30c-16 2-30 20-40 44 8 8 18 8 22 2 2-16 8-28 18-32z" fill="${u(i, 'a')}"/><path d="M50 30c16 2 30 20 40 44-8 8-18 8-22 2-2-16-8-28-18-32z" fill="${u(i, 'a')}"/><path d="M50 32c-9 8-15 30-13 52 8 8 18 8 26 0 2-22-4-44-13-52z" fill="${u(i, 'b')}"/><path d="M45 14q5-5 10 0l-2 22h-6z" fill="${u(i, 'a')}"/><path d="M17 72c6-16 15-30 26-36" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#eba51a"><circle cx="43" cy="80" r="2.6"/><circle cx="50" cy="83" r="2.6"/><circle cx="57" cy="80" r="2.6"/></g>`,
  // 세포벽 실드
  shield: i => `<defs>${SHD(i)}${L(i + 'a', [[0, '#bff0ff'], [0.5, '#2f9fe8'], [1, '#0d3f86']], 1, 1)}${L(i + 'b', [[0, '#fff'], [0.5, '#a9b5c6'], [1, '#55606f']], 1, 1)}</defs><path d="M50 8 84 20v26c0 24-15 38-34 46C31 84 16 70 16 46V20z" fill="${u(i, 'b')}"/><path d="M50 16 77 26v20c0 20-12 31-27 38-15-7-27-18-27-38V26z" fill="${u(i, 'a')}"/><g fill="none" stroke="#dff7ff" stroke-opacity=".7" stroke-width="2.2"><path d="M50 30l10 6v12l-10 6-10-6V36zM50 54v14M40 48l-12 7M60 48l12 7M40 36l-12-7M60 36l12-7"/></g><path d="M50 16 23 26v20c0 5 1 10 3 14Q50 44 50 16z" fill="#fff" fill-opacity=".28"/>`,
  // 신경 쇼크
  shock: i => `<defs>${R(i + 'a', [[0, '#8fb8ff'], [0.5, '#3a55d8'], [1, '#101a52']], 0.5, 0.4, 0.7)}${L(i + 'b', [[0, '#fff'], [0.5, '#d8ecff'], [1, '#7fc0ff']])}</defs><circle cx="50" cy="50" r="42" fill="${u(i, 'a')}"/><path d="M14 40l12 6-4 8 14 4M86 34l-13 7 6 8-15 6M30 84l6-12 10 4 2-12" stroke="#bcd8ff" stroke-opacity=".8" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M60 8 30 54h17l-9 38 33-50H52z" fill="${u(i, 'b')}"/>`,
  // 효소 안개
  fog: i => `<defs>${R(i + 'a', [[0, '#e6dcf6'], [0.55, '#9a88c0'], [1, '#4c3f6c']], 0.4, 0.25, 0.9)}${R(i + 'b', [[0, '#c9bbe4'], [1, '#5c4c80']], 0.4, 0.25, 0.9)}</defs><g fill="${u(i, 'b')}"><circle cx="30" cy="42" r="18"/><circle cx="70" cy="40" r="17"/><circle cx="50" cy="32" r="20"/></g><g fill="${u(i, 'a')}"><circle cx="26" cy="62" r="17"/><circle cx="50" cy="58" r="23"/><circle cx="75" cy="62" r="16"/><circle cx="62" cy="72" r="14"/><circle cx="38" cy="74" r="13"/></g>`,
  // 주화성 자석
  magnet: i => `<defs>${L(i + 'a', [[0, '#ff9a9a'], [0.35, '#e0303c'], [1, '#7a0f1c']], 1, 0)}${L(i + 'b', [[0, '#fff'], [0.5, '#bcc5d2'], [1, '#6a7484']], 1, 0)}</defs><g transform="rotate(-38 50 50)"><path d="M20 30v24a30 30 0 0 0 60 0V30H62v24a12 12 0 0 1-24 0V30z" fill="${u(i, 'a')}"/><path d="M20 14h18v17H20zM62 14h18v17H62z" fill="${u(i, 'b')}"/><path d="M25 34v20a25 25 0 0 0 8 18" stroke="#fff" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/></g><path d="M70 12q10 2 14 12M78 4q14 4 18 18" stroke="#8fc4ff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  // 바이러스 지뢰
  mine: i => { let s = ''; for (let k = 0; k < 10; k++) { const a = k * 0.6283, x = Math.cos(a), y = Math.sin(a); s += `<path d="M${(50 + x * 24).toFixed(1)} ${(50 + y * 24).toFixed(1)}L${(50 + x * 36).toFixed(1)} ${(50 + y * 36).toFixed(1)}" stroke="#8b94a3" stroke-width="4"/><circle cx="${(50 + x * 39).toFixed(1)}" cy="${(50 + y * 39).toFixed(1)}" r="6" fill="${u(i, 'b')}"/>`; } return `<defs>${R(i + 'a', [[0, '#a5afbf'], [0.45, '#454e5e'], [1, '#12161f']])}${R(i + 'b', [[0, '#ff9a92'], [0.5, '#d3313c'], [1, '#6a0d16']])}</defs>${s}<circle cx="50" cy="50" r="27" fill="${u(i, 'a')}"/><path d="M24 54q26 12 52 0" stroke="#8b94a3" stroke-width="4" fill="none"/><circle cx="50" cy="48" r="8" fill="#ff4a3a"/><circle cx="48" cy="45" r="3" fill="#ffd9d0"/>`; },
};
export function pictoSvg(k) { const p = PICTO[k]; return p ? `<svg viewBox="0 0 100 100" aria-hidden="true">${p('pg' + (++uid))}</svg>` : ''; }

// 아이템 설명: [자세히(한두 줄), 짧게(휴대폰)]
export const ITEM_HELP = {
  atp: ['잠깐 동안 아주 빠르게 달려요', '잠깐 빨라져요'],
  missile: ['앞사람을 쫓아가 맞혀요. 맞으면 빙글 돌아요', '앞사람을 쫓아가 맞혀요'],
  bubble: ['앞으로 똑바로 날아가 처음 닿은 카트를 가둬요', '앞 카트를 물방울에 가둬요'],
  peel: ['뒤에 떨어뜨려요. 밟은 카트가 미끄러져요', '뒤에 놓아 미끄러지게 해요'],
  shield: ['5초 동안 공격을 한 번 막아 줘요', '공격을 한 번 막아요'],
  shock: ['나보다 앞선 모두가 작아지고 느려져요', '앞선 모두를 작게 만들어요'],
  fog: ['나보다 앞선 모두의 화면을 안개로 가려요', '앞선 모두의 앞을 가려요'],
  magnet: ['앞 카트 쪽으로 끌려가며 빨라져요', '앞 카트로 끌려가요'],
  mine: ['뒤에 놓아요. 닿은 카트가 터져서 뒤집혀요', '뒤에 놓는 폭탄이에요'],
};

// 메뉴 그림 (선 그림)
const M = inner => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
export const ICON = {
  single: M('<path d="M10 6v37"/><path d="M10 9c9-4 15 4 28 0v18c-13 4-19-4-28 0z"/><path d="M19 8v18M29 10.5v18M10 18c9-4 15 4 28 0" stroke-width="1.8"/>'),
  online: M('<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c-10 10-10 26 0 36M24 6c10 10 10 26 0 36"/>'),
  time: M('<path d="M20 5h8M24 5v6M37 12l3 3"/><circle cx="24" cy="27" r="16"/><path d="M24 17v10l7 4"/>'),
  shop: M('<path d="M8 21v18a3 3 0 0 0 3 3h26a3 3 0 0 0 3-3V21"/><path d="M6 8h36l3 11c0 3-2 5-5 5s-5-2-5-5c0 3-2 5-5.5 5S24 22 24 19c0 3-2 5-5.5 5S13 22 13 19c0 3-2 5-5 5s-5-2-5-5z"/><path d="M19 42V31h10v11"/>'),
  lab: M('<path d="M18 5h12M20 5v13L8 37c-2 3 0 6 4 6h24c4 0 6-3 4-6L28 18V5"/><path d="M14 29h20"/><circle cx="20" cy="36" r="2"/><circle cx="28" cy="35" r="2"/>'),
  garage: M('<path d="M9 27l4-11c1-3 3-4 6-4h10c3 0 5 1 6 4l4 11"/><path d="M5 36v-7c0-2 2-3 4-3h30c2 0 4 1 4 3v7z"/><circle cx="14" cy="37" r="5"/><circle cx="34" cy="37" r="5"/>'),
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M10 2h4l.6 2.8 2 .9 2.5-1.5 2.7 2.7-1.5 2.5.9 2 2.8 .6v4l-2.8 .6-.9 2 1.5 2.5-2.7 2.7-2.5-1.5-2 .9L14 22h-4l-.6-2.8-2-.9-2.5 1.5-2.7-2.7 1.5-2.5-.9-2L2 14v-4l2.8-.6.9-2-1.5-2.5 2.7-2.7 2.5 1.5 2-.9zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="4" width="4.5" height="16" rx="1.4" fill="currentColor"/><rect x="14" y="4" width="4.5" height="16" rx="1.4" fill="currentColor"/></svg>',
  left: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 8 12 20l13 12" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  right: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 8l13 12-13 12" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
export function putIcons(root = document) { for (const e of root.querySelectorAll('[data-ki]')) e.insertAdjacentHTML('afterbegin', ICON[e.dataset.ki] || ''); }
