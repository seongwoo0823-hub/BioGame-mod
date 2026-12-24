/* 바이오 스트라이크 데이터: 연구원 6명, 실험 도구 7종, 병원균 14종, 전장 5곳, 이야기 5장 */
'use strict';
const CHARS = {
  tcell: { name: '타이 연구원', en: 'CLINICAL LAB · TAI', ic: 'syringe', col: '#3b8df0', hp: 100, spd: 1.0, role: '임상 실험복 · 균형형', perk: '정밀 조준: 약점 피해 +15%', crit: 1.15,
    desc: '흰 실험복에 덴탈 마스크를 쓴 임상 연구원. 손끝이 정확해서 급소를 놓치지 않는다. 연구 주제는 감염된 세포만 골라 없애는 킬러 T세포.',
    fact: '킬러 T세포(CD8⁺)는 감염 세포가 MHC I 분자에 올려 보여 주는 항원 조각을 알아본 뒤, 퍼포린으로 막에 구멍을 내고 그랜자임을 넣어 세포 자살(아폽토시스)을 일으킨다.' },
  bcell: { name: '비비 연구원', en: 'VACCINE LAB · BIBI', ic: 'flask', col: '#ff6fb5', hp: 95, spd: 1.06, role: '백신 연구복 · 기동형', perk: '빠른 손: 장전 시간 -25%', reload: .75,
    desc: '항체를 연구하는 백신 연구원. 밝고 수다스럽지만 시약 교체 속도는 연구소에서 가장 빠르다.',
    fact: 'B세포는 항원을 만나면 형질세포로 분화해 1초에 약 2,000개의 항체를 만든다. 일부는 기억 B세포가 되어 같은 병원체가 다시 오면 훨씬 빠르게 반응한다. 이것이 백신의 원리다.' },
  macro: { name: '맥 연구원', en: 'BIOHAZARD TEAM · MAC', ic: 'hazard', col: '#f0a81c', hp: 140, spd: .9, role: '방호복 · 탱커', perk: '방폭 방호복: 받는 폭발 피해 -40%', blast: .6,
    desc: '생물안전 4등급 방호복에 방독면까지 갖춘 현장 처리 담당. 느리지만 누구보다 튼튼하다. 점심시간을 가장 좋아한다.',
    fact: '대식세포는 병원체를 세포막으로 감싸 삼키는 식세포 작용(포식)을 한다. 삼킨 주머니(파고솜)는 리소좀과 합쳐져 효소로 분해된다. 이름은 그리스어로 "크게 먹는 자"라는 뜻이다.' },
  nk: { name: '나나 연구원', en: 'EMERGENCY LAB · NANA', ic: 'bolt', col: '#9b5cf0', hp: 90, spd: 1.12, role: '반팔 가운 · 속도형', perk: '메스 달인: 근접 피해 +50%, 미끄러짐 거리 증가', melee: 1.5, slide: 1.25,
    desc: '반팔 가운과 장화로 무장한 응급 검사실 연구원. 신호를 기다리지 않고 가장 먼저 뛰어든다.',
    fact: 'NK세포는 미리 항원을 배우지 않아도 MHC I 분자를 숨긴 비정상 세포(바이러스 감염 세포·암세포)를 "내 편 표시가 없다"는 이유로 공격한다. 선천 면역의 저격수다.' },
  dend: { name: '덴 연구원', en: 'FIELD SAMPLING · DEN', ic: 'compass', col: '#fb923c', hp: 100, spd: 1.03, role: '채집 가운 · 폭탄 전문', perk: '배양 전문가: 페트리 폭탄 대기 시간 -35%', gren: .65,
    desc: '전 세계를 돌며 시료를 모으는 채집 연구원. 주머니마다 배양 접시가 가득하다. 전장을 읽는 눈이 좋다.',
    fact: '수지상세포는 조직에서 항원을 잡아 림프절로 이동한 뒤, T세포에게 항원을 "제시"해 면역 반응의 스위치를 켠다. 선천 면역과 적응 면역을 잇는 다리 역할을 한다.' },
  helix: { name: '헬릭스 박사', en: 'GENETICS LAB · DR. HELIX', ic: 'dna', col: '#33b9a6', hp: 105, spd: .98, role: '연구소장 롱코트 · 회복형', perk: '자가 회복: 5초간 안 맞으면 체력이 차오름', regen: 7,
    desc: '연구소를 이끄는 유전학자. 긴 실험복 자락을 휘날리며 현장에 직접 나서는 것을 좋아한다.',
    fact: 'DNA는 두 가닥이 꼬인 이중나선 구조로, A-T, G-C 염기쌍이 수소 결합으로 연결된다. 1953년 왓슨과 크릭이 로절린드 프랭클린의 X선 사진(사진 51)을 바탕으로 구조를 밝혔다.' }
};
const CHAR_IDS = Object.keys(CHARS);

