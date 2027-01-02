'use strict';
/* ===================== 메인 루프 ===================== */
function simStep(dt){
  if (G.frozen || !G.player){ MS.dx = MS.dy = 0; return; }
  updatePlayer(dt); updateWeapon(dt);
  if (G.arena) updateArena(dt);
  else { updateMonsters(dt); updateDying(dt); updateEProjs(dt); if (G.story) updateStory(dt); if (G.surv) updateSurvival(dt); }
  updatePProjs(dt); updatePickups(dt); updateProps(dt);
}
// 탭이 가려져도(최소화) 온라인 경기는 계속 돌아가야 끊기지 않는다: 워커 타이머로 20Hz 진행
let bgLast = 0;
function bgTick(){
  if (!document.hidden || G.mode !== 'arena' || !G.arena || G.arena.net === 'off') return;
  const now = performance.now(); const dt = Math.min(0.1, (now - (bgLast || now - 50)) / 1000); bgLast = now;
  G.time += dt; simStep(dt);
}
try { const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},50)'], { type: 'text/javascript' }))); wk.onmessage = bgTick; } catch(e){ setInterval(bgTick, 50); }
function frame(){
  requestAnimationFrame(frame);
  const real = clock.getDelta(), dt = Math.min(0.05, real); G.fr = (G.fr || 0) + 1 | 0; RES.tick(dt, real);
  G.time += dt; bgLast = performance.now();
  if (G.mode === 'menu') menuCam(dt);
  else if (G.player){
    if (G.frozen && G.monsters.length) for (const m of G.monsters) if (m.g) m.g.update(dt, { ground: m.ground, grow: m.grow = Math.min(1, m.grow + dt / 0.55) });
    simStep(dt);
    if (!G.player.spectator){ updateCamera(dt); updateViewmodel(dt); updateHud(dt); }   // 교실 서버 방장(관전자)은 화면을 그리지 않음
  }
  updateDialog(dt);
  updateWorldFx(dt); FX.update(dt); updateNums(dt);
  POST.render(scene, cam, vmScene, vmCam, G.mode !== 'menu' && G.player && G.player.alive && !G.vmHidden && !G.vmOff && vmReady() && G.state !== 'result', dt);
  if (cxObj && !$('#codex').classList.contains('hidden')){ cxObj.run(dt); cxR.render(cxScene, cxCam); }
}
// 1인칭 총의 그림이 다 왔는지 (오기 전에는 검게 보이므로 최대 4초 숨김). 다른 파일을 받는 중인 것은 상관없음
function vmReady(){
  if (G.vmOk === G.vmT || performance.now() - (G.vmT || 0) > 4000) return true;
  let ok = true; vmScene.traverseVisible(o => { if (ok && o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap']) { const t = m[k]; if (t && !t.isDataTexture && !(t.image && (t.image.complete !== false) && (t.image.width || t.image.data))) ok = false; } });
  if (ok) G.vmOk = G.vmT; return ok;
}
function init(){
  try {
    initRenderer(); FX.init(); bindInput(); bindMenus();
    const tg = document.createElement('div'); tg.id = 'tags'; $('#hud').insertBefore(tg, $('#nums'));
    SFX.setVol(SET.vol);
    toMenu('title');
    // 메뉴에 설 연구원 3명까지 받은 뒤 화면을 열고, 나머지는 노는 동안 미리 받음
    const ids = [SET.ch, ...CHAR_IDS.filter(c => c !== SET.ch)], bar = $('#loading i'); let n = 0;
    const first = Promise.all(ids.slice(0, 3).map(i => loadModel(i).then(() => { if (bar) bar.style.width = (++n / 3 * 100) + '%'; }).catch(() => {})));
    Promise.race([first, new Promise(r => setTimeout(r, 9000))]).then(async () => { $('#loading').classList.add('hidden'); for (const i of ['virus', 'bacteria', 'adeno', ...ids.slice(3)]) await loadModel(i).catch(() => {}); });
    requestAnimationFrame(frame);
    try { localStorage.setItem('bioArcadeLast', JSON.stringify('bio-strike')); } catch(e){}
  } catch(e){
    console.error(e);
    $('#loading').classList.remove('hidden'); $('#loading').textContent = '3D 그래픽(WebGL)을 시작하지 못했어요. 최신 브라우저에서 다시 열어 주세요.';
  }
}
// 총·효과 쪽에서 오류가 나도 판은 계속되게 함 (같은 오류는 한 번만 알림)
const GUARD = new Set(); for (const k of ['buildViewmodels', 'updateViewmodel', 'updateHud']) { const f = window[k]; if (typeof f === 'function') window[k] = (...a) => { if (k === 'buildViewmodels') G.vmT = performance.now(); try { return f(...a); } catch (e) { const t = k + e.message; if (!GUARD.has(t)) { GUARD.add(t); console.error(e); } } }; }
init();
