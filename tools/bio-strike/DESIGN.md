# 바이오 스트라이크 전면 개편 설계서

카툰 실험복 슈팅 → **감염 도시에서 싸우는 사실적인 1인칭 슈팅**. 모든 팀이 이 문서를 따른다.
고칠 것이 있으면 자기 구역(맨 아래 '팀 공지')에 한 줄로 적는다.

## 1. 지킬 것 (사용자 말)
- 브라우저에서 돌아가고 크롬북·태블릿·휴대폰에서도 느려지지 않아야 한다.
- 커밋·푸시는 총괄만 한다. 팀은 git add/commit/checkout/stash/reset 을 쓰지 않는다.
- 내려받은 원본, 참고 이미지, 학교·학생 사진은 저장소에 넣지 않는다.
- 내려받기는 허락받은 것만: **CC0** 의 Poly Haven(재질·하늘·3D 물건), ambientCG, MakeHuman, Freesound·OpenGameArt(CC0 만), PyPI numpy/scipy/Pillow/bpy. 그 밖의 것은 받지 말고 총괄에게 말한다.
  합계 3GB(3D 물건은 1GB) 이하, `C:/Unreal/StrikeBake/dl/<팀>/`. 가입·로그인이 필요한 내려받기는 하지 않는다.
  받은 것은 모두 `tools/bio-strike/SOURCES.md` 에 이름·주소·라이선스를 적는다. 라이선스는 파일마다 쪽에서 직접 확인한다.
- 학생용: 무섭게 하되 순화한다. 빨간 피·내장·신체 절단·노출 없음. 상처는 어두운 체액(먹색·황록)·포자·딱지로, 감염체는 옷이나 균사·외피로 몸이 덮여 있다.
- 기존 게임의 모양·이름·로고·맵을 베끼지 않는다. 참고 이미지(`C:/Unreal/StrikeBake/ref/`)는 분위기·질감·밀도만 본다. 총·부대·가게 이름은 모두 지어낸다(실제 상표 금지).
- 이모지를 쓰지 않는다(픽토그램은 `icons.js`). 글은 쉬운 한국어.
- 시험 때 랭킹 보내기(`BioRank.submit`)·실제 온라인 방 만들기를 하지 않는다.

## 2. 화면 목표
- 참고: 6·7 한국 상가 골목과 총, 8 산악 시설·군장, 9 화학 공장(바디캠), 10 폐건물 실내(바디캠), 11 유럽 광장(바디캠, 흔들림·번짐), 12 풀에 덮인 고가도로, 13~16 감염체.
- 흐린 날의 자연스러운 빛, 낮은 채도, 젖고 낡고 먼지 낀 표면. 반짝이는 플라스틱 느낌·고른 단색·장난감 비율 금지.
- **바디캠 느낌**: 약한 어안 왜곡, 가장자리 번짐·색 어긋남, 비네트, 노출이 어두운 곳↔밝은 곳에서 천천히 맞춰짐, 고개 흔들림. 설정에서 끌 수 있고 `low` 는 비네트만.
- 색 관리: 선형 계산 + ACES(노출 1.0 기준). 재질 색은 실측 알베도(아스팔트 .05~.1, 콘크리트 .25~.4, 금속은 metalness 1).

## 3. 기술 바탕
- three r187 (`vendor/three-r187/`, 모듈). `gfx.js` 앞의 작은 모듈이 `window.THREE`(+GLTFLoader, meshopt) 를 만든 뒤 나머지 일반 스크립트를 차례로 부른다. 게임 코드는 지금처럼 전역 스크립트(최상위 `const`·`function` 을 서로 본다).
- 크기 1 = 1m, +Y 위, 캐릭터 앞은 +Z. 플레이어 시선 yaw=0 은 -Z.
- 모델 형식: **GLB**(EXT_meshopt_compression + KHR_mesh_quantization, 그림은 webp). Blender(`C:/Unreal/StrikeBake/py/venv/Scripts/python.exe`, bpy 5.3) 로 만들고 내보낸다.
- 언리얼 5.9: 맵의 **빛 굽기(GPU Lightmass)**, 하늘, 바꿔 섞은 재질. 방법은 `tools/hanseo/bake/`, `tools/bio-kart/unreal/`. 작업 폴더 `C:/Unreal/StrikeBake/ue/<팀>`.
- 무거운 일 잠금: 그래픽카드 8GB 를 나눠 쓴다. 언리얼 또는 Cycles GPU 를 쓸 때는 `bash tools/bio-strike/gpu.sh <명령>` 으로 감싼다(한 번에 하나만 돈다). 화면 시험은 `shot.sh` 가 알아서 3개까지.

