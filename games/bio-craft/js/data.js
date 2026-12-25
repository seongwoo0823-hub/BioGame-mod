// 바이오 크래프트 데이터: 종족 3 · 유닛 · 건물 · 연구 · 기술
// 시간은 게임 프레임(가장 빠름 = 초당 24), 거리는 픽셀(1칸 = 32), 인구는 2배로 저장(구균 떼 0.5 때문)
export const T = 32, FPS = 24;
export const RACES = {
  I: { id: 'I', name: '면역 연합', sub: '인체 면역계', col: '#7fc4ff', worker: 'rbc', main: 'marrow', sup: 'glyco', gas: 'refin', supN: '보급', like: '튼튼한 방어 · 원거리 화력 · 이동하는 건물',
    d: '골수에서 태어난 면역세포 군대예요. 건물을 띄워 옮기고, 적혈구 일꾼이 건물과 기계를 고쳐요. 포식 전차의 공성 모드와 림프 벙커로 땅을 굳게 지켜요.' },
  P: { id: 'P', name: '병원체 군단', sub: '세균 · 바이러스 · 기생충', col: '#c98bff', worker: 'coli', main: 'colony', sup: 'mega', gas: 'sucker', supN: '지배', like: '싸고 많은 병력 · 알 변태 · 잠복',
    d: '군락에서 나온 포자가 알이 되어 무엇으로든 변해요. 생물막 위에만 건물을 짓고, 땅속에 숨거나 다시 변태해요. 상처는 저절로 나아요.' },
  F: { id: 'F', name: '엽록 문명', sub: '광합성 식물', col: '#9be86a', worker: 'chlo', main: 'tree', sup: 'pillar', gas: 'xylem', supN: '광합성', like: '비싸고 강한 유닛 · 세포벽 보호막 · 빛의 기술',
    d: '빛을 다루는 고대 식물 문명이에요. 모든 유닛과 건물이 세포벽 보호막을 두르고 있어 저절로 회복돼요. 엽록 기둥의 빛이 닿는 곳에 건물을 피워 내요.' },
};
// 공격 유형: n 일반 · e 폭발(큰 적) · c 진동(작은 적) · m 기술(방어력 무시)
export const MULT = { n: { S: 1, M: 1, L: 1 }, e: { S: .5, M: .75, L: 1 }, c: { S: 1, M: .5, L: .25 }, m: { S: 1, M: 1, L: 1 } };
export const TYPE_N = { n: '일반형', e: '폭발형', c: '진동형', m: '기술형' }, SIZE_N = { S: '소형', M: '중형', L: '대형' };

