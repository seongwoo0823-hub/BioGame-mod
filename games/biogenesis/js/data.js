/* BIOGENESIS — 데이터(캐릭터·몬스터·보스·아이템·시너지·챕터·업적·연구소)
 * 모든 이름·수치·설명은 BIOGENESIS 전용으로 새로 정한 것이다.
 * 거리 단위: 화면 픽셀(480×270 기준). 기획서의 사거리 240px = 내부 120px(화면 배율 2 기준).
 */
(() => {
  'use strict';
  const BG = window.BG;
  const D = BG.DATA = {};

  // ───────── 캐릭터 6종 ─────────
  // 기획서의 기본 수치(체력 6, 속도 3.2, 피해 1, 공격 간격 1.0초, 사거리 240px, 대시 1.5초)를 CELL-01에 그대로 적용.
  // 속도 1 = 초당 22px, 사거리 = 기획값 ÷ 2.
  D.CHARS = [
    {id: 'cell01', name: 'CELL-01', title: '균형형 원시 세포', spr: 'cell01', color: '#4fc6e4', playable: true,
      stat: {hp: 6, spd: 3.2, dmg: 1, interval: 1.0, range: 240, dash: 1.5},
      desc: '가장 처음 깨어난 세포. 모든 능력이 고르고, 세 가지 세포 기술을 쓴다.',
      skills: {q: '세포막 파동', e: '리소좀 폭탄', r: '유사 분열'}},
    {id: 'mito', name: 'MITO', title: '에너지 폭발형', color: '#e8804f', playable: false, unlock: '챕터 2 「미토콘드리아」에서 해금 예정',
      stat: {hp: 5, spd: 3.0, dmg: 1.3, interval: 1.1, range: 220, dash: 1.6}, desc: '에너지를 모았다가 한 번에 터뜨린다.'},
    {id: 'neuro', name: 'NEURO', title: '전기 속공형', color: '#ffe04a', playable: false, unlock: '챕터 5 「신경계」에서 해금 예정',
      stat: {hp: 4, spd: 3.8, dmg: .8, interval: .7, range: 260, dash: 1.2}, desc: '전기 신호처럼 빠르게 연쇄 공격한다.'},
    {id: 'immuno', name: 'IMMUNO', title: '방어 반격형', color: '#ff9ac0', playable: false, unlock: '챕터 4 「혈액·면역계」에서 해금 예정',
      stat: {hp: 8, spd: 2.8, dmg: 1, interval: 1.1, range: 200, dash: 1.8}, desc: '튼튼하고, 맞을수록 강해진다.'},
    {id: 'genome', name: 'GENOME', title: '변이 성장형', color: '#7e6ae0', playable: false, unlock: '챕터 3 「핵·유전체」에서 해금 예정',
      stat: {hp: 5, spd: 3.1, dmg: 1, interval: 1.0, range: 230, dash: 1.5}, desc: '레벨이 오를수록 변이 선택지가 늘어난다.'},
    {id: 'chloro', name: 'CHLORO', title: '회복 소환형', color: '#6ac030', playable: false, unlock: '모든 챕터 클리어 후 해금 예정',
      stat: {hp: 6, spd: 3.0, dmg: .9, interval: 1.0, range: 220, dash: 1.6}, desc: '빛 에너지로 체력을 되찾고 엽록 위성을 부린다.'},
  ];

  // ───────── 몬스터 (챕터 1: 세포질) ─────────
  // ai: chase 추적 / charger 돌진 / split 분열 / exploder 자폭 / ranged 원거리 / summoner 소환
  D.ENEMIES = {
    mbac: {name: '변이 세균', spr: 'mbac', hp: 1.8, spd: 38, dmg: 1, r: 6, ai: 'chase', xp: 1, coin: .25, desc: '유전자가 뒤틀린 세균. 무리 지어 쫓아온다.'},
    prot: {name: '단백질 포식체', spr: 'prot', hp: 3.6, spd: 30, dmg: 1, r: 8, ai: 'charger', xp: 2, coin: .35, desc: '먹잇감을 노려보다가 순식간에 돌진한다.'},
    slime: {name: '점액 괴물', spr: 'slime', hp: 4.2, spd: 22, dmg: 1, r: 8, ai: 'split', xp: 2, coin: .35, split: 'slimeS', desc: '쓰러뜨리면 작은 점액 두 마리로 갈라진다.'},
    slimeS: {name: '작은 점액', spr: 'slimeS', hp: 1.6, spd: 44, dmg: 1, r: 5, ai: 'chase', xp: 1, coin: .1, desc: '갈라진 점액 조각. 빠르다.'},
    vesi: {name: '폭발 소포', spr: 'vesi', hp: 1.5, spd: 52, dmg: 1, r: 6, ai: 'exploder', xp: 1, coin: .2, desc: '가까이 오면 부풀어 올라 터진다. 대시로 피하자.'},
    mbreak: {name: '세포막 파괴자', spr: 'mbreak', hp: 11, spd: 20, dmg: 1, r: 10, ai: 'ranged', xp: 4, coin: .7, special: true, desc: '껍질을 닫으면 피해를 덜 받는다. 세 발씩 쏜다.'},
    adiv: {name: '비정상 분열체', spr: 'adiv', hp: 12, spd: 16, dmg: 1, r: 11, ai: 'summoner', xp: 5, coin: .8, special: true, desc: '쉬지 않고 분열해 변이 세균을 낳는다.'},
  };
  D.BOSSES = {
    boss1: {name: '세포 분열 폭주체', sub: '중간 보스', spr: 'boss1', spr2: 'boss1r', hp: 150, r: 22, xp: 30, desc: '분열이 멈추지 않는 거대 세포. 방사 탄막, 돌진, 소환을 쓴다.'},
    boss2: {name: '비정상 분열 세포', sub: '챕터 1 최종 보스', spr: 'boss2', spr2: 'boss2r', hp: 340, r: 26, xp: 60, desc: '세포질을 오염시킨 근원. 방추사 나선탄과 염색체 광선을 쏜다.'},
  };

  // ───────── 패시브 아이템 31종 ─────────
  // r: 등급(1 흔함·2 드묾·3 희귀), m: 능력치 변화, f: 특수 효과 표시
  const P = (id, name, shape, color, r, desc, m, f) => ({id, name, shape, color, r, desc, m: m || {}, f: f || null});
  D.ITEMS = [
    P('mito', '미토콘드리아', 'oval', '#e8804f', 1, '공격력 +0.3', {dmg: .3}),
    P('atp', 'ATP 합성 효소', 'pump', '#ffd36e', 1, '공격 속도 +18%', {rate: .18}),
    P('ribo', '리보솜', 'dots', '#d8b060', 2, '투사체 +1 (부채꼴)', {shots: 1}),
    P('rer', '거친면 소포체', 'wave', '#4a7ab0', 1, '탄속 +25%, 사거리 +15%', {shotSpd: .25, range: .15}),
    P('golgi', '골지체', 'stack', '#7a62d0', 2, '관통 +1', {pierce: 1}),
    P('synapse', '시냅스 소포', 'bolt', '#ffe04a', 2, '20% 확률로 가까운 적에게 전류가 튄다', {}, 'chain'),
    P('myelin', '미엘린 수초', 'ring', '#f0e0c0', 1, '이동 속도 +12%, 탄속 +15%', {spd: .12, shotSpd: .15}),
    P('axon', '축삭 돌기', 'beam', '#9ff3ff', 1, '사거리 +25%', {range: .25}),
    P('lyso', '리소좀', 'drop', '#9dff6a', 1, '맞은 적이 산에 녹아 지속 피해', {}, 'acid'),
    P('perox', '퍼옥시좀', 'burst', '#c8ff7a', 2, '처치한 적 15%가 작게 폭발', {}, 'boom'),
    P('antibody', '항체', 'yshape', '#ff9ac0', 2, '정예·보스에게 피해 +40%', {}, 'elite'),
    P('cytokine', '사이토카인', 'spike', '#ff6a3a', 2, '4초마다 주변에 염증 파동', {}, 'ring'),
    P('macro', '대식세포 기억', 'mouth', '#c050a0', 2, '적 40마리 처치마다 체력 1 회복', {}, 'eat'),
    P('dna', 'DNA 이중 나선', 'helix', '#7e6ae0', 1, '기술 위력 +30%', {skill: .3}),
    P('crispr', '크리스퍼 가위', 'scissor', '#ff4ab0', 1, '치명타 확률 +10%', {crit: .1}),
    P('telo', '텔로머레이스', 'chrom', '#ffd0e0', 3, '쓰러지면 한 번 체력 2로 되살아난다', {}, 'revive'),
    P('centro', '중심체', 'orbit', '#9ff0c0', 2, '몸 주위를 도는 위성 2개', {}, 'orbit'),
    P('tubulin', '미세소관', 'cross', '#5ad0a0', 1, '투사체 크기 +, 넉백 +50%', {size: .3, knock: .5}),
    P('phage', '박테리오파지', 'phage', '#b0a0e0', 2, '함께 싸우는 파지 동료', {}, 'pet'),
    P('capsid', '캡시드 껍질', 'hexa', '#8ad0ff', 2, '20초마다 피해 1회 막는 보호막', {}, 'shield'),
    P('enzyme', '효소 촉매', 'swirl', '#9ad030', 1, '25% 확률로 독 피해', {}, 'poison'),
    P('capump', '칼슘 펌프', 'pump', '#a8d0ff', 1, '맞은 적이 잠시 느려진다', {}, 'slow'),
    P('aqua', '아쿠아포린', 'drop', '#5ab0c8', 1, '대시 재사용 -25%', {dash: -.25}),
    P('osmo', '삼투압 조절', 'ring', '#ff7a98', 1, '최대 체력 +1, 즉시 회복', {hp: 1}),
    P('flag', '편모', 'tail', '#f0c070', 1, '이동 속도 +15%', {spd: .15}),
    P('cilia', '섬모', 'hair', '#9ff3ff', 1, 'ATP 흡수 범위 +60%', {magnet: .6}),
    P('chloro', '엽록체 조각', 'leaf', '#6ac030', 1, '경험치 획득 +20%', {xp: .2}),
    P('histone', '히스톤 갑옷', 'shield', '#d8ccff', 2, '최대 체력 +1, 10% 확률로 피해 무시', {hp: 1, dodge: .1}),
    P('prion', '프리온 결정', 'star', '#ff8ac0', 2, '치명타 피해 ×2 → ×2.6', {critMul: .6}),
    P('histamine', '히스타민', 'burst', '#ff5a5a', 2, '체력 2 이하일 때 공격력 +50%', {}, 'rage'),
    P('mitosis', '분열 촉진 인자', 'split', '#de6e9e', 1, '유사 분열 충전 +40%', {charge: .4}),
  ];
  D.ITEM = Object.fromEntries(D.ITEMS.map(i => [i.id, i]));

  // ───────── 시너지 10종 (아이템 두 개 조합) ─────────
  D.SYNERGIES = [
    {id: 'oxphos', name: '산화적 인산화', need: ['mito', 'atp'], desc: '공격 속도 +20%, 공격력 +0.3', m: {rate: .2, dmg: .3}},
    {id: 'factory', name: '단백질 공장', need: ['ribo', 'golgi'], desc: '투사체 +1, 관통 +1', m: {shots: 1, pierce: 1}},
    {id: 'action', name: '활동 전위', need: ['synapse', 'axon'], desc: '전류 확률 50%, 두 번 튄다', m: {}},
    {id: 'digest', name: '세포 내 소화', need: ['lyso', 'perox'], desc: '산에 녹은 적은 반드시 폭발', m: {}},
    {id: 'energy', name: '에너지 순환', need: ['mito', 'chloro'], desc: '적 30마리마다 체력 1 회복', m: {}},
    {id: 'target', name: '표적 면역', need: ['antibody', 'cytokine'], desc: '염증 파동이 커지고 정예에게 2배', m: {}},
    {id: 'spindle', name: '방추사', need: ['centro', 'tubulin'], desc: '위성이 4개로 늘어난다', m: {}},
    {id: 'lysogen', name: '용원성 전환', need: ['phage', 'capsid'], desc: '파지 동료가 하나 더', m: {}},
    {id: 'inflame', name: '염증 반응', need: ['cytokine', 'histamine'], desc: '염증 파동 주기 4초 → 2.5초', m: {}},
    {id: 'osmorun', name: '삼투 질주', need: ['aqua', 'flag'], desc: '대시 경로에 산성 자국을 남긴다', m: {}},
  ];

  // ───────── 레벨업 강화(아이템 외) ─────────
  D.UPGRADES = [
    {id: 'u_hp', name: '세포막 강화', shape: 'ring', color: '#ff7a98', desc: '최대 체력 +1, 체력 1 회복', m: {hp: 1}},
    {id: 'u_dmg', name: '단백질 합성', shape: 'oval', color: '#e8804f', desc: '공격력 +15%', mul: {dmg: .15}},
    {id: 'u_rate', name: '대사 가속', shape: 'pump', color: '#ffd36e', desc: '공격 속도 +12%', m: {rate: .12}},
    {id: 'u_spd', name: '세포골격 정비', shape: 'tail', color: '#f0c070', desc: '이동 속도 +8%', m: {spd: .08}},
    {id: 'u_range', name: '수용체 확장', shape: 'beam', color: '#9ff3ff', desc: '사거리 +12%', m: {range: .12}},
    {id: 'u_crit', name: '돌연변이 유발', shape: 'scissor', color: '#ff4ab0', desc: '치명타 확률 +6%', m: {crit: .06}},
    {id: 'u_heal', name: '세포 재생', shape: 'leaf', color: '#6ac030', desc: '체력 2 회복', heal: 2},
    {id: 'sk_q', name: '세포막 파동 강화', shape: 'ring', color: '#4fc6e4', desc: '파동 범위 +20%, 피해 +40%', skill: 'q'},
    {id: 'sk_e', name: '리소좀 폭탄 강화', shape: 'drop', color: '#9dff6a', desc: '폭발 범위 +20%, 산성 웅덩이 강화', skill: 'e'},
    {id: 'sk_r', name: '유사 분열 강화', shape: 'split', color: '#de6e9e', desc: '분신 지속 +3초, 분신 공격력 +', skill: 'r'},
  ];

  // ───────── 챕터 (1은 플레이 가능, 2~5는 다음 단계) ─────────
  D.CHAPTERS = [
    {id: 1, name: '세포질', en: 'CYTOPLASM', music: 'ch1', ready: true,
      theme: {floor: '#1c1430', floor2: '#241a3e', floor3: '#16102a', gran: '#3a2c5e', wall: '#3c1e4a', wall2: '#2a1236', wallHi: '#6a3478', face: '#4a2458', faceDk: '#1e0c28', bg: '#0b0714', deep: '#1a0c26', fog: 'rgba(40,10,60,'},
      // 10단계 경로. 각 단계에서 고를 수 있는 구역 종류
      path: [['combat'], ['combat', 'elite'], ['treasure', 'event'], ['combat', 'shop'], ['midboss'], ['combat', 'elite'], ['heal', 'event'], ['combat', 'elite'], ['shop', 'treasure'], ['boss']],
      pool: [['mbac', 5], ['prot', 3], ['slime', 3], ['vesi', 2]], special: [['mbreak', 2], ['adiv', 1]],
      midboss: 'boss1', boss: 'boss2'},
    {id: 2, name: '미토콘드리아', en: 'MITOCHONDRIA', ready: false},
    {id: 3, name: '핵·유전체', en: 'NUCLEUS', ready: false},
    {id: 4, name: '혈액·면역계', en: 'BLOOD', ready: false},
    {id: 5, name: '신경계', en: 'NERVE', ready: false},
  ];
  D.ZONE = {
    combat: {name: '전투 구역', icon: 'spike', color: '#ff6a8a'},
    elite: {name: '정예 구역', icon: 'star', color: '#ffb040'},
    treasure: {name: '보물 구역', icon: 'hexa', color: '#ffe070'},
    event: {name: '이벤트 구역', icon: 'helix', color: '#7affd0'},
    shop: {name: '상점 구역', icon: 'dots', color: '#ff9a50'},
    heal: {name: '회복 구역', icon: 'leaf', color: '#7aff9a'},
    midboss: {name: '중간 보스', icon: 'split', color: '#ff4a6a'},
    boss: {name: '최종 보스', icon: 'chrom', color: '#ff2a5a'},
  };

  // ───────── 이벤트 ─────────
  D.EVENTS = [
    {id: 'altar', title: '변이 제단', text: '뒤틀린 유전 물질이 제단 위에서 빛난다. 손을 대면 무언가 변할 것 같다.',
      opts: [{t: '체력 1칸을 바치고 희귀 아이템을 얻는다', k: 'blood'}, {t: '단백질 15를 바치고 무작위 아이템을 얻는다', k: 'pay'}, {t: '그냥 지나간다', k: 'leave'}]},
    {id: 'branch', title: 'DNA 복제 분기', text: '복제 중인 DNA가 두 갈래로 갈라진다. 한쪽 가닥만 받아들일 수 있다.',
      opts: [{t: '공격 가닥: 공격력 +20%, 최대 체력 -1', k: 'atk'}, {t: '방어 가닥: 최대 체력 +2, 이동 속도 -5%', k: 'def'}, {t: '복제를 멈춘다', k: 'leave'}]},
    {id: 'memory', title: '고대 세포의 기억', text: '아주 오래된 세포의 흔적이 말을 건다. "생명은 에너지를 모으며 자랐다…"',
      opts: [{t: '기억을 듣는다 (경험치 크게 획득)', k: 'xp'}, {t: '기억을 흡수한다 (유전자 조각 +8)', k: 'gene'}]},
    {id: 'virus', title: '잠든 바이러스', text: '캡슐 안에 바이러스가 잠들어 있다. 깨우면 위험하지만 보상이 크다.',
      opts: [{t: '깨워서 싸운다 (정예 무리 + 보물)', k: 'fight'}, {t: '조용히 지나간다', k: 'leave'}]},
  ];

  // ───────── 연구소(영구 강화) — 유전자 조각으로 구매 ─────────
  D.LAB = [
    {id: 'hp', name: '세포막 두께', desc: '시작 최대 체력 +1', max: 2, cost: [20, 45]},
    {id: 'dmg', name: '효소 활성', desc: '공격력 +6%', max: 3, cost: [15, 30, 55]},
    {id: 'spd', name: '세포골격', desc: '이동 속도 +4%', max: 2, cost: [15, 35]},
    {id: 'magnet', name: '수용체 밀도', desc: 'ATP 흡수 범위 +25%', max: 2, cost: [10, 25]},
    {id: 'reroll', name: '유전자 재조합', desc: '레벨업 다시 뽑기 +1', max: 2, cost: [20, 40]},
    {id: 'coin', name: '단백질 저장', desc: '시작 단백질 +15', max: 2, cost: [12, 28]},
    {id: 'xp', name: '대사 효율', desc: '경험치 +8%', max: 3, cost: [15, 30, 50]},
  ];

  // ───────── 업적 ─────────
  D.ACH = [
    {id: 'first', name: '첫 번째 분열', desc: '첫 탐험을 시작했다'},
    {id: 'kill100', name: '세포질 청소부', desc: '한 번의 탐험에서 적 100마리 처치'},
    {id: 'mid', name: '폭주 진압', desc: '중간 보스 「세포 분열 폭주체」 처치'},
    {id: 'ch1', name: '세포질 정화', desc: '챕터 1 최종 보스 처치'},
    {id: 'nohit', name: '무결점 막', desc: '피해 없이 보스 처치'},
    {id: 'syn1', name: '공생의 시작', desc: '시너지를 처음 완성'},
    {id: 'syn3', name: '진화의 설계자', desc: '한 번의 탐험에서 시너지 3개 완성'},
    {id: 'lv10', name: '고등 세포', desc: '한 번의 탐험에서 레벨 10 달성'},
    {id: 'items8', name: '소기관 수집가', desc: '한 번의 탐험에서 아이템 8개 보유'},
    {id: 'rich', name: '단백질 부자', desc: '단백질 60개를 한 번에 보유'},
    {id: 'dash50', name: '세포질 질주', desc: '한 번의 탐험에서 대시 50회'},
    {id: 'clone', name: '나 그리고 나', desc: '유사 분열을 처음 사용'},
  ];
})();
