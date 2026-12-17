# 바이오 파이터즈 (대전 격투 시험장)

- 페이지: `games/bio-fighters.html`, 엔진: `game.js`, 아틀라스 좌표·동작 이름: `data.js`(자동 생성)
- 캐릭터 그림: 코로나바이러스·NK 세포 각 100프레임(384×384, 발바닥 중앙 기준)을 잘라 붙인 WebP 아틀라스 `img/*.webp`
- 다시 만들기 (원본 zip을 `src/cv`, `src/nk`에 풀었을 때):
  - `python3 tools/fpack.py src img 1` → `img/*.webp`, `img/atlas.json`
  - `python3 tools/fdata.py src ..` → `bio-fighters/data.js` (fdata.py는 `<out>/bio-fighters/img/atlas.json`을 읽음)
- 모드: 연습(허수아비·판정 상자·이득 프레임·녹화 재생), 컴퓨터 대전, 2인 대전, 컴퓨터끼리 관전, 동작 보기