const WEAPONS = {
  rifle: { key: '1', name: '자동 주사기 소총', en: 'AUTO SYRINGE RIFLE', dmg: 24, head: 1.8, rate: .1, mag: 30, reload: 1.7, spread: .01, ads: .002, recoil: .016, auto: true, range: 160, pellets: 1, zoom: 1.4, snd: 'rifle', tracer: '#8ff0ff',
    desc: '피스톤이 왕복하며 항체 주사액을 쏘아 낸다. 거리와 상관없이 믿음직한 표준 도구.',
    fact: '항체(면역글로불린)는 Y자 모양 단백질이다. 두 팔 끝의 항원 결합 부위가 병원체 표면에 딱 맞게 붙어 병원체를 무력화(중화)하거나, 식세포가 잘 먹도록 표시(옵소닌화)한다.' },
  smg: { key: '2', name: '8채널 피펫 기관총', en: 'MULTICHANNEL PIPETTE', dmg: 15, head: 1.5, rate: .062, mag: 42, reload: 1.4, spread: .022, ads: .012, recoil: .011, auto: true, range: 90, pellets: 1, falloff: 30, zoom: 1.25, snd: 'smg', tracer: '#8dffc0',
    desc: '팁 8개에서 시약 방울이 쉴 새 없이 튀어나온다. 가까운 거리 연사의 왕.',
    fact: '마이크로피펫은 1 μL(100만 분의 1 L) 단위까지 액체를 옮긴다. 8채널 피펫은 96웰 플레이트의 한 줄을 한 번에 채울 수 있어 ELISA나 PCR 준비에 꼭 필요하다.' },
  shotgun: { key: '3', name: '시험관 산탄총', en: 'TEST TUBE SHOTGUN', dmg: 12, head: 1.35, rate: .82, mag: 6, reload: 2.1, spread: .075, ads: .055, recoil: .07, auto: false, range: 50, pellets: 10, falloff: 12, zoom: 1.15, snd: 'shotgun', tracer: '#e3a1ff',
    desc: '시험관 두 개에 담은 효소액을 넓게 흩뿌린다. 가까이 붙은 적은 그대로 분해된다.',
    fact: '리소좀 속에는 단백질·지질·핵산을 분해하는 가수 분해 효소가 50종 넘게 들어 있다. 이 효소들은 pH 4.5~5의 산성에서 가장 잘 일한다.' },
  sniper: { key: '4', name: '롱 니들 저격 주사기', en: 'LONG NEEDLE SNIPER', dmg: 92, head: 2.2, rate: 1.15, mag: 5, reload: 2.3, spread: .06, ads: 0, recoil: .09, auto: false, range: 250, pellets: 1, zoom: 3.6, scope: true, snd: 'sniper', tracer: '#ffffff',
    desc: '유리 주사기에 현미경 조준경을 얹었다. 조준(우클릭)하면 멀리까지 또렷하다. 약점을 맞히면 한 방.',
    fact: 'mRNA 백신은 병원체 단백질의 "설계도(mRNA)"를 지질 나노입자에 담아 세포에 전달한다. 세포가 그 단백질을 만들어 보여 주면 면역계가 미리 학습한다. mRNA는 며칠 안에 분해된다.' },
  launcher: { key: '5', name: '플라스크 발사기', en: 'FLASK LAUNCHER', dmg: 105, head: 1, rate: .95, mag: 4, reload: 2.4, spread: .004, ads: .002, recoil: .06, auto: false, range: 200, pellets: 1, proj: true, splash: 4.6, zoom: 1.2, snd: 'launcher', tracer: '#7dea6b',
    desc: '시약이 든 삼각 플라스크를 통째로 날린다. 깨지면 넓은 범위가 한꺼번에 녹는다.',
    fact: '삼각 플라스크(에를렌마이어 플라스크)는 입구가 좁아 흔들어도 넘치지 않는다. 1860년 독일 화학자 에밀 에를렌마이어가 고안했다.' },
  burner: { key: '6', name: '분젠 버너 화염기', en: 'BUNSEN BURNER', dmg: 9, head: 1, rate: .07, mag: 80, reload: 2, spread: .05, ads: .035, recoil: .003, auto: true, range: 9.5, pellets: 1, flame: 'fire', zoom: 1.1, snd: 'burner', tracer: '#ff9a3a',
    desc: '파란 불꽃을 길게 뿜는다. 맞은 적은 3초 동안 계속 탄다. 짧은 거리에서 무리를 쓸어버릴 때.',
    fact: '백금이를 분젠 버너 불꽃에 달구면 붙어 있던 세균이 모두 죽는다(화염 멸균). 공기 구멍을 열면 산소가 충분해져 파랗고 뜨거운 불꽃이 된다.' },
  cryo: { key: '7', name: '액체 질소 분사기', en: 'LIQUID NITROGEN', dmg: 6, head: 1, rate: .07, mag: 70, reload: 2, spread: .05, ads: .035, recoil: .002, auto: true, range: 11, pellets: 1, flame: 'ice', zoom: 1.1, snd: 'cryo', tracer: '#bff2ff',
    desc: '영하 196℃의 안개를 뿜는다. 피해는 적지만 적을 느리게 만들고, 오래 쏘면 꽁꽁 얼린다.',
    fact: '액체 질소는 -196℃에서 끓는다. 세포를 동결 보호제와 함께 액체 질소에 넣어 두면 대사가 멈춰 수십 년 뒤에도 다시 깨울 수 있다.' }
};
const WEAPON_IDS = Object.keys(WEAPONS);
const GEAR = {
  grenade: { name: '페트리 접시 폭탄', en: 'PETRI DISH BOMB', dmg: 115, splash: 5.5, cd: 7, fuse: 1.6,
    desc: '[F] 파지가 가득한 배양 접시를 던진다. 벽에 튕기고 1.6초 뒤 폭발.',
    fact: '페트리 접시는 1887년 독일의 율리우스 페트리가 고안했다. 접시에 파지를 떨어뜨리면 세균이 녹아 투명한 원(플라크)이 생기는데, 이것으로 파지 수를 센다.' },
  melee: { name: '메스', en: 'SCALPEL', dmg: 65, range: 2.6, cd: .7,
    desc: '[V] 앞을 빠르게 벤다. 탄이 떨어졌을 때 믿을 수 있는 마지막 도구.',
    fact: '메스는 네덜란드어 mes(칼)에서 온 말이다. 유전자를 자르는 CRISPR-Cas9은 "분자 메스"라고도 불리며 2020년 노벨 화학상을 받았다.' }
};