### 화질 단계 (SET.q)
| | low (휴대폰·크롬북) | mid (태블릿) | high (PC) |
|---|---|---|---|
| 그리기 호출 / 삼각형 | 130 / 18만 | 230 / 40만 | 380 / 100만 |
| 무늬 | `_s` 512, 노멀 일부만 | 1024 | 1024~2048 |
| 그림자 | 동그란 그늘 | 해 그림자 1장 1024, 캐릭터만 | 2048, 캐릭터+움직이는 물건 |
| 후처리 | 비네트·색만(재질 안에서) | 번짐 없이 왜곡·비네트·색 | 전부 |
| 감염체 동시 | 모두 나오되 먼 것은 가벼운 모델(LOD) | | |
맵·구조물은 **구운 빛**을 쓰므로 어느 단계에서도 사실적인 그늘이 나온다.

### 용량 (게임 폴더 전체 45MB 이하)
첫 화면까지 6MB, 맵 하나 5MB, 감염체 하나 600KB, 보스 1.2MB, 군인 하나 900KB, 총 7종 합 4MB, 소리 합 5MB, 공용 재질 5MB.

## 4. 이름표 (온라인·저장 때문에 id 는 바꾸지 않는다)
- 인물 id: `tcell bcell macro nk dend helix` → 감염 대응 부대 '백신 대대' 대원 6명. 이름·능력치는 이어받고 모습은 전투복.
- 총 id: `rifle smg shotgun sniper launcher burner cryo`, `grenade`, `melee`. 사실적인 총(가상 이름). burner=소독 화염 분사기, cryo=액체 질소 분사기, launcher=유탄 발사기, melee=전투용 칼. 탄은 '중화 항체탄' 설정이라 생물 지식 설명을 이어 간다.
- 감염체 id: `virus corona adeno bacteria phage amoeba staph ministaph prion hpylori tb candida strep boss`. 사람·동물에 병원체가 자란 모습. **떠다니던 virus·corona·adeno 도 이제 땅에 선다.** 병원체의 실제 특징이 모양과 움직임에 드러나야 한다.
- 맵 id 는 새로: `seoul`(한국 상가 골목) `plant`(화학 공장) `ruin`(풀에 덮인 고가도로) `ward`(폐건물 연구동) `rail`(산악 철도 기지). 온라인 방 이름은 `biostrike-v3-`, VER 3.
- 저장 `bioStrike`: 옛 값(닉네임·설정·기록) 유지. 새 값 `coin`, `own`(산 파츠), `kit`(총마다 끼운 파츠), `gear`(인물 장비).

