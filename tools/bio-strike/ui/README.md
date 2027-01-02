# 바이오 스트라이크 화면 · 상점 · 이야기 · 모드

| 파일 (`games/bio-strike/`) | 맡은 일 |
| --- | --- |
| `data.js` | 대원 · 총(`WBASE` 는 고치지 않은 원래 수치) · 감염체 · 전장 · 다섯 장의 이야기(`CHAPTERS`) · 상식(`TIPS`) |
| `shop.js` | 저장 값 늘리기, 코인, 파츠와 장비 수치 계산·검사(`SHOP`), 3D 미리보기(`PV`), 보급소 화면 |
| `ui.js` | 화면 뼈대(HTML)를 만들어 body 에 넣음, HUD, 메뉴, 도감, 설정, 불러오는 화면(`LOAD`), 결과 |
| `story.js` | 이야기 임무 진행, 생존, 봇 훈련 시작, 대사창 |
| `arena.js` | 봇전·온라인 규칙, 대원마다 다른 총 수치(`gunOf`), 피해 판정 |
| `room.js` | 온라인 방. 방장이 파츠·장비·피해량·연사력을 검사 |
| `obj/*.glb` | 발전기·냉장 장치·검체 로봇·검체 상자. `props.py` 로 다시 만듦(bpy 필요) |
| `style.css` | 모양. `--u` 가 HUD 글자 크기의 기준 |

## 이야기 단계
`steps` 를 차례로 진행한다: `waves` 무리, `swab` 검체, `gens` 장비 켜기, `hold` 거점, `escort` 호위, `reach` 이동, `boss`.
`radio` 의 숫자는 무리 번호·개수·% 이며 닿으면 한 번만 나온다(보스는 남은 체력 %).
임무 자리는 전장의 `W.objs = {swab·gens: [[x, y, z, 방향]…], route: [[x, y, z]…], reach·boss: [x, y, z], hold: [x, y, z, 반지름]}` 를 쓰고, 없으면 걸어갈 수 있는 곳에서 스스로 고른다.

## 저장과 기록
저장 열쇠는 그대로 `bioStrike`. 예전 기록(`cleared stars surv mp`)은 지우지 않고, 새 기록은 `v3` 에 따로 쌓는다.
랭킹 갈래도 `생존 모드 · 새 전장`, `온라인 · 새 전장` 으로 나눈다.

## 검사
```
python tools/bio-strike/ui/ui.py <단계 파일.json> [결과 폴더]
```
보이지 않는 Edge 로 화면을 찍고 콘솔 오류를 모은다. 온라인 서버와 랭킹에는 닿지 않게 막혀 있다.
단계: `size touch js wait shot eval run click reload`. `auto.js` 를 `js` 로 넣으면 `AUTO.story(장)`, `AUTO.survival(전장, 무리)` 로 끝까지 스스로 진행한다.
온라인은 `NET.create('코드')` 와 iframe 안의 `NET.join('코드')` 로 같은 브라우저 안에서만 검사한다.
`player.js` 는 체력을 채우지 않고 사람처럼 늦게 겨누는 자동 손님이다. `PLAY.story(장, 난이도 0~2, 'new'|'mid')`, `PLAY.survival(전장, 난이도, 'new'|'mid')` 로 버티는 시간과 쓰러진 임무를 잰다. 난이도는 `data.js` 의 `DIFFS` 에서 고친다.
`look.js` 의 `LOOK()` 은 겹친 글자(`over`), 잘린 글자(`cut`), 화면 밖 글자(`out`)를 찾는다. 나침반과 목표 알림은 일부러 가려지는 것이라 늘 나온다.

같은 임무에서 이어서 할 때마다 적의 공격이 12%씩, 많아야 48% 약해진다(`story.js` 의 `spawnMonster`).
