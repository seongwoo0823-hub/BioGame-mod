# 바이오 인형뽑기

- `data.js` 인형 38종·색·집게 6종·조이스틱 6종·강화표
- `dolls.bin` 인형 모델 (만드는 곳: `node tools/bio-claw/bake.js`, 모양은 `tools/bio-claw/dolls.js`)
- `dolls3d.js` 모델 불러오기·색 바꾸기(기본, 4색, 황금)·만화 재질·아이콘
- `phys.js` 기계 물리(Rapier 강체, `vendor/rapier3d.min.js`). 케이블은 당기는 힘만, 솔레노이드는 정해진 돌림힘만 냄. 성공 확률을 정하는 코드는 없음
- `view.js` 기계·집게·시점 / `sound.js` 합성 소리 / `net.js` 방 코드 대결(최대 4명) / `main.js` 모드·재화·상점·합성·대결

저장: `localStorage.bioClaw`. 랭킹: 종류 → 색 → 인형 수.
