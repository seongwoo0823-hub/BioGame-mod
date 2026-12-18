# BIO ARCADE 작업 규칙

## 새 게임에는 항상 랭킹을 넣는다
새 게임을 만들거나 기존 게임을 크게 바꿀 때는 사이트 랭킹을 반드시 함께 연결한다.

1. `goal.js`의 `GOALS`에 게임 id로 목표를 추가한다. (`{tpl, t, unit}` — 랭킹 표시의 기준이 됨)
2. `rank.js`의 `SPEC`에 순위 기준 설명(`how`)과 표시 칸(`cols`)을 추가한다.
3. 게임 HTML 끝에 `../goal.js`, `../rank.js`, `../ilog.js`를 넣는다.
4. 판이 끝나는 곳에서 `BioGoal.result(id, 값, {text, rank: {v: BioGoal.key([...]), f: {...}}})`를 부른다.
   `f`의 키는 `rank.js` SPEC의 `cols` 키와 같아야 한다.
5. `index.html`의 `GAMES` 목록에 카드를 넣으면 `GOALS`에 id가 있을 때 '랭킹' 배지가 붙는다.
   최고 기록 표시 함수(통계 맵)도 함께 추가한다.
6. `sw.js`의 `CORE`에 새 파일을 넣고 `VERSION`을 올린다.

시험할 때는 '랭킹에 보내기'를 누르거나 `BioRank.submit`을 부르지 않는다. (실제 랭킹 서버에 기록이 남음)
