# 바이오 카트 X 그래픽 개편 설계서

목표: 카툰풍을 버리고 "사실적인 재질 + 둥글고 개성 있는 모양" 으로. 참고 사진은 작업 컴퓨터의 임시 폴더에 있는 1.png 2.webp 3.png 4.png 5.png (반드시 직접 열어 볼 것).

## 사진에서 가져올 것 (느낌과 구성만)
- 빛: 따뜻한 햇빛 + 푸른 그늘, 부드러운 그림자, 멀수록 옅어지는 공기, 하이라이트만 살짝 번짐. 검은 테두리 없음.
- 도로: 아스팔트 알갱이·타이어 자국·색 다른 판, 빨강/흰 두꺼운 연석(입체), 검정·노랑 화살 방호벽, 그물·나무 울타리.
- 길가: 마을(기와 지붕 집, 꽃), 벚나무, 풍차, 바위, 숲길의 얼룩 그늘, 물결 벽 사이 활강로, 얼음 동굴. 빈 곳이 없이 가까운 것·중간·먼 것 세 겹.
- 카트: 낮고 넓은 차체, 큰 바퀴, 범퍼·전조등·엔진·배기구가 보이는 기계, 도장면 반사. 운전자는 큰 헬멧/머리에 작은 몸.
- 화면: 카트가 아래쪽 가운데에 작게(높이의 1/4쯤), 앞길이 넓게 보임. 왼쪽 위 순위, 오른쪽 위 랩·시간, 오른쪽 아래 둥근 속도계, 가운데 아래 아이템 칸.

## 꼭 지킬 것
- 독자 디자인: 카트라이더의 캐릭터·카트·로고·이름·아이템 그림·맵 배치를 그대로 베끼지 않는다. 우리 주제는 "세포 속 세계". 맵은 하프파이프, 달리는 기차 옆 길 같은 *놀이 방식* 만 참고한다.
- 밖에서 받은 모델·그림·소리·글꼴을 쓰지 않는다. 모두 코드나 언리얼에서 직접 만든다. 학교/사람 사진 금지.
- 브라우저에서 돌아야 하고 크롬북·태블릿·휴대폰에서 느려지지 않아야 한다.
- 온라인 대전·저장(localStorage)·랭킹·상점·AI 연구소가 계속 돌아야 한다. 카트 id(k01~k28), 캐릭터 id(c01~c08), 맵 id, 파츠 id 는 바꾸지 않는다. 시험할 때 랭킹에 기록을 보내지 않는다.
- 화면 글은 쉬운 한국어. 이모지 금지.

## 예산 (1280x720, 카트 8대)
| | 그리기 호출 | 삼각형 | 새로 받는 파일(맵 하나 시작까지) |
|---|---|---|---|
| high | 350 | 95만 | 3MB |
| mid | 260 | 55만 | 2MB |
| low | 170 | 30만 | 1.2MB |

개편 전(high): 호출 160~330, 삼각형 46~95만, 프레임 2.0~2.6ms (이 컴퓨터). low 에는 그림자·후처리·물리 기반 재질을 넣지 않는다.

## 담당 (남의 파일은 고치지 말고, 필요하면 마지막 보고에 적는다)
- A 환경: look.js track.js themes.js landmarks.js lod.js post.js + 새 scenery.js
- B 코스·물리: maps.js layout.js path.js physics.js race.js brain.js movers3d.js lab.js lab-worker.js
- C 카트·상점 파츠: kartmodels.js gear3d.js kartmeta.js data.js shopdata.js shop.js assets.js toon.js models/karts
- D 캐릭터: rider.js models/chars + 새 chars.js
- E 효과·소리·화면: fx.js audio.js sfx/ boxfx.js icons.js racing.js main.js input.js online.js style.css bio-kart.html
- F 언리얼: C:/Unreal/KartBake (새 프로젝트), tools/bio-kart/unreal/, games/bio-kart-x/tex/
- 팀장: sw.js index.html 커밋·푸시·합치기. **다른 사람은 git 으로 아무것도 바꾸지 않는다(commit/checkout/stash/reset 금지).** maps/hanseo, tools/hanseo 는 건드리지 않는다.

## 접점
- 재질: `toonMat()`(toon.js) 하나가 카트·캐릭터·소품 공용. 꼭짓점 속성 color, kind(0 무광 · .5 도장/플라스틱 · 1 금속). `lineMat()` 은 보이지 않는 재질이니 새 코드에서 쓰지 말고 자기 파일의 테두리 메시는 지운다.
- 그리기: `draw(renderer, scene, camera, q)`(post.js) 한 곳.
- 노면 단면: `surf(f, d, o)`(path.js) → `o.y` 노면 높이, `o.a` 그 자리의 기울기(rad, +면 오른쪽이 올라감). 평지는 0. f 는 frameAt/LAY.at 이 준 값이고 `f.pipe` 가 0 이 아니면 하프파이프. B 가 내용을 채우고, A 는 도로 메시를, E 는 카트·아이템·그림자 자리(placeOf 등)를 이것으로 얹는다.
- 카트 부품 이름: Wheel_FL/FR/RL/RR(오토바이 Wheel_F/R) Steering_Wheel, 메타 Seat_Cushion Steering_Wheel Booster_L_Glow Booster_R_Glow. 앞이 -Z, 바퀴 바닥 y=0.
- rider.js `buildRacer(...)` 가 돌려주는 모양과 `update({speed,steer,drift,boost,hit,win,accel,dt})` 는 유지. 새 선택 값: air, item(방금 쓴 아이템), passed(추월 1/당함 -1), look(옆 카트 방향 -1~1), lose. E 가 racing.js 에서 넘기고 D 가 표정·몸짓으로 쓴다. 없으면 무시.
- 언리얼 산출물(tex/): `sky_{day,dusk,night,snow,storm,space}.webp` 2048x1024 정거원통(가운데 세로줄이 -Z, 위가 천정, sRGB), `{asphalt,concrete,grass,dirt,rock,sand,snow,ice,brick,wood}_c.webp` 512 이음매 없음 + `_n.webp` 노멀(+Y 위). A 는 파일이 아직 없거나 못 받으면 코드로 그린 것을 쓴다.
- 새 파일을 만들면 보고에 적는다 (팀장이 sw.js 에 넣음).

## 시험
`bash tools/bio-kart/shot.sh "out=kart/<담당>/<이름>&maps=cytosol&t=1,9&q=high" 60` → `C:/Unreal/HanseoBake/shots/<out>/*.jpg`, `log.json`.
옵션: maps(쉼표/all) t(초) q(high/mid/low) karts chars focus(볼 카트 번호) cam=뒤로(+앞),높이,옆 · perf=1 · full=1(끝까지 달려 완주 확인) · n=카트 수 · size=390x844 · mode.
동시에 3개까지만 돌도록 줄을 서므로 한 번에 60초 안쪽으로 나눠서 쓴다. 이미지는 직접 열어서 눈으로 확인한다. 개편 전 사진은 shots/kart/before. 서버는 이미 떠 있다(127.0.0.1:8377). 브라우저 창(mcp__Claude_Browser)은 팀장만 쓴다. 다른 담당이 고치는 중이라 오류가 날 수 있으니, 남의 파일 오류면 1~2분 뒤 다시 해 본다. 파일은 항상 문법이 맞는 상태로 저장한다.
줄바꿈은 CRLF 이므로 유지한다. 컴퓨터에 node/python 이 없고, 파이썬은 `<Epic Games 폴더>/UE_5.9/Engine/Binaries/ThirdParty/Python3/3.13/Win64/python.exe` 를 쓴다.
