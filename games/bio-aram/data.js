/* 바이오 칼바람 3v3 — 챔피언 20종 · 상태이상(CC) · 강화 카드 데이터 */
(function () {
  'use strict';
      // =========================================================================
      // 1. ALL 20 CHAMPIONS WITH UNIQUE VFX THEMES, MOTION STYLES & BALANCED STATS
      // =========================================================================
      const CHAMPIONS = [
        // --- 10 BODY CELLS ---
        { id:'rbc', team:'cell', name:'적혈구', role:'기동형 딜러', attackType:'melee', color:'#de423a', emoji:'🔴', vfx:'bubbles', motion:'sprint',
          hp:705, mp:340, ad:68, arm:28, range:2.3, ms:7.7,
          skills: { q:{name:'산소 돌진',icon:'💨',cd:4.5,mp:20,type:'dash',dmg:78,col:0x6fe3ff}, w:{name:'헤모글로빈 기포막',icon:'🫧',cd:9,mp:30,type:'shield',val:140,col:0x6fe3ff}, e:{name:'산소 버블 폭발',icon:'💥',cd:7,mp:35,type:'aoe',dmg:90,rad:3.8,col:0x54d4ff}, r:{name:'초고속 혈류 소용돌이',icon:'🌪️',cd:22,mp:65,type:'ult_nova',dmg:185,rad:5.4,col:0xff5a52} } },
        { id:'neutrophil', team:'cell', name:'호중구', role:'근접 탱커', attackType:'melee', color:'#cfc5b4', emoji:'🛡️', vfx:'knight', motion:'march',
          hp:745, mp:300, ad:45, arm:54, range:2.2, ms:6.7,
          skills: { q:{name:'십자 방패 강타',icon:'🛡️',cd:5.5,mp:20,type:'aoe',dmg:69,rad:3.2,col:0xffe49e}, w:{name:'면역 철벽 요새',icon:'✨',cd:9,mp:30,type:'shield',val:205,col:0xfff2cc}, e:{name:'선봉 기사 돌격',icon:'⚔️',cd:7.5,mp:35,type:'dash',dmg:79,col:0xffe49e}, r:{name:'호중구 성광의 방진',icon:'🏰',cd:24,mp:70,type:'ult_nova',dmg:163,rad:5.8,col:0xffdf75} } },
        { id:'macrophage', team:'cell', name:'대식세포', role:'거대 탱커', attackType:'melee', color:'#b9add9', emoji:'🟣', vfx:'vortex', motion:'wobble',
          hp:790, mp:320, ad:42, arm:58, range:2.4, ms:6.3,
          skills: { q:{name:'위족 흡입 파동',icon:'🌊',cd:5.5,mp:25,type:'aoe',dmg:65,rad:3.8,col:0xd2bfff}, w:{name:'포식 자가회복',icon:'💚',cd:9,mp:35,type:'heal',val:178,col:0x64f09a}, e:{name:'거인 포용 도약',icon:'🐾',cd:8,mp:35,type:'dash',dmg:73,col:0xc4abff}, r:{name:'대식세포 블랙홀 포식',icon:'🌀',cd:26,mp:75,type:'ult_nova',dmg:178,rad:6.2,col:0xb18cff} } },
        { id:'tcell', team:'cell', name:'살해 T세포', role:'근접 암살자', attackType:'melee', color:'#2b395c', emoji:'🗡️', vfx:'slash', motion:'ninja',
          hp:640, mp:340, ad:86, arm:22, range:2.4, ms:7.9,
          skills: { q:{name:'시안 광선 일섬',icon:'⚔️',cd:4,mp:20,type:'proj',dmg:100,col:0x42f5ff}, w:{name:'그림자 은신막',icon:'💨',cd:9,mp:25,type:'shield',val:120,col:0x42f5ff}, e:{name:'수용체 번개 순보',icon:'⚡',cd:6,mp:30,type:'dash',dmg:98,col:0x42f5ff}, r:{name:'세포 사멸 십자 베기',icon:'💠',cd:22,mp:70,type:'ult_beam',dmg:245,col:0x00e5ff} } },
        { id:'bcell', team:'cell', name:'B세포', role:'원거리 마법사', attackType:'ranged', color:'#2f8c96', emoji:'🔮', vfx:'antibody', motion:'hover',
          hp:595, mp:450, ad:78, arm:19, range:6.6, ms:6.9,
          skills: { q:{name:'황금 Y-항체탄',icon:'✨',cd:3.8,mp:25,type:'proj',dmg:98,col:0xf7c948}, w:{name:'항체 성역 장막',icon:'🛡️',cd:10,mp:35,type:'shield',val:155,col:0xf7c948}, e:{name:'항체 연쇄 낙하',icon:'🌟',cd:7.5,mp:40,type:'aoe',dmg:110,rad:4.2,col:0xffe27a}, r:{name:'황금 항체 초신성',icon:'☀️',cd:24,mp:80,type:'ult_nova',dmg:225,rad:6.0,col:0xffcf40} } },
        { id:'platelet', team:'cell', name:'혈소판', role:'근접 서포터', attackType:'melee', color:'#f2c144', emoji:'🩹', vfx:'bandage', motion:'hop',
          hp:690, mp:380, ad:52, arm:38, range:2.2, ms:7.6,
          skills: { q:{name:'피브린 붕대 투척',icon:'🩹',cd:4.5,mp:20,type:'proj',dmg:76,col:0xfff0b8}, w:{name:'응급 지혈 광역치유',icon:'💚',cd:8.5,mp:35,type:'heal',val:185,col:0x59e889}, e:{name:'현장 급가속 돌진',icon:'🏃',cd:7,mp:30,type:'dash',dmg:70,col:0xffda59}, r:{name:'황금 혈병 요새화',icon:'💛',cd:24,mp:65,type:'ult_nova',dmg:165,rad:5.4,col:0xffe066} } },
        { id:'neuron', team:'cell', name:'신경세포', role:'원거리 마법사', attackType:'ranged', color:'#39a7c7', emoji:'⚡', vfx:'lightning', motion:'hover',
          hp:500, mp:460, ad:76, arm:18, range:6.9, ms:7.0,
          skills: { q:{name:'시냅스 번개 창',icon:'⚡',cd:3.8,mp:25,type:'proj',dmg:104,col:0xffe95c}, w:{name:'축삭 전자기 방패',icon:'🔋',cd:9.5,mp:35,type:'shield',val:130,col:0x5ef2ff}, e:{name:'수상돌기 낙뢰장',icon:'🌩️',cd:7.5,mp:40,type:'aoe',dmg:115,rad:4.4,col:0xffe95c}, r:{name:'초전도 뇌전 폭풍',icon:'⚡',cd:23,mp:80,type:'ult_beam',dmg:245,col:0xfff059} } },
        { id:'stemcell', team:'cell', name:'줄기세포', role:'원거리 서포터', attackType:'ranged', color:'#d7b4f3', emoji:'🎨', vfx:'prism', motion:'hover',
          hp:585, mp:430, ad:64, arm:24, range:6.0, ms:7.1,
          skills: { q:{name:'무지개 물감탄',icon:'🌈',cd:4,mp:24,type:'proj',dmg:88,col:0xff99e6}, w:{name:'만능 재생 개화',icon:'💖',cd:8.5,mp:40,type:'heal',val:205,col:0xff99e6}, e:{name:'프리즘 색채 폭발',icon:'✨',cd:7.5,mp:35,type:'aoe',dmg:96,rad:4.0,col:0x78f0ff}, r:{name:'만능 세포 대개화',icon:'🌸',cd:24,mp:75,type:'ult_nova',dmg:205,rad:5.8,col:0xff80df} } },
        { id:'muscle', team:'cell', name:'근육세포', role:'근접 전사', attackType:'melee', color:'#e27361', emoji:'💪', vfx:'quake', motion:'stomp',
          hp:810, mp:280, ad:72, arm:44, range:2.3, ms:7.1,
          skills: { q:{name:'근섬유 대지 강타',icon:'🥊',cd:4.8,mp:20,type:'aoe',dmg:94,rad:3.2,col:0xff7b59}, w:{name:'벌크업 강철근육',icon:'💪',cd:9.5,mp:30,type:'shield',val:185,col:0xff9466}, e:{name:'열혈 돌진 태클',icon:'🔥',cd:7,mp:30,type:'dash',dmg:92,col:0xff6138}, r:{name:'머슬 화산 지진파',icon:'🌋',cd:24,mp:65,type:'ult_nova',dmg:215,rad:5.6,col:0xff4d29} } },
        { id:'fatcell', team:'cell', name:'지방세포', role:'초중량 탱커', attackType:'melee', color:'#f1cc6b', emoji:'🧈', vfx:'honey', motion:'bounce',
          hp:875, mp:320, ad:40, arm:62, range:2.2, ms:6.1,
          skills: { q:{name:'마시멜로 쿠션 돌진',icon:'🟡',cd:5.5,mp:20,type:'dash',dmg:64,col:0xffd966}, w:{name:'황금 열량 회복',icon:'🍯',cd:9.5,mp:35,type:'heal',val:212,col:0xffcc33}, e:{name:'초거대 바운스 충격',icon:'💥',cd:7.5,mp:30,type:'aoe',dmg:79,rad:3.8,col:0xffe066}, r:{name:'태양열 칼로리 대폭발',icon:'☀️',cd:26,mp:70,type:'ult_nova',dmg:179,rad:6.2,col:0xffbf2b} } },

        // --- 10 PATHOGENS ---
        { id:'influenza', team:'germ', name:'인플루엔자', role:'근접 암살자', attackType:'melee', color:'#8373bf', emoji:'❄️', vfx:'frost', motion:'sprint',
          hp:780, mp:340, ad:97, arm:23, range:2.4, ms:7.7,
          skills: { q:{name:'얼음 스파이크탄',icon:'❄️',cd:4.2,mp:20,type:'proj',dmg:103,col:0xa894ff}, w:{name:'변이 서리 갑옷',icon:'🛡️',cd:9.5,mp:30,type:'shield',val:138,col:0x99d6ff}, e:{name:'펑크 급습 스핀',icon:'⚡',cd:6,mp:30,type:'dash',dmg:106,col:0xa894ff}, r:{name:'겨울 대유행 폭설',icon:'🌨️',cd:23,mp:70,type:'ult_nova',dmg:242,rad:5.6,col:0x8c78ff} } },
        { id:'corona', team:'germ', name:'코로나바이러스', role:'원거리 마법사', attackType:'ranged', color:'#a83c73', emoji:'👑', vfx:'corona', motion:'hover',
          hp:590, mp:440, ad:77, arm:21, range:6.4, ms:6.9,
          skills: { q:{name:'왕관 스파이크탄',icon:'👑',cd:4,mp:25,type:'proj',dmg:105,col:0xff5e9c}, w:{name:'왕족 크라운 결계',icon:'🛡️',cd:9.5,mp:35,type:'shield',val:163,col:0xffcf40}, e:{name:'붉은 왕관 충격파',icon:'💥',cd:7.5,mp:40,type:'aoe',dmg:116,rad:4.2,col:0xff478b}, r:{name:'팬데믹 왕관 대폭발',icon:'🟣',cd:24,mp:80,type:'ult_nova',dmg:242,rad:6.0,col:0xe02870} } },
        { id:'ecoli', team:'germ', name:'대장균', role:'원거리 딜러', attackType:'ranged', color:'#6ba845', emoji:'🦠', vfx:'acid', motion:'sprint',
          hp:625, mp:360, ad:87, arm:19, range:6.1, ms:7.9,
          skills: { q:{name:'편모 산성 연사',icon:'🧪',cd:3.6,mp:20,type:'proj',dmg:101,col:0x9eff52}, w:{name:'편모 터보 부스트',icon:'💨',cd:8.5,mp:30,type:'dash',dmg:82,col:0x8ce848}, e:{name:'독성 분열 폭발',icon:'💥',cd:7.5,mp:35,type:'aoe',dmg:104,rad:3.8,col:0x78e034}, r:{name:'초고압 산성 광선',icon:'☢️',cd:22,mp:70,type:'ult_beam',dmg:249,col:0x9eff52} } },
        { id:'staph', team:'germ', name:'황색포도상구균', role:'근접 전사', attackType:'melee', color:'#e5ac2e', emoji:'🍇', vfx:'gang', motion:'bounce',
          hp:790, mp:300, ad:70, arm:42, range:2.3, ms:7.0,
          skills: { q:{name:'포도송이 갱단 돌진',icon:'🟡',cd:5,mp:20,type:'dash',dmg:88,col:0xffc938}, w:{name:'황금 군집 방어막',icon:'🛡️',cd:9.5,mp:30,type:'shield',val:170,col:0xffd966}, e:{name:'갱단 황금 난타',icon:'💥',cd:7,mp:35,type:'aoe',dmg:96,rad:3.6,col:0xffb81c}, r:{name:'황금 포도송이 대난투',icon:'👑',cd:24,mp:70,type:'ult_nova',dmg:205,rad:5.6,col:0xffaa00} } },
        { id:'strep', team:'germ', name:'연쇄상구균', role:'원거리 마법사', attackType:'ranged', color:'#4598c4', emoji:'⛓️', vfx:'chain', motion:'hop',
          hp:670, mp:420, ad:76, arm:24, range:6.0, ms:7.0,
          skills: { q:{name:'연쇄 구균 사슬탄',icon:'🔵',cd:4,mp:24,type:'proj',dmg:104,col:0x5cd1ff}, w:{name:'연쇄 동조 치유',icon:'💙',cd:9.5,mp:35,type:'heal',val:182,col:0x5cd1ff}, e:{name:'콩가 웨이브 충격',icon:'🌊',cd:7.5,mp:40,type:'aoe',dmg:112,rad:4.0,col:0x38b6ff}, r:{name:'무한 연쇄 사슬폭격',icon:'🌀',cd:23,mp:75,type:'ult_beam',dmg:248,col:0x42c6ff} } },
        { id:'salmonella', team:'germ', name:'살모넬라균', role:'근접 암살자', attackType:'melee', color:'#d96932', emoji:'🍴', vfx:'slash', motion:'ninja',
          hp:650, mp:330, ad:89, arm:20, range:2.4, ms:7.8,
          skills: { q:{name:'도적 포크 투척',icon:'🍴',cd:4,mp:20,type:'proj',dmg:101,col:0xff8242}, w:{name:'암흑 연막 회피',icon:'💨',cd:9.5,mp:25,type:'shield',val:124,col:0xff9c66}, e:{name:'기습 약탈 순보',icon:'⚡',cd:6,mp:30,type:'dash',dmg:103,col:0xff6624}, r:{name:'식중독 화염 대폭발',icon:'🔥',cd:22,mp:70,type:'ult_nova',dmg:242,rad:5.4,col:0xff5514} } },
        { id:'tb', team:'germ', name:'결핵균', role:'초중량 탱커', attackType:'melee', color:'#4c464a', emoji:'🏰', vfx:'quake', motion:'stomp',
          hp:970, mp:300, ad:46, arm:60, range:2.2, ms:6.2,
          skills: { q:{name:'중장갑 철퇴 강타',icon:'🔨',cd:5.5,mp:20,type:'aoe',dmg:78,rad:3.3,col:0xff3b4b}, w:{name:'왁스 강철 방벽',icon:'🛡️',cd:9.5,mp:30,type:'shield',val:230,col:0xb83742}, e:{name:'요새 기사 돌진',icon:'🛡️',cd:8.5,mp:35,type:'dash',dmg:80,col:0xff3b4b}, r:{name:'결핵 요새 붕괴파',icon:'🌋',cd:26,mp:70,type:'ult_nova',dmg:195,rad:6.0,col:0xe01f32} } },
        { id:'hpylori', team:'germ', name:'헬리코박터', role:'근접 전사', attackType:'melee', color:'#d45094', emoji:'🌀', vfx:'drill', motion:'spin',
          hp:750, mp:340, ad:74, arm:36, range:2.4, ms:7.3,
          skills: { q:{name:'위산 드릴 돌진',icon:'🌀',cd:4.6,mp:20,type:'dash',dmg:94,col:0xff6bc2}, w:{name:'우레아제 산성막',icon:'🛡️',cd:9.5,mp:30,type:'shield',val:160,col:0xff8cd1}, e:{name:'나선 드릴 회오리',icon:'💥',cd:6.8,mp:35,type:'aoe',dmg:100,rad:3.8,col:0xff47b5}, r:{name:'초강산 위벽 관통빔',icon:'🔥',cd:23,mp:70,type:'ult_beam',dmg:230,col:0xff33ad} } },
        { id:'noro', team:'germ', name:'노로바이러스', role:'근접 탱커', attackType:'melee', color:'#2b6f78', emoji:'💎', vfx:'crystal', motion:'stomp',
          hp:880, mp:320, ad:54, arm:54, range:2.3, ms:6.6,
          skills: { q:{name:'수정 파편 연사',icon:'💎',cd:4.8,mp:20,type:'proj',dmg:82,col:0x42f5ff}, w:{name:'정이십면체 다이아갑각',icon:'🛡️',cd:9.5,mp:30,type:'shield',val:210,col:0x6ef7ff}, e:{name:'수정 결정 융기',icon:'💥',cd:7.5,mp:35,type:'aoe',dmg:90,rad:3.8,col:0x29e3f0}, r:{name:'절대 영도 수정 폭발',icon:'❄️',cd:25,mp:70,type:'ult_nova',dmg:200,rad:5.8,col:0x00d9e8} } },
        { id:'candida', team:'germ', name:'칸디다균', role:'원거리 마법사', attackType:'ranged', color:'#b7a1c7', emoji:'🍄', vfx:'spore', motion:'hover',
          hp:600, mp:450, ad:81, arm:20, range:6.5, ms:6.9,
          skills: { q:{name:'보라 포자 구체',icon:'🍄',cd:4,mp:25,type:'proj',dmg:105,col:0xd98cff}, w:{name:'균사체 재생 마법',icon:'💜',cd:9.5,mp:40,type:'heal',val:193,col:0xd98cff}, e:{name:'독포자 버섯 구름',icon:'☁️',cd:7.5,mp:40,type:'aoe',dmg:118,rad:4.4,col:0xc466ff}, r:{name:'진균 포자 대증식',icon:'🌸',cd:24,mp:80,type:'ult_nova',dmg:246,rad:6.0,col:0xb84dff} } }
      ];

      // =========================================================================
      // 2. 18 DIVERSE RANDOM AUGMENT CARDS (Silver / Gold / Prismatic)
      // =========================================================================
      const AUGMENT_POOL = [
        { id:'a1', tier:'silver', icon:'⚔️', title:'고에너지 대사', desc:'공격력 +20, 기본 공격 속도 +15%', apply: p => { p.ad += 20; p.atkCdBase *= 0.86; } },
        { id:'a2', tier:'silver', icon:'🛡️', title:'강화 세포막', desc:'최대 체력 +200, 방어력 +15', apply: p => { p.maxHp += 200; p.hp += 200; p.arm += 15; } },
        { id:'a3', tier:'silver', icon:'👟', title:'혈류 가속화', desc:'이동 속도 +1.1, 최대 마나 +110', apply: p => { p.ms += 1.1; p.maxMp += 110; p.mp += 110; } },
        { id:'a4', tier:'silver', icon:'🎯', title:'신경 돌기 연장', desc:'기본 공격 사거리 +1.5, 공격력 +12', apply: p => { p.range += 1.5; p.ad += 12; } },
        { id:'a5', tier:'silver', icon:'⏱️', title:'미토콘드리아 가속', desc:'모든 스킬 쿨타임 20% 감소', apply: p => { p.cdr = Math.min(0.6, p.cdr + 0.2); } },
        { id:'a6', tier:'silver', icon:'🩸', title:'대식 포식 흡혈', desc:'적 공격 시 피해량의 20% 체력 회복', apply: p => { p.lifesteal += 0.2; } },
        { id:'a7', tier:'silver', icon:'💧', title:'ATP 순환 엔진', desc:'초당 마나 재생 +14, 최대 마나 +130', apply: p => { p.mpRegen += 14; p.maxMp += 130; p.mp += 130; } },
        { id:'a8', tier:'gold', icon:'🔥', title:'Q 스킬 과부하', desc:'Q 스킬 피해량 +55% 및 쿨타임 -20%', apply: p => { p.skillMult.q *= 1.55; p.skillCdr.q += 0.2; } },
        { id:'a9', tier:'gold', icon:'💚', title:'W 스킬 극대화', desc:'W 스킬 보호막/치유량 +65%', apply: p => { p.skillMult.w *= 1.65; } },
        { id:'a10', tier:'gold', icon:'💥', title:'E 스킬 연쇄 폭발', desc:'E 스킬 피해량 +55% 및 폭발 범위 대폭 확대', apply: p => { p.skillMult.e *= 1.55; p.aoeBonus += 1.3; } },
        { id:'a11', tier:'gold', icon:'❄️', title:'초저온 눈덩이', desc:'F 눈덩이 쿨타임 50% 감소 & 피해 +90', apply: p => { p.snowBonus += 90; p.snowCdMult *= 0.5; } },
        { id:'a12', tier:'gold', icon:'⚡', title:'시냅스 연쇄 번개', desc:'기본 공격 시 추가 +32 광역 전기 피해', apply: p => { p.onHitBolt += 32; } },
        { id:'a13', tier:'gold', icon:'🏰', title:'강철 세포벽', desc:'최대 체력 +340, 방어력 +26', apply: p => { p.maxHp += 340; p.hp += 340; p.arm += 26; } },
        { id:'a14', tier:'gold', icon:'🗡️', title:'치명적 돌연변이', desc:'공격력 +35, 치명타 확률 +35%', apply: p => { p.ad += 35; p.crit += 0.35; } },
        { id:'a15', tier:'prism', icon:'🌟', title:'궁극기 초신성 (R)', desc:'R 궁극기 피해량 +70%, 쿨타임 -30%', apply: p => { p.skillMult.r *= 1.7; p.skillCdr.r += 0.3; } },
        { id:'a16', tier:'prism', icon:'👑', title:'유전자 완전 각성', desc:'체력 +280, 공격력 +28, 방어력 +20, 이속 +0.9', apply: p => { p.maxHp += 280; p.hp += 280; p.ad += 28; p.arm += 20; p.ms += 0.9; } },
        { id:'a17', tier:'prism', icon:'🌀', title:'무한 대사 폭주', desc:'모든 스킬 쿨타임 32% 감소 & 마나 소모 45% 감소', apply: p => { p.cdr = Math.min(0.65, p.cdr + 0.32); p.mpCostMult *= 0.55; } },
        { id:'a18', tier:'prism', icon:'💎', title:'처치 폭주 엔진', desc:'적 처치 시 체력 35% 즉시 회복 & 4초간 초가속', apply: p => { p.killRush = true; } }
      ];

      // 역할군 특화 카드 (cls) + 상태이상 카드 — 같은 카드를 여러 번 고르면 중첩됨
      AUGMENT_POOL.push(
        { id:'t1', cls:'tank', tier:'gold', icon:'🧱', title:'혈전 철갑', desc:'받는 피해 12% 감소, 최대 체력 +220', apply: p => { p.dmgReduce = Math.min(0.5, p.dmgReduce + 0.12); p.maxHp += 220; p.hp += 220; } },
        { id:'t2', cls:'tank', tier:'silver', icon:'🌵', title:'가시 세포막', desc:'기본 공격을 받으면 공격자에게 30 + 방어력 40% 피해 반사', apply: p => { p.thorns += 30; } },
        { id:'t3', cls:'tank', tier:'prism', icon:'🫀', title:'거대 세포 각성', desc:'최대 체력 +480, 초당 최대 체력 1% 재생', apply: p => { p.maxHp += 480; p.hp += 480; p.hpRegenPct += 0.01; } },
        { id:'s1', cls:'assassin', tier:'gold', icon:'🎯', title:'사냥 본능', desc:'체력 40% 이하인 적에게 주는 피해 +25%', apply: p => { p.executeBonus += 0.25; } },
        { id:'s2', cls:'assassin', tier:'silver', icon:'🌿', title:'부시 매복', desc:'부시 안 이동 속도 +1.5, 부시에서 나온 뒤 첫 공격 +90 피해', apply: p => { p.bushAmbush += 90; } },
        { id:'s3', cls:'assassin', tier:'prism', icon:'♻️', title:'연쇄 사냥', desc:'챔피언 처치·어시스트 때 Q·W·E 쿨타임 초기화', apply: p => { p.resetOnKill = true; } },
        { id:'r1', cls:'ranged', tier:'silver', icon:'🔭', title:'원거리 저격', desc:'기본 공격 사거리 +1.2, 공격력 +14', apply: p => { p.range += 1.2; p.ad += 14; } },
        { id:'r2', cls:'ranged', tier:'gold', icon:'🏹', title:'관통 탄환', desc:'Q 투사체가 적을 관통하고 Q 피해 +20%', apply: p => { p.qPierce = true; p.skillMult.q *= 1.2; } },
        { id:'r3', cls:'ranged', tier:'gold', icon:'🦶', title:'카이팅 본능', desc:'기본 공격 뒤 1.2초간 이동 속도 +1.6', apply: p => { p.kiteMs += 1.6; } },
        { id:'m1', cls:'melee', tier:'silver', icon:'🩸', title:'피의 갈증', desc:'흡혈 +12%, 체력 50% 이하일 때 공격력 +25', apply: p => { p.lifesteal += 0.12; p.lowHpAd += 25; } },
        { id:'m2', cls:'melee', tier:'gold', icon:'🌀', title:'회전 베기', desc:'기본 공격이 주변 적에게 45% 범위 피해', apply: p => { p.splash += 0.45; } },
        { id:'m3', cls:'melee', tier:'gold', icon:'🚀', title:'돌진 강화', desc:'돌진 스킬 피해 +45%, 돌진 거리 +1.5', apply: p => { p.dashMult *= 1.45; p.dashRange += 1.5; } },
        { id:'c1', tier:'gold', icon:'🧬', title:'신경독 강화', desc:'내가 거는 상태이상 지속시간 +30%', apply: p => { p.ccDur *= 1.3; } },
        { id:'c2', tier:'silver', icon:'🧫', title:'면역 저항성', desc:'받는 상태이상 지속시간 -35%', apply: p => { p.tenacity = Math.min(0.7, p.tenacity + 0.35); } }
      );

      // 챔피언별 생물학적 상태이상 (스킬 키별)
      //  stun 기절(초) · slow [비율, 초] · root 속박(초) · knock 밀치기(거리) · pull 끌어당김(거리)
      //  poison [초당 피해, 초] · silence 침묵(초) · exec 체력 낮은 적 추가 피해 · ally 주변 아군도 회복/보호
      const CC_MAP = {
        rbc:        { e:{ slow:[0.3, 1.2] }, r:{ knock:2.6, stun:0.4 } },
        neutrophil: { q:{ stun:0.7 }, e:{ knock:2.2 }, r:{ stun:1.0 } },
        macrophage: { q:{ pull:2.4, slow:[0.3, 1.2] }, e:{ root:0.8 }, r:{ pull:4.5, root:1.2 } },
        tcell:      { q:{ slow:[0.3, 1.2] }, e:{ slow:[0.25, 1.0] }, r:{ exec:0.6 } },
        bcell:      { q:{ slow:[0.25, 1.4] }, e:{ root:0.9 }, r:{ slow:[0.4, 2.0] } },
        platelet:   { q:{ root:1.2 }, w:{ ally:1 }, e:{ slow:[0.3, 1.0] }, r:{ root:1.1 } },
        neuron:     { q:{ stun:0.75 }, e:{ stun:0.9 }, r:{ stun:1.2 } },
        stemcell:   { q:{ slow:[0.3, 1.4] }, w:{ ally:1 }, e:{ slow:[0.35, 1.5] }, r:{ ally:1 } },
        muscle:     { q:{ knock:2.4 }, e:{ knock:3.2 }, r:{ knock:3.6, stun:0.5 } },
        fatcell:    { q:{ slow:[0.4, 1.6] }, e:{ slow:[0.45, 1.8] }, r:{ slow:[0.55, 2.4] } },
        influenza:  { q:{ slow:[0.4, 1.6] }, e:{ slow:[0.3, 1.2] }, r:{ slow:[0.6, 2.6] } },
        corona:     { q:{ silence:1.1 }, e:{ silence:1.4 }, r:{ silence:2.0, slow:[0.3, 2.0] } },
        ecoli:      { q:{ poison:[18, 3] }, e:{ poison:[22, 3] }, r:{ poison:[40, 4] } },
        staph:      { q:{ knock:2.0 }, e:{ slow:[0.3, 1.2] }, r:{ stun:0.9 } },
        strep:      { q:{ root:1.0 }, w:{ ally:1 }, e:{ slow:[0.3, 1.3] }, r:{ slow:[0.45, 2.0] } },
        salmonella: { q:{ poison:[24, 3] }, e:{ poison:[18, 2.5] }, r:{ poison:[48, 4] } },
        tb:         { q:{ poison:[16, 4] }, e:{ slow:[0.35, 1.4] }, r:{ poison:[30, 5], slow:[0.4, 2.0] } },
        hpylori:    { q:{ knock:2.2 }, e:{ slow:[0.35, 1.4] }, r:{ slow:[0.5, 2.0] } },
        noro:       { q:{ slow:[0.25, 1.2] }, e:{ knock:1.4, stun:0.7 }, r:{ stun:1.3 } },
        candida:    { q:{ poison:[22, 3] }, e:{ poison:[20, 3] }, r:{ poison:[42, 4] } }
      };
      // 상태이상 이름 (머리 위 아이콘·툴팁)
      const CC_FLAVOR = {
        neuron:'신경세포 감전', neutrophil:'방패 충격', noro:'절대영도 결정', staph:'갱단 난타', rbc:'혈류 소용돌이',
        influenza:'인플루엔자 한파', fatcell:'지방세포 점액', bcell:'항체 표지', stemcell:'물감 끈적임', tcell:'수용체 추적', hpylori:'위산 부식', strep:'연쇄 사슬',
        platelet:'혈소판 응고 그물', macrophage:'대식세포 포식', muscle:'근육세포 강타',
        salmonella:'살모넬라 독소', tb:'결핵균 독소', candida:'칸디다 포자', ecoli:'대장균 산성액', corona:'코로나 침묵'
      };
      const CC_INFO = {
        stun:    { name:'기절', icon:'⚡', col:'#ffe95c' },
        slow:    { name:'둔화', icon:'❄', col:'#8fd8ff' },
        root:    { name:'속박', icon:'⛓', col:'#ffb347' },
        knock:   { name:'밀침', icon:'💥', col:'#ff8a65' },
        pull:    { name:'포식', icon:'🌀', col:'#c9a2ff' },
        poison:  { name:'중독', icon:'☠', col:'#9cff6b' },
        silence: { name:'침묵', icon:'🔇', col:'#ff7ab8' }
      };
      const roleCls = r => r.indexOf('탱커') >= 0 ? 'tank' : (r.indexOf('암살자') >= 0 || r.indexOf('기동형') >= 0) ? 'assassin' : r.indexOf('원거리') >= 0 ? 'ranged' : 'melee';
      const CLS_NAME = { tank:'탱커', assassin:'암살자', ranged:'원거리', melee:'근접' };
      CHAMPIONS.forEach(c => {
        c.cls = roleCls(c.role);
        const m = CC_MAP[c.id] || {};
        ['q','w','e','r'].forEach(k => { c.skills[k].cc = m[k] || null; });
        c.ccFlavor = CC_FLAVOR[c.id] || '';
      });

      // 진영 밸런스: 두 진영의 평균 공격력·스킬 피해·체력이 비슷해지도록 살짝 보정
      (function balance() {
        const avg = (L, f) => L.reduce((s, c) => s + f(c), 0) / L.length;
        const sdps = c => ['q','w','e','r'].reduce((a, k) => a + (c.skills[k].dmg || 0) / c.skills[k].cd, 0);
        const ehp = c => c.hp * (1 + c.arm / 100);
        const all = CHAMPIONS;
        ['cell', 'germ'].forEach(t => {
          const L = all.filter(c => c.team === t);
          const kAd = Math.sqrt(avg(all, c => c.ad) / avg(L, c => c.ad));
          const kSk = Math.sqrt(avg(all, sdps) / avg(L, sdps));
          const kHp = Math.sqrt(avg(all, ehp) / avg(L, ehp));
          L.forEach(c => {
            c.ad = Math.round(c.ad * kAd);
            c.hp = Math.round(c.hp * kHp / 5) * 5;
            ['q','w','e','r'].forEach(k => { const sk = c.skills[k]; if (sk.dmg) sk.dmg = Math.round(sk.dmg * kSk); });
          });
        });
      })();
      window.BA_DATA = { CHAMPIONS, AUGMENT_POOL, CC_INFO, CLS_NAME };
})();
