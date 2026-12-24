# 바이오 칼바람 영웅 모델 만들기
- `h1~h4.py`: 세포 10명, `h5~h7.py`: 병원균 10명(공통 조각은 `germ.py`). `kit.py`·`sculpt.py`·`toonhead.py`: 조형 도구(공통 표정은 `Toon.dface`).
- `python export.py <id>` → `out/<id>.bin`, `out/<id>.jpg` → `games/bio-aram/heroes/`에 복사. `node face.js` → 얼굴 아이콘.
- 필요한 것: python3.13 + `bpy numpy scipy pillow`, 몸 기본형은 npm `ara3d-data@1.4.0`(CC0)의 `assets/base.pack`, `assets/targets.pack`(경로는 `pack.py`).
- 게임에서는 `hero.js`의 `BioHero.load(id)` → `BioHero.make(p)` → `{root, tick(초)}`.
- `sd.py`: SD 비율 변환. 캐릭터별 머리·팔다리 길이와 키(`size`, 혈소판 .87 ~ 대식세포 1.14)를 여기서 조절.
