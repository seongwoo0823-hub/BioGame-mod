// 부스터 · 아이템 픽토그램 (단색 둥근 판 + 흰 그림 하나, 100×100)
// 모양만 보고 바로 알 수 있게: 번개=부스터, 겹화살표=니트로, 세겹 화살표=익시드, 로켓=미사일 …
const W = '#fff';
const LINE = '#22306b';
// 둥근 젤리 판 + 남색 테두리, 그림에도 테두리를 두름 (필터로 바깥을 부풀림)
const disc = (c1, c2, id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><filter id="${id}f" x="-10%" y="-10%" width="120%" height="125%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6" result="a"/><feOffset in="a" dy="2.4" result="b"/><feMerge result="m"><feMergeNode in="a"/><feMergeNode in="b"/></feMerge><feFlood flood-color="${LINE}"/><feComposite in2="m" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle cx="50" cy="50" r="46" fill="url(#${id})" stroke="${LINE}" stroke-width="5"/><path d="M16 40a36 36 0 0 1 68 0q-34-16-68 0z" fill="#fff" fill-opacity=".45"/>`;
export const PICTO = {
  // ATP 부스터: 번개
  atp: { bg: ['#fde047', '#f59e0b'], g: `<path d="M56 16 30 54h17l-6 30 29-41H52z" fill="${W}"/>` },
  // 니트로(스피드전 부스터): 앞으로 겹화살표
  nitro: { bg: ['#7dd3fc', '#2563eb'], g: `<path d="M26 30 46 50 26 70M50 30 70 50 50 70" fill="none" stroke="${W}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` },
  // 익시드: 위로 세겹 화살표
  exceed: { bg: ['#f0abfc', '#7c3aed'], g: `<path d="M30 46 50 28 70 46M30 62 50 44 70 62M30 78 50 60 70 78" fill="none" stroke="${W}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` },
  // 항체 미사일: 오른쪽 위로 나는 로켓
  missile: { bg: ['#fca5a5', '#dc2626'], g: `<g transform="rotate(45 50 50)"><path d="M50 14c9 8 12 20 12 32v20H38V46c0-12 3-24 12-32z" fill="${W}"/><path d="M38 58 28 72h10zM62 58l10 14H62z" fill="${W}"/><path d="M44 70h12l-6 14z" fill="${W}" fill-opacity=".7"/></g>` },
  // 점액 버블: 동그라미 + 반짝임
  bubble: { bg: ['#93c5fd', '#2563eb'], g: `<circle cx="50" cy="52" r="24" fill="none" stroke="${W}" stroke-width="8"/><path d="M38 44a14 14 0 0 1 10-9" stroke="${W}" stroke-width="6" stroke-linecap="round" fill="none"/>` },
  // 세포막 조각: 미끄러지는 물방울 + 물결
  peel: { bg: ['#fde68a', '#ca8a04'], g: `<path d="M50 18c10 14 18 24 18 34a18 18 0 0 1-36 0c0-10 8-20 18-34z" fill="${W}"/><path d="M20 80q8-6 16 0t16 0 16 0 16 0" fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round"/>` },
  // 세포벽 실드: 방패
  shield: { bg: ['#bef264', '#16a34a'], g: `<path d="M50 16 76 26v20c0 18-12 30-26 36-14-6-26-18-26-36V26z" fill="none" stroke="${W}" stroke-width="8" stroke-linejoin="round"/><path d="M38 50l9 9 16-18" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` },
  // 신경 쇼크: 세모 경고 + 번개
  shock: { bg: ['#fde047', '#ea580c'], g: `<path d="M50 14 86 78H14z" fill="none" stroke="${W}" stroke-width="7" stroke-linejoin="round"/><path d="M54 32 40 56h10l-4 16 15-22H51z" fill="${W}"/>` },
  // 효소 안개: 구름
  fog: { bg: ['#c4b5fd', '#7c3aed'], g: `<path d="M30 66a13 13 0 0 1 1-26 18 18 0 0 1 34-4 14 14 0 0 1 5 30z" fill="${W}"/><path d="M28 78h44" stroke="${W}" stroke-width="6" stroke-linecap="round"/>` },
  // 주화성 자석: U자 자석
  magnet: { bg: ['#f9a8d4', '#db2777'], g: `<path d="M30 24v28a20 20 0 0 0 40 0V24" fill="none" stroke="${W}" stroke-width="14"/><path d="M23 24h14M63 24h14" stroke="#fde68a" stroke-width="10"/>` },
  // 바이러스 지뢰: 가시 공
  mine: { bg: ['#fda4af', '#be123c'], g: `<circle cx="50" cy="50" r="17" fill="${W}"/><path d="M50 20v10M50 70v10M20 50h10M70 50h10M29 29l7 7M71 29l-7 7M29 71l7-7M71 71l-7-7" stroke="${W}" stroke-width="7" stroke-linecap="round"/>` },
};
let uid = 0;
export function pictoSvg(k) {
  const p = PICTO[k]; if (!p) return '';
  const id = 'pg' + (++uid);
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${disc(p.bg[0], p.bg[1], id)}<g filter="url(#${id}f)">${p.g}</g></svg>`;
}
// 메뉴 그림
const M = inner => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
export const ICON = {
  single: M('<path d="M11 6v37" stroke-width="4"/><path d="M11 9h27v18H11z" fill="#fff"/><path d="M11 9h9v6h-9zM29 9h9v6h-9zM20 15h9v6h-9zM11 21h9v6h-9zM29 21h9v6h-9z" fill="#22306b" stroke="none"/>'),
  online: M('<circle cx="24" cy="24" r="18" fill="#fff"/><path d="M6 24h36M24 6c-10 10-10 26 0 36M24 6c10 10 10 26 0 36"/>'),
  time: M('<path d="M20 5h8M24 5v6M37 12l3 3" stroke-width="4"/><circle cx="24" cy="27" r="16" fill="#fff"/><path d="M24 17v10l7 4" stroke="#ff4f7f" stroke-width="4"/>'),
  shop: M('<path d="M8 20h32v19a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#fff"/><path d="M6 8h36l3 11c0 3-2 5-5 5s-5-2-5-5c0 3-2 5-5.500 5S24 22 24 19c0 3-2 5-5.500 5S13 22 13 19c0 3-2 5-5 5s-5-2-5-5z" fill="#ff7a9a"/><rect x="13" y="29" width="9" height="13" fill="#8fd8ff"/><rect x="27" y="29" width="9" height="7" fill="#ffd83f"/>'),
  lab: M('<path d="M18 5h12M20 5v13L8 37c-2 3 0 6 4 6h24c4 0 6-3 4-6L28 18V5z" fill="#fff"/><path d="M14 30h20l5 8c1 2 0 4-3 4H12c-3 0-4-2-3-4z" fill="#ffd83f" stroke="none"/><path d="M18 5h12M20 5v13L8 37c-2 3 0 6 4 6h24c4 0 6-3 4-6L28 18V5"/><path d="M17 36l7-5 7 5" /><circle cx="17" cy="36" r="2.500" fill="#ff4f7f"/><circle cx="24" cy="31" r="2.500" fill="#2f8dff"/><circle cx="31" cy="36" r="2.500" fill="#ff4f7f"/>'),
  garage: M('<path d="M8 27l4-11c1-3 3-4 6-4h12c3 0 5 1 6 4l4 11z" fill="#8fd8ff"/><path d="M5 27c0-2 1-3 3-3h32c2 0 3 1 3 3v9H5z" fill="#ffd83f"/><circle cx="14" cy="37" r="5" fill="#fff"/><circle cx="34" cy="37" r="5" fill="#fff"/>'),
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" stroke="#22306b" stroke-width="1.6" stroke-linejoin="round" fill-rule="evenodd" d="M10 2h4l.6 2.8 2 .9 2.5-1.5 2.7 2.7-1.5 2.5.9 2 2.8 .6v4l-2.8 .6-.9 2 1.5 2.5-2.7 2.7-2.5-1.5-2 .9L14 22h-4l-.6-2.8-2-.9-2.5 1.5-2.7-2.7 1.5-2.5-.9-2L2 14v-4l2.8-.6.9-2-1.5-2.5 2.7-2.7 2.5 1.5 2-.9zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" stroke="#22306b" stroke-width="1.8" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>',
  left: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27 6 9 20l18 14z" fill="#fff" stroke="#22306b" stroke-width="3.6" stroke-linejoin="round"/></svg>',
  right: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 6l18 14-18 14z" fill="#fff" stroke="#22306b" stroke-width="3.6" stroke-linejoin="round"/></svg>',
};
export function putIcons(root = document) { for (const e of root.querySelectorAll('[data-ki]')) e.insertAdjacentHTML('afterbegin', ICON[e.dataset.ki] || ''); }