const MON = {
  virus: { name: '인플루엔자', en: 'INFLUENZA VIRUS', hp: 60, spd: 4.3, r: .62, fly: true, hover: 1.5, dmg: 11, reach: 1.4, cd: 1, score: 100, col: '#b48cff', cy: .72,
    desc: '뾰족한 스파이크 머리와 펄럭이는 목도리. 떼로 날아와 할퀸다.',
    fact: '인플루엔자 바이러스 표면에는 헤마글루티닌(HA, 세포에 붙는 열쇠)과 뉴라미니데이스(NA, 세포를 빠져나가는 가위)가 박혀 있다. H1N1, H5N1의 H와 N이 바로 이 두 단백질의 종류다.' },
  corona: { name: '코로나 여왕', en: 'CORONAVIRUS', hp: 120, spd: 2.8, r: .72, fly: true, hover: 2.4, dmg: 9, ranged: true, range: 24, cd: 3, pspd: 13, burst: 7, pcol: '#ff6a5a', score: 190, col: '#ff7a6a', cy: .78,
    desc: '왕관 모양 스파이크를 자랑한다. 잠깐 웅크렸다가 스파이크를 부채꼴로 퍼뜨린다.',
    fact: '코로나는 라틴어로 "왕관"이다. 표면의 스파이크 단백질이 사람 세포의 ACE2 수용체에 붙어 들어간다. RNA 바이러스라 돌연변이가 비교적 잦다.' },
  adeno: { name: '아데노', en: 'ADENOVIRUS', hp: 70, spd: 3, r: .6, fly: true, hover: 2.6, dmg: 10, ranged: true, range: 26, cd: 2, pspd: 15, pcol: '#ffde59', score: 130, col: '#58e0c8', cy: .8,
    desc: '정이십면체 갑옷을 입은 명사수. 멀리서 섬유 침을 던진다.',
    fact: '아데노바이러스는 20개의 정삼각형 면을 가진 정이십면체 캡시드 바이러스다. 12개 꼭짓점마다 긴 섬유 단백질이 튀어나와 세포에 달라붙는다. 감기·결막염의 원인이다.' },
  bacteria: { name: '대장균', en: 'E. COLI', hp: 110, spd: 4, charge: 9.5, r: .66, dmg: 16, reach: 1.6, cd: 1.2, score: 150, col: '#8fe05a', cy: .95,
    desc: '막대 모양 몸에 긴 편모 세 가닥. 편모를 프로펠러처럼 돌리며 갑자기 돌진한다.',
    fact: '대장균은 길이 약 2μm의 막대균(간균)이다. 편모는 회전 모터처럼 1초에 100바퀴 이상 돈다. 대부분 장 속에서 무해하게 살지만 O157 같은 변종은 위험하다.' },
  phage: { name: '변이 파지', en: 'ROGUE PHAGE', hp: 80, spd: 4.8, r: .6, dmg: 14, reach: 1.5, cd: 1.1, leap: true, score: 140, col: '#6ac8ff', cy: 1.1,
    desc: '페이션트 제로에게 조종당하는 여섯 다리 파지. 껑충 뛰어 덮친다.',
    fact: '실제 박테리오파지는 세균만 감염시키고 사람 세포에는 들어오지 못한다. 꼬리를 세균 표면에 꽂고 수축시켜 주사기처럼 DNA를 밀어 넣는다.' },
  amoeba: { name: '아메바', en: 'AMOEBA', hp: 170, spd: 2.4, r: .9, dmg: 14, ranged: true, range: 22, cd: 2.4, pspd: 12, lob: true, pcol: '#9be15d', score: 200, col: '#a8e05d', cy: .95,
    desc: '물렁물렁한 덩치. 몸을 출렁이며 산성 점액을 포물선으로 던진다.',
    fact: '아메바는 세포질을 흘려보내 위족(가짜 발)을 만들어 이동하고, 위족으로 먹이를 감싸 삼킨다. 대식세포의 식세포 작용과 같은 원리다.' },
  staph: { name: '황색포도상구균', en: 'STAPHYLOCOCCUS AUREUS', hp: 270, spd: 2.3, r: 1.05, dmg: 24, reach: 2.1, cd: 1.6, split: 'ministaph', slam: true, score: 300, col: '#ffc83a', cy: 1.2,
    desc: '황금빛 포도송이 거인. 내려찍기가 아프고, 쓰러지면 작은 구균 둘로 나뉜다!',
    fact: '포도상구균은 공 모양 세균이 여러 방향으로 분열해 포도송이처럼 모인다. 항생제 메티실린이 듣지 않는 MRSA는 병원 감염의 골칫거리다.' },
  ministaph: { name: '꼬마 구균', en: 'DAUGHTER COCCUS', hp: 65, spd: 4, r: .52, dmg: 12, reach: 1.4, cd: 1, score: 80, hidden: true, col: '#ffd45a', cy: .6 },
  prion: { name: '프리온', en: 'PRION', hp: 28, spd: 7.2, r: .42, dmg: 7, reach: 1.15, cd: .6, score: 60, col: '#e07aff', cy: .55,
    desc: '잘못 접힌 단백질 꼬마. 작고 매우 빠르며 떼로 몰려온다.',
    fact: '프리온은 DNA도 RNA도 없는 "잘못 접힌 단백질"이다. 정상 단백질과 닿으면 그 단백질도 잘못 접히게 만들어 퍼진다. 광우병, 크로이츠펠트-야코프병의 원인이다.' },
  hpylori: { name: '헬리코박터', en: 'HELICOBACTER PYLORI', hp: 130, spd: 3.4, r: .62, dmg: 15, reach: 1.7, cd: 1.3, spin: true, score: 190, col: '#4ae0c0', cy: 1,
    desc: '나선형 몸으로 팽이처럼 돌며 파고든다. 회전 중에는 정면을 피하자.',
    fact: '헬리코박터 파일로리는 요소 분해 효소로 암모니아를 만들어 강한 위산 속에서도 살아남는다. 위궤양의 원인임을 밝힌 배리 마셜은 직접 균을 마셔 증명했고 2005년 노벨상을 받았다.' },
  tb: { name: '결핵균 신사', en: 'MYCOBACTERIUM TUBERCULOSIS', hp: 320, spd: 1.8, r: .85, dmg: 22, reach: 2, cd: 1.7, armor: .55, slam: true, score: 340, col: '#e8b86a', cy: 1.1,
    desc: '두꺼운 왁스 갑옷을 두른 느린 신사. 몸통은 피해를 절반 가까이 막아 낸다. 얼굴을 노리거나 태우자!',
    fact: '결핵균은 세포벽에 미콜산이라는 왁스 성분이 많아 약이 잘 스며들지 않는다. 그래서 여러 약을 6개월 이상 함께 먹어야 한다. 로베르트 코흐가 1882년에 발견했다.' },
  candida: { name: '칸디다', en: 'CANDIDA', hp: 150, spd: 2.7, r: .75, dmg: 9, ranged: true, range: 20, cd: 3.2, pspd: 11, lob: true, spore: true, pcol: '#f0c8ff', score: 220, col: '#f0b8ff', cy: 1,
    desc: '균사 뿔이 자란 곰팡이. 포자 주머니를 던져 끈적한 구름을 만든다. 구름 속에서는 느려진다.',
    fact: '칸디다는 세균이 아니라 진균(효모)이다. 몸에 늘 살지만 면역이 약해지면 실 같은 균사를 뻗어 조직을 파고든다. 항생제로는 낫지 않고 항진균제가 필요하다.' },
  strep: { name: '연쇄상구균', en: 'STREPTOCOCCUS', hp: 140, spd: 3.5, r: .7, dmg: 8, ranged: true, range: 25, cd: 2.6, pspd: 18, chain: 4, pcol: '#ff9a5a', score: 210, col: '#ff9a6a', cy: .95,
    desc: '사슬처럼 이어진 꼬리가 길다. 구슬 네 개를 줄줄이 던진다.',
    fact: '연쇄상구균은 한 방향으로만 분열해 염주처럼 이어진다. 인후염과 충치(뮤탄스균)의 원인이며, 플레밍이 발견한 페니실린이 잘 듣는다.' },
  boss: { name: '페이션트 제로', en: 'PATIENT ZERO', hp: 5200, spd: 2.6, r: 2.5, fly: true, hover: 4.2, dmg: 30, reach: 4.2, cd: 1.6, score: 5000, boss: true, col: '#ff3b8b', cy: 2.8,
    desc: '모든 감염의 근원. 왕관과 네 촉수를 가진 거대 슈퍼 바이러스. 가슴의 빛나는 핵이 약점이다.',
    fact: '"페이션트 제로(지표 환자)"는 역학 조사에서 감염병을 처음 퍼뜨린 사람을 뜻한다. 감염 경로를 거꾸로 추적해 찾아내면 전파 고리를 끊는 데 큰 도움이 된다.' }
};

