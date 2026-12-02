// 큐브 갤럭시: 환경 20종 · 자원 · 상상 생물 · 위험 15종 · 도구 20종 · 펫 30종
export const RARITY = [
  { id: 0, name: '흔함', col: '#a8b4c0', mul: 1 }, { id: 1, name: '드묾', col: '#5fcf7a', mul: 2 }, { id: 2, name: '희귀', col: '#4fa0ff', mul: 5 },
  { id: 3, name: '영웅', col: '#b07aff', mul: 12 }, { id: 4, name: '전설', col: '#ffb84a', mul: 30 },
];
// 채집 방식 12가지
export const KINDS = {
  mine: { name: '캐기', hp: 1.0, verb: '캐는 중' }, crystal: { name: '쪼개기', hp: 1.1, verb: '쪼개는 중' }, chop: { name: '베기', hp: 1.2, verb: '베는 중' },
  pick: { name: '따기', hp: 0.7, verb: '따는 중' }, pluck: { name: '뽑기', hp: 0.6, verb: '뽑는 중' }, catch: { name: '포획', hp: 0.8, verb: '잡는 중' },
  scoop: { name: '퍼 담기', hp: 0.9, verb: '퍼 담는 중' }, suck: { name: '빨아들이기', hp: 0.9, verb: '빨아들이는 중' }, melt: { name: '녹이기', hp: 1.0, verb: '녹이는 중' },
  orb: { name: '모으기', hp: 0.6, verb: '모으는 중' }, dig: { name: '파내기', hp: 1.1, verb: '파내는 중' }, charge: { name: '충전', hp: 1.0, verb: '충전하는 중' },
};
// 상상 생물 (포획 자원)
export const CREATURES = {
  jellybird: { name: '둥실해파리새', fly: 1.6, spd: 2.2 }, shellturtle: { name: '수정 등딱지 거북', spd: 0.9 }, boltfox: { name: '번개 여우', spd: 3.6 },
  lavasnail: { name: '용암 달팽이', spd: 0.7 }, cloudsheep: { name: '구름 양', fly: 0.8, spd: 1.6 }, windray: { name: '바람 가오리', fly: 1.4, spd: 3 },
  bubblewhale: { name: '거품 고래 새끼', fly: 1.2, spd: 1.4 }, gearbeetle: { name: '톱니 딱정벌레', spd: 2.4 }, candyslime: { name: '사탕 슬라임', spd: 1.8 },
  shadowmoth: { name: '그림자 나방', fly: 1.8, spd: 2.8 }, aurodeer: { name: '오로라 사슴', spd: 3.2 }, sporemole: { name: '포자 두더지', spd: 2.0 },
  frostbat: { name: '서리 펭귄박쥐', fly: 1.3, spd: 2.6 }, sandcrab: { name: '모래 집게벌레', spd: 2.6 }, emberpup: { name: '불씨 강아지풀', spd: 2.2 },
  glowfrog: { name: '형광 늪개구리', spd: 2.4 }, pearlfish: { name: '날치 진주어', fly: 0.9, spd: 2.8 }, mossyak: { name: '이끼 야크', spd: 1.4 },
};
// 환경 20종: g 땅 색 2개, r 바위, sky 우주색(위·아래), atmo 대기 입자, deco 장식, res [이름, 방식, 색, 기본희귀도, 생물/모양], hz 나올 수 있는 위험
export const BIOMES = [
  { id: 'ice', name: '얼음', g: ['#bfe8ff', '#e8f6ff'], r: '#8ac0e0', sky: ['#0a1430', '#2a4a7a'], atmo: 'snow', deco: ['icepillar', 'iceshard', 'snowrock'],
    res: [['얼음 결정', 'crystal', '#9ae0ff', 0], ['서리 이끼', 'pluck', '#c8f0ff', 0], ['냉동 블록', 'melt', '#d8f4ff', 1], ['서리 펭귄박쥐', 'catch', '#e8f0ff', 2, 'frostbat'], ['얼음 종', 'charge', '#a8f0ff', 3]], hz: ['icicle', 'blizzard', 'spikes', 'critter'] },
  { id: 'jungle', name: '정글', g: ['#3aa84a', '#5ac85a'], r: '#4a6a3a', sky: ['#081a10', '#1a4a3a'], atmo: 'mist', deco: ['jungletree', 'fern', 'vine'],
    res: [['거대 열매', 'pick', '#ff7a3a', 0], ['덩굴 줄기', 'chop', '#4a9a3a', 0], ['눈알 꽃', 'pluck', '#ff5aa8', 1], ['둥실해파리새', 'catch', '#ff9ad8', 2, 'jellybird'], ['숨 쉬는 버섯', 'suck', '#c8ff7a', 2]], hz: ['critter', 'gas', 'quicksand', 'acidrain'] },
  { id: 'volcano', name: '화산', g: ['#2a2224', '#3a2a2a'], r: '#1a1416', sky: ['#1a0606', '#5a1a0a'], atmo: 'ash', deco: ['basalt', 'lavacrack', 'smokestack'],
    res: [['흑요석', 'mine', '#3a2a4a', 0], ['용암 정수', 'scoop', '#ff5a1a', 1], ['용암 달팽이', 'catch', '#ff8a3a', 2, 'lavasnail'], ['화산 가스', 'suck', '#ff9a5a', 1], ['불의 심장석', 'crystal', '#ff3a2a', 3]], hz: ['lava', 'meteor', 'gas', 'spikes'] },
  { id: 'desert', name: '사막', g: ['#e8c87a', '#f2d890'], r: '#c8a060', sky: ['#1a1008', '#6a4a2a'], atmo: 'sand', deco: ['dune', 'cactus', 'sandrock'],
    res: [['사막 유리', 'crystal', '#ffe8a0', 0], ['모래 선인장', 'chop', '#7ab84a', 0], ['모래 집게벌레', 'catch', '#d8904a', 1, 'sandcrab'], ['묻힌 화석', 'dig', '#f0e8d8', 2], ['태양석', 'charge', '#ffd02a', 3]], hz: ['quicksand', 'flare', 'tornado', 'critter'] },
  { id: 'tundra', name: '툰드라', g: ['#8a9a7a', '#a8b090'], r: '#6a6a5a', sky: ['#0a1018', '#3a4a5a'], atmo: 'wind', deco: ['tundrarock', 'shrub', 'stone'],
    res: [['툰드라 이끼', 'pluck', '#9ab07a', 0], ['얼어붙은 열매', 'pick', '#c84a6a', 0], ['이끼 야크', 'catch', '#8a6a4a', 1, 'mossyak'], ['영구 동토 광석', 'mine', '#7a8a9a', 1], ['툰드라 뿔', 'dig', '#e8e0c8', 2]], hz: ['blizzard', 'critter', 'icicle'] },
  { id: 'glacier', name: '빙하', g: ['#e8f4ff', '#ffffff'], r: '#b8d8f0', sky: ['#060a20', '#2a3a6a'], atmo: 'snow', deco: ['crevasse', 'icepillar', 'seracs'],
    res: [['빙하 핵', 'melt', '#bfefff', 1], ['냉동 화석', 'dig', '#d8e8f0', 1], ['얼음 결정', 'crystal', '#9ae0ff', 0], ['푸른 얼음 광석', 'mine', '#5a9ad8', 2]], hz: ['blizzard', 'icicle', 'spikes'] },
  { id: 'ocean', name: '바다', g: ['#e8d8a0', '#f6e8b8'], r: '#8ab8c8', sky: ['#04142a', '#1a5a8a'], atmo: 'drops', water: true, deco: ['palm', 'coral', 'shell'],
    res: [['진주 조개', 'pick', '#f8f0ff', 1], ['해초', 'pluck', '#3ab89a', 0], ['날치 진주어', 'catch', '#7ad8ff', 2, 'pearlfish'], ['바닷물 정수', 'scoop', '#3aa8ff', 0], ['거품 산호', 'crystal', '#ff9ac8', 1]], hz: ['tide', 'critter', 'tornado'] },
  { id: 'fire', name: '불', g: ['#c84a2a', '#e8703a'], r: '#8a2a1a', sky: ['#200404', '#7a1a0a'], atmo: 'ember', deco: ['flamerock', 'burnbush', 'flametree'],
    res: [['불꽃 결정', 'crystal', '#ffb02a', 1], ['화염 꽃', 'pluck', '#ff5a2a', 0], ['불씨 강아지풀', 'catch', '#ffd06a', 1, 'emberpup'], ['타오르는 숯', 'mine', '#4a2a2a', 0], ['불기둥 가스', 'suck', '#ff7a3a', 2]], hz: ['lava', 'meteor', 'flare', 'efield'] },
  { id: 'wind', name: '바람', g: ['#c8e8d8', '#e0f4e8'], r: '#9ac0b0', sky: ['#081828', '#4a7a9a'], atmo: 'streak', deco: ['floatrock', 'bendtree', 'windmill'],
    res: [['바람 깃털', 'orb', '#ffffff', 0], ['구름 솜', 'pick', '#e8f0ff', 0], ['구름 양', 'catch', '#f8f8ff', 1, 'cloudsheep'], ['바람 가오리', 'catch', '#7ab8d8', 2, 'windray'], ['떠다니는 돌', 'mine', '#b8c8c0', 1]], hz: ['tornado', 'gravity', 'meteor'] },
  { id: 'storm', name: '번개', g: ['#5a4a8a', '#7a6aa8'], r: '#3a2a5a', sky: ['#0a0418', '#3a2a6a'], atmo: 'spark', deco: ['rodpillar', 'metalrock', 'zapvine'],
    res: [['전기석', 'charge', '#c8a8ff', 0], ['번개 병', 'charge', '#ffe85a', 2], ['번개 여우', 'catch', '#ffd84a', 2, 'boltfox'], ['전기 덩굴', 'chop', '#9a7aff', 1], ['자철광', 'mine', '#4a4a6a', 0]], hz: ['lightning', 'efield', 'tornado'] },
  { id: 'wave', name: '파도', g: ['#5ac8d8', '#8ae0e8'], r: '#3a8aa8', sky: ['#021020', '#0a4a6a'], atmo: 'drops', water: true, deco: ['waverock', 'coral', 'kelp'],
    res: [['파도 수정', 'crystal', '#7af0ff', 1], ['무지개 조개', 'pick', '#ffc8f0', 1], ['거품 고래 새끼', 'catch', '#9ad8ff', 3, 'bubblewhale'], ['소금 결정', 'mine', '#f0f8ff', 0], ['물보라 정수', 'scoop', '#5ad8ff', 0]], hz: ['tide', 'acidrain', 'lightning'] },
  { id: 'temperate', name: '온대활엽', g: ['#7ac85a', '#9ad86a'], r: '#8a8a7a', sky: ['#081420', '#3a6a9a'], atmo: 'pollen', deco: ['roundtree', 'flowerbed', 'stump'],
    res: [['도토리', 'pick', '#a8703a', 0], ['참나무 원목', 'chop', '#8a5a3a', 0], ['빛나는 고리 꽃', 'pluck', '#ffd8f0', 1], ['꿀 웅덩이', 'scoop', '#ffc83a', 1], ['노래하는 바위', 'mine', '#c8b8a8', 2]], hz: ['critter', 'acidrain', 'tornado'] },
  { id: 'evergreen', name: '상록수', g: ['#3a7a4a', '#4a8a58'], r: '#5a6a5a', sky: ['#04100c', '#1a3a3a'], atmo: 'needle', deco: ['pine', 'pinesmall', 'mossrock'],
    res: [['송진', 'scoop', '#ffb84a', 0], ['소나무 원목', 'chop', '#7a4a2a', 0], ['솔방울', 'pick', '#8a5a3a', 0], ['포자 두더지', 'catch', '#6a5a4a', 1, 'sporemole'], ['이끼 수정', 'crystal', '#7ae8a0', 2]], hz: ['critter', 'blizzard', 'icicle'] },
  { id: 'crystal', name: '수정', g: ['#d8c8f0', '#e8e0ff'], r: '#a898d8', sky: ['#0a0620', '#3a2a6a'], atmo: 'glitter', deco: ['spiralcrystal', 'crystalspike', 'prism'],
    res: [['무지개 수정', 'crystal', '#ff9aff', 1], ['수정 등딱지 거북', 'catch', '#c8e8ff', 2, 'shellturtle'], ['빛 구슬', 'orb', '#fff8a0', 1], ['프리즘 광석', 'mine', '#a8f0ff', 0], ['공명 결정', 'charge', '#d8a8ff', 3]], hz: ['spikes', 'efield', 'gravity'] },
  { id: 'mushroom', name: '버섯', g: ['#8a6a9a', '#a888b8'], r: '#6a4a7a', sky: ['#10061a', '#4a2a4a'], atmo: 'spore', deco: ['giantshroom', 'tinyshroom', 'puffball'],
    res: [['버섯 갓', 'chop', '#e85a5a', 0], ['균사 덩이', 'pluck', '#f0e8d8', 0], ['포자 가스', 'suck', '#c8ff9a', 1], ['포자 두더지', 'catch', '#8a6a5a', 1, 'sporemole'], ['발광 균핵', 'dig', '#9affc8', 2]], hz: ['gas', 'critter', 'quicksand'] },
  { id: 'swamp', name: '독 늪', g: ['#5a7a3a', '#6a8a42'], r: '#3a4a2a', sky: ['#060a04', '#2a3a1a'], atmo: 'bubble', deco: ['deadtree', 'reeds', 'bubblepool'],
    res: [['늪 가스', 'suck', '#b8e85a', 0], ['형광 이끼', 'pluck', '#7aff5a', 0], ['형광 늪개구리', 'catch', '#5aff9a', 1, 'glowfrog'], ['독 진흙', 'scoop', '#6a8a3a', 0], ['늪지 화석', 'dig', '#c8c8a8', 2]], hz: ['gas', 'quicksand', 'acidrain', 'critter'] },
  { id: 'aurora', name: '오로라', g: ['#1a2a4a', '#24365a'], r: '#3a4a6a', sky: ['#020614', '#0a2a3a'], atmo: 'aurora', deco: ['aurorapillar', 'glowrock', 'icebell'],
    res: [['오로라 조각', 'orb', '#7affd8', 1], ['오로라 사슴', 'catch', '#a8ffe8', 3, 'aurodeer'], ['별빛 이끼', 'pluck', '#c8a8ff', 1], ['밤하늘 광석', 'mine', '#2a3a6a', 0], ['극광 결정', 'crystal', '#5affb8', 2]], hz: ['efield', 'lightning', 'gravity'] },
  { id: 'metal', name: '금속', g: ['#9aa4b0', '#b8c0c8'], r: '#6a7480', sky: ['#060810', '#2a3040'], atmo: 'dust', deco: ['gearrock', 'pipe', 'boltpile'],
    res: [['철광석', 'mine', '#7a8494', 0], ['톱니 꽃', 'pluck', '#c8d0d8', 1], ['톱니 딱정벌레', 'catch', '#5a6a7a', 1, 'gearbeetle'], ['수은 웅덩이', 'scoop', '#d8e0e8', 2], ['합금 결정', 'crystal', '#e8f0ff', 2]], hz: ['efield', 'spikes', 'critter', 'meteor'] },
  { id: 'candy', name: '사탕', g: ['#ffb0d0', '#ffd0e4'], r: '#e888b8', sky: ['#1a0618', '#6a2a5a'], atmo: 'sugar', deco: ['lollitree', 'candycane', 'gumdrop'],
    res: [['사탕 결정', 'crystal', '#ff7ab8', 0], ['솜사탕', 'pick', '#ffe0f0', 0], ['사탕 슬라임', 'catch', '#ff9aff', 1, 'candyslime'], ['시럽 웅덩이', 'scoop', '#ff5a8a', 1], ['젤리 광석', 'mine', '#9ae8ff', 2]], hz: ['critter', 'acidrain', 'gravity'] },
  { id: 'abyss', name: '심연', g: ['#14101c', '#1c1626'], r: '#2a2238', sky: ['#000000', '#0a0418'], atmo: 'glow', deco: ['glowplant', 'blackrock', 'glowtube'],
    res: [['발광 진주', 'orb', '#7af0ff', 1], ['그림자 열매', 'pick', '#5a3a8a', 1], ['그림자 나방', 'catch', '#3a2a5a', 2, 'shadowmoth'], ['어둠 결정', 'crystal', '#8a5aff', 2], ['심연 가스', 'suck', '#5a3aff', 3]], hz: ['gravity', 'critter', 'gas', 'efield'] },
];
// 위험 15종
export const HAZARDS = {
  lava: { name: '용암 분출', dmg: 26, col: '#ff5a1a' }, meteor: { name: '유성우', dmg: 32, col: '#ffb04a' }, lightning: { name: '낙뢰', dmg: 30, col: '#ffe85a' },
  blizzard: { name: '눈보라', dmg: 6, col: '#e8f6ff' }, tornado: { name: '떠도는 회오리', dmg: 18, col: '#c8e0e8' }, gas: { name: '독가스 구름', dmg: 8, col: '#9aff5a' },
  quicksand: { name: '유사', dmg: 5, col: '#d8a860' }, tide: { name: '해일', dmg: 22, col: '#5ac8ff' }, acidrain: { name: '산성비', dmg: 5, col: '#c8ff5a' },
  critter: { name: '사나운 토착 생물', dmg: 14, col: '#ff6a6a' }, spikes: { name: '수정 가시', dmg: 24, col: '#c8a8ff' }, icicle: { name: '떨어지는 고드름', dmg: 22, col: '#bfe8ff' },
  flare: { name: '태양 플레어', dmg: 30, col: '#ffd84a' }, gravity: { name: '중력 우물', dmg: 10, col: '#8a5aff' }, efield: { name: '전기장', dmg: 16, col: '#7ad8ff' },
};
// 도구 20종: 모두 초당 채집량(dmg × 대상 수 ÷ 간격)이 약 24가 되도록
export const TOOLS = [
  { id: 'pick', name: '곡괭이', mode: 'melee', dmg: 9, cd: 0.38, range: 1.9, arc: 70, n: 1, price: 0, desc: '짧고 빠르게 하나씩.' },
  { id: 'hammer', name: '대형 망치', mode: 'slam', dmg: 22, cd: 1.6, range: 2.6, arc: 360, n: 99, price: 600, desc: '느리지만 주변을 한꺼번에.' },
  { id: 'laser', name: '레이저 드릴', mode: 'beam', dmg: 2.4, cd: 0.1, range: 6, arc: 30, n: 1, price: 900, desc: '중거리 한 대상에 계속 쏜다.' },
  { id: 'vacuum', name: '진공 흡입기', mode: 'cone', dmg: 1.0, cd: 0.1, range: 4.5, arc: 70, n: 99, price: 1200, desc: '앞쪽 여러 개를 약하게, 조각도 빨아들인다.' },
  { id: 'net', name: '그물 발사기', mode: 'proj', dmg: 12, cd: 0.5, range: 11, arc: 20, n: 1, speed: 22, price: 1500, desc: '멀리 쏘는 그물. 빠른 생물도 잡는다.' },
  { id: 'boomer', name: '부메랑', mode: 'boomer', dmg: 8, cd: 0.9, range: 8, arc: 10, n: 99, speed: 16, price: 1800, desc: '갈 때 한 번, 올 때 한 번.' },
  { id: 'whip', name: '에너지 채찍', mode: 'line', dmg: 10, cd: 0.7, range: 5.5, arc: 12, n: 99, price: 2200, desc: '앞쪽 일직선을 모두 때린다.' },
  { id: 'scythe', name: '큰 낫', mode: 'melee', dmg: 12, cd: 0.9, range: 2.6, arc: 180, n: 99, price: 2600, desc: '앞쪽 반원을 크게 휘두른다.' },
  { id: 'drone', name: '도우미 드론', mode: 'drone', dmg: 6, cd: 0.25, range: 5, arc: 360, n: 1, price: 3200, desc: '가만히 있어도 주변을 알아서 캔다.' },
  { id: 'sonic', name: '음파 증폭기', mode: 'pulse', dmg: 9, cd: 1.0, range: 4.2, arc: 360, n: 99, price: 3800, desc: '퍼져 나가는 고리.' },
  { id: 'magnet', name: '자석 장갑', mode: 'pull', dmg: 2.0, cd: 0.1, range: 5.5, arc: 50, n: 1, price: 4400, desc: '끌어당기면서 채집한다.' },
  { id: 'plasma', name: '플라즈마 총', mode: 'proj', dmg: 5, cd: 0.2, range: 14, arc: 15, n: 1, speed: 30, price: 5200, desc: '가장 멀리 연사한다.' },
  { id: 'icicle', name: '얼음 송곳', mode: 'pierce', dmg: 11, cd: 0.8, range: 10, arc: 10, n: 99, speed: 20, price: 6000, desc: '일직선으로 뚫고 지나간다.' },
  { id: 'saw', name: '회전 톱', mode: 'grind', dmg: 3.2, cd: 0.12, range: 1.7, arc: 90, n: 1, price: 7000, desc: '붙어서 갈아낸다.' },
  { id: 'hook', name: '갈고리', mode: 'hook', dmg: 14, cd: 0.6, range: 9, arc: 20, n: 1, speed: 26, price: 8000, desc: '멀리 있는 자원을 당겨 온다.' },
  { id: 'bomb', name: '채집 폭탄', mode: 'bomb', dmg: 20, cd: 1.4, range: 7, arc: 360, n: 99, price: 9500, desc: '던진 곳 주변이 터진다.' },
  { id: 'twister', name: '회오리 장치', mode: 'twister', dmg: 4, cd: 1.6, range: 8, arc: 360, n: 99, speed: 6, price: 11000, desc: '굴러가는 소용돌이가 휩쓴다.' },
  { id: 'saber', name: '광선 검', mode: 'combo', dmg: 8, cd: 0.32, range: 2.2, arc: 120, n: 2, price: 13000, desc: '빠른 3연타.' },
  { id: 'chain', name: '연쇄 번개', mode: 'chain', dmg: 8, cd: 0.8, range: 7, arc: 60, n: 4, price: 15000, desc: '최대 4개에 튕긴다.' },
  { id: 'gravorb', name: '중력 구슬', mode: 'place', dmg: 3, cd: 0.3, range: 3.4, arc: 360, n: 99, price: 18000, desc: '바닥에 두면 주변을 계속 캔다.' },
];
export const toolUpCost = (lv, base) => Math.round((80 + base * 0.15) * Math.pow(1.35, lv));
export const toolUpRate = (lv) => 1 / Math.pow(1.2, lv);
export const toolMul = (lv) => 1 + lv * 0.12;
// 펫 30종 (능력 10가지를 종마다 다르게)
export const PET_ABIL = {
  auto: { name: '자동 채집', unit: '초당', base: 6, per: 1.2 }, magnet: { name: '조각 끌어오기', unit: 'm', base: 5, per: 0.6 }, speed: { name: '이동 속도', unit: '%', base: 12, per: 3 },
  shield: { name: '위험 피해 감소', unit: '%', base: 15, per: 3 }, lucky: { name: '희귀 조각 확률', unit: '%', base: 10, per: 2.5 }, coin: { name: '별가루 보너스', unit: '%', base: 15, per: 4 },
  scout: { name: '자원 위치 표시', unit: '개', base: 3, per: 1 }, heal: { name: '보호막 회복', unit: '초당', base: 2, per: 0.5 }, slow: { name: '위험 늦추기', unit: '%', base: 15, per: 3 },
  double: { name: '두 배 수확', unit: '%', base: 10, per: 2.5 },
};
const P = (fam, id, name, abil, price, look) => ({ fam, id, name, abil, price, look });
export const PETS = [
  P('dog', 'shiba', '시바견', 'speed', 800, { a: '#e8a050', b: '#fff4e0', ear: 'up', tail: 'curl', s: 0.9 }), P('dog', 'retriever', '리트리버', 'magnet', 1200, { a: '#e8c070', b: '#f6e0b0', ear: 'flop', tail: 'long', s: 1.1 }),
  P('dog', 'husky', '허스키', 'shield', 1600, { a: '#6a7a8a', b: '#ffffff', ear: 'up', tail: 'bush', s: 1.05, mask: 1 }), P('dog', 'dachs', '닥스훈트', 'scout', 1400, { a: '#8a4a2a', b: '#a86a3a', ear: 'flop', tail: 'thin', s: 0.8, long: 1 }),
  P('dog', 'corgi', '웰시코기', 'coin', 2000, { a: '#e8904a', b: '#ffffff', ear: 'big', tail: 'stub', s: 0.85, short: 1 }), P('dog', 'poodle', '푸들', 'heal', 2400, { a: '#f0e8f0', b: '#ffffff', ear: 'fluff', tail: 'pom', s: 0.9, fluff: 1 }),
  P('dog', 'beagle', '비글', 'lucky', 2800, { a: '#a86a3a', b: '#ffffff', ear: 'flop', tail: 'long', s: 0.9, patch: '#2a2a2a' }), P('dog', 'dalma', '달마시안', 'double', 3600, { a: '#ffffff', b: '#ffffff', ear: 'flop', tail: 'thin', s: 1.05, spots: '#1a1a1a' }),
  P('dog', 'shepherd', '셰퍼드', 'slow', 4200, { a: '#3a2a1a', b: '#c88a4a', ear: 'up', tail: 'bush', s: 1.15 }), P('dog', 'samoyed', '사모예드', 'auto', 5000, { a: '#ffffff', b: '#f6f0e8', ear: 'up', tail: 'curl', s: 1.1, fluff: 1 }),
  P('cat', 'korshort', '코리안 숏헤어', 'coin', 700, { a: '#c8a070', b: '#a87a4a', stripe: '#7a5a3a', s: 0.85 }), P('cat', 'persian', '페르시안', 'heal', 1500, { a: '#f0e8e0', b: '#ffffff', fluff: 1, s: 0.95, flat: 1 }),
  P('cat', 'siamese', '샴', 'speed', 1300, { a: '#f0e0c8', b: '#4a3a3a', point: 1, s: 0.85 }), P('cat', 'russian', '러시안 블루', 'lucky', 1900, { a: '#7a8a9a', b: '#8a9aaa', s: 0.85, eye: '#5aff8a' }),
  P('cat', 'scottish', '스코티시 폴드', 'shield', 2300, { a: '#d8d0c8', b: '#a8a098', earfold: 1, s: 0.9 }), P('cat', 'mainecoon', '메인쿤', 'auto', 3800, { a: '#8a6a4a', b: '#c8a880', stripe: '#4a3a2a', fluff: 1, s: 1.2, tuft: 1 }),
  P('cat', 'bengal', '벵갈', 'double', 3400, { a: '#e8b060', b: '#f6d8a0', spots: '#5a3a1a', s: 0.95 }), P('cat', 'sphynx', '스핑크스', 'scout', 2600, { a: '#f0c8b8', b: '#e8b0a0', s: 0.85, bigear: 1 }),
  P('cat', 'calico', '삼색 고양이', 'magnet', 1700, { a: '#ffffff', b: '#e89040', patch: '#2a2a2a', s: 0.85 }), P('cat', 'blackcat', '검은 고양이', 'slow', 4400, { a: '#1a1a24', b: '#2a2a34', s: 0.9, eye: '#ffd84a' }),
  P('bird', 'parrot', '앵무새', 'coin', 1000, { a: '#3ac85a', b: '#ffd84a', c: '#ff4a4a', s: 0.8, crest: 0 }), P('bird', 'owl', '부엉이', 'scout', 1800, { a: '#8a6a4a', b: '#e8d8b8', c: '#ffd84a', s: 0.9, horns: 1 }),
  P('bird', 'penguin', '펭귄', 'shield', 2000, { a: '#2a2a3a', b: '#ffffff', c: '#ffb84a', s: 0.85, walk: 1 }), P('bird', 'flamingo', '홍학', 'lucky', 2600, { a: '#ff8ab0', b: '#ffb0c8', c: '#2a2a2a', s: 1.0, legs: 1 }),
  P('bird', 'peacock', '공작', 'double', 4600, { a: '#2a6ad8', b: '#3ab8a8', c: '#d8b04a', s: 1.0, fan: 1 }), P('bird', 'eagle', '독수리', 'speed', 3000, { a: '#5a3a2a', b: '#ffffff', c: '#ffc83a', s: 1.05 }),
  P('bird', 'canary', '카나리아', 'heal', 1200, { a: '#ffe04a', b: '#fff08a', c: '#ff9a3a', s: 0.7 }), P('bird', 'crow', '까마귀', 'magnet', 1600, { a: '#1a1a24', b: '#2a2a3a', c: '#3a3a4a', s: 0.85 }),
  P('bird', 'toucan', '큰부리새', 'auto', 4000, { a: '#1a1a24', b: '#ffffff', c: '#ff8a2a', s: 0.9, bigbeak: 1 }), P('bird', 'hummingbird', '벌새', 'slow', 3200, { a: '#3ad8a8', b: '#c83a8a', c: '#2a2a2a', s: 0.6 }),
];
export const petUpCost = (lv, base) => Math.round((60 + base * 0.2) * Math.pow(1.4, lv));
export const petUpRate = (lv) => 1 / Math.pow(1.4, lv);
export const petVal = (pet, lv) => { const A = PET_ABIL[pet.abil]; return +(A.base + A.per * lv).toFixed(1); };

