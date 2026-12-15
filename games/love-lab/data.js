// 러브 랩 — 인물 · 계절 · 엔딩 정보
export const CHARS = [
  { id: 'seoyeon', name: '한서연', color: '#ff8fb1', voice: 640, lab: ['neutral', 'blush_shy', 'surprised', 'serious', 'sad'], casual: ['neutral', 'blush'], role: '분자생물학 · 동기', desc: '다정하고 성실한 분자생물학 연구원. 현미경 앞에서는 누구보다 진지하지만, 실험 밖에서는 잘 웃고 잘 놀란다.' },
  { id: 'doyun', name: '강도윤', color: '#5fa8ff', voice: 300, lab: ['neutral', 'blush_shy', 'surprised', 'serious', 'sad'], casual: ['neutral', 'blush'], role: '미생물 유전학 · 동기', desc: '말수 적고 냉정해 보이는 미생물 유전학 연구원. 밤마다 혼자 남아 배양을 지키는 버릇이 있다.' },
  { id: 'chaerin', name: '윤채린', color: '#b48cff', voice: 560, lab: ['neutral', 'blush_shy', 'serious'], casual: ['neutral'], role: '유전공학 · 선배', desc: '자존심 강한 유전공학 박사과정 선배. 실력도 기준도 높아서 칭찬을 잘 하지 않는다.' },
  { id: 'sua', name: '이수아', color: '#7fd67a', voice: 760, lab: ['neutral', 'blush_shy', 'surprised'], casual: ['neutral'], role: '식물생명과학 · 후배', desc: '온실을 제 방처럼 쓰는 밝은 학부연구생 후배. 식물에게 이름을 붙여 주고 말을 건다.' },
  { id: 'siwoo', name: '박시우', color: '#ffb35c', voice: 380, lab: ['neutral', 'blush_shy', 'serious'], casual: ['neutral'], role: '임상연구 · 선배', desc: '장난기 많고 다정한 임상연구 선배. 라운지에 늘 간식을 쌓아 두고 후배들을 챙긴다.' },
  { id: 'jaehyun', name: '최재현', color: '#4fc9b8', voice: 250, lab: ['neutral', 'blush_gentle', 'serious'], casual: ['neutral'], role: '연구실 책임 · 교수', desc: '서른 초반에 연구실을 맡은 젊은 교수. 차분한 카리스마 뒤에 아무에게도 말하지 않은 연구가 있다.' },
];
export const LOCS = { seoyeon: '분자생물 실험실', doyun: '배양실 · 야간', chaerin: '유전공학 클린룸', sua: '온실', siwoo: '카페테리아 라운지', jaehyun: '교수 연구실' };
// 단계 이벤트 조건: tier 0→1 (첫 만남), 1→2, 2→3, 3→4
export const TIER = [{ aff: 0, season: 0 }, { aff: 8, season: 1 }, { aff: 16, season: 2 }, { aff: 25, season: 3 }];
export const SEASONS = [
  { name: '봄', bg: 'lab_day', bgm: 'spring', after: 'ev_spring', tips: ['첫 주. 연구실 사람들과 인사를 나눠 보자.', '마음이 가는 사람을 자주 찾아가면 이야기가 깊어진다.', '다음 주말에는 연구실 대청소가 있다고 한다.'] },
  { name: '여름', bg: 'lab_sunset', bgm: 'summer', after: 'ev_summer', tips: ['장마가 시작됐다. 실험실이 눅눅하다.', '하트 아래 「이벤트!」가 뜨면 특별한 이야기가 열린다.', '여름 회식 날이 다가온다.'] },
  { name: '가을', bg: 'lab_sunset', bgm: 'autumn', after: 'ev_autumn', tips: ['학회 발표 준비로 다들 예민하다. 스트레스를 조심하자.', '연구력이 높으면 학회에서 주목받을 수 있다.', '바이오뱅크 냉동고 점검 주간이다.'] },
  { name: '겨울', bg: 'lab_night', bgm: 'winter', after: 'ev_winter', tips: ['한 해의 끝이 다가온다. 누구와 함께하고 싶은지 생각해 보자.', '연구동에 이상한 소문이 돈다.', '마지막 주. 송년의 밤이 곧이다.'] },
];
// 엔딩 23종 (kind: true · normal · bad · secret)
export const ENDINGS = [
  { id: 'n01', title: '현미경 너머의 봄', kind: 'true', cg: 'n01', hint: '겨울, 서연의 고백에 답한다면', line: '같은 렌즈를 들여다보던 두 사람은, 이제 같은 내일을 본다.' },
  { id: 'n02', title: '새벽 배양실의 고백', kind: 'true', cg: 'n02', hint: '겨울, 도윤의 약속을 받아들인다면', line: '차가운 줄만 알았던 그 사람의 온도는, 사실 37도였다.' },
  { id: 'n11', title: '완벽한 선배의 빈칸', kind: 'true', cg: 'n11', hint: '채린과 끝까지 (위험한 유혹은 거절)', line: '그녀의 실험 노트 마지막 줄에는 {n}의 이름이 적혀 있었다.' },
  { id: 'n12', title: '온실에 핀 첫사랑', kind: 'true', cg: 'n12', hint: '수아와 끝까지 (새싹을 지키자)', line: '매일 물을 주던 마음이, 드디어 꽃을 피웠다.' },
  { id: 'n13', title: '달콤한 처방전', kind: 'true', cg: 'n13', hint: '시우와 끝까지', line: '농담 뒤에 숨겨 두었던 진심은, 생각보다 훨씬 달았다.' },
  { id: 'n14', title: '스승이 아닌 이름으로', kind: 'true', cg: 'n14', hint: '교수님과 끝까지 (선을 지키며)', line: '졸업장을 받던 날, 그는 처음으로 {n}의 이름만 불렀다.' },
  { id: 'n05', title: '연구실의 비밀 연애', kind: 'secret', cg: 'n05', hint: '서연과 남몰래', line: '아무도 모르는 연애는, 형광 표지보다 선명하게 빛났다.' },
  { id: 'n06', title: '최고의 파트너', kind: 'normal', cg: 'n06', hint: '두 동기와 모두 친해지기', line: '사랑이 아니어도 괜찮았다. 우리는 최고의 팀이었으니까.' },
  { id: 'n07', title: '바다 건너의 편지', kind: 'normal', cg: 'n07', hint: '서연을 골랐지만 마음을 확인하지 못했다면', line: '공항에서 흔든 손은, 다음 봄에 다시 잡기로 했다.' },
  { id: 'n08', title: '가을이 남긴 것', kind: 'normal', cg: 'n08', hint: '도윤을 골랐지만 약속하지 못했다면', line: '낙엽 위에 남은 발자국 두 줄은, 서로 다른 방향을 향했다.' },
  { id: 'n15', title: '모두의 축제', kind: 'true', cg: 'n15', hint: '모두와 골고루 친해지기', line: '이 연구실에서 보낸 한 해는, 어떤 논문보다 소중한 결과였다.' },
  { id: 'n03', title: '스톡홀름에서 온 전화', kind: 'normal', cg: 'n03', hint: '연구에 모든 것을', line: '사랑 대신 진리를 택한 {n}에게, 세상은 박수로 답했다.' },
  { id: 'n04', title: '기적의 치료제', kind: 'true', cg: 'n04', hint: '높은 연구력 + 올바른 선택', line: '{n}의 연구는 한 아이의 내일을 되찾아 주었다.' },
  { id: 'n16', title: '실험실 밖의 창업', kind: 'normal', cg: 'n16', hint: '시우의 제안을 기억한다면', line: '작은 사무실 화이트보드에, 세 사람의 꿈이 빼곡했다.' },
  { id: 'n10', title: '금지된 금고의 진실', kind: 'secret', cg: 'n10', hint: '연구실의 비밀을 끝까지 파헤치면', line: '봉인된 문 너머에는, 아무도 몰랐던 한 사람의 속죄가 있었다.' },
  { id: 'n09', title: '불 꺼진 실험실', kind: 'bad', cg: 'n09', hint: '스트레스가 한계를 넘으면', line: '아무도 없는 실험실에, 꺼지지 않은 모니터만 깜빡였다.' },
  { id: 'b01', title: '격리', kind: 'bad', cg: 'b01', hint: '정전된 밤, 무모한 선택', line: '유리창 너머의 목소리가 점점 멀어졌다.' },
  { id: 'b02', title: '도둑맞은 연구', kind: 'bad', cg: 'b02', hint: '낯선 사람에게 데이터를 건네면', line: '{n}의 이름은 남의 논문 감사의 글에조차 없었다.' },
  { id: 'b03', title: '벨벳 우리', kind: 'bad', cg: 'b03', hint: '거절해야 할 제안을 받아들이면', line: '편안하고, 따뜻하고, 문이 잠겨 있었다.' },
  { id: 'b04', title: '광기의 증명', kind: 'bad', cg: 'b04', hint: '금지된 바이알을 손에 넣으면', line: '"완벽해." 그녀의 웃음소리만이 클린룸에 울렸다.' },
  { id: 'b05', title: '초기화', kind: 'bad', cg: 'b05', hint: '지워선 안 될 것을 지우면', line: '처음 뵙겠습니다, 라고 {n}은 다시 인사했다.' },
  { id: 'b06', title: '푸른 종말', kind: 'bad', cg: 'b06', hint: '변이 새싹을 밖으로 내보내면', line: '봄은 왔다. 다만, 너무 많이.' },
  { id: 'n00', title: '평범한 졸업', kind: 'normal', cg: null, hint: '누구와도 특별해지지 않으면', line: '특별한 일은 없었다. 그래도 벚꽃은 예뻤다.' },
];
