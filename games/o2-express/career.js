/* O₂ 익스프레스 · 2단계 데이터: 경력·기술, 트럭 매장·튜닝, 몸 상태, 돌발 사건, 백혈구 검문소 */
(function () {
  'use strict';
  const O2 = window.O2;
  const CR = O2.CR = {};

  /* ───────── 경력 · 기술 ───────── */
  CR.need = lv => 500 + lv * 350;                 // lv → lv+1 에 필요한 경험치
  CR.SKILLS = [
    {k: 'long',   icon: '🛣️', name: '장거리 운송', max: 3, desc: lv => lv ? '1.7km 넘는 일감 OK · 장거리 운임 +' + lv * 6 + '%' : '🔒 1.7km 넘는 일감 잠김'},
    {k: 'heavy',  icon: '🏋️', name: '무거운 화물', max: 3, desc: lv => lv ? '14t 넘는 화물 OK · 무게 운임 +' + lv * 5 + '%' : '🔒 14t 넘는 화물 잠김'},
    {k: 'care',   icon: '🥚', name: '섬세한 운반', max: 3, desc: lv => lv ? '포도당·아미노산 OK · 화물 손상 -' + lv * 20 + '%' : '🔒 깨지기 쉬운 포도당·아미노산 잠김'},
    {k: 'urgent', icon: '⚡', name: '급행 배송',   max: 3, desc: lv => lv ? '⚡급행 일감 OK · 급행 운임 +' + lv * 8 + '%' : '🔒 ⚡급행 일감 잠김'},
    {k: 'eco',    icon: '🍃', name: '에너지 절약', max: 3, desc: lv => lv ? 'ATP 소모 -' + lv * 10 + '%' : '기본 ATP 소모'},
  ];
  // 일감에 필요한 기술 (없으면 잠김)
  CR.needs = j => {
    const n = [];
    if (j.dist > 1700) n.push('long');
    if (j.w > 14) n.push('heavy');
    if (O2.CARGO[j.cargo].frag >= 0.3) n.push('care');
    if (j.urgent) n.push('urgent');
    return n;
  };
  CR.payK = (j, sk) => 1 + (j.dist > 1700 ? sk.long * 0.06 : 0) + (j.w > 14 ? sk.heavy * 0.05 : 0) + (j.urgent ? sk.urgent * 0.08 : 0);

  /* ───────── 트럭 · 튜닝 · 도색 ───────── */
  CR.MODELS = {
    ruby: {name: '루비 R1',    price: 0,     force: 1.0,  top: 1.0,  fuel: 1.0,  armor: 1.0,  desc: '처음 받은 믿음직한 적혈구 트럭'},
    hema: {name: '헤마 S6',    price: 14000, force: 1.18, top: 1.04, fuel: 0.92, armor: 0.9,  desc: '헤모글로빈 엔진을 6기통으로 · 힘과 연비 모두 좋아요'},
    oxy:  {name: '옥시 맥스 V8', price: 36000, force: 1.4, top: 1.1,  fuel: 1.02, armor: 0.72, desc: '최고급 · 오르막도 거침없고 튼튼해요'},
  };
  CR.TUNE = [
    {k: 'eng',   icon: '🔥', name: '엔진 출력',      max: 3, cost: l => 2500 * (l + 1), eff: l => '힘 +' + l * 7 + '%'},
    {k: 'mito',  icon: '🔋', name: '해당 효소 연비', max: 3, cost: l => 2000 * (l + 1), eff: l => 'ATP -' + l * 8 + '%'},
    {k: 'armor', icon: '🛡️', name: '세포막 강화',    max: 3, cost: l => 1800 * (l + 1), eff: l => '손상 -' + l * 12 + '%'},
  ];
  CR.PAINTS = [[0xe8283e, '진홍'], [0xff6a8a, '분홍'], [0x8a1a2a, '정맥 와인'], [0xffb02a, '빌리루빈 금색'], [0x3a6ad8, '청색증 파랑'], [0xf4f0f4, '백혈구 흰색']];
  CR.PAINT_COST = 400;
  CR.spec = (truck, sk) => {   // 차종 + 튜닝 + 기술 → 물리 배율
    const M = CR.MODELS[truck.model], t = truck.tune;
    return {force: M.force * (1 + t.eng * 0.07), top: M.top, fuel: M.fuel * (1 - t.mito * 0.08) * (1 - sk.eco * 0.1),
      armor: M.armor * (1 - t.armor * 0.12), care: 1 - sk.care * 0.2};
  };

  /* ───────── 몸 상태 (하루를 네 토막으로) ───────── */
  CR.BODY = {
    rest:  {icon: '😌', name: '휴식',      bpm: 64,  note: '몸이 쉬고 있어요 · 평소 운임', k: () => 1},
    meal:  {icon: '🍚', name: '식사 후 소화', bpm: 76, note: '포도당·아미노산 운임 +30%', k: (c) => (c === 'glucose' || c === 'amino') ? 1.3 : 1, more: ['glucose', 'amino']},
    run:   {icon: '🏃', name: '운동 중',    bpm: 118, note: '팔·다리로 가는 산소, 젖산 운임 +35%', k: (c, to) => (c === 'o2' && (to === 'arm' || to === 'leg')) || c === 'lactate' ? 1.35 : 1, more: ['o2', 'lactate']},
    study: {icon: '📚', name: '공부 집중',  bpm: 80,  note: '뇌로 가는 산소·포도당 운임 +35%', k: (c, to) => to === 'brain' ? 1.35 : 1, more: ['o2', 'glucose']},
    cold:  {icon: '🥶', name: '추워서 떨림', bpm: 88,  note: '근육으로 가는 산소·포도당 +25%', k: (c, to) => (to === 'arm' || to === 'leg') && (c === 'o2' || c === 'glucose') ? 1.25 : 1, more: ['o2', 'glucose']},
    detox: {icon: '🧪', name: '해독 중',    bpm: 70,  note: '요소·이산화탄소 운임 +30%', k: (c) => (c === 'urea' || c === 'co2') ? 1.3 : 1, more: ['urea', 'co2']},
  };
  CR.daySchedule = (seed) => {   // 08–11, 11–14, 14–17, 17–20(+야근)
    let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const pool = ['meal', 'run', 'study', 'cold', 'detox', 'rest'], out = [];
    out.push(r() < 0.6 ? 'meal' : 'study');
    while (out.length < 4) { const k = pool[Math.floor(r() * pool.length)]; if (k !== out[out.length - 1]) out.push(k); }
    if (r() < 0.5) out[2] = 'meal';   // 점심
    return out;
  };
  CR.bodyAt = (sched, time) => CR.BODY[sched[Math.max(0, Math.min(3, Math.floor((time - 480) / 180)))]];

  /* ───────── 돌발 사건 ───────── */
  CR.EVENTS = {
    clot:  {icon: '🩸', name: '혈전 발생',     dur: 150, note: L => L.name + '에 혈전이 생겨 길이 좁아졌어요 · 제한 30km/h · 내비가 돌아가는 길을 찾아요'},
    infec: {icon: '🦠', name: '감염 비상',     dur: 160, note: c => c.name + '에 세균 감염! 백혈구가 몰려 혼잡해요 · ' + c.name + '행 운임 +40%'},
    adren: {icon: '💥', name: '아드레날린 분비', dur: 70,  note: () => '깜짝 놀라 심장이 빨리 뛰어요! 모든 길 제한 속도 +10km/h'},
  };

  /* ───────── 백혈구 검문소 (과속·야간 전조등 단속) ───────── */
  CR.CHECK_LANES = ['경동맥', '대동맥', '하대정맥', '대퇴동맥', '간문맥', '쇄골하정맥', '신장동맥', '폐정맥'];
})();
