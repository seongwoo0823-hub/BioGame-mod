# BIOGENESIS — 생명의 기원 : 잃어버린 세포

HTML5 로그라이크 액션 RPG. 쿼터뷰 픽셀 아트, Cute-Dark 분위기. PC·휴대폰·태블릿에서 플레이한다.

- 실행: `games/biogenesis.html`을 연다. 빌드 과정이 없다.
- 저장: 브라우저 `localStorage`의 `biogenesisSave` 키에 저장된다.

## 파일

| 파일 | 내용 |
|---|---|
| `../biogenesis.html` | 화면 구조·스타일·터치 버튼 |
| `js/engine.js` | 수학·난수·객체 풀·입력(키보드/마우스/터치/게임패드)·소리·픽셀 글꼴 |
| `js/sprites.js` | 픽셀 스프라이트·아이콘·타일 생성기 |
| `js/data.js` | 캐릭터·몬스터·보스·아이템·시너지·챕터·이벤트·연구소·업적 데이터 |
| `js/world.js` | 맵 생성·그리기·충돌·길찾기·시야 |
| `js/game.js` | 게임 루프·전투·적 AI·보스 패턴·구역 진행·그리기·HUD·저장 |
| `js/ui.js` | 타이틀·선택·연구소·도감·업적·설정·레벨업·보물·이벤트·일시정지·결과 |
| `PROJECT_STATUS.md` | 개발 단계별 진행 상황 |
| `docs/ASSET_ANALYSIS.md` | 참고 압축 파일 분석과 에셋을 쓰지 않은 이유 |

## 조작

| 행동 | PC | 휴대폰·태블릿 | 게임패드 |
|---|---|---|---|
| 이동 | WASD / 방향키 | 왼쪽 화면 조이스틱 | 왼쪽 스틱 |
| 조준·공격 | 마우스 + 왼쪽 클릭(누르기), 자동 공격 | 공격 버튼(누르기), 자동 공격 | 오른쪽 스틱 / 트리거 |
| 대시 | Space / Shift | 대시 버튼 | A / RB |
| 기술 | Q · E · R | Q · E · R 버튼 | X · Y · B |
| 구매 | F / 클릭 | 안내창 누르기 | — |
| 일시정지 | ESC / P | 위쪽 II 버튼 | Start |

## 개발용 시험 연결

`window.BGT` 객체를 쓴다. 함수: `start`, `god`, `killAll`, `clearWaves`, `give`, `portals`, `enter`, `tp`, `state`, `step`.