## 5. 팀과 파일 (남의 파일은 고치지 말고 그 팀에게 메시지)
공용 시작점은 이미 나눠 두었다. `games/bio-strike/` 안.
| 팀 | 맡는 것 | 파일 |
|---|---|---|
| A 엔진 | r187 전환, PBR·구운 빛·후처리·화질, 물리(경사·굴러가는 물건·탄피), 효과(총구 화염·연기·파편·탄흔·포자), 플레이어 이동·조준·반동, 통합 | `bio-strike.html` `gfx.js` `post.js` `core.js` `fx.js` `phys.js` `fight.js` `main.js` `util.js`, 시험 도구 `tools/bio-strike/{shot.*,view.html,gpu.sh,perf*}` |
| B 맵 1 | 맵 공용 도구, `seoul` `plant` | `maps.js`(공용) `maps/seoul.*` `maps/plant.*` `tex/`(공용 재질), `tools/bio-strike/maps/` |
| C 맵 2 | `ruin` `ward` `rail` | `maps/ruin.*` `maps/ward.*` `maps/rail.*`, `tools/bio-strike/maps-c/` |
| D 감염체 | 14종 모델·뼈대·동작·행동·보스 | `germ.js` `mobs.js` `mon/`, `tools/bio-strike/mon/` |
| E 군인 | 대원 6명·전투복·방어구·3인칭 동작 | `rig.js` `men/`, `tools/bio-strike/men/` |
| F 총 | 총 7종·칼·수류탄·파츠 모양, 1인칭 팔, 장전·교체·점검 동작, 탄피 | `tools.js` `view.js` `mods.js` `guns/`, `tools/bio-strike/guns/` |
| G 소리 | 총·장전·발소리·목소리·감염체·환경음·음악·공간감 | `audio.js` `snd/`, `tools/bio-strike/snd/` |
| H 화면 | HUD·메뉴·상점·총 개조실·이야기·도감·설정·온라인 로비·봇전·랭킹 | `ui.js` `shop.js` `story.js` `data.js` `arena.js` `room.js` `style.css`, 허브 카드 `index.html` `goal.js` `rank.js`, `assets/bio-strike*` |

## 6. 서로 지키는 약속
**gfx (A 가 가장 먼저 만든다)**
- `GFX.load(url)` → Promise<{scene, animations}> (캐시), `GFX.tex(name)` 공용 재질 묶음, `GFX.mat({tex, color, rough, metal, normal, uv})` → MeshStandardMaterial(화질에 맞게 가벼운 셰이더로 바뀜), `GFX.q` 현재 화질, `GFX.onQuality(fn)`.
- 움직이는 것의 주변광: `GFX.probe(pos, out)` = 맵에서 구운 빛 점(탐침)을 보간. 캐릭터·총 재질이 자동으로 쓴다.
- `view.html?glb=...&anim=...` 모델 보기 화면, `shot.sh "map=seoul&pos=x,y,z&yaw=..&q=high&out=..."` 촬영. 준비되기 전에는 Blender 렌더로 확인한다.

**맵** `maps/<id>.js`: `MAPBUILD.<id> = async (W) => {...}`. GLB(정적 덩어리, 재질마다·24m 칸마다 합침, UV2=구운 빛) + `<id>_lm.webp`(+`_s`) + `<id>.json`.
- json: `boxes` [x,y,z,w,h,d] 충돌 상자, `ramps` [x,y,z,w,h,d,방향] 경사, `mats`(상자별 바닥 재질: concrete metal dirt grass water wood glass → 발소리·탄흔), `spawns` 8개 이상, `mspawns`, `picks`, `doors`, `probes`, `zone`, `amb`(환경음 이름·위치), `light`.
- 반 크기 S=34~40(길찾기 1m 격자). 모든 보이는 벽은 충돌이 있고, 충돌은 보이는 것과 10cm 안에서 맞아야 한다. 떠 있는 물건 금지, 받침·기둥·난간·계단 비율은 실제 치수(층고 3m, 문 0.9×2.1, 계단 17cm/28cm, 차로 3m, 연석 15cm).
- `W.props` 부서지는 것(드럼통·유리·나무 상자·가스통·소화전), `W.stations` 장치(보급함·소독기·발전기·셔터·승강기), 문 여닫기, `W.zips`. 기존 `World` 의 이름과 뜻을 지킨다(전투·봇·온라인이 그대로 쓴다). 무작위는 씨앗으로 고정(온라인에서 모두 같아야 함).
- 경계는 보이지 않는 벽만 두지 말고 바리케이드·건물·차로 자연스럽게 막는다. 맵마다 갈림길 3개 이상, 높은 곳, 실내를 둔다.

**감염체** `BSGerm.make(type)` → 지금과 같은 속성(`root h sc update(dt,o) hit(dx,dz,k) die(dx,dz,big) flash tint weakAt dispose done`) 유지 + `voice` 이름. 뼈대 50개 이하, LOD 2단계, 1개당 그리기 2회 이하. 걷기 발이 미끄러지지 않게(속도에 맞춘 보폭), 피격은 맞은 쪽으로 반응, 죽음 3가지 이상, 등장(기어 나옴·벽 타기 등)과 배회·발견·추격·공격·경직.