export const U = {}, B = {}, R = {}, A = {};
const row = s => s.trim().split('\n').map(l => l.split('|').map(x => x.trim()));
const num = x => x === '' ? 0 : +x;
// id|이름|체력|보호막|방어|크기|인구|미네랄|가스|시간|속도|반지름|시야|키|깃발|생산 건물|조건|기력|설명
function units(race, s) {
  for (const c of row(s)) U[c[0]] = { id: c[0], race, name: c[1], hp: +c[2], sh: num(c[3]), ar: num(c[4]), size: c[5], sup: num(c[6]) * 2, m: num(c[7]), g: num(c[8]), t: num(c[9]), spd: num(c[10]), r: num(c[11]), sight: num(c[12]), key: c[13],
    f: Object.fromEntries((c[14] || '').split(' ').filter(Boolean).map(k => [k, 1])), from: c[15], req: (c[16] || '').split(' ').filter(Boolean), en: num(c[17]), d: c[18] || '', w: {}, ab: [] };
}
units('I', `
rbc|적혈구 일꾼|60||0|S|1|50||300|5|8|7|S|worker bio mech|marrow|||산소와 포도당을 나르는 일꾼. 건물을 짓고 고쳐요. 핵이 없어 가볍고 어디든 비집고 들어가요.
neut|호중구 보병|40||0|S|1|50||360|4|7|7|M|bio|thymus|||가장 먼저 달려오는 백혈구. 땅과 하늘을 모두 쏴요. 사이토카인 주사로 잠깐 두 배 빨리 쏴요.
eos|호산구 분사병|50||1|S|1|50|25|360|4|7|7|F|bio|thymus|cytok||독성 과립을 뿜어 앞의 작은 적을 한꺼번에 태워요. 기생충을 잡는 백혈구예요.
plat|혈소판 위생병|60||1|S|1|50|25|450|4|7|9|C|bio|thymus|cytok|200|상처를 막는 혈소판. 다친 세포를 자동으로 치료하고 상태 이상을 풀어요.
nkc|NK 저격병|45||0|S|1|25|75|750|4|7|9|G|bio|thymus|cytok ablab covert|200|자연 살해 세포. 몸을 숨기고, 기계를 멈추고, 사이토카인 폭풍을 불러요.
dend|수지상 정찰차|80||0|M|2|75||450|6.67|10|8|V|mech hover|spleen|||가지를 뻗어 적을 찾아내는 빠른 정찰차. 보체 지뢰 3개를 땅에 심어요.
macro|포식 전차|150||1|L|2|150|100|750|4|14|10|T|mech|spleen|shop||대식세포 전차. 공성 모드로 땅에 뿌리박으면 아주 멀리까지 넓게 터지는 포를 쏴요.
bcell|B세포 보행기|125||1|L|2|100|50|600|4.7|13|8|G|mech|spleen|armry||항체 미사일로 하늘을 지키는 두 발 기계. 땅에는 기관포를 쏴요.
tcell|T세포 요격기|120||0|L|2|150|100|900|6.67|12|7|W|air mech|alveo||200|재빠른 전투기. 하늘의 적에게 강하고, 연구하면 모습을 감춰요.
lymph|림프 수송선|150||1|L|2|100|100|750|5.47|15|8|D|air mech carry|alveo|tower||림프관을 타고 병력 8칸을 실어 날라요.
assay|항원 분석선|200||1|L|2|100|225|1200|5|15|10|V|air mech det|alveo|tower gene|200|숨은 적을 찾아내요. 방어막, 방사선 표지, 전해질 충격을 써요.
marro|골수 순양함|500||3|L|6|400|300|2000|2.5|24|11|B|air mech|alveo|tower gene phys|200|면역 연합의 거대한 전함. 보체 포 한 발이 260 피해를 줘요.
ifn|인터페론 호위함|200||2|L|3|250|125|750|6.6|16|8|Y|air mech|alveo|tower armry||항바이러스 신호탄 8발을 뿌려 뭉친 공중 적을 쓸어버려요.`);
units('P', `
larva|포자|25||10|S|0|||0|0.6|6|4||larva bio||||알이 되어 어떤 병원체로든 변할 수 있는 어린 포자예요.
egg|배양낭|200||10|S|0|||0|0|13|4||egg bio||||포자가 새 병원체로 자라는 중이에요.
coli|대장균 일꾼|40||0|S|1|50||300|5|8|7|D|worker bio|larva|||편모로 헤엄치는 일꾼. 자기 몸을 바쳐 건물이 돼요.
cocc|구균 떼|35||0|S|0.5|50||420|5.57|6|5|Z|bio pair|larva|broth||포도송이처럼 몰려다니는 싸고 빠른 병력. 알 하나에서 두 마리가 나와요.
mega|거대 바이러스|200||0|L|0|100||600|0.83|18|9|O|air bio det carry over|larva|||미미바이러스. 지배력 8을 주고, 떠다니며 숨은 적을 찾아내요.
vibr|비브리오 사수|80||0|M|1|75|25|420|3.71|9|6|H|bio|larva|gland||굽은 몸에서 독침을 쏘는 콜레라균. 땅과 하늘을 모두 공격해요.
nema|선충 매복자|125||1|L|2|50|100|600|5.82|12|8|L|bio lurk||gland||땅속에 숨어 일직선으로 가시를 뻗어요. 잠복해야만 공격할 수 있어요.
phage|파지 비행체|120||0|S|2|100|100|600|6.67|11|7|M|air bio|larva|spire||박테리오파지. 침이 튕겨 적 셋을 차례로 맞혀요.
viri|자폭 비리온|25||0|S|0.5|25|75|450|6.67|7|5|S|air bio pair suicide|larva|spire||하늘의 적에게 부딪혀 110 피해를 주고 터져요. 두 마리가 함께 나와요.
mosq|모기 여왕|120||0|M|2|100|100|750|6.67|12|10|Q|air bio|larva|nest|200|말라리아를 옮기는 매개체. 끈끈이, 기생 표지, 유충 이식을 써요.
bomb|거대파지 포격체|150||2|L|2|50|100|600|2.5|15|8|G|air bio||gspire||파지가 변태한 폭격기. 땅 위를 아주 멀리서 녹여요.
acid|산성 포식체|250||2|L|2|150|50|600|5|15|10|D|air bio||gspire||파지가 변태한 공중 전투체. 산성 포자를 붙여 적을 약하게 만들어요.
tape|촌충 거수|400||1|L|4|200|200|900|5.4|18|7|U|bio|larva|burrow_h||갈고리 머리를 가진 거대한 기생충. 앞장서서 모든 것을 베어요.
aspe|곰팡이 술사|80||1|M|2|50|150|750|4|11|10|F|bio|larva|hypha|200|누룩곰팡이. 포자 안개로 원거리 공격을 막고, 역병을 퍼뜨려요.
grub|유충|30||0|S|0|||0|6|6|5||bio timed||||모기 여왕이 심은 유충. 잠깐 동안만 살아요.`);
units('F', `
chlo|엽록 일꾼|20|20|0|S|1|50||300|5|8|8|P|worker mech hover|tree|||엽록체를 품은 작은 일꾼. 건물 씨앗을 심어 두고 바로 다른 일을 해요.
thorn|가시 기사|100|60|1|S|2|100||600|4|9|7|Z|bio|gate|||장미 가시 칼로 한 번에 두 번 찔러요. 달리기 연구를 하면 아주 빨라져요.
cact|선인장 보행자|100|80|1|L|2|125|50|750|5.25|13|8|D|mech|gate|core||네 다리로 걷는 다육 식물. 폭발하는 가시를 땅과 하늘에 쏴요.
polle|꽃가루 사제|40|40|0|S|2|50|150|750|3.2|8|7|T|bio psi|gate|arch|200|꽃가루 폭풍으로 넓은 곳을 뒤덮고, 환영을 만들어요. 둘이 합치면 광합성 정령이 돼요.
night|밤꽃 암살자|80|40|1|S|2|125|100|750|4.92|8|7|K|bio psi cloaked|gate|arch||언제나 보이지 않는 밤의 꽃. 한 번에 40 피해를 줘요.
photo|광합성 정령|10|350|0|L|4|||300|4.92|13|8||psi hover||||꽃가루 사제 둘이 합쳐진 빛 덩어리. 주변까지 태워요.
shade|그늘 정령|25|200|1|L|4|||300|4.92|13|10||psi hover||||밤꽃 암살자 둘이 합쳐진 어둠. 적의 마음을 빼앗아요.
samar|단풍씨 수송기|80|60|1|L|2|200||900|4.44|15|8|S|air mech carry|moss|||빙글빙글 나는 단풍나무 열매. 병력 8칸을 실어요.
pump|호박 포차|100|80|0|L|4|200|100|1050|1.78|14|10|V|mech|moss|support||씨앗 폭탄을 굴려 100 피해를 주는 느린 포차. 씨앗은 미리 만들어 둬야 해요.
dandl|홀씨 관측기|40|20|0|S|1|25|75|600|3.33|9|9|O|air mech det cloaked|moss|obser||보이지 않게 떠다니며 숨은 적을 찾아내는 민들레 홀씨.
leaf|잎새 전투기|150|100|0|L|3|275|125|1200|5|14|8|S|air mech|bloom|||하늘의 큰 적에게 강한 전투기.
lotus|연꽃 모함|300|150|4|L|6|350|250|2100|3.34|24|11|C|air mech|bloom|beacon||꿀벌 편대 8마리를 내보내 멀리서 싸우는 거대한 모함.
orch|난초 중재선|200|150|1|L|4|100|350|2400|5|18|9|A|air mech|bloom|court|200|주변 아군을 보이지 않게 가려요. 병력을 불러오고 적을 얼려요.
pine|솔방울 요격기|100|80|1|M|2|150|100|600|6.67|12|9|O|air mech|bloom|core|200|송진 파편을 빠르게 뿌려 뭉친 공중 적을 잡아요. 그늘막으로 지상 공격을 막아요.
bee|꿀벌|40|40|0|S|0|25||480|13.3|5|6||air mech drone||||연꽃 모함의 전투벌.`);
// 무기: [피해, 연타, 유형, 간격, 사거리, 최소 사거리, 범위[안,중,밖], 탄 모양, 업글당 증가]
const w = (id, g, a) => { U[id].w = { g: g || null, a: a === 1 ? g : a || null }; };
w('rbc', [5, 1, 'n', 15, 10, 0, 0, 'cut', 0]);
w('neut', [6, 1, 'n', 15, 128, 0, 0, 'gun', 1], 1);
w('eos', [8, 2, 'c', 22, 64, 0, 'cone', 'flame', 1]);
w('nkc', [10, 1, 'c', 22, 224, 0, 0, 'gun', 1], 1);
w('dend', [20, 1, 'c', 30, 160, 0, 0, 'glob', 2]);
w('macro', [30, 1, 'e', 37, 224, 0, 0, 'shell', 3]);
export const SIEGE = [70, 1, 'e', 75, 384, 64, [10, 25, 40], 'siege', 5];
w('bcell', [12, 1, 'n', 22, 192, 0, 0, 'gun', 1], [10, 2, 'e', 22, 160, 0, 0, 'miss', 2]);
w('tcell', [8, 1, 'n', 30, 160, 0, 0, 'laser', 1], [20, 1, 'e', 22, 160, 0, 0, 'miss', 2]);
w('marro', [25, 1, 'n', 30, 192, 0, 0, 'laser', 3], 1);
w('ifn', null, [6, 8, 'e', 64, 192, 0, [5, 15, 30], 'miss', 1]);
w('coli', [5, 1, 'n', 22, 10, 0, 0, 'cut', 0]);
w('cocc', [5, 1, 'n', 8, 15, 0, 0, 'claw', 1]);
w('vibr', [10, 1, 'e', 15, 128, 0, 0, 'spit', 1], 1);
export const LURK = [20, 1, 'n', 37, 192, 0, 'line', 'spike', 2];
w('phage', [9, 1, 'n', 30, 96, 0, 'bounce', 'glave', 1], 1);
w('viri', null, [110, 1, 'n', 1, 3, 0, 0, 'boom', 0]);
w('bomb', [20, 1, 'n', 30, 256, 0, 0, 'acid', 2]);
w('acid', null, [25, 1, 'e', 100, 192, 0, 'acid', 'acid', 2]);
w('tape', [20, 1, 'n', 15, 25, 0, 0, 'claw', 3]);
w('grub', [4, 1, 'n', 15, 10, 0, 0, 'claw', 1]);
w('chlo', [5, 1, 'n', 22, 10, 0, 0, 'cut', 0]);
w('thorn', [8, 2, 'n', 22, 15, 0, 0, 'blade', 1]);
w('cact', [20, 1, 'e', 30, 128, 0, 0, 'seed', 2], 1);
w('night', [40, 1, 'n', 30, 15, 0, 0, 'blade', 3]);
w('photo', [30, 1, 'n', 20, 64, 0, [3, 15, 30], 'beam', 3], 1);
w('pump', [100, 1, 'n', 60, 256, 0, [20, 40, 60], 'roll', 25]);
w('leaf', [8, 1, 'n', 30, 128, 0, 0, 'laser', 1], [14, 2, 'e', 22, 128, 0, 0, 'miss', 1]);
w('lotus', [0, 1, 'n', 30, 256, 0, 0, 'bees', 0], 1);
w('orch', [10, 1, 'e', 45, 160, 0, 0, 'seed', 1], 1);
w('pine', null, [5, 1, 'e', 8, 160, 0, [5, 50, 100], 'spark', 1]);
w('bee', [6, 1, 'n', 30, 40, 0, 0, 'zap', 1], 1);

