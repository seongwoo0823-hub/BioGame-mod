# 한서고 실내 빛 굽기 (언리얼 → 웹)

웹에서 코드로 만든 교실을 언리얼 라이트매스로 보내 빛을 미리 계산하고, 결과를 그림으로 바꿔 웹에서 곱해 쓴다.
웹은 그림 한 장만 더 읽으므로 실시간 그림자나 간접광 계산이 필요 없다. 지금은 2층 2-3 교실(`room23`) 한 구역만 되어 있다.

결과물 `maps/hanseo/bake/`
- `room23.glb`: 교실 모양 (위치 16비트, 법선 8비트, 펼친 좌표 두 벌). 재질 이름은 `inside.js`의 재질 이름과 같고 무늬는 웹의 것을 그대로 쓴다.
- `room23_{day,dusk,night}.webp`: 시간대별 빛 그림 2048. `_s`가 붙은 것은 1024로, 화질 '가볍게'에서 쓴다.

## 다시 굽기
1. 작업 서버: `python tools/hanseo/bake/serve.py <저장소> <작업 폴더>` (예: `C:/Unreal/HanseoBake`). 이 컴퓨터에서만 열린다.
2. 모양 보내기: `http://localhost:8377/maps/hanseo/index.html?bake=0`을 열고 콘솔에서
   `(await import('/tools/hanseo/bake/export.js')).run(H.camp)` → 작업 폴더 `in/`에 GLB 두 개
3. 굽기: `tools/hanseo/bake/bake.ps1 -Times day,dusk,night -Quality production` → `out/`
   프로젝트 설정은 바꾸지 않고 명령줄로만 정적 조명을 켠다. 시험은 `-Quality preview`.
4. 웹용으로 바꾸기: 콘솔에서 `(await import('/tools/hanseo/bake/finish.js')).run({ times: ['day', 'dusk', 'night'] })`
   → `web/`의 파일을 `maps/hanseo/bake/`로 복사. 시간대별 밝기는 `finish.js`의 `GAIN`으로 맞춘다.
5. 속도 확인: 콘솔에서 `perf.js`의 `run({ views })`. 구운 쪽(`_1`)이 원래(`_0`)보다 느리면 안 된다.

교실 모양(`inside.js`의 `room`·`partition`)을 바꾸면 2번부터 다시 해야 한다. 비교할 때는 주소에 `?bake=0`을 붙이면 원래 모습이 나온다.

## 알아 둘 것
- 5.9의 GLTF 내보내기는 라이트맵 색에 sRGB 감마를 한 번 더 입힌다. `finish.js`에서 풀고 있다.
- 마켓 에셋은 쓰지 않았다. 모양·무늬 모두 이 저장소의 코드에서 나온 것이다.