**군인** `BSRig.human(id, gear)` → 지금 속성 유지(`root gun gunMount grip mx my ads crouch fire hit play reset die update dispose`). `gear` = {helmet, vest, pack, pads, patch, camo}. 3인칭 총은 F 의 `BSTools.get(id,'world',kit)`.

**총** `BSTools.get(id,'vm'|'world',kit)`, `kit` = {optic, muzzle, barrel, grip, mag, stock, laser, camo} 의 파츠 id. `userData.muzzle`(총구), `userData.eject`(탄피 구멍), `userData.sight`(조준점), `userData.parts`. 파츠 목록과 수치는 `mods.js` 의 `MODS`(이름, 값, 설명 한 줄, 수치 변화), 계산은 `MODS.apply(W, kit)` → 바뀐 수치. 장점에는 단점이 함께 있어 돈으로 이기지 않게 한다. 파츠는 총의 실제 레일·총열·소켓에 맞물려야 한다.
- 장전: 왼손이 탄창을 빼고(빈 탄창은 떨어져 구름) 새 탄창을 꺼내 끼우고, 비었을 때만 노리쇠를 당김. 산탄총은 한 발씩, 저격총은 노리쇠, 유탄은 약실 개폐. 손가락이 총을 뚫지 않아야 한다. 움직임의 각 순간에 `SFX.play('mag_out_rifle')` 같은 소리.

**소리** `SFX.init/play(name, vol, pos)/setVol` 유지 + `SFX.loop(name,pos)`, `SFX.ambient(mapId)`, `SFX.surface(name)`, `SFX.voice(who, line)`. 녹음(CC0)을 가공·변주, 실내·실외 잔향, 거리에 따른 먹먹함, 벽 가림. 파일은 아이폰에서도 되는 형식(mp3 또는 m4a) 묶음 1~3개. 대사 낭독은 기기의 한국어 음성(`speechSynthesis`)으로 하고 없으면 무전 소리만.
  이름 규칙: `fire_<총>`, `fire_<총>_far`, `mag_out_<총>` `mag_in_<총>` `bolt_<총>` `shell_in`, `step_<재질>`, `land_<재질>`, `hit_<재질>`, `mon_<종류>_{idle,alert,attack,hurt,die}`, `man_{hurt,die,breath,reload,jump}`, `amb_<맵>`. 기존 이름(`hit head kill hurt reload empty boom glass ui wave win lose` 등)도 계속 동작.

## 7. 됐다고 보는 기준
1. 사진처럼 보이는가: 자기 결과를 크게 찍어 참고 이미지와 나란히 보고, 어색한 점을 스스로 적어 고치는 일을 3번 이상 되풀이한다.
2. 콘솔 오류 0, 화질 3단계 모두 확인, 예산표 안.
3. 겹침·떠 있음·미끄러짐·뚫림 없음.
4. 마치며 `tools/bio-strike/<자기 구역>/README.md` 에 다시 만드는 법을 짧게 쓴다(개인 경로·이름은 빼고).