// 결정적 난수
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const SY1 = ['카', '루', '미', '토', '세', '바', '노', '키', '라', '제', '피', '오', '벨', '탄', '수', '리', '크', '아', '데', '모'];
const SY2 = ['스', '온', '라', '스크', '로', '닉', '아', '렌', '시', '트', '반', '르', '달', '움', '케', '린'];
export function planetName(r) { return SY1[Math.floor(r() * SY1.length)] + SY2[Math.floor(r() * SY2.length)] + (r() < 0.5 ? SY1[Math.floor(r() * SY1.length)] : '') + '-' + Math.floor(r() * 900 + 100); }
/** 행성 요약(카드용): 번호 n, 시드 */
export function planetInfo(n, seed) {
  const r = rng(seed * 7919 + n * 104729);
  const biome = BIOMES[Math.floor(r() * BIOMES.length)];
  const nh = Math.min(biome.hz.length, 1 + Math.floor(r() * Math.min(4, 1 + n / 3)));
  const hz = [...biome.hz].sort(() => r() - 0.5).slice(0, nh);
  const R = 12 + Math.floor(r() * 6) + Math.min(4, Math.floor(n / 6));
  const nres = 3 + Math.floor(r() * (biome.res.length - 2));
  const res = [...biome.res].sort(() => r() - 0.5).slice(0, Math.min(biome.res.length, nres));
  return { n, seed, biome, hz, R, res, name: planetName(r), rare: Math.min(4, Math.floor(nh * 0.8 + n / 8)) };
}