// id|이름|체력|보호막|방어|가로|세로|미네랄|가스|시간|인구+|키|깃발|조건|설명
function builds(race, s) {
  for (const c of row(s)) B[c[0]] = { id: c[0], race, name: c[1], hp: +c[2], sh: num(c[3]), ar: num(c[4]), w: +c[5], h: +c[6], m: num(c[7]), g: num(c[8]), t: num(c[9]), give: num(c[10]) * 2, key: c[11], f: Object.fromEntries((c[12] || '').split(' ').filter(Boolean).map(k => [k, 1])), req: (c[13] || '').split(' ').filter(Boolean), d: c[14] || '', size: 'L', sight: 8, b: 1, wp: {}, r: 0 };
}
builds('I', `
marrow|골수 본부|1500||1|4|3|400||1800|10|C|main lift addon drop||자원을 모으고 적혈구 일꾼을 만드는 중심 건물.
glyco|글리코겐 저장고|500||1|3|2|100||600|8|S|||보급을 8 늘려요.
refin|효소 정제소|500||1|4|2|100||600||R|gas||효소 샘 위에 지어 효소를 뽑아요.
thymus|흉선 훈련소|1000||1|4|3|150||1200||B|lift prod|marrow|보병 세포를 훈련해요.
ablab|항체 연구소|850||1|4|3|125||900||E|lift|marrow|보병의 무기와 갑옷을 강화해요.
turre|항체 포탑|200||0|2|2|75||450||T|det tur|ablab|하늘을 지키고 숨은 적을 찾아내요.
cytok|사이토카인 학교|600||1|3|2|150||1200||A||thymus|보병의 기술을 연구해요.
bunk|림프 벙커|350||1|3|2|100||450||U|bunk|thymus|보병 4명이 들어가 안전하게 쏴요.
spleen|비장 공장|1250||1|4|3|200|100|1200||F|adv lift addon prod|thymus|전차와 보행기를 만들어요.
alveo|폐포 비행장|1300||1|4|3|150|100|1050||S|adv lift addon prod|spleen|비행 유닛을 만들어요.
gene|유전자 연구소|850||1|4|3|100|150|900||I|adv lift addon|alveo|가장 높은 기술을 열어요.
armry|항체 무기고|750||1|3|2|100|50|1200||A|adv|spleen|기계 유닛의 무기와 장갑을 강화해요.
scan|MRI 스캐너|500||1|2|2|50|50|600||C|add|cytok|지도 어디든 잠깐 비춰 볼 수 있어요.
silo|폭풍 저장고|600||1|2|2|100|100|1200||N|add|covert|사이토카인 폭풍 한 발을 준비해요.
shop|정비 부속실|750||1|2|2|50|50|600||C|add||포식 전차와 지뢰를 열어요.
tower|관제 부속실|500||1|2|2|50|50|600||C|add||수송선과 고급 비행기를 열어요.
covert|잠입 부속실|750||1|2|2|50|50|600||C|add||NK 저격병의 기술을 연구해요.
phys|물리 부속실|600||1|2|2|50|50|600||P|add||골수 순양함을 열어요.`);
builds('P', `
colony|군락|1250||1|4|3|300||1800|1|H|main creep hatch drop||포자를 낳고 생물막을 퍼뜨리는 중심 건물.
lair|대군락|1800||1|4|3|150|100|1500|1||main creep hatch drop morph|broth|군락이 변태한 모습. 더 높은 진화를 열어요.
hive|초군락|2500||1|4|3|200|150|1800|1||main creep hatch drop morph|nest|최고 단계의 군락.
sucker|효소 추출관|750||1|4|2|50||600||E|gas||효소 샘에 빨판을 꽂아 효소를 뽑아요.
broth|증식 웅덩이|750||1|3|2|200||1200||S||colony|구균 떼를 부를 수 있어요.
mutat|변이실|750||1|3|2|75||600||V||colony|지상 병원체의 공격과 껍질을 진화시켜요.
bud|균막 돌기|400||0|2|2|75||300||C|creep|broth|생물막을 넓혀요. 촉수나 포자 돌기로 변태해요.
tenta|촉수 돌기|300||2|2|2|50||300||U|creep morph tur|broth|땅속으로 촉수를 뻗어 지상의 적을 찔러요.
spore|포자 돌기|400||0|2|2|50||300||S|creep morph tur det|mutat|하늘의 적을 쏘고 숨은 적을 찾아내요.
gland|독소샘|850||1|3|2|100|50|600||D||broth|비브리오 사수를 부를 수 있어요.
spire|파지 첨탑|600||1|2|2|200|150|1800||S|adv|lair|파지 비행체를 부를 수 있어요.
gspire|대파지 첨탑|1000||1|2|2|100|150|1800||G|morph|hive|포격체와 포식체로 변태할 수 있어요.
nest|매개체 둥지|850||1|3|2|150|100|900||Q|adv|lair|모기 여왕을 부르고 초군락을 열어요.
canal|누공|250||1|2|2|150||600||N|adv nyd|hive|한쪽으로 들어가면 다른 쪽으로 나오는 통로.
burrow_h|촌충 굴|600||1|3|2|150|200|1200||U|adv|hive|촌충 거수를 부를 수 있어요.
hypha|균사 언덕|850||1|4|2|100|100|900||F|adv|hive|곰팡이 술사를 부를 수 있어요.`);
builds('F', `
tree|생명수|750|750|1|4|3|400||1800|9|N|main drop||자원을 모으고 엽록 일꾼을 만드는 중심 건물.
pillar|엽록 기둥|300|300|0|2|2|100||450|8|P|pyl||광합성 인구를 8 늘리고 주변에 건물을 피울 빛을 줘요.
xylem|수액 흡수기|450|450|1|4|2|100||600||A|gas||물관으로 효소를 빨아올려요.
gate|꽃문|500|500|1|4|3|150||900||G|prod pw|tree|지상 병력을 불러와요.
forge|효소 대장간|550|550|1|3|2|150||600||F|pw|tree|무기와 갑옷, 세포벽을 강화해요.
sunny|해바라기 광포|100|100|0|2|2|150||750||C|pw det tur|forge|땅과 하늘을 모두 쏘고 숨은 적을 찾아내요.
core|엽록 핵|500|500|1|3|2|200||900||Y|pw|gate|선인장 보행자를 열고 공중 유닛을 강화해요.
sap|수액 충전소|200|200|1|3|2|100||450||B|pw batt|gate|근처 아군의 보호막을 채워요.
citad|성장 전당|450|450|1|3|2|150|100|900||C|adv pw|core|가시 기사의 달리기를 연구해요.
arch|씨앗 기록원|500|500|1|3|2|150|200|900||T|adv pw|citad|꽃가루 사제와 밤꽃 암살자를 열어요.
moss|이끼 공방|500|500|1|3|2|200|200|1200||R|adv pw prod|core|수송기와 포차를 만들어요.
support|이끼 지원실|450|450|1|3|2|150|100|450||B|adv pw|moss|호박 포차를 열고 강화해요.
obser|홀씨 관측소|250|250|1|3|2|50|100|450||O|adv pw|moss|홀씨 관측기를 열고 강화해요.
bloom|하늘 꽃봉오리|600|600|1|4|3|150|150|1050||S|adv pw prod|core|비행 유닛을 불러와요.
beacon|연꽃 등대|500|500|1|3|2|300|200|900||F|adv pw|bloom|연꽃 모함을 열고 비행 유닛을 강화해요.
court|난초 법정|500|500|1|3|2|200|150|900||A|adv pw|bloom arch|난초 중재선을 열고 기술을 연구해요.`);
B.turre.wp = { g: null, a: [20, 1, 'e', 15, 224, 0, 0, 'miss', 0] };
B.tenta.wp = { g: [40, 1, 'e', 32, 224, 0, 0, 'tent', 0], a: null };
B.spore.wp = { g: null, a: [15, 1, 'n', 15, 224, 0, 0, 'spit', 0] };
B.sunny.wp = { g: [20, 1, 'n', 22, 224, 0, 0, 'seed', 0], a: [20, 1, 'n', 22, 224, 0, 0, 'seed', 0] };
for (const k of ['marrow', 'colony', 'lair', 'hive', 'tree']) B[k].sight = 10;
export const MORPH_B = { colony: ['lair'], lair: ['hive'], bud: ['tenta', 'spore'], spire: ['gspire'] };
export const ADDON = { marrow: ['scan', 'silo'], spleen: ['shop'], alveo: ['tower'], gene: ['covert', 'phys'] };
export const MORPH_U = { vibr: ['nema'], phage: ['bomb', 'acid'] };
export const UPGRADED = { lair: ['colony'], hive: ['colony', 'lair'], gspire: ['spire'] };   // 변태한 건물은 앞 단계 조건도 채움
export const BASIC = { I: ['marrow', 'glyco', 'refin', 'thymus', 'ablab', 'turre', 'cytok', 'bunk'], P: ['colony', 'bud', 'sucker', 'broth', 'mutat', 'gland'], F: ['tree', 'pillar', 'xylem', 'gate', 'forge', 'sunny', 'core', 'sap'] };
export const ADVB = { I: ['spleen', 'alveo', 'gene', 'armry'], P: ['spire', 'nest', 'canal', 'burrow_h', 'hypha'], F: ['moss', 'bloom', 'citad', 'arch', 'beacon', 'court', 'support', 'obser'] };