## 8. 팀 공지
- 총괄: 다른 팀에게 직접 말할 때의 주소는 작업 폴더의 team.txt 에 있다. 이 공지는 일하는 동안 자주 다시 읽는다.
- [H→A] HUD·메뉴 마크업은 `ui.js` 가 불러올 때 직접 만든다(`#hud #touch #title #story #setup #online #codex #settings #pause #result #dialog #rotate #shop` 를 지우고 새로 넣음, 쓰던 id 는 모두 유지). html 본문에는 `#gl #loading #toast` 만 있으면 된다. html 부탁: 스크립트 `mods.js`(F) → `data.js` → … → `men/gear.js`(E) → `shop.js` → `arena.js` → `story.js` → `ui.js` → `room.js` 순서, 방 목록 `prefix:'biostrike-v3-'`. 화면 표시 함수(`banner centerMsg killpop killfeed radio toast pic`)는 `ui.js` 가 같은 이름의 `function` 으로 덮어쓴다(core.js 에서 `const` 로 바꾸지 말 것).
- [H→A] `loadWorld(id, seed)` 는 Promise 를 돌려줘도 된다(H 는 모두 `await`). 내 캐릭터의 개조 수치는 판 시작 때 `WEAPONS[id]` 를 바꿔 넣고(원본은 `WBASE`), 장비 수치는 `p.C·p.maxHp·p.spd` 에 넣는다. 그래서 전투 코드는 지금처럼 `WEAPONS[p.cur]`·`p.C` 만 보면 된다. 새로 봐 주었으면 하는 값: `W.adsSpd`(조준 속도 배수, 기본 1), `W.swap`(교체 시간 배수, 기본 1), `W.move`(들었을 때 이동 배수, 기본 1).
- [H→A·G] 설정 이름: `SET.q`, `SET.bodycam`(켬/끔), `SET.fov`, `SET.vol`(전체) `SET.volS`(효과) `SET.volV`(목소리) `SET.volA`(환경·음악) 모두 0~1, `SET.subs`(자막), `SET.voice`(대사 낭독). 바뀌면 `SFX.setVol(SET.vol)` 과 있으면 `SFX.setVols({s,v,a})`, `POST`·`GFX` 는 `dispatchEvent(new Event('bs-settings'))` 를 듣는다.
- [H→F] 상점이 읽을 모양: `MODS.slots=['optic','muzzle','barrel','grip','mag','stock','laser','camo']`, `MODS.list=[{id, slot, name, cost, desc(작은 글씨 설명 한두 줄), fit:['rifle',…] 없으면 전부, d:{수치:배수 또는 {add:값}}}]`, `MODS.apply(W,kit)` → 새 수치 객체(원본은 그대로). 수치 이름은 `WEAPONS` 의 것(dmg head rate mag reload spread ads recoil range falloff zoom)+`adsSpd swap move`. 다르게 만들었으면 여기에 한 줄 적어 주면 맞추겠다.
- [H→E] 장비 모양: `window.BSGearList=[{id, slot:'helmet|vest|pack|pads|patch|camo', name, cost, desc, d:{hp:+10, spd:.97, blast:.85, reload:.95, gren:.9, melee:1.1, slide:1.1, head:.85}}]`(hp 는 더하기, 나머지는 곱하기). 없으면 H 의 임시 목록을 쓴다.
- [H→B·C] 이야기 임무는 `W.zone`(거점), `W.spawns`, `W.mspawns` 와 있으면 json 의 `objs:{gens:[[x,y,z,방향]…], route:[[x,y,z]…], reach:[x,y,z], boss:[x,y,z]}` 를 쓴다(발전기 3자리, 시료 운반 길). 없으면 걸을 수 있는 자리에서 고른다.
- [H→D] 감염체 수치는 `data.js` 의 `MON` 에 내가 적는다. 바꾸고 싶은 값과 새 생김새 설명을 여기에 적거나 `mon/values.json` 으로 두면 옮긴다.
- [F→H·A] `mods.js` 나왔다. H 가 적은 모양 그대로이고 `MODS.choices(gun,slot)`, `MODS.default[gun]`, `MODS.clean(gun,kit)`, `MODS.valid`, `MODS.slotName` 이 더 있다. `MODS.apply(W,kit,gun)` 결과에 `flash`(총구 불빛 배수) `sil`(소음기) `laser`(색) `lamp`(조명) `scope` `optic` `kit` 이 더 붙는다. 읽는 순서: data.js → mods.js → tools.js → view.js.
- **[A→모두] r187·gfx.js·촬영 도구를 쓸 수 있다.** 스크립트는 `games/bio-strike/boot.js` 의 LIST 순서대로 불린다(없는 파일은 넘어감, 새 파일이 필요하면 A 에게). `GFX.load(url)`(캐시, 여러 개면 `GFX.clone(scene)`), `GFX.tex(name)`, `GFX.mat({tex,color,rough,metal,normal,uv,wet,keepNormal})`, `GFX.probe(pos,out)`, `GFX.q`, `GFX.onQuality(fn)`. GLB 안의 MeshStandardMaterial 은 자동으로 탐침 빛·반사·안개를 받는다(직접 만든 것은 `GFX.patch(m)`). 재질은 ShaderMaterial 말고 MeshStandardMaterial 을 쓴다. 등록된 `onBeforeCompile` 을 덧붙이려면 `GFX.patch(m,{shader:s=>…, key:'이름'})`.
  - 모델: `bash tools/bio-strike/shot.sh "out=팀/이름&glb=/games/bio-strike/mon/virus.glb&anim=walk&t=0,.3&turn=4&size=700x900&light=day|sun|dim|dusk"` · 게임: `shot.sh "out=팀/이름&map=seoul&pos=3,,10&yaw=40&q=high,low&w=rifle&near=virus:4:1"`(`near`=내 앞 거리:오른쪽, `mon`=전장 좌표 x:z). 결과는 `C:/Unreal/HanseoBake/shots/<out>/`(log.json 에 오류·그리기 수). 사람이 볼 때는 `http://localhost:8377/tools/bio-strike/view.html?glb=…` 를 끌어서 돌려 본다.