// ================================================================= v2: 수트 12종
const SU = (id, name, price, suit, trim, dark, visor, helm, pack, desc) => ({ id, name, price, suit, trim, dark, visor, helm, pack, desc });
export const SUITS = [
  SU('basic', '기본 탐사복', 0, '#f2f4f8', '#ff8a3a', '#3a4258', '#3a8aff', 'round', 'tank', '처음 받은 튼튼한 흰 탐사복.'),
  SU('mars', '화성 주황', 900, '#ff9a4a', '#ffffff', '#5a3a2a', '#ffd25a', 'round', 'tank', '붉은 먼지에 강한 주황 수트.'),
  SU('deep', '심해 청록', 1600, '#2ab8a8', '#ffe85a', '#1a3a4a', '#7affd8', 'square', 'jet', '깊은 바다 압력도 견디는 잠수복.'),
  SU('jungle', '정글 위장', 2400, '#5a8a3a', '#c8a85a', '#2a3a1a', '#9aff5a', 'antenna', 'pack', '풀숲에 숨는 얼룩 위장복.'),
  SU('polar', '극지 흰색', 3200, '#ffffff', '#5ac8ff', '#8aa4c0', '#bfefff', 'round', 'tank', '눈보라 속에서도 따뜻한 털 안감.'),
  SU('magma', '용암 흑적', 4500, '#2a1a1a', '#ff4a1a', '#141010', '#ff8a3a', 'horn', 'jet', '용암 열을 막는 검붉은 갑주.'),
  SU('star', '별빛 보라', 6000, '#7a5aff', '#ffd8ff', '#2a1a5a', '#ff9aff', 'fin', 'wing', '별가루로 짠 반짝이는 수트.'),
  SU('noble', '황금 귀족', 8500, '#ffd25a', '#ffffff', '#8a5a1a', '#5ac8ff', 'crown', 'pack', '은하 귀족만 입는 금빛 예복.'),
  SU('neon', '네온 사이버', 11000, '#1a1a2a', '#3affe8', '#0a0a14', '#ff3aa8', 'square', 'jet', '어둠 속에서 빛나는 줄무늬.'),
  SU('pirate', '우주 해적', 14000, '#5a2a2a', '#ffd25a', '#2a1414', '#ff5a5a', 'horn', 'pack', '전설의 해적선장 외투.'),
  SU('knight', '은하 기사', 18000, '#c8d0e0', '#4a7aff', '#4a5468', '#7af0ff', 'fin', 'wing', '은하를 지키는 기사 갑옷.'),
  SU('rainbow', '무지개', 25000, '#ff7ab8', '#7affd8', '#5a3a8a', '#ffe85a', 'antenna', 'wing', '색이 흐르는 특별한 수트.'),
];

