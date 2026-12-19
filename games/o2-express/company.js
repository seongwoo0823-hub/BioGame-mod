/* O₂ 익스프레스 · 3단계 데이터: 회사 · 기사 · 대출 · 업적 */
(function () {
  'use strict';
  const O2 = window.O2;
  const CO = O2.CO = {};

  CO.FOUND = 15000;        // 회사 세우기 (본사 차고지 = 심장, 기사 자리 3)
  CO.HUB = 18000;          // 차고지 하나 더 (기사 자리 +3)
  CO.SLOTS = 3;
  CO.loanMax = lv => 20000 + lv * 8000;
  CO.RATE = 0.02;          // 하루 이자
  CO.PAY = 0.12;           // 하루 자동 상환 비율

  const SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신'];
  const GIV = ['혈구', '산들', '헤나', '모아', '다온', '하람', '누리', '보라', '새봄', '한결', '도담', '아라', '빛나', '로운', '시온', '가온'];
  const PERS = ['꼼꼼해요', '빨리 달려요', '연비 운전을 해요', '주차를 잘해요', '밤 운전을 좋아해요', '늘 웃어요', '말수가 적어요', '길을 잘 알아요'];
  CO.candidate = (seed) => {
    let s = seed * 7919 + 104729; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const stars = Math.round((1 + r() * 3.2) * 10) / 10;
    return {id: 'd' + seed, name: SUR[Math.floor(r() * SUR.length)] + GIV[Math.floor(r() * GIV.length)], stars, pers: PERS[Math.floor(r() * PERS.length)],
      wage: Math.round((260 + stars * 170) / 10) * 10, truck: -1, days: 0, earned: 0, leg: null};
  };
  CO.hireFee = d => d.wage * 2;
  // 기사 한 명의 하루 (트럭 배율 force 반영)
  CO.simDay = (d, M, rnd) => {
    const jobs = Math.max(1, Math.floor(1 + d.stars * 0.5 + rnd() * 1.5));
    let rev = 0; for (let i = 0; i < jobs; i++) rev += 820 * (0.85 + d.stars * 0.07) * (0.9 + rnd() * 0.3) * (0.95 + (M.force - 1) * 0.4);
    const fuel = rev * 0.11 * M.fuel, repair = rnd() < 0.5 - d.stars * 0.08 ? Math.round(150 + rnd() * 350) : 0;
    const net = Math.round(rev - fuel - repair - d.wage);
    return {jobs, rev: Math.round(rev), fuel: Math.round(fuel), repair, wage: d.wage, net};
  };

  // 업적: [id, 아이콘, 이름, 설명, 보상(헴), 조건(G)]
  CO.ACH = [
    ['first',   '📦', '첫 배송',         '처음으로 화물을 배달했어요',          300,   G => G.stats.deliveries >= 1],
    ['d10',     '🚚', '초보 운송인',      '배송 10건',                          1000,  G => G.stats.deliveries >= 10],
    ['d50',     '🏅', '베테랑 적혈구',     '배송 50건',                          4000,  G => G.stats.deliveries >= 50],
    ['d100',    '👑', '혈류의 전설',      '배송 100건',                         10000, G => G.stats.deliveries >= 100],
    ['allCargo','🧺', '뭐든지 나른다',     '화물 6종을 모두 날라 봤어요',           2000,  G => Object.keys(O2.CARGO).every(k => (G.stats.cargo || {})[k])],
    ['allCity', '🗺️', '온몸 일주',        '장기 9곳에 모두 배달했어요',            2500,  G => O2.CITIES.filter(c => c.svc.includes('cargo')).every(c => (G.stats.cities || {})[c.id])],
    ['perfect5','🎯', '주차의 달인',       '정밀 주차 5번',                       1500,  G => (G.stats.perfect || 0) >= 5],
    ['clean10', '🥚', '흠집 하나 없이',     '화물 손상 없이 10번 배달',             2000,  G => (G.stats.clean || 0) >= 10],
    ['night',   '🌙', '야간 운송',         '밤 8시가 넘어 배달했어요',             500,   G => (G.stats.night || 0) >= 1],
    ['urgent5', '⚡', '총알 배송',         '급행 일감 5번',                       1500,  G => (G.stats.urgent || 0) >= 5],
    ['clot',    '🩸', '혈전도 못 막지',     '혈전 사건 중에 배달했어요',             800,   G => (G.stats.clot || 0) >= 1],
    ['lv5',     '⭐', 'Lv 5',             '레벨 5 달성',                         1000,  G => G.car.lv >= 5],
    ['lv10',    '🌟', 'Lv 10',            '레벨 10 달성',                        5000,  G => G.car.lv >= 10],
    ['truck2',  '🚛', '두 번째 트럭',       '트럭 2대 보유',                       1000,  G => G.garage.trucks.length >= 2],
    ['oxy',     '💎', '꿈의 트럭',         '옥시 맥스 V8 보유',                    2000,  G => G.garage.trucks.some(t => t.model === 'oxy')],
    ['tune3',   '🔧', '튜닝 마니아',       '부품 하나를 3단계까지',                 1000,  G => G.garage.trucks.some(t => t.tune.eng >= 3 || t.tune.mito >= 3 || t.tune.armor >= 3)],
    ['company', '🏢', '사장님',           '회사를 세웠어요',                      2000,  G => !!G.co.name],
    ['hire3',   '🧑‍🤝‍🧑', '작은 운송 회사',     '기사 3명 고용',                       4000,  G => G.co.drivers.length >= 3],
    ['bigday',  '💰', '대박 난 하루',       '하루 순수익 6,000헴',                  2000,  G => (G.stats.bestNet || 0) >= 6000],
    ['cleanDay','🛡️', '모범 운전사',       '벌금 없이 하루 3건 배달',               1000,  G => (G.stats.cleanDays || 0) >= 1],
    ['debtFree','🏦', '빚 청산',          '대출을 모두 갚았어요',                  1000,  G => (G.stats.repaid || 0) >= 1],
    ['rich',    '🤑', '헴 부자',          '가진 돈 100,000헴',                   0,     G => G.money >= 100000],
  ];

  // 라디오 DJ 멘트 (상식)
  CO.FACTS = [
    '적혈구 하나에는 헤모글로빈이 약 2억 7천만 개 들어 있대요.',
    '적혈구는 핵이 없어서 가운데가 오목한 원반 모양이에요. 그래서 산소를 더 많이 실어요!',
    '적혈구의 수명은 약 120일. 낡은 적혈구는 비장과 간에서 걸러져요.',
    '혈관을 모두 이으면 지구를 두 바퀴 반 돌 만큼 길대요. 약 10만 km!',
    '심장은 하루에 약 10만 번 뛰어요. 오늘도 수고해요, 심장!',
    '모세혈관은 적혈구가 한 줄로 겨우 지나갈 만큼 가늘어요.',
    '폐동맥에는 산소가 적은 피, 폐정맥에는 산소가 많은 피가 흘러요. 이름과 반대라 헷갈리죠?',
    '운동하면 근육이 산소를 더 많이 써서 심장이 빨리 뛰어요.',
    '이산화탄소는 대부분 혈장에 탄산수소 이온으로 녹아서 폐로 가요.',
    '간문맥은 소장에서 흡수한 영양소를 간으로 먼저 보내는 특별한 길이에요.',
    '콩팥은 하루에 약 180리터의 혈액을 걸러요.',
    '백혈구는 혈관 벽을 빠져나가 세균을 잡으러 가요. 검문소 백혈구님께 인사!',
    '혈소판은 상처가 나면 모여서 피를 굳혀요. 너무 많이 굳으면 혈전이 돼요.',
    '뇌는 몸무게의 2%인데 산소는 20%나 써요.',
    '젖산은 간으로 가서 다시 포도당이 돼요. 이걸 코리 회로라고 해요.',
  ];
})();