// 연구: id|이름|미네랄|가스|시간|건물|조건|단계 수|키|아이콘|설명      (단계가 3이면 비용 +m/+g 씩 늘어남)
for (const c of row(`
iw|보병 무기|100|100|4000|ablab||3|W|gun|보병 공격력 +1
ia|보병 갑옷|100|100|4000|ablab||3|A|armor|보병 방어력 +1
vw|기계 무기|100|100|4000|armry||3|W|gun|지상 기계 공격력 증가
va|기계 장갑|100|100|4000|armry||3|A|armor|지상 기계 방어력 +1
sw|비행 무기|100|100|4000|armry||3|S|gun|비행 유닛 공격력 증가
sa|비행 장갑|150|150|4000|armry||3|H|armor|비행 유닛 방어력 +1
stim|사이토카인 주사|100|100|1200|cytok||1|T|stim|체력 10을 써서 공격 2배 · 이동 50% 빨라짐
irange|항체 탄환|150|150|1500|cytok||1|U|range|호중구 보병 사거리 +1칸
restore|해독 처방|100|100|1200|cytok||1|R|heal|상태 이상을 풀어 줌
flare|섬광 신호|100|100|1800|cytok||1|F|eye|적의 눈을 멀게 해 시야를 1칸으로
mines|보체 지뢰|100|100|1200|shop||1|M|mine|수지상 정찰차가 지뢰 3개를 심음
vspd|이온 추진|100|100|1500|shop||1|I|speed|수지상 정찰차 이동 속도 증가
siege|공성 모드|150|150|1200|shop||1|S|siege|포식 전차가 공성 모드를 씀
grange|장거리 항체|100|100|2000|shop|armry|1|C|range|B세포 보행기 대공 사거리 +3칸
wcloak|T세포 은신|150|150|1500|tower||1|C|cloak|T세포 요격기가 모습을 감춤
emp|전해질 충격|200|200|1800|gene||1|E|bolt|보호막과 기력을 없앰
irrad|방사선 표지|200|200|1200|gene||1|I|rad|생체 유닛을 서서히 녹임
lock|신경 차단|200|200|1500|covert||1|L|lock|기계 유닛을 멈춤
gcloak|NK 은신|100|100|1200|covert||1|C|cloak|NK 저격병이 모습을 감춤
grng|정밀 조준|100|100|2500|covert||1|O|range|NK 저격병 시야 +2칸
yama|보체 포|100|100|1800|phys||1|Y|cannon|골수 순양함의 260 피해 한 방
pm|근접 진화|100|100|4000|mutat||3|M|claw|근접 병원체 공격력 +1
pr|독침 진화|100|100|4000|mutat||3|R|gun|원거리 병원체 공격력 +1
pa|껍질 진화|150|150|4000|mutat||3|C|armor|지상 병원체 방어력 +1
fw|비행 공격 진화|100|100|4000|spire||3|A|gun|비행 병원체 공격력 +1
fa|비행 껍질 진화|150|150|4000|spire||3|C|armor|비행 병원체 방어력 +1
burr|잠복|100|100|1200|colony||1|B|burrow|지상 병원체가 땅속에 숨음
ospd|부유 속도|150|150|2000|colony|lair|1|S|speed|거대 바이러스가 훨씬 빨라짐
ovent|수송낭|200|200|2400|colony|lair|1|V|load|거대 바이러스가 병력을 실음
lspd|편모 강화|100|100|1500|broth||1|M|speed|구균 떼 이동 속도 증가
lcrk|독소 폭주|200|200|1500|broth|hive|1|A|rage|구균 떼 공격 속도 증가
hspd|나선 운동|100|100|1500|gland||1|M|speed|비브리오 사수 이동 속도 증가
hrng|긴 독침|150|150|1500|gland||1|G|range|비브리오 사수 사거리 +1칸
lurk|선충 변태|200|200|1800|gland|lair|1|L|egg|비브리오 사수가 선충 매복자로 변태
ensn|끈끈이 침|100|100|1200|nest||1|E|web|넓은 곳의 적을 느리게 함
brood|유충 이식|100|100|1200|nest||1|B|egg|지상 유닛 하나를 없애고 유충 둘을 낳음
uspd|체절 수축|200|200|2000|burrow_h||1|A|speed|촌충 거수 이동 속도 증가
uarm|두꺼운 큐티클|150|150|2000|burrow_h||1|C|armor|촌충 거수 방어력 +2
plag|역병|200|200|1500|hypha||1|G|plague|넓은 곳의 적 체력을 300까지 갉아먹음
cons|포식 흡수|100|100|1500|hypha||1|C|eat|아군 병원체를 먹어 기력 50 회복
gw|지상 무기|100|100|4000|forge||3|W|claw|지상 유닛 공격력 증가
ga|지상 갑옷|100|100|4000|forge||3|A|armor|지상 유닛 방어력 +1
gs|세포벽 강화|200|200|4000|forge||3|S|shield|모든 보호막 방어력 +1
aw|비행 무기|100|100|4000|core||3|W|gun|비행 유닛 공격력 증가
aa|비행 갑옷|150|150|4000|core||3|A|armor|비행 유닛 방어력 +1
drng|긴 가시|150|150|2500|core||1|S|range|선인장 보행자 사거리 +2칸
zspd|덩굴 다리|150|150|2000|citad||1|L|speed|가시 기사 이동 속도 증가
storm|꽃가루 폭풍|200|200|1800|arch||1|P|storm|넓은 곳에 최대 112 피해
hallu|환영|150|150|1200|arch||1|H|ghost|유닛의 가짜 분신 둘을 만듦
mind|정신 지배|200|200|1800|arch||1|M|mind|적 유닛을 내 것으로 만듦
mael|향기 마비|100|100|1500|arch||1|E|lock|생체 유닛을 잠깐 멈춤
scdmg|큰 씨앗|200|200|2500|support||1|S|cannon|씨앗 폭탄 피해 +25
rcap|씨앗 창고|200|200|2500|support||1|C|load|호박 포차가 씨앗 10개를 실음
sspd|날개 확장|200|200|2500|support||1|G|speed|단풍씨 수송기가 빨라짐
obspd|순풍|150|150|2000|obser||1|G|speed|홀씨 관측기가 빨라짐
obsee|넓은 갓털|150|150|2000|obser||1|S|eye|홀씨 관측기 시야 +2칸
scspd|잎맥 추진|200|200|2500|beacon||1|G|speed|잎새 전투기가 빨라짐
ccap|벌집 확장|100|100|1500|beacon||1|C|load|연꽃 모함이 꿀벌 8마리를 실음
dweb|그늘막|200|200|1200|beacon||1|D|web|그 안의 지상 유닛과 건물이 공격 못 함
recall|뿌리 소환|150|150|1800|court||1|R|recall|멀리 있는 아군을 불러옴
stasis|수지 정지|150|150|1500|court||1|S|stasis|넓은 곳의 유닛을 얼려 멈춤`)) R[c[0]] = { id: c[0], name: c[1], m: +c[2], g: +c[3], t: +c[4], from: c[5], req: c[6] ? c[6].split(' ') : [], lv: +c[7], key: c[8], ic: c[9], d: c[10] };
export const UPREQ = { iw: 'gene', ia: 'gene', vw: 'gene', va: 'gene', sw: 'gene', sa: 'gene', pm: ['lair', 'hive'], pr: ['lair', 'hive'], pa: ['lair', 'hive'], fw: ['lair', 'hive'], fa: ['lair', 'hive'], gw: 'arch', ga: 'arch', gs: 'core', aw: 'beacon', aa: 'beacon' };
export const upCost = (r, lv) => { const d = R[r]; if (d.lv === 1) return [d.m, d.g, d.t]; return [d.m + lv * 75, d.g + lv * 75, d.t + lv * 480]; };
// 무기 · 방어 업그레이드 묶음
export const UPW = {}, UPA = {};
const grp = (ids, a, b) => ids.split(' ').forEach(i => { UPW[i] = a; UPA[i] = b; });
grp('neut eos plat nkc rbc', 'iw', 'ia'); grp('dend macro bcell', 'vw', 'va'); grp('tcell lymph assay marro ifn', 'sw', 'sa');
grp('cocc tape grub coli aspe', 'pm', 'pa'); grp('vibr nema', 'pr', 'pa'); grp('phage viri mosq bomb acid mega', 'fw', 'fa');
grp('chlo thorn cact polle night photo shade pump', 'gw', 'ga'); grp('samar dandl leaf lotus orch pine bee', 'aw', 'aa');

