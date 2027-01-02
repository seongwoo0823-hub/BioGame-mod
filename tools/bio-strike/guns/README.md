# 총·1인칭 만들기

게임 파일은 `games/bio-strike/` 의 `tools.js`(모형 조립), `view.js`(팔·반동·장전), `mods.js`(파츠 목록과 수치), `guns/`(모형·그림·손 모양)이다. 이 폴더는 그 `guns/` 를 만드는 도구다.

## 필요한 것
- bpy 5.3, numpy, scipy, Pillow 가 든 파이썬. 경로는 환경 변수로 바꾼다: `BPY`(파이썬), `GUN_DL`(ambientCG 재질 폴더), `GUN_OUT`(중간 결과), `MH_DATA`(MakeHuman 자료).
- 내려받은 자료와 라이선스는 `tools/bio-strike/SOURCES.md` 에 있다(모두 CC0).

## 다시 만들기
```
bash run.sh bake.py rifle smp=48     # 총 하나 굽기 (그래픽카드 잠금 포함)
bash all.sh                          # 총 7종 + 파츠(parts) + 칼·수류탄·탄피(gear)
bash run.sh hands.py                 # 장갑 낀 손과 소매
bash allposes.sh                     # 손 모양 풀기 → guns/poses.json (그래픽카드 안 씀)
```
- `bake.py <이름> geo` 는 모형만, `bake.py <이름> maps` 는 이미 구운 것에서 그림만 다시 뽑는다.
- 총 모양이나 손잡이·탄창 자리를 바꾸면 `poses.py <총>` 과 `merge_poses.py` 도 다시 돌린다. `poses.py <총> shot` 은 확인 사진을 만든다.

## 파일
| 파일 | 하는 일 |
|---|---|
| `kit.py` `common.py` | 깎기·홈·나사·레일, 손잡이·탄창·가늠쇠 |
| `gun_*.py` `parts.py` `gear.py` | 총 7종, 파츠, 칼·수류탄·탄피 |
| `bake.py` `pack.py` | 색·노멀·그늘/거침/금속 굽기, GLB 줄이기(meshopt) |
| `hands.py` `poses.py` | 손 모형, 총 표면에 닿을 때까지 손가락을 굽혀 쥐는 모양 찾기 |
| `prev.py` `shot.py` | 빠른 미리보기 |
| `strip.js` | 게임 안에서 동작을 이어 찍어 한 장으로 모음 |

## 약속
- 게임 좌표: 총구 -Z, 위 +Y, 원점은 권총 손잡이 윗부분, 1 = 1m. 만드는 쪽(Blender)은 총구 +Y, 위 +Z.
- 조각 이름이 곧 움직이는 부품이다: `bolt charge trigger sel pump gate latch valve mg_* cn_*`. 빈 점 `sk_*` 는 파츠가 끼워지는 자리, `sight* muzzle* eject load ch*` 는 조준점·총구·탄피 구멍·장전 자리.
- 짧은·긴 총열은 따로 굽지 않고 `cut` 앞쪽 점을 `len_short`·`len_long` 만큼 밀어 만든다.
- 그림 `_c` 색, `_n` 노멀, `_o` 그늘·거침·금속, `_p` 겉칠 자리. `_s` 는 낮은 화질과 3인칭용.

## 동작 시험
```
shot.sh "out=F/x&map=rail&w=rifle&eval=const M=await import('/tools/bio-strike/guns/strip.js'); return M.strip('F/x','rifle',{do:'reload',ammo:0,n:16})"
```
`do` 는 `reload fire melee throw inspect draw sprint`, `kit` 로 파츠를 끼울 수 있다.

## 덧붙임
- `slim.py <이름…>`: 다시 굽지 않고 그림 압축과 GLB 묶기만 새로 함.
- `hold.sh <총> "[[x,y,z,fov,…]]"`: 1인칭 자세 값을 바꿔 가며 찍어 비교.
- `hips.sh <high|mid|low> ["전장 …"]`: 전장마다 기본·조준 자세를 찍음.
- 손잡이 쥔 자리는 일곱 총이 같은 값을 씀(`poses.py` 의 GX). 손잡이 모양을 바꾸면 `find` 를 붙여 다시 찾음.
- 낮은 화질에서는 게임이 총과 팔의 삼각형을 불러온 뒤 간추림(`tools.js` 의 lite).
- 왼손 `fore` 는 `poses.py` 의 `wrap_L` 이 품: 엄지·엄지 밑살·검지 밑마디가 덮개 왼쪽 위 모서리에 붙고 아래팔이 한 줄이 되도록 손 자리와 엄지를 함께 찾음. 총마다 (밑면, 엄지 끝 z, 윗면, 앞뒤 범위)를 `hg` 표에 적음. 비스듬한 앞손잡이(`gr_ang`)도 같은 방법.
- 오른손 자리는 일곱 총이 함께 쓰는 `grip.json`. `refine <씨앗>` 을 붙이면 조금 더 다듬음.
- `strip.js`: `hips`(일곱 총 기본 자세), `states`(기본·조준·달리기·장전 세 순간), `hands`(손 가까이), `cover`(총과 팔이 화면을 덮는 비율).
- 배율 조준경의 접안 유리는 조준하지 않을 때만 보임(`tools.js` 의 glassMat).
- 저격총 노리쇠를 쥔 오른손은 `poses.py sniper bolt` 로 따로 풂(`pinch_R`, 결과는 `pose_sniper_t.json`). 게임에서는 손이 둥근 손잡이 위에서 미끄러져 노리쇠가 도는 만큼 다 돌지 않음(`view.js` 의 `HOLD.slip`).
