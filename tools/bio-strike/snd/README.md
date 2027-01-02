# 바이오 스트라이크 소리

게임에 들어가는 것은 `games/bio-strike/audio.js`(소리 엔진)와 `games/bio-strike/snd/`(mp3 묶음 20개 + `snd.json`)뿐이다. 이 폴더는 그것을 만드는 도구다.

| 파일 | 하는 일 |
|---|---|
| `fetch.py` | Freesound 소리 쪽을 하나씩 읽어 CC0 표시가 있을 때만 미리듣기 mp3 를 받고 라이선스를 적어 둔다 |
| `lib.py` `look.py` | 자르기·거르기·겹치기·크기 재기, 파형과 스펙트로그램 그림 |
| `core.py` | 총·장전·탄피·충돌·발소리·폭발·대원 목소리·신호음 |
| `mon.py` | 감염체 12종과 보스의 목소리 (`ministaph` 는 `staph` 를 높여서 씀) |
| `world.py` | 맵 배경음 5줄, 맵 속 소리, 음악 두 층 |
| `try.py` | 조리법 일부만 돌려 표와 그림으로 보기 |
| `build.py` | 전부 만들어 `games/bio-strike/snd/` 에 씀 (1분쯤) |
| `listen.html` | 모든 소리를 눌러서 듣는 쪽. 거리·방향·실내외·벽·소음기를 바꿀 수 있음 |
| `check.py` | `listen.html?test=1` 이 게임 엔진으로 그려 낸 결과의 크기·이음매·깨짐을 잰다 |
| `sources.py` | 실제로 쓴 소리의 출처를 `../SOURCES.md` 에 적는다 |

## 다시 만들기
1. bpy·numpy·scipy·Pillow 가 있는 파이썬을 쓴다. mp3 를 읽고 쓰는 일은 bpy 에 든 `aud` 가 한다.
2. 환경 변수 `SND_DL`(받은 원본 폴더), `SND_OUT`(중간 결과 폴더)을 정하고 `python fetch.py 번호 …` 로 `SOURCES.md` 의 소리를 받는다.
3. `python build.py` → `python sources.py`.
4. 로컬 서버로 `listen.html` 을 열어 듣는다. 숫자 시험은 서버가 `POST /save?name=` 을 받아야 한다.

## 묶음의 모양
- `snd.json` : `banks` 묶음 파일, `s[이름] = {b 묶음, v [[시작초, 길이, 크기배수]…], l 이어지는 소리, ref 기준 거리 m}`
- 묶음 앞 0.05초에 가장 큰 한 점(표식)이 있다. 기기마다 mp3 앞 빈칸이 달라서 엔진이 이 점으로 자리를 맞춘다.
- 이어지는 소리는 앞뒤에 0.1초씩 여유를 이어 붙여 이음매가 없다.
- 크기는 만들 때 목표값(LUFS)에 맞춘다. 더 크게·작게 하려면 `add(이름, [...], 목표)` 의 숫자를 바꾼다.

## 지킬 것
- CC0 만 쓴다. 소리 쪽에서 직접 확인하고 `SOURCES.md` 에 적는다. Freesound 의 검색 쪽과 OpenGameArt 는 자동 접근을 막아 두었으므로 쓰지 않는다.
- craigsmith 의 오래된 테이프 소리는 맨 앞에 사람이 번호를 읽는 말이 있으니 첫 구간을 쓰지 않는다.

## 대사 음성
- `voice.py <wav 폴더> <jobs.json>` : 대사 wav 를 무전기 소리로 다듬어 `snd/v/*.mp3` 와 `snd/voice.json`(글 → 파일, 길이)으로 묶는다.
- 대사 글을 한 글자라도 바꾸면 그 줄은 녹음이 없는 것이 되어 기기 목소리로 읽는다. 바꾼 줄은 다시 만들어 묶는다.
- `bash voice.sh` : 모든 줄이 재생되는지, 장면이 넘어갈 때 멈추는지 시험(서버 필요).
