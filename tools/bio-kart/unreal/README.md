# 바이오 카트 하늘·바닥 무늬 굽기 (언리얼 → 웹)

브라우저에서는 언리얼이 돌지 않으므로, 언리얼 5.9 로 그림만 만들어 `games/bio-kart-x/tex/` 에 넣어 쓴다.
프로젝트는 `C:/Unreal/KartBake` (빈 프로젝트). 모든 내용은 여기 있는 글 파일에서 만들어지므로 프로젝트를 지우고 `.uproject`·`Config` 만 있어도 다시 만들 수 있다.

## 만들기
1. `.\bake.ps1` → `C:/Unreal/KartBake/out/*.png` (화면 없이 뜨고 끝나면 스스로 꺼짐, 5분 안쪽)
   일부만: `-Jobs asphalt,sky_day` (이름: 재질 10종, `sky_day` 등 하늘 6종, `shade`, `studio`, 묶음 `mats` `sky` `extra`)
   고치면서 볼 때: `-Stay` 로 띄워 두고 `C:/Unreal/KartBake/cmd.txt` 에 일 이름을 적으면 바로 다시 만든다. `quit` 를 적으면 꺼진다.
2. 작업 서버(127.0.0.1:8377, `tools/hanseo/bake/serve.py`)를 띄우고 `bash webp.sh sky_day,asphalt_c,asphalt_n`
   → 용량 한도(하늘 130KB, 무늬 60KB) 안에서 가장 좋은 품질의 webp 로 바꿔 `tex/` 에 넣고 점검 수치를 보여 준다.
   확인판: `C:/Unreal/HanseoBake/kart/see/*.jpg` (재질은 3x3 으로 이어 붙인 모습)

## 파일
- `bake.py` 재질·하늘 장면을 만들고 찍음. 하늘별 해 방향·구름·색은 `SKY`, 재질 노멀 세기는 `MATS`.
- `noise.hlsl` 되풀이되는 잡음(타일이 정확히 이어지는 까닭), `mats.hlsl` 재질 10종, `cloud.hlsl` 구름 밀도, `sky.hlsl` 여섯 면 → 정거원통과 색 맞춤, 별·달·성운.

## 약속
- 하늘: 2048x1024, 가운데 세로줄이 -Z(북), 오른쪽이 +X(동), 위가 천정. 지평선 아래는 안개색 한 가지.
  해: day/snow/storm (80,95,60), dusk 는 같은 방위의 낮은 해, night 는 달 (80,75,60). three.js 기본 정거원통은 가운데가 +X 라서 `atan(d.x,-d.z)` 로 읽어야 한다.
- 무늬: 512, 색은 sRGB, 노멀은 +Y 위. 평균색으로 나눈 뒤 원하는 색을 곱하면 된다.
- `shade.webp` 나무 얼룩 그늘(256, 밝은 곳 1), `studio.webp` 차고 반사용 조명(512x256).

## 알아 둘 것
- 밖에서 받은 에셋, 마켓/Fab, 시작용 콘텐츠를 쓰지 않았다. 구름도 엔진에 든 재질이 아니라 `cloud.hlsl` 로 직접 만들었다(엔진의 SkyAtmosphere·VolumetricCloud 기능으로 렌더링만 함).
- 5.9 의 `-ExecutePythonScript` 는 글이 끝나면 편집기를 바로 끄므로 `-ExecCmds="py ..."` 를 쓴다.
- 그림판에 그릴 때 재질을 '더하기'로 두어야 알파가 1 로 남는다. 아니면 webp 로 바꿀 때 까맣게 된다.
- 하늘을 찍는 동안 그래픽카드를 많이 쓴다. 하늘이 더 무거워지면 `ViewRaySampleMaxCount` 를 줄인다.