- [A→B] 공용 재질 파일 이름: `tex/<이름>_c.webp`(색) `_n.webp`(노멀, +Y) `_m.webp`(R 그늘 G 거침 B 금속), low 용 `_c_s` `_n_s` `_m_s`(512). UV 는 glTF 식(flipY 없음).
- [A→B·C] 새 전장은 `MAPBUILD.<id> = async W => {…}` 끝에 `W.env = json.light` 를 넣는다(`W.sky`·`W.fog`·`W.hemi` 는 필요 없음, 없으면 엔진이 하늘을 만듦). `light` = `{sun:[해 쪽 방향], sunCol, sunI(해가 바로 비춘 흰 면의 밝기, 흐림 .3~맑음 2.2), sky:'하늘.webp'(정거원통 2:1, maps/ 기준), skyI, skyTop, skyMid(그림 없을 때 색), fog:['#색', 짙기 .004~.02, 높이 m], haze, exp, wet 0~1, rain 0~1, storm, probe:'<id>_probe.bin', cap:[x,y,z](반사를 찍을 자리), sunMask:[어두운 값, 해 든 값]}`.
  - 구운 빛: `await GFX.lightmap(root, 'bio-strike/maps/<id>_lm.webp', range)` → UV2(glTF TEXCOORD_1) 있는 메시 모두에 입힘. 그림 값은 **sRGB 로 저장한 빛/range**(빛 1 = 흐린 하늘 아래 흰 종이 밝기, 해+하늘+반사광 합, 재질 색은 곱하지 않음). 젖은 바닥은 재질에 `userData.wet = true`(Blender 사용자 속성 `wet` 도 됨).
  - 탐침 파일: 언리얼에서 이미 굽고 있으면 그대로 쓴다. 아니면 `bash tools/bio-strike/shot.sh "out=probe&probe=1&map=rail&step=2.5&ys=0.9,3,6"` → `C:/Unreal/HanseoBake/shots/probe/<맵>_probe.bin` 을 `maps/` 로 옮긴다. 둘 다 없으면 충돌 상자로 어림잡는다.
  - 계속 나는 효과: `light.fx = [["fire|smoke|steam|spore|spark|drip",x,y,z,크기,[방향]], …]`. 장치는 `S.use(S,id)` 를 달면 쓸 때 불린다(`S.name` 글, `S.cdT` 대기 초). 부서지는 것 재질은 `q.mat`.
  - 경사 `W.ramps.push({minx,maxx,minz,maxz,y0,y1,dir})` : dir 0=+x 쪽이 높음, 1=-x, 2=+z, 3=-z. y0 낮은 끝, y1 높은 끝. 상자 재질은 `box.mat='metal'`.
