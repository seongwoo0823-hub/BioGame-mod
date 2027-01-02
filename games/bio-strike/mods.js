/* 바이오 스트라이크 총 개조 파츠: 목록·수치·맞는지 확인
   d: 숫자 = 곱하기, {add:n} = 더하기, {set:v} = 바꾸기. 좋아지는 것이 있으면 나빠지는 것도 있다.
   더해지는 수치 이름: adsSpd(조준 빠르기) swap(꺼내는 빠르기) move(걷는 빠르기) flash(총구 불빛 0~1) sil(소음) laser(레이저 색) lamp(조명) */
'use strict';
const MODS = (() => {
  const SLOTS = ['optic', 'muzzle', 'barrel', 'grip', 'mag', 'stock', 'laser', 'camo'];
  const SLOT_NAME = { optic: '조준기', muzzle: '총구', barrel: '총열', grip: '앞 손잡이', mag: '탄창', stock: '개머리판', laser: '옆 장치', camo: '겉칠' };
  const AR = ['rifle', 'smg'], LONG = ['rifle', 'smg', 'shotgun', 'sniper', 'launcher'], GAS = ['burner', 'cryo'], ALL = null;
  const L = [];
  const add = (slot, rows) => { for (const [id, name, cost, desc, fit, d] of rows) L.push({ id, slot, name, cost, desc, fit: fit || undefined, d: d || {} }); };
  add('optic', [
    ['op_iron', '접이식 가늠쇠', 0, '총에 달린 기본 가늠쇠. 가볍고 시야를 가리지 않는다.', LONG, {}],
    ['op_dot', '이슬 1배 도트', 450, '빨간 점이 총알이 가는 곳에 뜬다. 빨리 겨누지만 멀리 볼 수는 없다.', LONG, { ads: .8, adsSpd: .97, zoom: { set: 1.3 }, scope: { set: false } }],
    ['op_holo', '창문형 홀로 조준기', 700, '넓은 창에 고리 모양 표시가 뜬다. 움직이는 적을 따라가기 쉽고 조금 무겁다.', LONG, { ads: .88, adsSpd: .93, spread: .96, zoom: { set: 1.4 }, scope: { set: false } }],
    ['op_x3', '솔개 3배 조준경', 950, '세 배로 크게 보여 중간 거리에 좋다. 겨누는 데 시간이 더 걸린다.', ['rifle', 'smg', 'sniper'], { ads: .6, adsSpd: .82, zoom: { set: 2.5 }, scope: { set: true } }],
    ['op_x6', '참매 6배 조준경', 0, '먼 곳의 약점까지 보인다. 좁은 곳에서는 둘레가 안 보인다.', ['sniper'], {}],
    ['op_x10', '수리 10배 조준경', 1500, '아주 먼 곳이 크게 보인다. 무거워 겨누기 느리고 시야가 매우 좁다.', ['sniper'], { adsSpd: .82, zoom: { set: 5.4 }, scope: { set: true } }]
  ]);
  add('muzzle', [
    ['mz_std', '기본 소염기', 0, '불꽃을 조금 흩어 주는 기본 부품.', LONG.filter(x => x !== 'launcher'), {}],
    ['mz_comp', '윗구멍 보정기', 400, '가스를 위로 뿜어 총구가 덜 들린다. 탄이 조금 더 퍼진다.', ['rifle', 'smg', 'sniper'], { recoil: .84, spread: 1.1 }],
    ['mz_brake', '세 칸 제퇴기', 750, '뒤로 밀리는 힘을 크게 줄인다. 불꽃과 소리가 커지고 겨누기가 느려진다.', ['rifle', 'smg', 'sniper'], { recoil: .74, adsSpd: .93, flash: { set: 1.5 } }],
    ['mz_sup', '고요 소음기', 900, '총소리가 작아지고 불꽃이 거의 안 보인다. 힘과 거리가 조금 줄어든다.', ['rifle', 'smg', 'shotgun', 'sniper'], { dmg: .94, range: .88, falloff: .88, recoil: .95, adsSpd: .92, flash: { set: .08 }, sil: { set: true } }],
    ['mz_choke', '조임 총구', 500, '산탄이 덜 퍼져 더 멀리 닿는다. 가까이서 여럿을 맞히기는 어렵다.', ['shotgun'], { spread: .72, ads: .72, falloff: 1.25, pellets: .9 }],
    ['mz_breach', '톱니 총구', 350, '들이받기 좋은 톱니 총구. 산탄이 넓게 퍼져 가까이서 강하다.', ['shotgun'], { dmg: 1.08, spread: 1.2, ads: 1.25, falloff: .8 }],
    ['nz_std', '기본 분사구', 0, '거리와 너비가 알맞은 분사구.', GAS, {}],
    ['nz_focus', '가는 분사구', 600, '줄기가 가늘고 멀리 나간다. 옆에 있는 적은 놓치기 쉽다.', GAS, { range: 1.25, spread: .7, ads: .7, dmg: .92 }],
    ['nz_wide', '부채꼴 분사구', 600, '넓게 뿌려 무리를 막는다. 닿는 거리가 짧다.', GAS, { range: .8, spread: 1.4, ads: 1.4, dmg: 1.12 }]
  ]);
  add('barrel', [
    ['br_std', '기본 총열', 0, '공장에서 나온 그대로의 총열.', LONG, {}],
    ['br_short', '짧은 총열', 500, '가볍고 좁은 곳에서 다루기 쉽다. 멀리 갈수록 약해지고 더 튄다.', LONG, { adsSpd: 1.14, swap: 1.1, move: 1.02, range: .78, falloff: .75, recoil: 1.1 }],
    ['br_long', '긴 총열', 800, '탄이 더 멀리 곧게 나간다. 무거워 겨누기가 느리다.', LONG, { range: 1.2, falloff: 1.3, ads: .85, dmg: 1.03, adsSpd: .86, swap: .92 }],
    ['br_heavy', '두꺼운 총열', 850, '무게로 흔들림을 눌러 준다. 걷는 속도가 줄어든다.', ['rifle', 'smg', 'sniper'], { recoil: .84, spread: .92, adsSpd: .9, move: .96 }]
  ]);
  add('grip', [
    ['gr_none', '없음', 0, '앞 손잡이를 달지 않는다.', ALL, {}],
    ['gr_vert', '곧은 손잡이', 350, '꽉 잡아 반동을 줄인다. 겨누기가 조금 느리다.', ALL, { recoil: .87, adsSpd: .95 }],
    ['gr_ang', '비스듬한 손잡이', 450, '손목이 편해 빨리 겨눈다. 서서 쏠 때 조금 더 퍼진다.', ALL, { adsSpd: 1.12, spread: 1.07 }],
    ['gr_stub', '짧은 손잡이', 300, '가볍게 반동을 줄인다. 꺼내는 속도가 살짝 느려진다.', ALL, { recoil: .94, swap: .96 }],
    ['gr_pod', '접이식 양각대', 700, '받침 무게가 반동을 크게 줄인다. 움직임이 느려진다.', ['rifle', 'sniper'], { recoil: .78, spread: .95, move: .94, adsSpd: .92 }]
  ]);
  add('mag', [
    ['mg_std', '기본 탄창', 0, '가장 믿음직한 기본 탄창.', ['rifle', 'smg', 'shotgun', 'sniper', 'launcher'], {}],
    ['mg_fast', '고리 달린 탄창', 400, '바닥 고리를 당겨 빨리 바꾼다. 탄이 조금 덜 들어간다.', ['rifle', 'smg', 'sniper'], { reload: .82, mag: .8 }],
    ['mg_ext', '늘린 탄창', 600, '탄이 더 들어간다. 길고 무거워 바꾸는 시간이 늘어난다.', ['rifle', 'smg', 'shotgun', 'sniper', 'launcher'], { mag: 1.5, reload: 1.12, adsSpd: .94 }],
    ['mg_drum', '둥근 탄창', 1300, '탄이 두 배. 아주 무거워 장전과 걸음이 느리다.', ['rifle', 'smg'], { mag: 2, reload: 1.38, adsSpd: .84, move: .95, swap: .88 }],
    ['cn_std', '기본 약제통', 0, '등록된 표준 크기의 약제통.', GAS, {}],
    ['cn_big', '큰 약제통', 700, '오래 뿌릴 수 있다. 무거워 걸음과 교체가 느리다.', GAS, { mag: 1.45, reload: 1.2, move: .94 }],
    ['cn_lite', '가벼운 약제통', 400, '금방 갈아 끼우고 몸이 가볍다. 빨리 떨어진다.', GAS, { mag: .72, reload: .78, move: 1.03 }]
  ]);
  add('stock', [
    ['st_std', '기본 개머리판', 0, '여섯 단계로 길이를 맞추는 기본 개머리판.', ALL, {}],
    ['st_light', '뼈대 개머리판', 450, '속을 비워 가볍다. 빨리 겨누지만 반동이 커진다.', ALL, { adsSpd: 1.12, move: 1.02, recoil: 1.1 }],
    ['st_heavy', '정밀 개머리판', 800, '볼 받침이 있어 총이 안정된다. 무겁고 꺼내기 느리다.', ALL, { recoil: .84, spread: .95, adsSpd: .91, swap: .9 }],
    ['st_fold', '접이식 개머리판', 550, '접었다 펴는 철 뼈대. 빨리 꺼내지만 오래 쏘면 흔들린다.', ALL, { swap: 1.25, adsSpd: 1.05, recoil: 1.07, ads: 1.1 }]
  ]);
  add('laser', [
    ['ls_none', '없음', 0, '옆 장치를 달지 않는다.', ALL, {}],
    ['ls_red', '빨간 레이저', 350, '겨누지 않고 쏠 때 덜 퍼진다. 무게 때문에 겨누기가 조금 느리다.', LONG, { spread: .82, adsSpd: .97, laser: { set: '#ff2a1e' } }],
    ['ls_green', '초록 레이저', 650, '밝은 곳에서도 점이 잘 보이고 덜 퍼진다. 더 무겁다.', LONG, { spread: .74, adsSpd: .93, laser: { set: '#39ff5a' } }],
    ['ls_lamp', '전술 조명', 400, '어두운 실내를 환히 비춘다. 조금 무거워 꺼내기 느리다.', ALL, { swap: .95, adsSpd: .98, lamp: { set: true } }]
  ]);
  add('camo', [
    ['cm_black', '공장 검정', 0, '기본 검은 마감.', ALL, {}],
    ['cm_khaki', '황토 먼지', 200, '마른 흙색을 뿌린 겉칠. 성능은 같다.', ALL, {}],
    ['cm_digi', '숲 디지털', 300, '작은 네모로 된 숲 무늬. 성능은 같다.', ALL, {}],
    ['cm_grey', '도심 회색', 300, '콘크리트 벽에 묻히는 무늬. 성능은 같다.', ALL, {}],
    ['cm_autumn', '낙엽 산악', 400, '마른 잎과 가지 무늬. 성능은 같다.', ALL, {}],
    ['cm_white', '겨울 붓칠', 500, '흰 칠을 거칠게 덧발라 벗겨진 자국이 보인다. 성능은 같다.', ALL, {}]
  ]);
  const BY = {}; for (const m of L) BY[m.id] = m;
  const GUNS = ['rifle', 'smg', 'shotgun', 'sniper', 'launcher', 'burner', 'cryo'];
  const fits = (gun, m) => !!m && (!m.fit || m.fit.indexOf(gun) >= 0);
  const choices = (gun, slot) => L.filter(m => m.slot === slot && fits(gun, m));
  const DEF = {}; for (const g of GUNS) { DEF[g] = {}; for (const s of SLOTS) { const c = choices(g, s); if (c.length) DEF[g][s] = g === 'sniper' && s === 'optic' ? 'op_x6' : c[0].id; } }
  // 빠진 칸은 기본으로, 맞지 않는 것은 기본으로 바꾼 깨끗한 kit
  function clean(gun, kit) { const o = { ...DEF[gun] }; if (kit) for (const s in o) if (kit[s] && BY[kit[s]] && BY[kit[s]].slot === s && fits(gun, BY[kit[s]])) o[s] = kit[s]; return o; }
  function valid(gun, kit) { if (!DEF[gun]) return false; for (const s in kit || {}) { if (!kit[s]) continue; const m = BY[kit[s]]; if (!m || m.slot !== s || !fits(gun, m)) return false; } return true; }
  const idOf = W => { if (W.id && DEF[W.id]) return W.id; if (typeof WEAPONS !== 'undefined') for (const g of GUNS) if (WEAPONS[g] === W) return g; return null; };
  function apply(W, kit, gun) {
    const g = gun || idOf(W), o = { adsSpd: 1, swap: 1, move: 1, flash: 1, sil: false, laser: null, lamp: false, ...W }; if (!g) return o; o.id = g; o.kit = clean(g, kit); o.optic = o.kit.optic || null;
    if (g === 'sniper' && o.kit.optic === 'op_iron') { o.scope = false; o.zoom = 1.5; o.ads = Math.max(o.ads, .002); }
    for (const s in o.kit) { const d = BY[o.kit[s]].d; for (const k in d) { const v = d[k]; if (typeof v === 'number') { if (typeof o[k] === 'number') o[k] *= v; } else if (v.add != null) o[k] = (o[k] || 0) + v.add; else o[k] = v.set; } }
    o.mag = Math.max(1, Math.round(o.mag)); o.pellets = Math.max(1, Math.round(o.pellets)); return o;
  }
  return { slots: SLOTS, slotName: SLOT_NAME, list: L, by: BY, guns: GUNS, choices, fits, default: DEF, clean, valid, apply };
})();
window.MODS = MODS;
