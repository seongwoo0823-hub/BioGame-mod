/* 바이오 오디세이 — 게임 데이터 (모두 새로 설계한 원작 데이터)
 * 실험실 배양 접시에서 깨어난 미생물이 6개 서식지를 지나 자연으로 돌아가는 여정.
 * 체력 단위: 1칸 = 1 (피격 1회 = 1칸)
 */
window.BO_DATA = (() => {
  // ───────── 플레이 캐릭터 ─────────
  // hp: 최대 체력(칸), dmg: 탄 피해, rate: 발사 간격(틱, 1/60초), spd: 이동 속도(px/틱),
  // range: 사거리(px), sspd: 탄속(px/틱), size: 탄 반지름
  const CHARS = [
    {id:'para', name:'짚신벌레', en:'Paramecium', color:'#9fd8ff', shot:'#bfe8ff',
      hp:6, dmg:3.4, rate:21, spd:3.0, range:330, sspd:7, size:7, bombs:1, keys:0,
      perk:'섬모 운동', perkDesc:'균형 잡힌 기본 세포. 폭탄 1개를 가지고 시작해요.',
      fact:'몸 표면을 덮은 수천 개의 섬모를 노처럼 저어 헤엄쳐요. 입 구멍(세포구)으로 먹이를 삼켜요.',
      unlock:null},
    {id:'eugl', name:'유글레나', en:'Euglena', color:'#7be07a', shot:'#c8ff8a',
      hp:4, dmg:2.7, rate:13, spd:3.25, range:310, sspd:7.5, size:6, bombs:0, keys:0,
      perk:'광합성', perkDesc:'방을 비울 때마다 35% 확률로 체력 1칸 회복. 대신 몸이 약해요.',
      fact:'엽록체로 광합성도 하고 먹이도 먹는, 식물과 동물의 특징을 모두 가진 원생생물이에요. 안점으로 빛을 느껴요.',
      unlock:{floor:2, text:'2번째 서식지(연못) 돌파'}},
    {id:'amoe', name:'아메바', en:'Amoeba', color:'#e9a8ff', shot:'#f4c8ff',
      hp:8, dmg:5.4, rate:33, spd:2.6, range:270, sspd:6, size:11, bombs:1, keys:0,
      perk:'위족', perkDesc:'느리지만 튼튼해요. 탄이 크고 적을 멀리 밀쳐내요.',
      fact:'세포질을 흘려 보내 만든 위족(헛발)으로 기어가고, 먹이를 감싸 삼켜요(식세포 작용).',
      unlock:{floor:4, text:'4번째 서식지(잎 속) 돌파'}},
    {id:'tard', name:'물곰', en:'Tardigrade', color:'#ffc98a', shot:'#ffe2b0',
      hp:4, dmg:3.3, rate:22, spd:2.9, range:310, sspd:7, size:7, bombs:0, keys:1,
      perk:'휴면(건면)', perkDesc:'방마다 처음 받는 피해 1번을 무시해요. 효소 열쇠 1개로 시작.',
      fact:'완보동물이라고도 해요. 물이 없으면 몸을 말려 휴면 상태가 되어 극한의 추위·더위·진공도 견뎌요.',
      unlock:{floor:7, text:'여정 완주(6개 서식지 돌파)'}},
  ];

  // ───────── 서식지(층) ─────────
  const FLOORS = [
    {name:'배양 접시', en:'PETRI DISH', sub:'실험실 한천 배지', bg:'#3a2e14', floor:'#c9a85a', floor2:'#b8964a', wall:'#6b5526', rock:'#e7d18e', glow:'#ffe9a0', music:[0,3,7,10]},
    {name:'연못', en:'POND', sub:'햇빛이 드는 민물', bg:'#0f2d33', floor:'#2f7f86', floor2:'#296f76', wall:'#174b52', rock:'#8fc9b0', glow:'#9ff6ff', music:[0,2,7,9]},
    {name:'흙 속', en:'SOIL', sub:'부엽토 1cm 아래', bg:'#24160c', floor:'#6b4a2c', floor2:'#5e4026', wall:'#3a2716', rock:'#a07a52', glow:'#ffcf8a', music:[0,3,5,8]},
    {name:'잎 속', en:'LEAF', sub:'해면 조직 사이', bg:'#0f2a12', floor:'#4f9a3e', floor2:'#468a37', wall:'#24501c', rock:'#a8e07a', glow:'#d8ff9a', music:[0,4,7,11]},
    {name:'장 속', en:'GUT', sub:'융털이 가득한 소장', bg:'#2e0f1a', floor:'#b45a6e', floor2:'#a24f62', wall:'#6a2436', rock:'#f0a0b2', glow:'#ffb0c4', music:[0,1,5,8]},
    {name:'혈관', en:'BLOODSTREAM', sub:'면역계의 심장부', bg:'#2a0508', floor:'#8e1e26', floor2:'#7e1a21', wall:'#4c0a10', rock:'#e8606a', glow:'#ff8080', music:[0,3,6,10]},
  ];

  // ───────── 적 ─────────
  // ai: chase / wander / split / bounce / turret / hop / spread / burst / charge / snake / swarm / spinner / tele / dash
  const ENEMIES = {
    // 1. 배양 접시
    ecoli:  {name:'대장균', f:1, ai:'chase', hp:6, spd:1.15, r:13, col:'#7fd06a', shape:'rod', fact:'장 속에 흔한 막대 모양 세균. 대부분은 무해하지만 일부 균주는 식중독을 일으켜요.'},
    colony: {name:'세균 군체', f:1, ai:'split', hp:13, spd:0.7, r:21, col:'#d6c24c', shape:'blob', into:'mini', fact:'한 세균이 분열을 거듭해 눈에 보일 만큼 쌓인 덩어리. 한천 배지 위에 동그랗게 자라요.'},
    mini:   {name:'작은 세균', f:1, ai:'chase', hp:4, spd:1.6, r:9, col:'#e8d86a', shape:'coccus', fact:'구균 — 공 모양 세균이에요.', hide:true},
    pill:   {name:'항생제 알약', f:1, ai:'bounce', hp:9, spd:2.1, r:14, col:'#ff7a8a', shape:'pill', fact:'세균의 세포벽이나 단백질 합성을 막는 약. 함부로 쓰면 내성균이 생겨요.'},
    agar:   {name:'한천 포탑', f:1, ai:'turret', hp:11, spd:0, r:18, col:'#c8a040', shape:'mound', fire:110, bspd:3.2, fact:'한천은 우뭇가사리에서 얻는 물질로, 미생물을 기르는 배지를 굳히는 데 써요.'},
    // 2. 연못
    daphnia:{name:'물벼룩', f:2, ai:'hop', hp:11, spd:5, r:15, col:'#ffd27a', shape:'daphnia', fact:'더듬이를 저어 깡충깡충 헤엄치는 작은 갑각류. 몸이 투명해 심장이 뛰는 게 보여요.'},
    rotifer:{name:'윤충', f:2, ai:'chase', hp:10, spd:1.45, r:14, col:'#9be8d8', shape:'rotifer', fact:'머리의 섬모관이 바퀴처럼 돌아 보여서 "바퀴 동물"이라고 불러요.'},
    cyano:  {name:'남세균', f:2, ai:'turret', hp:13, spd:0, r:16, col:'#3fbfa0', shape:'chain', fire:95, bspd:3.4, n:2, fact:'광합성을 하는 세균. 수십억 년 전 지구 대기에 산소를 채운 주인공이에요.'},
    larva:  {name:'모기 유충', f:2, ai:'spread', hp:13, spd:0.9, r:15, col:'#b0a080', shape:'larva', fire:120, bspd:3.2, n:3, fact:'장구벌레라고도 해요. 꼬리의 숨관을 물 밖으로 내밀어 숨 쉬어요.'},
    // 3. 흙 속
    nematode:{name:'선충', f:3, ai:'snake', hp:18, spd:1.5, r:12, col:'#e8d0b0', shape:'worm', seg:6, fact:'흙 한 줌에 수천 마리가 사는 실 모양 동물. 예쁜꼬마선충은 유명한 모델 생물이에요.'},
    sporang:{name:'포자낭', f:3, ai:'burst', hp:16, spd:0, r:17, col:'#9a7ad0', shape:'sporang', fire:130, bspd:2.8, n:8, fact:'곰팡이가 포자를 만들어 담아 두는 주머니. 터지면 포자가 사방으로 퍼져요.'},
    mite:   {name:'진드기', f:3, ai:'charge', hp:16, spd:5.5, r:15, col:'#c0603a', shape:'mite', fact:'다리가 8쌍이 아닌 4쌍 — 곤충이 아니라 거미류예요. 흙 속 유기물을 분해해요.'},
    spring: {name:'톡토기', f:3, ai:'hop', hp:10, spd:6.5, r:12, col:'#c8c8e0', shape:'spring', fact:'배 밑의 도약기를 튕겨 몸길이의 수십 배를 뛰어올라요.'},
    // 4. 잎 속
    aphid:  {name:'진딧물', f:4, ai:'swarm', hp:7, spd:1.9, r:10, col:'#9ae060', shape:'aphid', group:4, fact:'식물의 체관에 입을 꽂아 즙을 빨아요. 짝짓기 없이 새끼를 낳기도 해요(단위 생식).'},
    rodvir: {name:'막대 바이러스', f:4, ai:'spinner', hp:18, spd:1.1, r:15, col:'#d0f070', shape:'rodvir', fly:true, fire:14, bspd:2.6, fact:'단백질 껍질이 RNA를 감싼 막대 모양 식물 바이러스. 최초로 발견된 바이러스도 이런 모양이었어요.'},
    stoma:  {name:'공변세포', f:4, ai:'burst', hp:20, spd:0, r:18, col:'#70c050', shape:'stoma', fire:100, bspd:3, n:6, rot:true, fact:'기공을 둘러싼 콩팥 모양 세포 한 쌍. 부풀고 줄어들며 기공을 열고 닫아요.'},
    thrips: {name:'총채벌레', f:4, ai:'dash', hp:14, spd:7, r:12, col:'#3a3020', shape:'thrips', fact:'날개 가장자리에 술 같은 털이 달린 1mm 남짓한 곤충. 잎 세포를 긁어 먹어요.'},
    // 5. 장 속
    badbac: {name:'살모넬라균', f:5, ai:'chase', hp:15, spd:1.9, r:13, col:'#e86a50', shape:'flagrod', fact:'익히지 않은 달걀이나 고기로 옮는 식중독균. 여러 가닥의 편모로 헤엄쳐요.'},
    roundw: {name:'회충', f:5, ai:'snake', hp:26, spd:1.7, r:14, col:'#f0d8c8', shape:'worm', seg:8, fact:'사람 장에 기생하는 선형동물. 채소를 잘 씻고 손을 씻으면 막을 수 있어요.'},
    acid:   {name:'위산 방울', f:5, ai:'bounce', hp:16, spd:2.6, r:15, col:'#e0f060', shape:'drop', trail:true, fact:'위액의 염산은 pH 1~2. 음식 속 세균을 죽이고 펩신을 활성화해요.'},
    cholera:{name:'콜레라균', f:5, ai:'dash', hp:18, spd:7.5, r:13, col:'#7ab0ff', shape:'vibrio', fact:'쉼표처럼 휜 세균. 독소가 장에서 물을 빼내 심한 설사를 일으켜요.'},
    // 6. 혈관
    neutro: {name:'호중구', f:6, ai:'chase', hp:24, spd:1.75, r:17, col:'#f0e8f8', shape:'neutro', fact:'백혈구 중 가장 많아요. 감염 부위에 제일 먼저 달려와 세균을 삼켜요.'},
    antib:  {name:'항체 포대', f:6, ai:'spread', hp:20, spd:0.8, r:15, col:'#ffe066', shape:'antibody', fly:true, fire:105, bspd:3.6, n:3, fact:'Y자 모양 단백질. 팔 끝으로 항원을 붙잡아 표시해 두면 다른 면역 세포가 처리해요.'},
    platelet:{name:'혈소판', f:6, ai:'charge', hp:18, spd:6.5, r:13, col:'#ffb0a0', shape:'platelet', fact:'핵이 없는 세포 조각. 상처가 나면 뭉쳐서 피를 굳혀요.'},
    nkcell: {name:'NK세포', f:6, ai:'tele', hp:22, spd:0, r:16, col:'#c080ff', shape:'nk', fire:70, bspd:4, fact:'자연 살해 세포. 이상한 세포를 스스로 알아보고 구멍을 내 없애요.'},
  };

  // ───────── 보스 ─────────
  const BOSSES = [
    {id:'b1', name:'메가 콜로니', title:'한천 위의 지배자', hp:280, r:46, col:'#e0c050', shape:'bossColony', minion:'mini',
      fact:'세균은 20분마다 분열할 수 있어요. 하룻밤이면 세포 하나가 눈에 보이는 군체가 돼요.'},
    {id:'b2', name:'히드라', title:'연못의 출아 군주', hp:380, r:40, col:'#6ad0a8', shape:'bossHydra', minion:'rotifer',
      fact:'몸에서 새 개체가 혹처럼 자라나 떨어지는 "출아법"으로 번식해요. 잘려도 다시 자라요.'},
    {id:'b3', name:'곰팡이 군주', title:'균사망의 왕', hp:500, r:44, col:'#b08ad8', shape:'bossFungus', minion:'sporang',
      fact:'곰팡이 몸은 실 같은 균사로 이루어져 땅속에 거대한 그물을 펼쳐요. 낙엽을 분해하는 일꾼이에요.'},
    {id:'b4', name:'모자이크 바이러스 거인', title:'잎을 얼룩지게 하는 자', hp:640, r:42, col:'#c8f060', shape:'bossVirus', minion:'aphid',
      fact:'담배 모자이크 바이러스는 잎에 얼룩무늬를 만들어요. 진딧물 같은 곤충이 옮기기도 해요.'},
    {id:'b5', name:'촌충 여왕', title:'장벽의 기생자', hp:780, r:30, col:'#f4e0c8', shape:'bossWorm', minion:'badbac', seg:12,
      fact:'촌충은 마디(편절)마다 생식 기관이 있고, 머리의 갈고리와 빨판으로 장벽에 붙어요.'},
    {id:'b6', name:'대식세포 거인', title:'면역계 최후의 방어선', hp:1050, r:52, col:'#e8d8ff', shape:'bossMacro', minion:'neutro',
      fact:'"크게 먹는 세포". 병원체를 통째로 삼켜 분해하고, 그 조각을 다른 면역 세포에게 보여 줘요.'},
  ];

  // ───────── 아이템 ─────────
  // s: 아이콘 모양, c: 색, pool: room(일반)/shop/boss, q: 등급(1~4)
  // fx: 능력치 변화 — dmg(+), dmgMul(×), rate(+틱), rateMul(×), spd, range, sspd, size, maxHp, heal, luck, bombs, keys, atp
  // flags: pierce homing multi spread crit poison burst split bounce spectral orbit familiar revive regen lifesteal
  //        guard iframes spikeProof map dodge clearAtp
  const ITEMS = [
    {id:'mito', name:'미토콘드리아', s:'mito', c:'#ff8a4c', q:2, fx:{dmg:1}, desc:'공격력 +1',
      fact:'세포 호흡으로 ATP를 만드는 "세포의 발전소". 자기만의 DNA를 따로 가지고 있어요.'},
    {id:'ribo', name:'리보솜', s:'ribo', c:'#7ac8ff', q:2, fx:{rate:-3}, desc:'연사 속도 ↑',
      fact:'mRNA의 유전 정보를 읽어 아미노산을 이어 붙여 단백질을 만드는 작은 공장이에요.'},
    {id:'flag', name:'편모', s:'flag', c:'#ffe07a', q:1, fx:{spd:0.5}, desc:'이동 속도 +0.5',
      fact:'세균의 편모는 밑동의 모터가 돌면서 프로펠러처럼 회전해요. 1초에 수백 바퀴!'},
    {id:'cilia', name:'섬모', s:'cilia', c:'#bfe8ff', q:1, fx:{range:80, sspd:1}, desc:'사거리 ↑ · 탄속 ↑',
      fact:'세포 표면의 짧은 털. 우리 기관지의 섬모는 먼지를 목 쪽으로 쓸어 올려요.'},
    {id:'wall', name:'세포벽', s:'hex', c:'#d8b070', q:1, fx:{maxHp:2, heal:2}, desc:'최대 체력 +2',
      fact:'식물은 셀룰로스, 세균은 펩티도글리칸, 균류는 키틴으로 된 세포벽을 가져요.'},
    {id:'chloro', name:'엽록체', s:'chloro', c:'#5fd068', q:2, flags:['regen'], desc:'방을 비울 때마다 25% 확률로 체력 1 회복',
      fact:'빛에너지로 이산화 탄소와 물에서 포도당을 만드는 광합성의 현장이에요.'},
    {id:'enzyme', name:'소화 효소', s:'scissor', c:'#ff6a9a', q:3, flags:['pierce'], desc:'탄이 적을 관통',
      fact:'녹말을 엿당으로, 단백질을 아미노산으로 — 효소는 큰 분자를 잘게 자르는 생체 촉매예요.'},
    {id:'antibody', name:'항체', s:'yshape', c:'#ffe066', q:3, flags:['homing'], desc:'탄이 적을 따라감',
      fact:'항체 하나는 특정 항원 하나에만 결합해요. 이것을 "항원-항체 반응의 특이성"이라고 해요.'},
    {id:'mitosis', name:'체세포 분열', s:'split', c:'#9ad0ff', q:3, flags:['multi'], fx:{dmgMul:0.85}, desc:'탄 2발 동시 발사 (공격력 약간 ↓)',
      fact:'전기-중기-후기-말기를 거쳐 유전 정보가 똑같은 딸세포 2개가 생겨요.'},
    {id:'meiosis', name:'감수 분열', s:'split4', c:'#c09aff', q:3, flags:['spread'], fx:{rate:4}, desc:'탄 3갈래 발사 (연사 ↓)',
      fact:'두 번 연속 분열해 염색체 수가 절반인 생식세포 4개를 만들어요. 유전적 다양성의 원천!'},
    {id:'crispr', name:'크리스퍼 가위', s:'scissor', c:'#7affd0', q:3, flags:['crit'], desc:'15% 확률로 3배 피해',
      fact:'세균이 바이러스를 기억해 잘라 내던 면역 체계를 유전자 편집 도구로 바꾼 기술이에요.'},
    {id:'toxin', name:'외독소', s:'drop', c:'#a0ff60', q:2, flags:['poison'], desc:'맞은 적이 중독되어 계속 피해',
      fact:'파상풍균, 보툴리누스균 등은 아주 적은 양으로도 치명적인 단백질 독소를 내보내요.'},
    {id:'spore', name:'포자', s:'spore', c:'#d0a0ff', q:2, flags:['burst'], desc:'적을 처치하면 탄 6발이 터져 나감',
      fact:'탄저균의 내생 포자는 수십 년을 휴면하다가 조건이 맞으면 다시 깨어나요.'},
    {id:'lyso', name:'리소좀', s:'bubble', c:'#ff9a6a', q:2, flags:['lifesteal'], desc:'적 18마리 처치마다 체력 1 회복',
      fact:'가수분해 효소가 든 주머니. 낡은 소기관이나 삼킨 세균을 분해해 재활용해요.'},
    {id:'centro', name:'중심체', s:'centro', c:'#ffd0a0', q:2, flags:['orbit'], desc:'몸 주위를 도는 위성이 적 탄을 막고 피해를 줌',
      fact:'중심립 2개가 직각으로 놓인 구조. 세포 분열 때 방추사가 뻗어 나오는 출발점이에요.'},
    {id:'phage', name:'박테리오파지', s:'phage', c:'#b0c8ff', q:3, flags:['familiar'], desc:'따라다니며 같이 쏘는 파지 친구',
      fact:'세균만 골라 감염하는 바이러스. 항생제 대신 쓰는 "파지 치료"가 연구되고 있어요.'},
    {id:'telo', name:'텔로미어', s:'telo', c:'#ff6a6a', q:4, flags:['revive'], desc:'쓰러지면 한 번 되살아남 (체력 절반)',
      fact:'염색체 끝을 보호하는 반복 서열. 분열할 때마다 짧아져 세포 노화의 시계로 여겨져요.'},
    {id:'golgi', name:'골지체', s:'golgi', c:'#ffb0e0', q:2, fx:{size:3, dmg:0.5}, desc:'탄이 커지고 공격력 +0.5',
      fact:'납작한 주머니가 쌓인 구조. 단백질에 꼬리표를 달아 포장한 뒤 목적지로 보내요.'},
    {id:'er', name:'소포체', s:'er', c:'#a0d8ff', q:1, fx:{rate:-2, range:40}, desc:'연사 ↑ · 사거리 ↑',
      fact:'리보솜이 붙은 거친면 소포체는 단백질을, 매끈면 소포체는 지질을 만들어요.'},
    {id:'nucmem', name:'핵막', s:'ring2', c:'#c8b0ff', q:2, flags:['iframes'], fx:{maxHp:1, heal:1}, desc:'최대 체력 +1 · 피격 후 무적 시간 ↑',
      fact:'두 겹의 막에 핵공이 뚫려 있어요. DNA는 핵 안에 머물고 mRNA가 핵공으로 나가요.'},
    {id:'vacuole', name:'액포', s:'bubble', c:'#80c8ff', q:1, fx:{bombs:3}, desc:'과산화수소 폭탄 +3',
      fact:'식물 세포의 커다란 액포는 물과 색소를 저장하고 세포를 팽팽하게 받쳐 줘요.'},
    {id:'cyto', name:'세포 골격', s:'cyto', c:'#e0e0a0', q:1, fx:{sspd:1.5, spd:0.2}, desc:'탄속 ↑ · 이동 속도 ↑',
      fact:'미세섬유·중간섬유·미세소관이 세포 모양을 잡고, 소기관을 실어 나르는 길이 돼요.'},
    {id:'atpase', name:'ATP 합성 효소', s:'rotor', c:'#ffd040', q:1, flags:['clearAtp'], fx:{atp:5}, desc:'ATP +5 · 방을 비울 때마다 ATP +1',
      fact:'수소 이온이 지나갈 때 실제로 빙글빙글 도는 분자 모터. 돌 때마다 ATP를 만들어요.'},
    {id:'insulin', name:'인슐린', s:'syringe', c:'#7af0ff', q:1, fx:{maxHp:1, heal:99}, desc:'체력 모두 회복 · 최대 체력 +1',
      fact:'이자의 β세포가 만드는 호르몬. 세포가 포도당을 흡수하게 해 혈당을 낮춰요.'},
    {id:'adren', name:'아드레날린', s:'bolt', c:'#ff5050', q:2, fx:{rate:-4, spd:0.2}, desc:'연사 ↑↑ · 이동 속도 ↑',
      fact:'부신 속질에서 나오는 호르몬. 심장 박동을 빠르게 하고 "싸우거나 도망칠" 준비를 시켜요.'},
    {id:'hemo', name:'헤모글로빈', s:'disc', c:'#ff4a5a', q:2, fx:{maxHp:2, heal:1}, desc:'최대 체력 +2',
      fact:'적혈구 속 철을 가진 단백질. 폐에서 산소와 결합하고 조직에서 내려놓아요.'},
    {id:'recomb', name:'유전자 재조합', s:'dna', c:'#ff9af0', q:2, flags:['random2'], desc:'무작위 능력치 2개 상승',
      fact:'감수 분열 중 상동 염색체가 서로 조각을 바꾸는 "교차"로 새로운 조합이 생겨요.'},
    {id:'mutant', name:'돌연변이', s:'dna', c:'#ff5a2a', q:3, fx:{dmg:2, range:-60}, desc:'공격력 +2 · 사거리 ↓',
      fact:'DNA 염기 서열이 바뀌는 것. 대부분은 해롭거나 중립이지만, 진화의 재료가 되기도 해요.'},
    {id:'plasmid', name:'플라스미드', s:'ring', c:'#80ffb0', q:1, fx:{keys:2, luck:1}, desc:'효소 열쇠 +2 · 행운 +1',
      fact:'세균 염색체와 따로 있는 작은 고리 DNA. 세균끼리 주고받아 항생제 내성을 퍼뜨려요.'},
    {id:'lucif', name:'루시페린', s:'glow', c:'#a0ffe0', q:2, flags:['bounce'], fx:{range:60}, desc:'탄이 벽에 튕김 · 사거리 ↑',
      fact:'반딧불이·야광 플랑크톤은 루시페린이 산화될 때 나오는 빛으로 반짝여요(생물 발광).'},
    {id:'yeast', name:'효모 발효', s:'bubble', c:'#f0d890', q:1, fx:{dmg:0.6, rate:-1}, desc:'공격력 +0.6 · 연사 ↑',
      fact:'효모는 산소가 없으면 포도당을 에탄올과 이산화 탄소로 바꿔요. 빵이 부푸는 이유!'},
    {id:'resist', name:'항생제 내성', s:'shield', c:'#80e0a0', q:1, flags:['spikeProof'], fx:{maxHp:1, heal:1}, desc:'산성 웅덩이 무시 · 최대 체력 +1',
      fact:'항생제를 끝까지 먹지 않거나 남용하면 살아남은 내성균만 불어나요.'},
    {id:'symbio', name:'공생균', s:'coccus', c:'#ffb070', q:2, flags:['orbit'], fx:{luck:1}, desc:'위성 하나 더 · 행운 +1',
      fact:'우리 장에는 약 38조 마리의 세균이 살며 비타민을 만들고 나쁜 균을 막아 줘요.'},
    {id:'cytokine', name:'사이토카인', s:'star', c:'#ffa0c0', q:3, flags:['split'], desc:'탄이 적에 맞으면 3갈래로 갈라짐',
      fact:'면역 세포끼리 주고받는 신호 단백질. 너무 많이 쏟아지면 "사이토카인 폭풍"이 돼요.'},
    {id:'complem', name:'보체', s:'ring2', c:'#ffe0a0', q:2, fx:{dmgMul:1.2}, desc:'공격력 ×1.2',
      fact:'혈장 속 단백질 30여 종이 연쇄 반응해 병원체의 막에 구멍을 뚫어요.'},
    {id:'interf', name:'인터페론', s:'shield', c:'#a0c0ff', q:3, flags:['dodge'], desc:'피해를 받을 때 25% 확률로 무시',
      fact:'바이러스에 감염된 세포가 주변 세포에 "조심해!" 하고 보내는 경보 단백질이에요.'},
    {id:'stem', name:'줄기세포', s:'stem', c:'#ffffff', q:3, fx:{maxHp:1, heal:1, dmg:0.5, rate:-1, spd:0.15, range:30}, desc:'모든 능력치 조금씩 상승',
      fact:'아직 정해지지 않은 세포. 신경·근육·피부 등 여러 세포로 분화할 수 있어요.'},
    {id:'eyespot', name:'안점', s:'eye', c:'#ff7050', q:1, fx:{range:100, sspd:0.5}, desc:'사거리 ↑↑',
      fact:'유글레나의 빨간 안점은 빛을 가려 그림자를 만들고, 그 덕분에 빛의 방향을 알아내요.'},
    {id:'chitin', name:'키틴 외골격', s:'hex', c:'#c8a060', q:2, fx:{maxHp:3, heal:2, spd:-0.25}, desc:'최대 체력 +3 · 이동 속도 ↓',
      fact:'곤충·갑각류의 겉껍데기와 버섯 세포벽을 이루는 질긴 다당류예요.'},
    {id:'neurot', name:'신경 전달 물질', s:'bolt', c:'#ffd0ff', q:3, fx:{rateMul:0.8}, desc:'연사 속도 ×1.25',
      fact:'뉴런 끝에서 시냅스 틈으로 뿌려져 다음 세포에 신호를 전해요. 아세틸콜린·도파민 등.'},
    {id:'aqua', name:'아쿠아포린', s:'channel', c:'#60d0ff', q:1, fx:{spd:0.4, range:40}, desc:'이동 속도 ↑ · 사거리 ↑',
      fact:'물 분자만 한 줄로 빠르게 통과시키는 막 단백질 통로. 2003년 노벨 화학상의 주제예요.'},
    {id:'codon', name:'유전 암호표', s:'grid', c:'#e0e0ff', q:1, flags:['map'], desc:'층 지도가 모두 보임',
      fact:'염기 3개(코돈)가 아미노산 하나를 정해요. 64개 코돈이 20가지 아미노산을 지정해요.'},
  ];

  // ───────── 액티브 아이템 (방을 비울 때마다 1칸 충전) ─────────
  const ACTIVES = [
    {id:'fission', name:'이분법', s:'split', c:'#9ad0ff', charge:3, desc:'8초 동안 분신이 함께 싸움',
      fact:'세균은 DNA를 복제한 뒤 몸을 반으로 나눠 두 마리가 돼요. 가장 단순한 무성 생식!'},
    {id:'oxburst', name:'산화 폭발', s:'star', c:'#ff8040', charge:4, desc:'방 안 모든 적에게 큰 피해',
      fact:'호중구는 활성 산소를 한꺼번에 뿜어 삼킨 세균을 태워 죽여요.'},
    {id:'cyst', name:'포낭 형성', s:'ring2', c:'#ffd080', charge:3, desc:'4초 무적 + 체력 1 회복',
      fact:'환경이 나빠지면 일부 원생생물은 두꺼운 막(포낭)을 만들어 몸을 지켜요.'},
    {id:'phago', name:'식세포 작용', s:'bubble', c:'#ffb0e0', charge:2, desc:'적 탄을 모두 삼키고 적을 2초 기절',
      fact:'세포막이 먹이를 감싸 안쪽으로 오므라들며 식포를 만들어요.'},
    {id:'sporebomb', name:'포자 방출', s:'spore', c:'#d0a0ff', charge:2, desc:'사방으로 포자 탄 3회 발사',
      fact:'고사리·버섯·곰팡이는 씨앗 대신 아주 가벼운 포자를 바람에 날려 퍼져요.'},
    {id:'mutagen', name:'변이 유발', s:'dna', c:'#ff5a2a', charge:5, desc:'방 안 아이템을 다른 것으로 바꿈 (없으면 무작위 능력치 ↑)',
      fact:'자외선, 일부 화학 물질은 DNA를 손상시켜 돌연변이를 일으켜요.'},
  ];

  // ───────── 진화 (보스를 쓰러뜨리면 3개 중 1개 선택) ─────────
  const EVOS = [
    {id:'e_dmg', name:'근육 단백질', desc:'공격력 +1.2', fx:{dmg:1.2}},
    {id:'e_rate', name:'빠른 신진대사', desc:'연사 속도 ↑', fx:{rate:-3}},
    {id:'e_hp', name:'두꺼운 세포막', desc:'최대 체력 +2', fx:{maxHp:2, heal:2}},
    {id:'e_spd', name:'유선형 몸', desc:'이동 속도 +0.4', fx:{spd:0.4}},
    {id:'e_range', name:'예민한 감각', desc:'사거리 +90 · 탄속 ↑', fx:{range:90, sspd:1}},
    {id:'e_luck', name:'운 좋은 변이', desc:'행운 +2 · ATP +10', fx:{luck:2, atp:10}},
    {id:'e_size', name:'거대화', desc:'탄 크기 ↑ · 공격력 +0.6', fx:{size:3, dmg:0.6}},
    {id:'e_bomb', name:'과산화수소 분비샘', desc:'폭탄 +4', fx:{bombs:4}},
  ];

  // ───────── 방 구조 (13×7, 문 칸은 비워 둠) ─────────
  // . 빈칸  R 바위(폭탄으로 부서짐)  M 단단한 벽  S 산성 웅덩이(밟으면 피해)  e 적이 생기는 자리
  const ROOMS = [
    ['.............','..e.......e..','.............','.....e.e.....','.............','..e.......e..','.............'],
    ['.............','.RR..e.e..RR.','.R.........R.','......e......','.R.........R.','.RR..e.e..RR.','.............'],
    ['.............','..e.......e..','....RR.RR....','....R.e.R....','....RR.RR....','..e.......e..','.............'],
    ['.............','..M..e.e..M..','.............','.e.........e.','.............','..M..e.e..M..','.............'],
    ['.............','..e.......e..','.....SSS.....','....SSSSS....','.....SSS.....','..e.......e..','.............'],
    ['.............','.RRRRR.RRRRR.','..e...e...e..','.............','..e...e...e..','.RRRRR.RRRRR.','.............'],
    ['.....R.R.....','.e...R.R...e.','RRR.......RRR','......e......','RRR.......RRR','.e...R.R...e.','.....R.R.....'],
    ['.............','.e..M...M..e.','...MM...MM...','......e......','...MM...MM...','.e..M...M..e.','.............'],
    ['.............','.R..R.e.R..R.','..e.......e..','.R..R...R..R.','..e.......e..','.R..R.e.R..R.','.............'],
    ['.............','.SS.e...e.SS.','.S.........S.','.....RRR.....','.S.........S.','.SS.e...e.SS.','.............'],
    ['.............','.e.RR...RR.e.','...R.....R...','.....e.e.....','...R.....R...','.e.RR...RR.e.','.............'],
    ['.............','..e.S...S.e..','..SSS...SSS..','.............','..SSS...SSS..','..e.S...S.e..','.............'],
    ['.............','.MMM.....MMM.','.Me.......eM.','......e......','.Me.......eM.','.MMM.....MMM.','.............'],
    ['.............','...e.RRR.e...','.RR.......RR.','.R...e.e...R.','.RR.......RR.','...e.RRR.e...','.............'],
    ['.............','.e.........e.','.RRRR...RRRR.','.....e.e.....','.RRRR...RRRR.','.e.........e.','.............'],
    ['.............','.e..SS.SS..e.','....S...S....','.R.........R.','....S...S....','.e..SS.SS..e.','.............'],
  ];

  return {CHARS, FLOORS, ENEMIES, BOSSES, ITEMS, ACTIVES, EVOS, ROOMS};
})();
