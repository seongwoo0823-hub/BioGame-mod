/* 군인 장비 목록(상점이 읽음)과 군인 기본 차림. 모양은 men/gear.glb, 입히기는 rig.js
   d: hp 는 더하기, 나머지는 곱하기 (spd 이동, head 머리 피해, blast 폭발 피해, reload 장전 시간, gren 수류탄 다시 채우는 시간, melee 근접 피해, slide 미끄러지기 거리)
   장점에는 반드시 단점이 함께 있다 */
window.BSGearList = [
  { id: 'hat_boonie', slot: 'helmet', name: '정글모', cost: 120, d: { spd: 1.02, head: 1.06 }, desc: '가벼워 발이 조금 빨라진다. 머리는 거의 지키지 못한다.' },
  { id: 'cap_com', slot: 'helmet', name: '통신 모자', cost: 160, d: { spd: 1.01, reload: .98, head: 1.04 }, desc: '무전기가 달린 가벼운 모자. 이동과 장전이 조금 빠르지만 머리가 약하다.' },
  { id: 'helm_std', slot: 'helmet', name: '하이컷 방탄 헬멧', cost: 280, d: { head: .91, spd: .995 }, desc: '머리에 맞았을 때 피해를 9% 줄인다. 아주 조금 무겁다.' },
  { id: 'helm_nvg', slot: 'helmet', name: '야간 장비 헬멧', cost: 420, d: { head: .93, gren: .94, spd: .99 }, desc: '머리 피해를 7% 줄이고 수류탄이 빨리 준비된다. 앞쪽이 무겁다.' },
  { id: 'helm_heavy', slot: 'helmet', name: '방탄창 중헬멧', cost: 560, d: { head: .80, blast: .96, spd: .97 }, desc: '목 뒤까지 가려 머리 피해를 20% 줄인다. 이동이 느려진다.' },
  { id: 'vest_light', slot: 'vest', name: '경량 탄입대', cost: 260, d: { reload: .94, spd: 1.01, hp: -5 }, desc: '탄창 네 개를 앞에 꽂아 장전이 빠르다. 방탄판이 없어 체력이 5 줄어든다.' },
  { id: 'vest_plate', slot: 'vest', name: '방탄판 조끼', cost: 480, d: { hp: 12, spd: .975 }, desc: '앞뒤 방탄판으로 체력이 12 늘어난다. 이동이 조금 느려진다.' },
  { id: 'vest_medic', slot: 'vest', name: '검체 채취 조끼', cost: 460, d: { hp: 5, gren: .88, reload: 1.02 }, desc: '시료관과 여과기를 달아 수류탄 준비가 12% 빠르다. 장전은 조금 느리다.' },
  { id: 'vest_heavy', slot: 'vest', name: '중방호 조끼', cost: 760, d: { hp: 24, blast: .88, spd: .94, slide: .92 }, desc: '목·어깨까지 덮어 체력 24, 폭발 피해 12% 감소. 이동과 미끄러지기가 둔해진다.' },
  { id: 'pack_assault', slot: 'pack', name: '돌격 배낭', cost: 320, d: { reload: .95, spd: .99 }, desc: '정리된 탄창 덕분에 장전이 5% 빨라진다. 조금 무겁다.' },
  { id: 'pack_sampler', slot: 'pack', name: '시료 보관 배낭', cost: 420, d: { gren: .86, slide: .95 }, desc: '냉장 시료통이 달려 수류탄 준비가 14% 빠르다. 미끄러지는 거리가 줄어든다.' },
  { id: 'pack_tank', slot: 'pack', name: '공기통 배낭', cost: 520, d: { hp: 8, blast: .93, spd: .98, reload: 1.02 }, desc: '깨끗한 공기로 오래 버텨 체력 8, 폭발 피해 7% 감소. 움직임이 무겁다.' },
  { id: 'pads_light', slot: 'pads', name: '고무 보호대', cost: 180, d: { slide: 1.12, melee: .97 }, desc: '무릎·팔꿈치를 감싸 12% 더 멀리 미끄러진다. 근접 공격은 약해진다.' },
  { id: 'pads_heavy', slot: 'pads', name: '강화 보호대', cost: 340, d: { melee: 1.12, blast: .96, spd: .985 }, desc: '단단한 무릎·정강이 판. 근접 공격 12% 증가, 이동은 조금 느리다.' },
  { id: 'patch_hawk', slot: 'patch', name: '매 표찰', cost: 60, d: {}, desc: '양팔에 붙이는 부대 표찰. 모양만 바뀐다.' },
  { id: 'patch_shield', slot: 'patch', name: '방패 표찰', cost: 60, d: {}, desc: '양팔에 붙이는 의무 방패 표찰. 모양만 바뀐다.' },
  { id: 'patch_cell', slot: 'patch', name: '세포 표찰', cost: 60, d: {}, desc: '양팔에 붙이는 세포 무늬 표찰. 모양만 바뀐다.' },
  { id: 'patch_wave', slot: 'patch', name: '물결 표찰', cost: 60, d: {}, desc: '양팔에 붙이는 해안 대응반 표찰. 모양만 바뀐다.' },
  { id: 'camo_grey', slot: 'camo', name: '도시 회색 무늬', cost: 140, d: {}, desc: '콘크리트 사이에서 눈에 덜 띈다. 성능은 그대로다.' },
  { id: 'camo_digi', slot: 'camo', name: '숲 디지털 무늬', cost: 140, d: {}, desc: '풀과 나무 사이에 어울리는 네모 무늬. 성능은 그대로다.' },
  { id: 'camo_night', slot: 'camo', name: '야간 무늬', cost: 140, d: {}, desc: '어두운 실내에 어울리는 짙은 무늬. 성능은 그대로다.' },
  { id: 'camo_khaki', slot: 'camo', name: '마른 흙 무늬', cost: 140, d: {}, desc: '먼지 낀 폐허에 어울리는 흙색 무늬. 성능은 그대로다.' },
  { id: 'camo_autumn', slot: 'camo', name: '가을 산 무늬', cost: 140, d: {}, desc: '낙엽과 녹슨 쇠에 어울리는 갈색 무늬. 성능은 그대로다.' },
  { id: 'camo_hazmat', slot: 'camo', name: '방역 단색', cost: 140, d: {}, desc: '무늬 없는 방역복 색. 성능은 그대로다.' }
];
window.BSMen = {
  // 사지 않아도 입고 있는 기본 차림 (수치 변화 없음)
  def: {
    tcell: { helmet: 'helm_std', vest: 'vest_plate', pack: 'none', pads: 'pads_light', patch: 'patch_hawk', camo: 'grey' },
    bcell: { helmet: 'cap_com', vest: 'vest_medic', pack: 'pack_assault', pads: 'none', patch: 'patch_shield', camo: 'digi' },
    macro: { helmet: 'helm_heavy', vest: 'vest_heavy', pack: 'pack_tank', pads: 'pads_heavy', patch: 'patch_wave', camo: 'hazmat' },
    nk: { helmet: 'none', vest: 'vest_light', pack: 'none', pads: 'pads_light', patch: 'patch_hawk', camo: 'night' },
    dend: { helmet: 'hat_boonie', vest: 'vest_light', pack: 'pack_sampler', pads: 'none', patch: 'patch_cell', camo: 'khaki' },
    helix: { helmet: 'helm_nvg', vest: 'vest_plate', pack: 'none', pads: 'none', patch: 'patch_wave', camo: 'autumn' }
  },
  suit: { tcell: 'shirt', bcell: 'field', macro: 'hazt', nk: 'shirt', dend: 'field', helix: 'smock' },
  glove: { tcell: '#2a2b2c', bcell: '#3b3d30', macro: '#1d1e1e', nk: '#232427', dend: '#5a4c38', helix: '#33291f' },
  // 1인칭 소매·장갑에 쓸 무늬(512px = 0.8m)
  camo(id, camo) { const k = String(camo || (this.def[id] || this.def.tcell).camo).replace(/^camo_/, ''); return { url: 'bio-strike/men/camo_' + k + '.webp', size: .8, glove: this.glove[id] || this.glove.tcell }; }
};