// ================================================================= v2: 우주선 강화 룰렛 (3줄 × 22종)
// 희귀도 0~4 + 5 = 최종(★). 칸마다 뽑힐 무게. 최종은 한 줄에 약 25만 분의 1
export const ROUL_W = [40, 25, 12, 4, 0.8, 0.002];
export const ROUL_RAR = [
  { name: '흔함', col: '#a8b4c0' }, { name: '드묾', col: '#5fcf7a' }, { name: '희귀', col: '#4fa0ff' }, { name: '영웅', col: '#b07aff' }, { name: '전설', col: '#ffb84a' }, { name: '최종', col: '#ff4a8a' },
];
export const MAT_PTS = [1, 3, 8, 25, 80, 6000]; // 재료 하나가 주는 강화 점수
const RI = (id, name, rar, ic, b = {}) => ({ id, name, rar, ic, b });
// 보너스 종류: yield 채집량% · dust 별가루% · speed 이동% · magnet 끌어오기m · shield 피해감소% · luck 희귀%· ticket 티켓 추가% · auto 자동채집 속도%
export const REELS = [
  { id: 'mat', name: '재료', ic: 'cube', items: [
    RI('m_bolt', '녹슨 볼트', 0, 'gear'), RI('m_plate', '철판 조각', 0, 'cube'), RI('m_wire', '구리 전선', 0, 'chain'), RI('m_glass', '강화 유리', 0, 'cube'), RI('m_foam', '단열 폼', 0, 'cube'), RI('m_tape', '우주 테이프', 0, 'cube'), RI('m_spring', '스프링', 0, 'gear'),
    RI('m_chip', '회로 칩', 1, 'robot'), RI('m_alloy', '경량 합금', 1, 'cube'), RI('m_coil', '전자기 코일', 1, 'magnet'), RI('m_cell', '연료 전지', 1, 'k_charge'), RI('m_lens', '광학 렌즈', 1, 'eye'), RI('m_gyro', '자이로', 1, 'gear'),
    RI('m_ti', '티타늄 괴', 2, 'cube'), RI('m_quartz', '양자 수정', 2, 'k_crystal'), RI('m_nano', '나노 섬유', 2, 'cube'), RI('m_plasma', '플라즈마 병', 2, 'k_charge'),
    RI('m_dark', '암흑 물질', 3, 'h_gravity'), RI('m_neutron', '중성자 판', 3, 'shield'), RI('m_star', '별의 파편', 3, 'star'),
    RI('m_void', '공허 결정', 4, 'k_crystal'),
    RI('m_core', '★ 은하 핵 결정', 5, 'planet') ] },
  { id: 'eq', name: '장비', ic: 'tools', items: [
    RI('e_scan', '기본 스캐너', 0, 'eye', { luck: 1 }), RI('e_net', '수집 그물망', 0, 't_net', { magnet: 0.2 }), RI('e_drill', '보조 드릴', 0, 't_pick', { yield: 1 }), RI('e_lamp', '탐조등', 0, 'star', { luck: 0.5 }), RI('e_boot', '접지 부츠', 0, 'speed', { speed: 1 }), RI('e_pad', '충격 패드', 0, 'shield', { shield: 0.5 }), RI('e_bag', '확장 가방', 0, 'cube', { yield: 1 }),
    RI('e_vac', '흡입 모듈', 1, 't_vacuum', { magnet: 0.5 }), RI('e_saw', '정밀 톱날', 1, 't_saw', { yield: 2 }), RI('e_radar', '자원 레이더', 1, 'eye', { luck: 2 }), RI('e_jet', '추진 팩', 1, 'rocket', { speed: 2 }), RI('e_field', '방어장 발생기', 1, 'shield', { shield: 1.5 }), RI('e_coin', '정산기', 1, 'coin', { dust: 3 }),
    RI('e_laser', '고출력 레이저', 2, 't_laser', { yield: 5 }), RI('e_mag', '중력 자석', 2, 'magnet', { magnet: 1.5 }), RI('e_drone', '채집 드론 베이', 2, 't_drone', { auto: 10 }), RI('e_lucky', '행운 부적', 2, 'clover', { luck: 4, ticket: 3 }),
    RI('e_quant', '양자 채굴기', 3, 'k_crystal', { yield: 12 }), RI('e_vault', '별가루 금고', 3, 'dust', { dust: 15 }), RI('e_warp', '단거리 워프', 3, 'speed', { speed: 6, magnet: 2 }),
    RI('e_omni', '만능 채집 팔', 4, 'hand', { yield: 30, auto: 25 }),
    RI('e_omega', '★ 은하 엔진 오메가', 5, 'rocket', { yield: 300, dust: 200, auto: 200 }) ] },
  { id: 'part', name: '파츠', ic: 'gear', items: [
    RI('p_nose', '기수 덮개', 0, 'rocket', { shield: 0.5 }), RI('p_fin', '꼬리 날개', 0, 'rocket', { speed: 0.5 }), RI('p_hatch', '해치', 0, 'cube', { yield: 0.5 }), RI('p_ant', '안테나', 0, 'eye', { luck: 0.5 }), RI('p_leg', '착륙 다리', 0, 'up', { shield: 0.5 }), RI('p_pipe', '연료관', 0, 'gear', { dust: 1 }), RI('p_light', '항법등', 0, 'star', { ticket: 0.5 }),
    RI('p_thrust', '보조 추진기', 1, 'rocket', { speed: 1.5 }), RI('p_shield', '열 차폐판', 1, 'shield', { shield: 1.5 }), RI('p_cargo', '화물칸 확장', 1, 'cube', { yield: 2 }), RI('p_solar', '태양 전지판', 1, 'h_flare', { auto: 4 }), RI('p_comp', '항법 컴퓨터', 1, 'robot', { ticket: 1.5 }), RI('p_tank', '대형 연료 탱크', 1, 'k_charge', { dust: 3 }),
    RI('p_reactor', '소형 원자로', 2, 'k_charge', { yield: 4, auto: 5 }), RI('p_cloak', '은신 장막', 2, 'eye', { shield: 4 }), RI('p_beam', '견인 광선', 2, 'magnet', { magnet: 2 }), RI('p_ring', '중력 고리', 2, 'h_gravity', { speed: 4 }),
    RI('p_fold', '공간 접기 엔진', 3, 'planet', { yield: 10, ticket: 4 }), RI('p_ai', '함선 인공지능', 3, 'robot', { auto: 20, luck: 4 }), RI('p_prism', '프리즘 장갑', 3, 'k_crystal', { shield: 8, dust: 8 }),
    RI('p_heart', '별의 심장 엔진', 4, 'heart', { yield: 25, dust: 25 }),
    RI('p_genesis', '★ 창조의 코어', 5, 'star', { yield: 500, dust: 300, luck: 50, ticket: 50 }) ] },
];
export const ROUL_ALL = REELS.flatMap((r) => r.items);
export function spinReel(reel, rnd = Math.random) { const tot = reel.items.reduce((a, it) => a + ROUL_W[it.rar], 0); let x = rnd() * tot; for (const it of reel.items) { x -= ROUL_W[it.rar]; if (x <= 0) return it; } return reel.items[0]; }
// 우주선 강화(무제한): 비용은 재료 점수와 별가루, 채집량은 1.2^L
export const shipCost = (L) => ({ pts: Math.ceil(10 * Math.pow(1.35, L)), dust: Math.round(250 * Math.pow(1.32, L)) });
export const shipMul = (L) => Math.pow(1.2, L);
export const TICKET_PRICE = (n) => Math.round(400 * Math.pow(1.06, n));
export const AUTO_TIME = 7200; // 2시간 플레이하면 행성 자동 채집 해금