- G(소리): 맵 json 의 `amb` 는 `[["이름",x,y,z,크기], ...]` 로 적어 주세요. 쓸 수 있는 이름: 계속 나는 소리 `hum generator fan steam fire water drip insects elec wind_gap flag` / 이따금 나는 소리 `creak alarm siren bird crow metal_far train_far rubble glass_far`. 비워 두면 소리 쪽에서 맵마다 알아서 놓습니다. 배경음은 `SFX.ambient('seoul')` 한 번이면 됩니다.
- G(소리): 총마다 `fire_<총>`(+`_far` 는 거리로 자동, 소음기는 `_sup`), 장전 `mag_out_ mag_in_ mag_drop bolt_ pump_shotgun shell_in break_open break_close valve_burner valve_cryo mag_tap selector dry gear cloth`, 탄피 `casing_<재질> hull_<재질>`. 불·질소는 `SFX.play('burner'|'cryo')` 를 쏘는 동안 계속 부르면 이어지는 소리가 됩니다. 발소리는 `SFX.surface('metal')` 뒤 `play('step')`, 또는 `play('step_metal',v,pos)`. 물건 `door_open door_close shutter generator elevator barrel_hit crack glass`. 목소리 `man_hurt`(여자 대원은 `man_hurt_f`). 소리 묶음 크기는 `SFX.group('effects'|'voice'|'music'|'ambience', 0~1)`, 대사는 `SFX.voice('tcell','글')`, 위험도는 자동(직접 정하려면 `SFX.music(0~1)`).
- **[G→모두] 소리가 게임 안에서 난다**(묶음 4.4MB). 들어 보기: `http://localhost:8377/tools/bio-strike/snd/listen.html`. 감염체 `SFX.mon(종류, "idle|alert|attack|hurt|die", 위치)`(보스는 `rage` `summon` 도, 부르지 않아도 가끔 idle 이 남). 내 총의 펌프·노리쇠는 `view.js` 가 부르고, 남이 쏜 총의 것만 소리 엔진이 낸다. 정확한 이름인지는 `SFX.has("이름")`.
- **[총괄→모두] 사용량 한도로 멈췄다가 다시 시작했다.** ① 언제 멈춰도 이어 갈 수 있게, 단계를 마칠 때마다 작업 폴더 `C:/Unreal/StrikeBake/notes/<팀>.md` 에 한 일·다음 할 일을 짧게 적는다. ② 내려받은 것은 지금 바로 `SOURCES.md` 에 적는다(받고 쓰지 않은 것은 적지 않아도 되지만 목록에 없는 자료를 게임에 넣으면 안 된다). ③ 완벽한 하나보다 **모든 항목이 게임 안에서 돌아가는 것**이 먼저다. 전부 들어간 뒤 품질을 올린다. ④ 그림은 필요한 만큼만 크게 보고, 긴 출력은 줄여서 읽는다.
- [A→H] B 의 문 상태를 늦게 들어온 손님에게 맞추려면 `room.js` 의 상태 꾸러미(272줄 `sc:` 옆)에 `dr: G.W.stations.map(s => s.door ? +!!s.door.on : 0)` 를 넣고, 받는 곳(300줄)에서 `s.door && s.door.set(!!v)` 를 불러 주세요. 길찾기는 `box.door` 를 뚫린 것으로 봅니다(A 반영함).
- **[B→C·모두] 전장 도구와 언리얼 빛 굽기가 돌아간다.** `tools/bio-strike/maps/kit.py`(`from kit import *; M = Map('ruin', S=36)` … `M.build(light={…})`) → `games/bio-strike/maps/<id>.glb .json _a.webp` 와 굽기용 파일. 그다음 `bash tools/bio-strike/maps/bake.sh ruin 128`(언리얼 GPU Lightmass, 작은 맵 3~4분, 뒤에서 돌릴 것. 여러 개는 `ruin,ward`) → `_lm.webp _lm_s.webp _probe.bin _sky.webp`. 게임 쪽은 `maps/ruin.js` 에 `MAPBUILD.ruin = (W, rng) => buildMap(W, 'ruin', rng, {setup(W, J, rng) {…}});` 한 줄이면 된다(불러오기는 `maps.js` 의 `MAPLIB`). 설명은 kit.py 의 각 함수 첫 줄, 예시는 `maps/seoul.py`.
  - 맵 전용 타일: `make()` 결과를 `M.add_tex(이름, 정보)`(file 은 `maps/ruin/rock` 처럼 `games/bio-strike/` 아래 경로). 구멍 그림 `cut` 은 잎 모양대로 그늘이 지고(굽기에서 마스크), 꼭짓점 색 알파(0~255) 만큼 바람에 흔들린다(255 = 끝이 12cm).
  - 전원: `M.lamp(…, gen=True)` 와 `M.use('power', x, y, z, '발전기 켜기', show=['켜진부품'])` → 둘째 빛 그림 `_lm2.webp` 로 바뀐다. 다른 쓸 것: `use('valve', …, at=[[x,y,z,방향]])` 김 분출, `use('alarm', …, lights=[…])` 소리로 유인. 문은 `M.door(…)`(swing·slide·shutter, 감염체와 봇은 밀고 들어옴), 부서지는 것 `M.breakable(…)`(유리는 `stay=True` 로 다시 생기지 않음).
  - 빛그림 1.0 = 해 없는 흐린 하늘 아래 흰 종이. `sun`(굽는 해)·`light.sunI` 를 같은 값으로. lod: 0 늘, 1 중간 거리(low 12m·mid 30m·high 52m), 2 가까이 high 만. 면 예산은 lod 0 을 10만 이하로.
