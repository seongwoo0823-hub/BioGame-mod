/* O₂ 익스프레스 · 데이터 (몸 속 도로망, 화물, 차량 수치) */
(function () {
  'use strict';
  const O2 = window.O2 = window.O2 || {};

  // 장기 = 도시(광장). 좌표 단위 m, x 오른쪽, z 아래(남쪽). r = 광장 반지름
  O2.CITIES = [
    {id: 'lung',   name: '폐',       en: 'LUNG',    x: -600, z: -950, r: 72, col: 0xff9fb4, svc: ['cargo', 'atp'],
      fact: '허파꽈리에서 이산화탄소를 내려놓고 산소를 실어요. 산소 일감은 폐에서만 나와요!'},
    {id: 'heart',  name: '심장',     en: 'HEART',   x: 0,    z: -800, r: 86, col: 0xff4a62, svc: ['cargo', 'atp', 'repair'],
      fact: '온몸으로 가는 길이 모두 모이는 중심 교차로. 박동에 맞춰 혈액을 밀어 보내요.'},
    {id: 'brain',  name: '뇌',       en: 'BRAIN',   x: 0,    z: -1500, r: 72, col: 0x9fb8ff, svc: ['cargo', 'atp'],
      fact: '몸무게의 2%지만 산소의 약 20%를 써요. 포도당도 가장 많이 필요한 곳이에요.'},
    {id: 'arm',    name: '팔 근육',  en: 'ARM',     x: 650,  z: -950, r: 70, col: 0xff8a6a, svc: ['cargo'],
      fact: '근육은 일할수록 산소를 많이 쓰고, 산소가 모자라면 젖산이 생겨요.'},
    {id: 'junc',   name: '복부 분기점', en: 'JUNCTION', x: 0, z: -250, r: 86, col: 0xffc06a, svc: ['atp'],
      fact: '대동맥이 여러 장기로 갈라지는 큰 분기점. 쉬어 가는 ATP 충전소가 있어요.'},
    {id: 'liver',  name: '간',       en: 'LIVER',   x: -560, z: -150, r: 72, col: 0xc0603a, svc: ['cargo', 'atp'],
      fact: '영양소를 저장하고 바꾸는 화학 공장. 젖산을 포도당으로, 암모니아를 요소로 바꿔요.'},
    {id: 'spleen', name: '비장',     en: 'SPLEEN',  x: 520,  z: -450, r: 70, col: 0xb07ad8, svc: ['cargo', 'repair'],
      fact: '낡은 적혈구를 걸러 내는 곳. 그래서 여기에 적혈구 정비소가 있어요.'},
    {id: 'kidney', name: '콩팥',     en: 'KIDNEY',  x: 560,  z: 60,   r: 70, col: 0xd86a7a, svc: ['cargo'],
      fact: '혈액을 걸러 요소 같은 노폐물을 오줌으로 내보내요.'},
    {id: 'gut',    name: '소장',     en: 'GUT',     x: -300, z: 300,  r: 72, col: 0xffb08a, svc: ['cargo'],
      fact: '융털에서 포도당·아미노산을 흡수해요. 여기서 나가는 피는 간문맥을 타고 간으로 먼저 가요.'},
    {id: 'leg',    name: '다리 근육', en: 'LEG',    x: 0,    z: 1000, r: 72, col: 0xff8a6a, svc: ['cargo', 'atp'],
      fact: '몸에서 가장 큰 근육들이 있는 곳. 달리면 산소가 엄청 필요해요.'},
  ];
  O2.CITY = {}; O2.CITIES.forEach((c, i) => { c.i = i; O2.CITY[c.id] = c; });

  // 혈관 = 일방통행 터널. [출발, 도착, 이름, 종류, 굽이 크기, 굽이 모양]
  // 쌍으로 된 길은 [A, B, A→B 이름, B→A 이름, A→B 종류, B→A 종류]
  O2.PAIRS = [
    ['heart', 'lung',   '폐동맥',     '폐정맥',     'pa',  'pv',   45, 1],
    ['heart', 'brain',  '경동맥',     '경정맥',     'art', 'vein', 55, 2],
    ['heart', 'arm',    '쇄골하동맥', '쇄골하정맥', 'art', 'vein', 40, 3],
    ['heart', 'junc',   '대동맥',     '하대정맥',   'art', 'vein', 30, 4],
    ['junc',  'liver',  '간동맥',     '간정맥',     'art', 'vein', 40, 5],
    ['junc',  'spleen', '비장동맥',   '비장정맥',   'art', 'vein', 45, 6],
    ['junc',  'kidney', '신장동맥',   '신장정맥',   'art', 'vein', 40, 7],
    ['junc',  'leg',    '대퇴동맥',   '대퇴정맥',   'art', 'vein', 70, 8],
  ];
  O2.SINGLES = [
    ['junc', 'gut',   '상장간막동맥', 'art',    40, 9],
    ['gut',  'liver', '간문맥',       'portal', 50, 10],
  ];
  // 길 종류: 이름, 제한 속도(km/h), 터널 색
  O2.ROAD = {
    art:    {name: '동맥',   limit: 80, wall: [0xd8344c, 0xff6a7c], note: '심장에서 나가는, 산소가 많은 피가 흐르는 길'},
    vein:   {name: '정맥',   limit: 60, wall: [0x5a3a8a, 0x8a5ab8], note: '심장으로 돌아가는, 이산화탄소가 많은 피가 흐르는 길'},
    pa:     {name: '폐동맥', limit: 70, wall: [0x4a3a9a, 0x7a64d0], note: '동맥이지만 산소가 적은 피가 폐로 가는 특별한 길'},
    pv:     {name: '폐정맥', limit: 70, wall: [0xe8304a, 0xff7a8a], note: '정맥이지만 산소를 가득 실은 피가 심장으로 가는 특별한 길'},
    portal: {name: '문맥',   limit: 50, wall: [0x8a4a6a, 0xc07a90], note: '소장에서 흡수한 영양소를 간으로 바로 나르는 길'},
  };

  // 화물: 출발지·도착지, 무게(t), 운임 배율, 깨지기 쉬움
  O2.CARGO = {
    o2:      {name: '산소',       icon: 'O₂',  col: 0xff3048, from: ['lung'], to: ['brain', 'arm', 'heart', 'liver', 'spleen', 'kidney', 'gut', 'leg'], w: [9, 15], rate: 1.0, frag: 0.2, model: 'tank',
      desc: '헤모글로빈 탱크에 실린 산소'},
    co2:     {name: '이산화탄소', icon: 'CO₂', col: 0x3a5ad8, from: ['brain', 'arm', 'heart', 'liver', 'spleen', 'kidney', 'gut', 'leg'], to: ['lung'], w: [7, 12], rate: 0.9, frag: 0.1, model: 'tank',
      desc: '조직에서 나온 이산화탄소 (폐로!)'},
    glucose: {name: '포도당',     icon: '🍬',  col: 0xffc83a, from: ['gut', 'liver'], to: ['brain', 'arm', 'leg', 'heart'], w: [10, 18], rate: 1.1, frag: 0.3, model: 'crate',
      desc: '세포 호흡의 연료 (육각 상자)'},
    lactate: {name: '젖산',       icon: '⚗️',  col: 0xff8a2a, from: ['arm', 'leg'], to: ['liver'], w: [8, 14], rate: 1.0, frag: 0.2, model: 'barrel',
      desc: '산소가 모자랄 때 근육에서 생긴 물질 (간에서 재활용)'},
    urea:    {name: '요소',       icon: '🧪',  col: 0x6ad86a, from: ['liver'], to: ['kidney'], w: [9, 16], rate: 1.05, frag: 0.1, model: 'tank',
      desc: '간에서 만든 노폐물 (콩팥으로)'},
    amino:   {name: '아미노산',   icon: '🧬',  col: 0xb06aff, from: ['gut'], to: ['liver', 'arm', 'leg'], w: [6, 12], rate: 1.15, frag: 0.5, model: 'crate',
      desc: '단백질 재료 (깨지기 쉬움!)'},
  };

  // 차량·물리 상수
  O2.TRUCK = {
    W: 2.5, L: 6.4, wheelbase: 4.2, rear: 1.4,       // 뒤차축에서 차 뒤끝까지
    mass: 8000, trailerMass: 6500,
    force: 46000, gears: [1.0, 0.78, 0.6, 0.48, 0.4, 0.34, 0.3, 0.27], top: [4, 7, 10.5, 14, 17.5, 21, 24, 26.5],
    reverseTop: 4.2, brake: 6.5, steerMax: 0.62,
  };
  O2.TRAILER = {L: 9.2, W: 2.5, back: 2.4, front: 1.2};  // 킹핀~뒤차축 9.2m, 차축 뒤로 2.4m, 킹핀 앞으로 1.2m
  O2.TUBE = {R: 7, cy: 5.37, half: 4.5, ring: 6};        // 터널 반지름, 중심 높이, 도로 반폭
  O2.PRICE = {atp: 5, repair: 12, tow: 600};
  O2.DAY = {start: 8 * 60, end: 20 * 60, hard: 23 * 60};  // 게임 시각(분). 실제 1초 = 게임 1분
  O2.HEM = '헴';
})();