// 기술: id|이름|기력|사거리(px)|대상(n 즉시 · p 땅 · u 유닛)|연구|키|아이콘|설명
for (const c of row(`
stim|사이토카인 주사|0|0|n|stim|T|stim|체력 10을 쓰고 잠시 두 배 빨리 쏴요
heal|치료|0|32|u||A|heal|다친 세포를 치료해요 (자동)
restore|해독 처방|50|192|u|restore|R|heal|상태 이상을 풀어요
flare|섬광 신호|75|288|u|flare|F|eye|적의 시야를 1칸으로 줄여요
cloak|은신|25|0|n|gcloak|C|cloak|켜고 끄기 · 기력을 계속 써요
lock|신경 차단|100|256|u|lock|L|lock|기계 유닛을 44초쯤 멈춰요
nuke|사이토카인 폭풍|0|288|p||N|nuke|폭풍 저장고에 준비된 한 발을 불러요
mine|보체 지뢰|0|16|p|mines|I|mine|땅에 지뢰를 심어요
siege|공성 모드|0|0|n|siege|O|siege|멀리 쏘는 대신 움직이지 못해요
matrix|방어막|100|320|u||D|shield|피해 250을 막는 막을 씌워요
emp|전해질 충격|100|256|p|emp|E|bolt|범위 안 보호막과 기력을 없애요
irrad|방사선 표지|75|288|u|irrad|I|rad|생체 유닛과 주변 생체에 서서히 피해
yama|보체 포|150|320|u|yama|Y|cannon|260 폭발 피해
scan|MRI 촬영|50|9999|p||S|eye|지도 한 곳을 잠깐 밝히고 숨은 적을 찾아요
burrow|잠복|0|0|n|burr|U|burrow|땅속에 숨거나 나와요
swarm|포자 안개|100|288|p||W|cloud|안개 속 지상군은 원거리 공격을 맞지 않아요
plague|역병|150|288|p|plag|G|plague|범위 안 적 체력을 최대 300 깎아요
cons|포식 흡수|0|16|u|cons|C|eat|아군 병원체를 먹고 기력 50을 얻어요
ensn|끈끈이 침|75|288|p|ensn|E|web|범위 안 적을 느리게 하고 은신을 들춰요
paras|기생 표지|75|384|u||R|eye|적 유닛의 시야를 함께 봐요
brood|유충 이식|150|288|u|brood|B|egg|지상 생체 · 기계 하나를 없애고 유충 둘을 낳아요
storm|꽃가루 폭풍|75|288|p|storm|T|storm|3초 동안 최대 112 피해
hallu|환영|100|224|u|hallu|L|ghost|가짜 분신 둘을 만들어요
merge|합체|0|0|n||R|merge|둘이 합쳐 정령이 돼요
feed|기력 역류|50|320|u||F|bolt|상대 기력을 모두 없애고 그만큼 피해
mael|향기 마비|100|320|p|mael|E|lock|범위 안 생체 유닛을 12초쯤 멈춰요
mind|정신 지배|150|256|u|mind|C|mind|적 유닛을 내 것으로 만들어요
dweb|그늘막|125|288|p|dweb|D|web|안의 지상 유닛과 건물이 공격하지 못해요
recall|뿌리 소환|150|9999|p|recall|R|recall|그곳의 아군을 중재선 곁으로 불러와요
stasis|수지 정지|100|288|p|stasis|T|stasis|범위 안 유닛을 얼려 멈춰요`)) A[c[0]] = { id: c[0], name: c[1], en: +c[2], r: +c[3], tg: c[4], res: c[5], key: c[6], ic: c[7], d: c[8] };
const ab = (id, s) => { U[id].ab = s.split(' '); };
ab('neut', 'stim'); ab('eos', 'stim'); ab('plat', 'heal restore flare'); ab('nkc', 'cloak lock nuke'); ab('dend', 'mine'); ab('macro', 'siege'); ab('tcell', 'cloak');
ab('assay', 'matrix emp irrad'); ab('marro', 'yama'); ab('coli', 'burrow'); ab('cocc', 'burrow'); ab('vibr', 'burrow'); ab('nema', 'burrow'); ab('aspe', 'burrow swarm plague cons');
ab('mosq', 'ensn paras brood'); ab('polle', 'storm hallu merge'); ab('night', 'merge'); ab('shade', 'feed mael mind'); ab('orch', 'recall stasis'); ab('pine', 'dweb');
export const cargo = d => d.size === 'S' ? 1 : d.size === 'M' ? 2 : 4;
export const LOOK = { photo: 1 };
export const COLORS = [['빨강', '#e0403c'], ['파랑', '#3f7bea'], ['청록', '#2cb494'], ['보라', '#9a50d6'], ['주황', '#f08a2c'], ['노랑', '#e8d23c'], ['분홍', '#ee72ae'], ['하양', '#dfe6ea']];
export const DIFF = ['쉬움', '보통', '어려움', '최강'];