const MAPS = {
  lab: { name: '국립 백신 연구소', en: 'VACCINE CAMPUS', ic: 'school', desc: '유리 온실과 옥상 전망대, 컨테이너 연구실이 있는 연구소 광장.' },
  bench: { name: '거대 실험대', en: 'GIANT LAB BENCH', ic: 'microscope', desc: '작아진 채로 비커와 현미경, 책 더미 사이를 누빈다.' },
  vessel: { name: '혈관 협곡', en: 'VESSEL CANYON', ic: 'drop', desc: '피가 흐르는 물길에 올라타면 떠밀려 간다. 적혈구를 밟고 건너자.' },
  lung: { name: '폐포 정원', en: 'ALVEOLI GARDEN', ic: 'lungs', desc: '숨결을 타고 하늘 발판까지 떠오를 수 있는 분홍 정원.' },
  necro: { name: '괴사 지대', en: 'NECROSIS ZONE', ic: 'skull', desc: '산성 웅덩이와 수정, 뼈 아치가 늘어선 폭풍의 땅.' }
};
const MAP_IDS = Object.keys(MAPS);
const mapLabel = m => `<i data-ic="${MAPS[m].ic}"></i> ${MAPS[m].name}`;

const NPC = {
  helix: { nm: '헬릭스 박사', im: 'helix', col: '#33b9a6' }, bibi: { nm: '비비 연구원', im: 'bcell', col: '#ff6fb5' }, mac: { nm: '맥 연구원', im: 'macro', col: '#f0a81c' },
  den: { nm: '덴 연구원', im: 'dend', col: '#fb923c' }, zero: { nm: '???', im: 'boss', col: '#ff3b8b' }, me: { nm: '나', im: null, col: '#38b6ff' }
};

