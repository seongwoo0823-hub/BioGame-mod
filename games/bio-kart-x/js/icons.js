// 부스터 · 아이템 픽토그램 (단색 둥근 판 + 흰 그림 하나, 100×100)
// 모양만 보고 바로 알 수 있게: 번개=부스터, 겹화살표=니트로, 세겹 화살표=익시드, 로켓=미사일 …
const W = '#fff';
const disc = (c1, c2) => `<defs><radialGradient id="g" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#g)"/><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>`;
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
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${disc(p.bg[0], p.bg[1]).replace(/id="g"/, `id="${id}"`).replace('url(#g)', `url(#${id})`)}${p.g}</svg>`;
}
