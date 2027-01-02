# 감염체 만들기

감염체 13종과 보스의 모델을 굽고, 움직임과 행동을 시험하는 도구입니다. 결과는 `games/bio-strike/mon/<이름>.glb` 에 들어갑니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `mh.py` | 사람 기본 모형(MakeHuman CC0)을 읽고 체형을 바꿈 |
| `kit.py` | 모델 합치기, 천 물리, 재질, 굽기, GLB 저장 |
| `wear.py` | 옷, 머리카락, 혹, 사슬, 껍질 같은 부품 |
| `cast.py` | 14종의 만드는 법. 모양은 여기서 고침 |
| `motion.js` `motion.sh` | 움직임 줄사진 |
| `game.js` `game.sh` | 게임 안 행동 시험과 통계 |
| `mapcost.sh` | 맵·총·사람이 쓰는 삼각형과 그리기 수 |
| `line.sh` | 14종 한 줄 사진 |
| `glbinfo.py` | GLB 크기와 삼각형 수 |

뼈대와 움직임은 `games/bio-strike/germ.js`, 행동은 `games/bio-strike/mobs.js`, 체력·속도 같은 수치는 `games/bio-strike/data.js` 의 `MON` 에 있습니다.

## 다시 굽기

Blender 파이썬판(bpy)이 든 파이썬이 필요합니다. 자료 폴더는 `SB_ROOT`, 파이썬은 `PY` 로 바꿀 수 있습니다.

```
bash batch.sh draft virus        # 모양만 빨리 보기
bash batch.sh virus tb           # 굽고 GLB 저장 (혼자 구우면 약 2분, 셋을 함께 구우면 3~6분)
J=3 bash batch.sh virus tb boss  # 세 마리씩 함께
```

크기 목표: 한 마리 600KB, 보스 1.2MB 이하. 넘으면 `cast.py` 에서 `m.fin` 의 `q`(색, 굴곡, 거칠기 그림의 화질)를 낮춥니다.

## 시험

로컬 서버(localhost:8377)가 켜져 있어야 합니다.

```
bash motion.sh virus walk .6,.8,1,1.2 1.4
bash motion.sh boss die:knees .5,1,1.6,2.2,3
bash game.sh 이름 seoul "mon:'virus:3:7,tb:1:9',at:[3,-26],yaw:180,aware:1,ready:1,god:1,t:[1,2,4]" high
bash line.sh
```

`game.sh` 통계: `inWall` 벽 속, `outside` 맵 밖, `overlap` 겹침, `hpLost` 받은 피해, `updMs` 행동 계산 시간, `snd` 불린 소리. `inWall` 과 `outside` 는 0 이어야 합니다.

## 화질과 삼각형

GLB 하나에 메시가 세 개 있습니다: 자세함(약 1만), 중간(5천), 먼 거리(1.8천). `mobs.js` 의 `LODS` 가 가까운 차례로 몇 마리까지 어느 메시로 그릴지 정합니다. low 는 가까운 세 마리만 중간, 나머지는 먼 거리용이고 그림자는 둥근 그림자입니다.

공격 빠르기는 `mobs.js` 의 `PACE` 로 정합니다. 클수록 뜸을 오래 들여 약해집니다.

## 지킬 것

붉은 피, 내장, 잘린 몸, 노출은 넣지 않습니다. 모두 어른으로 보여야 합니다. 몸은 옷이나 균사, 껍질로 덮고 체액은 어두운 색으로 합니다. 받은 자료는 CC0 만 쓰고 `tools/bio-strike/SOURCES.md` 에 적습니다.

`bash bosspath.sh <이름> <맵> "[[보스 x,z,y]]|null" "[[사람 x,z,y]]|null" [초]`: 보스가 사람 자리까지 오는지 봅니다. 비워 두면 보스 자리에서 모든 시작 자리로 시험합니다. `got`은 도착한 초, `still`은 멈춰 있던 가장 긴 초, `thin`은 몸을 움츠린 초입니다.

`bash body.sh <이름> ["종류,종류" ...]`: 동작과 쓰러짐마다 몸의 가장 낮은 점(mm)과 그 뼈, 무릎이 거꾸로 꺾인 각도를 잽니다.

`bash sheet.sh <종류...>`: 공격·걷기·맞음·일어남·쓰러짐을 앞(왼쪽 네 칸)과 옆(오른쪽 네 칸)에서 찍습니다. `shots/mon/sh_<종류>.jpg`

`bash flick.sh <이름> "종류,종류" ...`: 카메라를 4mm씩 옮겨 거의 같은 깊이로 겹친 면을 찾습니다. 빨간 점이 넓게 뭉친 곳이 깜빡이는 곳이고, 가장자리의 가는 줄은 이웃한 좁은 면이라 괜찮습니다.