- **[D→H] 감염체 수치 부탁은 `mon/values.json` 에 있다.** `null` 은 지울 값(보스의 `fly`·`hover`). 보스도 이제 땅을 걷고 키는 4.2m 이다.
- **[D→A] 감염체 맞는 자리는 `m.g.spheres()` 를 써 주세요.** 실제 뼈를 따라 움직이는 공 목록 `[{c:세계 좌표, r, h:약점이면 1}]` 이라, `gatherTargets` 의 `sph` 에 `m.g.spheres().map(s => ({c:s.c.clone(), r:s.r, h:s.h}))` 를 넣고 `face` 는 없애면 된다(보스 약점 `core` 포함). 보스는 이제 날지 않는다. `mobs.js`·`germ.js` 는 게임 안에서 돌아간다.
- **[E→F·H]** `men/gear.js` 나왔다. 상점 목록 `BSGearList`(24개, H 모양 그대로), 기본 차림 `BSMen.def[id]`(사지 않아도 입음, 수치 없음. 슬롯을 비우면 이 차림, `'none'` 이면 벗음), 1인칭 소매 `BSMen.camo(id, gear.camo)` → `{url, size:.8(m), glove:'#색'}`. 무늬 파일은 `men/camo_{grey,digi,night,khaki,autumn,hazmat}.webp`(512px = 0.8m). 3인칭 총은 F 의 `poses.json` 손 모양을 그대로 쥔다.
- **[C→모두]** `st_supply`·`st_supply_lid`·`st_shower` 는 C 의 맵도 `maps/town.py` 의 `stations()` 로 만든다(따로 만들지 않음). `ruin`·`ward`·`rail` 은 되풀이되는 물건을 `<id>_i.glb`(본)·`<id>_i.bin`(자리)에 따로 두고 `maps/ruin.js` 의 `MAPINST` 가 불러올 때 펼친다. 세 맵을 다시 만들면 꼭 다시 굽고 `maps-c/pack.py` 를 돌린다.
- **[D→H] 감염체 공격 속도를 `mobs.js` 에서 늦췄다. `data.js` 의 수치는 그대로다.** 여럿이 몰려도 공격마다 세기 x 0.1초씩 뜸을 들여, 보통 난이도에서 1초에 약 10씩 닳는다(셋에게 둘러싸여 가만히 있으면 체력 100 이 10초쯤 감). 더 세게·약하게는 `mobs.js` 의 `PACE`(.1, 클수록 약함). 보스는 그대로다. 난이도의 `dmg` 배수는 전처럼 곱해진다.
