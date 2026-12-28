/* 바이오 인형뽑기 자료: 인형 38종·색·집게·조이스틱·강화 */
(function () {
'use strict';
// id: [이름, 영어, 기계 주제, 배수, 한 줄 설명]
const T = {
  bear: ['물곰', 'Tardigrade', 0, 5, '몸을 말려 휴면하면 진공과 방사선도 견디는 완보동물.'], phage: ['박테리오파지', 'Bacteriophage', 0, 6, '세균에 달라붙어 DNA를 주입하는 바이러스.'], amoeba: ['아메바', 'Amoeba', 0, 3, '위족을 뻗어 움직이고 먹이를 감싸 삼켜요.'], paramecium: ['짚신벌레', 'Paramecium', 0, 3, '온몸의 섬모를 저어 헤엄치는 단세포 생물.'], euglena: ['유글레나', 'Euglena', 0, 4, '엽록체로 광합성도 하고 편모로 헤엄도 쳐요.'], ecoli: ['대장균', 'E. coli', 0, 3, '유전자 재조합 실험의 단골. 20분마다 두 배로 늘어요.'], virus: ['바이러스', 'Virus', 0, 3, '살아 있는 세포 안에서만 증식해요.'],
  dna: ['DNA', 'Double Helix', 1, 6, 'A와 T, G와 C가 짝을 이룬 이중 나선.'], mito: ['미토콘드리아', 'Mitochondria', 1, 3, '세포 호흡으로 ATP를 만드는 발전소.'], plant: ['식물세포', 'Plant Cell', 1, 3, '세포벽과 엽록체, 큰 액포가 있어요.'], animal: ['동물세포', 'Animal Cell', 1, 3, '세포벽이 없어 모양이 둥글둥글해요.'], rbc: ['적혈구', 'Red Blood Cell', 1, 2, '핵을 버리고 헤모글로빈을 가득 채운 산소 배달부.'], wbc: ['백혈구', 'White Blood Cell', 1, 4, '병원체를 잡아먹는 몸속 경찰.'], platelet: ['혈소판', 'Platelet', 1, 3, '상처에 모여 피를 굳혀요.'], neuron: ['신경세포', 'Neuron', 1, 6, '가지 돌기로 받고 축삭 돌기로 보내요.'], chloro: ['엽록체', 'Chloroplast', 1, 3, '틸라코이드가 쌓인 그라나에서 빛을 받아요.'],
  xchr: ['X 염색체', 'X Chromosome', 2, 4, '유전자가 약 800개 이상 들어 있어요.'], ychr: ['Y 염색체', 'Y Chromosome', 2, 4, 'SRY 유전자가 정소 발달을 시작시켜요.'], mouse: ['실험쥐', 'Lab Mouse', 2, 5, '사람 유전자와 많이 닮은 모델 생물.'], fly: ['초파리', 'Fruit Fly', 2, 6, '한 세대가 약 열흘. 유전학의 주인공.'], axolotl: ['우파루파', 'Axolotl', 2, 6, '다리와 척수까지 다시 자라는 재생의 달인.'], zebra: ['제브라피시', 'Zebrafish', 2, 5, '배아가 투명해서 발생을 들여다볼 수 있어요.'], worm: ['선충', 'C. elegans', 2, 5, '체세포가 정확히 959개(자웅동체).'], planaria: ['플라나리아', 'Planaria', 2, 4, '조각내도 조각마다 온몸으로 자라나요.'], yeast: ['효모', 'Yeast', 2, 2, '출아법으로 번식하는 단세포 진핵생물.'],
  brain: ['뇌', 'Brain', 3, 4, '몸무게의 2%지만 에너지의 20%를 써요.'], heart: ['심장', 'Heart', 3, 5, '하루에 약 10만 번 뛰어요.'], lungs: ['허파', 'Lungs', 3, 5, '폐포 덕분에 표면적이 테니스장 절반쯤 돼요.'], stomach: ['위', 'Stomach', 3, 4, '염산과 펩신으로 단백질을 분해해요.'], kidney: ['신장', 'Kidney', 3, 3, '하루에 약 180L를 거르고 대부분 되돌려요.'], jelly: ['해파리', 'Jellyfish', 3, 6, '녹색 형광 단백질(GFP)을 선물한 생물.'], slime: ['점균', 'Slime Mold', 3, 5, '뇌가 없는데도 미로의 지름길을 찾아요.'],
  atp: ['ATP', 'ATP', 4, 5, '인산 결합이 끊어지며 에너지를 내요.'], antibody: ['항체', 'Antibody', 4, 5, 'Y자 끝에서 딱 맞는 항원과 결합해요.'], scope: ['현미경', 'Microscope', 4, 8, '접안렌즈 배율 × 대물렌즈 배율이 전체 배율.'], petri: ['페트리접시', 'Petri Dish', 4, 3, '배지 위에서 세균 콜로니를 길러요.'], tubes: ['시험관', 'Test Tubes', 4, 7, '세 가지 시약이 나란히 꽂힌 시험관대.'], stem: ['줄기세포', 'Stem Cell', 4, 2, '여러 세포로 분화할 수 있는 만능 새싹.']
};
const HUES = [{ n: '딸기', h: 345, s: 0.8 }, { n: '귤', h: 26, s: 0.85 }, { n: '레몬', h: 50, s: 0.85 }, { n: '새싹', h: 96, s: 0.5 }, { n: '민트', h: 162, s: 0.5 }, { n: '하늘', h: 204, s: 0.72 }, { n: '포도', h: 268, s: 0.6 }, { n: '자두', h: 312, s: 0.55 }];
const YAW = { bear: -0.5, mouse: 0.12, fly: 0.0001, dna: 0.0001, worm: 0.15, zebra: -0.3, scope: 0.45, axolotl: 0.0001 };
const THEMES = [['mix', '골고루', '38종이 모두 섞여 있어요'], ['0', '미생물', '물곰·파지·아메바…'], ['1', '세포', 'DNA·적혈구·신경세포…'], ['2', '모델 생물', '실험쥐·초파리·우파루파…'], ['3', '장기와 생물', '뇌·심장·해파리…'], ['4', '실험실', 'ATP·항체·현미경…']];
/* 집게. n 발 개수, tq 솔레노이드 힘(kg·dm²/s²), hold 들어 올린 뒤 남는 힘, mu 발톱 마찰, open 벌림(라디안), len 발 길이, tip 발톱 폭, w 무게 */
const CLAWS = [
  { id: 'basic', n: '기본 세발 집게', price: 0, fingers: 3, tq: 9.5, hold: 0.56, mu: 0.45, open: 0.62, len: 1, tip: 0.17, col: ['#dfe6ee', '#ffb21e'], d: '오락실에 흔한 크롬 집게. 정직하게 약해요.' },
  { id: 'rubber', n: '고무 발톱 집게', price: 3000, fingers: 3, tq: 10.5, hold: 0.62, mu: 0.78, open: 0.62, len: 1, tip: 0.19, col: ['#ff7aa8', '#ffffff'], d: '발톱 끝에 고무를 씌워 잘 미끄러지지 않아요.' },
  { id: 'wide', n: '큰손 집게', price: 7000, fingers: 3, tq: 15, hold: 0.64, mu: 0.5, open: 0.8, len: 1.12, tip: 0.24, col: ['#5ad1b0', '#fff3b0'], d: '크게 벌어지고 발톱이 넓어 큰 인형에 좋아요.' },
  { id: 'quad', n: '네발 집게', price: 14000, fingers: 4, tq: 9, hold: 0.66, mu: 0.55, open: 0.64, len: 1, tip: 0.18, col: ['#6fa8ff', '#ffe066'], d: '발이 네 개. 빠져나갈 틈이 줄어요.' },
  { id: 'phage', n: '파지 여섯발', price: 28000, fingers: 6, tq: 7, hold: 0.72, mu: 0.6, open: 0.62, len: 1.02, tip: 0.13, col: ['#8d63d6', '#c9f26b'], d: '박테리오파지처럼 다리 여섯 개로 감싸 쥐어요.' },
  { id: 'antibody', n: '항체 티타늄', price: 60000, fingers: 4, tq: 13, hold: 0.8, mu: 0.85, open: 0.76, len: 1.08, tip: 0.22, col: ['#ffd54a', '#3f93dc'], d: '항원에 딱 붙는 항체처럼 한번 쥐면 놓지 않아요.' }
];
/* 조이스틱. v 속도(dm/s), a 가속(클수록 바로 멈춤), damp 흔들림 줄이기, aim 조준 표시(0 없음 1 그림자 2 레이저), t 제한 시간 */
const STICKS = [
  { id: 'ball', n: '빨간 볼 스틱', price: 0, v: 2.5, a: 7, damp: 0.15, aim: 0, t: 25, col: ['#ff4b4b', '#33363f'], d: '가장 흔한 스틱. 멈출 때 집게가 꽤 흔들려요.' },
  { id: 'shroom', n: '버섯 스틱', price: 2500, v: 2.3, a: 12, damp: 0.35, aim: 1, t: 28, col: ['#ff8fb3', '#fff3e0'], d: '바로 멈춰서 세밀하게 맞추기 좋아요. 바닥 그림자 표시.' },
  { id: 'dna', n: '나선 스틱', price: 6000, v: 3.6, a: 13, damp: 0.4, aim: 1, t: 28, col: ['#5bb8ec', '#ef6b9c'], d: '빠르게 움직여 대결에서 유리해요.' },
  { id: 'gyro', n: '자이로 스틱', price: 12000, v: 3.0, a: 14, damp: 1.1, aim: 1, t: 32, col: ['#7cd05c', '#24404a'], d: '흔들림을 스스로 잡아 주는 균형추가 들어 있어요.' },
  { id: 'laser', n: '레이저 스틱', price: 20000, v: 3.2, a: 15, damp: 0.7, aim: 2, t: 32, col: ['#ff3b6b', '#1f1f2e'], d: '집게가 닿을 자리를 레이저로 정확히 비춰요.' },
  { id: 'crystal', n: '크리스탈 스틱', price: 45000, v: 4.0, a: 20, damp: 1.4, aim: 2, t: 40, col: ['#a98bff', '#ffd54a'], d: '속도, 정지, 균형, 조준까지 모두 최고.' }
];
// 강화: 1강~10강 (비용 배율, 성공 확률). 실패해도 단계는 그대로
const UP = { max: 10, rate: [100, 100, 95, 90, 80, 70, 60, 50, 40, 30], cost: (item, lv) => Math.round((300 + item.price * 0.06) * (1 + lv * 0.75) / 100) * 100 };
const clawStat = (c, lv) => ({ ...c, tq: c.tq * (1 + lv * 0.05), hold: Math.min(1, c.hold + lv * 0.028), mu: c.mu * (1 + lv * 0.03), lv });
const stickStat = (s, lv) => ({ ...s, v: s.v * (1 + lv * 0.03), a: s.a * (1 + lv * 0.08), damp: s.damp + lv * 0.09, aim: lv >= 10 ? 2 : lv >= 5 ? Math.max(1, s.aim) : s.aim, t: s.t + lv, lv });
window.BC_DATA = { T, IDS: Object.keys(T), HUES, YAW, THEMES, CLAWS, STICKS, UP, clawStat, stickStat, COIN: 100, PRACTICE: 500, GOLD: 0.03, V: 6, value: (id, v) => T[id][3] * 100 * (v === 5 ? 3 : 1) };
})();