const CHAPTERS = [
  { id: 1, map: 'lab', title: '실험실 유출', en: 'OUTBREAK', bg: 'linear-gradient(135deg,#2c7fd6,#5fd1ff)', weapons: ['rifle', 'shotgun'],
    blurb: '제7 연구동에서 변종 바이러스가 유출됐다. 연구소 광장을 정리하라.',
    intro: [['helix', '들리나? 제7 연구동에서 보관하던 변종 바이러스가 유출됐네! 게다가 사람만큼 커졌어!'],
      ['helix', '바이러스는 혼자서는 번식하지 못해. 숙주 세포에 들어가 그 세포의 기계를 빌려 복제하지. 연구원들에게 닿기 전에 막아야 하네.'],
      ['bibi', '자동 주사기 소총에 따끈따끈한 항체 주사액을 채워 뒀어요! 바이러스 표면 단백질에 딱 달라붙을 거예요.'],
      ['helix', '얼굴을 맞히면 치명타야. 3번을 누르면 시험관 산탄총으로 바뀌고, 달리다가 C를 누르면 미끄러진다네. 초록 불이 켜진 장치는 E로 쓸 수 있어!']],
    waves: [[['virus', 6]], [['virus', 7], ['bacteria', 2]], [['virus', 6], ['bacteria', 3], ['adeno', 2]]],
    radio: { 2: ['bibi', '막대 모양 세균, 대장균이에요! 편모를 돌리면서 갑자기 돌진하니까 조심하세요!'], 3: ['helix', '정이십면체 아데노바이러스다! 멀리서 침을 던지니 엄폐물 뒤에서 싸우게!'] },
    outro: [['helix', '훌륭해! 광장은 안전하네.'], ['den', '박사님… 놈들이 실험대 위로 도망쳤어요. 그런데 크기가 다시 줄어들고 있어요!'], ['helix', '그렇다면 우리도 작아져야지. 축소 장치를 켜게!']] },
  { id: 2, map: 'bench', title: '실험대 위의 추격', en: 'SHRUNK', bg: 'linear-gradient(135deg,#2a9a7a,#ffd27a)', weapons: ['rifle', 'smg', 'shotgun', 'burner'],
    blurb: '손톱만큼 작아져 비커와 현미경 사이를 누비는 추격전.',
    intro: [['den', '우와, 비커가 빌딩만 해요! 노란 줄은 집라인이에요. 가까이 가서 E를 누르면 타고 갈 수 있어요.'],
      ['mac', '8채널 피펫(2번)과 분젠 버너(6번)를 가져왔다. 불에 달구면 세균은 끝이다. 화염 멸균이지.'],
      ['zero', '…꼬마 과학자들이 여기까지 오다니. 내 아이들아, 저들을 감염시켜라.'],
      ['helix', '방금 그 목소리…! 정신 바짝 차리게. 놈이 파지를 변이시켜 조종하고 있네!']],
    waves: [[['bacteria', 4], ['virus', 4]], [['phage', 5], ['bacteria', 3]], [['strep', 3], ['phage', 3], ['virus', 4]], [['staph', 2], ['bacteria', 4], ['adeno', 3]]],
    radio: { 2: ['den', '변이 파지예요! 원래 파지는 세균만 감염시키는데, 저건 조작당했어요. 높이 뛰어오르니 위를 조심해요!'], 3: ['bibi', '사슬처럼 이어진 연쇄상구균이에요! 구슬을 네 개씩 던져요. 옆으로 움직이세요!'], 4: ['mac', '황금색 덩치는 포도상구균이다. 쓰러뜨리면 둘로 나뉘니 끝까지 방심하지 마라.'] },
    outro: [['mac', '후… 배가 고프군.'], ['helix', '놈들이 주사 바늘을 타고 혈관으로 들어갔네! 우리도 따라간다!']] },
  { id: 3, map: 'vessel', title: '혈관 협곡 돌파', en: 'BLOODSTREAM', bg: 'linear-gradient(135deg,#b3263c,#ff8a5c)', weapons: ['rifle', 'smg', 'shotgun', 'cryo'],
    blurb: '혈류를 타고 퍼지는 병원균 무리를 협곡에서 막아라.',
    intro: [['den', '여긴 혈관 속이에요. 적혈구 하나에는 헤모글로빈이 약 2억 7천만 개나 들어 있어요! 붉은 물길을 밟으면 떠밀려 가니 조심해요.'],
      ['bibi', '액체 질소 분사기(7번)도 챙겼어요. 영하 196도! 오래 쏘면 꽁꽁 얼어 버려요.'],
      ['zero', '차갑고 뜨겁게 해 봐야 소용없다. 나는 이미 온몸을 돌고 있으니.']],
    waves: [[['hpylori', 3], ['virus', 5]], [['amoeba', 2], ['hpylori', 3], ['phage', 3]], [['corona', 3], ['virus', 6], ['bacteria', 3]], [['tb', 2], ['amoeba', 2], ['strep', 3], ['prion', 5]]],
    radio: { 2: ['bibi', '아메바가 산성 점액을 던져요! 포물선으로 날아오니까 옆으로 피하세요!'], 3: ['helix', '왕관을 쓴 코로나 여왕이야! 웅크리면 스파이크가 부채꼴로 퍼지니 엄폐하게!'], 4: ['mac', '왁스 갑옷을 두른 결핵균이다. 몸통은 단단하니 얼굴을 노려라.'] },
    outro: [['mac', '마지막 놈까지 정리했다.'], ['helix', '놈의 다음 목표는 폐야! 폐포가 감염되면 숨을 쉴 수 없게 되네!']] },
  { id: 4, map: 'lung', title: '폐포 방어선', en: 'HOLD THE LUNGS', bg: 'linear-gradient(135deg,#d6568a,#ffc1d9)', weapons: ['rifle', 'smg', 'shotgun', 'sniper', 'burner', 'cryo'], hold: 60,
    blurb: '가스 교환 거점을 지켜라. 원 안에 머물러 정화 게이지를 채워야 한다.',
    intro: [['helix', '폐포는 지름 0.2mm 정도의 작은 공기주머니야. 3억 개가 넘고, 다 펼치면 테니스장 넓이라네!'],
      ['helix', '여기서 산소가 혈액으로, 이산화탄소가 공기로 확산되지. 중앙의 가스 교환 거점을 지켜야 하네.'],
      ['bibi', '롱 니들 저격 주사기(4번)가 도착했어요! 우클릭으로 현미경 조준경을 열 수 있어요.'],
      ['helix', '초록색 원 안에 머물러 정화 게이지를 100%까지 채우게! 밖으로 나가면 게이지가 멈춘다!']],
    radio: { 25: ['den', '게이지 25%! 칸디다가 포자 구름을 만들고 있어요. 구름 속에선 느려져요!'], 50: ['bibi', '절반 왔어요! 숨 쉬는 게 한결 편해졌어요!'], 75: ['helix', '조금만 더! 놈들이 총공세를 펼친다!'] },
    spawnTypes: [['virus', 5], ['adeno', 2], ['bacteria', 2], ['candida', 2], ['corona', 1], ['phage', 1]],
    outro: [['helix', '폐가 다시 숨을 쉬네! 훌륭해!'], ['den', '추적 완료… 감염의 근원은 괴사 지대예요. 거대한 무언가가 자라고 있어요.'], ['zero', '제법이군. 좋다. 직접 상대해 주지.']] },
  { id: 5, map: 'necro', title: '페이션트 제로', en: 'PATIENT ZERO', bg: 'linear-gradient(135deg,#4b2a7a,#ff3b8b)', weapons: ['rifle', 'smg', 'shotgun', 'sniper', 'launcher', 'burner', 'cryo'], boss: true,
    blurb: '모든 감염의 근원, 거대 슈퍼 바이러스를 쓰러뜨려라.',
    intro: [['zero', '나는 최초의 감염자, 페이션트 제로! 모든 세포는 나의 복제 공장이 될 것이다!'],
      ['helix', '가슴에서 빛나는 핵이 약점이야! 스파이크 탄막은 엄폐물로 피하고!'],
      ['mac', '플라스크 발사기(5번)다. 아끼지 말고 전부 쏟아부어라.'],
      ['bibi', '기억 B세포가 놈의 항원을 기억했어요. 이제 우리 항체가 정확히 들어갈 거예요!']],
    radio: { 66: ['den', '놈이 돌진하기 시작했어요! 옆으로 피하세요!'], 33: ['zero', '크아아아! 감히 내 캡시드에 흠집을!'], 15: ['helix', '거의 다 됐네! 마지막 일격을!'] },
    outro: [['zero', '이럴 수가… 면역… 기억이…'], ['helix', '해냈어! 페이션트 제로를 쓰러뜨렸네!'], ['bibi', '기억 세포에 저장 완료! 이제 이 녀석이 다시 와도 우리 몸이 바로 알아볼 거예요.'], ['helix', '모두 수고했네. 이제 원래 크기로 돌아가서… 손부터 씻자고. 작전 종료!']] }
];
const DIFFS = [{ name: '쉬움', hp: .7, dmg: .55, n: .8 }, { name: '보통', hp: 1, dmg: 1, n: 1 }, { name: '어려움', hp: 1.3, dmg: 1.45, n: 1.3 }];
