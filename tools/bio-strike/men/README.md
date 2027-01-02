# 대원(군인)과 장비 만들기

가상의 감염 대응 부대 대원 6명과, 상점에서 사서 입는 장비를 만드는 도구입니다.
결과는 `games/bio-strike/men/` 에 들어가고, 움직임은 `games/bio-strike/rig.js` 가 맡습니다.

## 대원

| id | 옷차림 |
|---|---|
| tcell | 도시 회색 전투복, 얼굴 가리개와 고글 |
| bcell | 숲 디지털 전투복, 필터 두 개짜리 방독면, 묶은 머리 |
| macro | 두꺼운 화생방 보호복, 두건과 전체 방독면, 가장 큰 체격 |
| nk | 어두운 정찰복, 목 가리개와 보호 안경, 가벼운 체격 |
| dend | 흙색 현장복, 시료 주머니, 필터 하나짜리 방독면 |
| helix | 지휘관 긴 겉옷, 목도리, 흰머리 |

## 방식

1. MakeHuman(CC0) 몸에서 표준 몸 하나를 만듭니다. 대원마다 뼈별로 늘리고 줄여 체격을 바꿉니다.
2. 장비는 표준 몸에 맞춰 한 번만 만들고, 게임에서 같은 식으로 늘립니다. 그래서 누구에게나 맞습니다.
3. 옷은 천 흉내 계산으로 주름을 만들고, 촘촘한 모양의 굴곡과 그늘을 가벼운 모양의 그림에 굽습니다.
4. 천은 회색으로 굽고, 위장무늬는 게임에서 입힙니다. 무늬를 사면 옷과 장비 색이 함께 바뀝니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| mh.py, body.py | MakeHuman 몸 읽기, 표준 몸과 뼈대 |
| garments.py | 옷 모양과 천 계산 |
| kit.py | 주머니·끈·버클·필터 같은 부품 |
| mats.py | CC0 사진 재질 섞기 |
| suit.py | 대원 6명 조립 |
| gear.py | 장비 15종 조립 |
| bake.py | 그림 굽기 |
| export.py, gear_export.py | GLB(meshopt)와 webp 로 내보내기 |
| camo.py | 위장무늬 6종 |
| test.js | 동작·장비 시험 |

## 다시 만들기

`bpy`, `numpy`, `scipy`, `pillow` 가 든 파이썬이 필요합니다. 굽기는 그래픽카드를 많이 쓰므로 꼭 `gpu.sh` 로 감쌉니다.

```
bash tools/bio-strike/gpu.sh python tools/bio-strike/men/suit.py tcell
python tools/bio-strike/men/export.py tcell
bash tools/bio-strike/gpu.sh python tools/bio-strike/men/gear.py
python tools/bio-strike/men/export.py gear
```

`export.py` 는 대원 하나가 890KB 를 넘으면 큰 그림의 화질을 조금 낮춰 맞춥니다.
몸 비율은 `export.py` 의 `SHAPE` 에서 정합니다. 키에 대한 길이는 손 약 .11, 위팔 약 .16, 아래팔 약 .15 입니다. 총 쥐는 자리는 `guns/poses.json` 을 읽으며, 앞손은 달아 둔 손잡이(없으면 산탄총은 펌프)를 기준으로 잡습니다.

팔꿈치·무릎 보호대는 `gear_export.py` 가 점마다 "옷에서 얼마나 떠 있는지"를 적어 두고, `rig.js` 가 군인마다 자기 옷 위에 다시 앉힙니다. 옷이나 보호대 모양을 바꾸면 `gear_export.py` 를 다시 돌려 주세요.

## 게임에서 쓰기

```
await BSRig.load(['tcell']);
const H = BSRig.human('tcell', { helmet: 'helm_heavy', vest: 'vest_heavy', camo: 'camo_khaki' });
```

- 자리는 `helmet vest pack pads patch camo` 입니다. 비우면 기본 차림, `'none'` 이면 벗습니다.
- 조끼는 벗기면 안 됩니다. 조끼에 가려지는 몸통 면을 지워 두었기 때문입니다.
- 장비 이름·설명·수치는 `games/bio-strike/men/gear.js` 에 있습니다.

## 시험

`test.js` 의 `MT.row(대원들, 동작들, 옵션)` 은 여러 명을 나란히 세웁니다.
`MT.meas(id)` 는 발 미끄러짐과 쓰러진 뒤의 높이를 숫자로 보여 줍니다.

재료 출처는 `tools/bio-strike/SOURCES.md` 에 있습니다.
