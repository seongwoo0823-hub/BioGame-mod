# 바이오 스트라이크 엔진

| 파일 (`games/bio-strike/`) | 하는 일 |
|---|---|
| `boot.js` | three r187 을 전역 `THREE` 로 만들고 스크립트를 순서대로 부름 |
| `gfx.js` | GLB·재질·구운 빛(UV2)·빛 탐침·안개·하늘·반사, 화질 단계 |
| `post.js` | 자동 노출, 바디캠(휨·흐림·색 번짐·어두운 가장자리·입자), 빛 번짐 |
| `phys.js` | 상자·경사 충돌, 선 검사, 길찾기, 작은 강체(`RB`) |
| `fx.js` | 입자·탄흔·탄피·총구 화염·폭발·비·먼지 |
| `core.js` `fight.js` `main.js` | 화면 준비, 입력, 이동·사격·반동·부서지는 것, 한 화면 진행 |

## 효과 그림 다시 만들기
`python tools/bio-strike/engine/atlas.py <저장소>/games/bio-strike/fx <미리보기 폴더>` (numpy, scipy, Pillow)

## 확인
서버(8377)를 켠 뒤
- 게임 촬영: `bash tools/bio-strike/shot.sh "out=a/b&map=seoul&q=high,mid,low&w=rifle&perf=1"`
- 모델 보기: `view.html?glb=…`
- 탐침 굽기(언리얼에서 굽지 않은 맵만): `probe.html?map=…`

값 설명은 각 파일 맨 위에 있다.

## 화질
| | low | mid | high |
|---|---|---|---|
| 그림자 | 발밑 그늘 | 인물 1024 | 인물·움직이는 것 2048 |
| 후처리 | 색·가장자리만 | 휨·색·가장자리 | 전부 |
| 그리기 / 삼각형 한도 | 130 / 18만 | 230 / 40만 | 380 / 100만 |
