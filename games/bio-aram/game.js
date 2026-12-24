/* 바이오 칼바람 3v3 — 게임 본체
 *  1) 로비: 진영(세포 블루 / 병원균 레드) · 난이도 · 밴 1 → 픽
 *  2) 3D 다리 맵 · 챔피언 20종 복셀 모델 · 스킬 이펙트 (프로토타입 코드 유지)
 *  3) 전투: 상태이상(기절·둔화·속박·밀치기·중독·침묵), 부시 은신·와드 시야, 눈덩이 2단, 구조물 순서·억제기·슈퍼 미니언, 포탑 어그로
 *  4) AI: 포탑 회피, 유물·부시 매복, 레벨·카드 성장
 *  5) UI: 대상 정보창, Tab 전적표, 킬 피드·배너, 사망 화면, 카드 리롤, 미니맵
 */
(function () {
      'use strict';
      const { CHAMPIONS, AUGMENT_POOL, CC_INFO, CLS_NAME } = window.BA_DATA;
      const DEBUG = /[?&]debug/.test(location.search);
      const COARSE = window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
      const $ = id => document.getElementById(id);
      const DIFF = [
        { name:'쉬움', react:0.5, dmg:0.78, skill:0.55, mult:0.7 },
        { name:'보통', react:0.3, dmg:1.0, skill:0.85, mult:1.0 },
        { name:'어려움', react:0.17, dmg:1.12, skill:1.0, mult:1.35 }
      ];
      const otherTeam = t => t === 'cell' ? 'germ' : 'cell';

      // =========================================================================
      // 3. DRAFT LOBBY LOGIC (진영 선택 → 상대 진영 1명 밴 → 내 진영에서 픽)
      // =========================================================================
      const SAVE_KEY = 'bioAramPref';
      let pref = {};
      try { pref = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) {}
      const draft = {
        phase: 'ban', filter: 'all', hoveredId: null,
        side: pref.side === 'germ' ? 'germ' : 'cell', diff: (pref.diff >= 0 && pref.diff <= 2) ? pref.diff : 1,
        blueBan: null, redBan: null,
        bluePicks: [null, null, null], redPicks: [null, null, null]
      };
      function savePref() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ side: draft.side, diff: draft.diff })); } catch (e) {} }
      const champGridEl = $('champ-grid');
      const btnConfirmDraft = $('btn-confirm-draft');
      const myPicks = () => draft.side === 'cell' ? draft.bluePicks : draft.redPicks;
      const enemyPicks = () => draft.side === 'cell' ? draft.redPicks : draft.bluePicks;

      function pickCard(c, idx, team, mine) {
        const el = document.createElement('div');
        el.className = 'pk' + (mine ? ' mine' : '');
        el.innerHTML = (c ? '<img src="' + faceSrc(c.id) + '" alt="">' : '') + '<b>' + (c ? c.name : mine ? '나' : (team === draft.side ? '우리 팀 ' : '상대 ') + (team === draft.side ? idx : idx + 1)) + '</b><small>' + (c ? c.role + (mine ? ' · 나' : '') : mine ? '고르는 중' : '확정되면 정해짐') + '</small>';
        return el;
      }
      function renderLobbyPicks() {
        const bp = $('blue-picks'), rp = $('red-picks');
        bp.innerHTML = ''; rp.innerHTML = '';
        draft.bluePicks.forEach((cid, idx) => bp.appendChild(pickCard(CHAMPIONS.find(x => x.id === cid), idx, 'cell', draft.side === 'cell' && idx === 0)));
        draft.redPicks.forEach((cid, idx) => rp.appendChild(pickCard(CHAMPIONS.find(x => x.id === cid), idx, 'germ', draft.side === 'germ' && idx === 0)));
        document.querySelectorAll('.side-btn').forEach(b => {
          const on = b.getAttribute('data-side') === draft.side;
          b.classList.toggle('on', on);
          b.disabled = draft.phase !== 'ban';
        });
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.toggle('on', +b.getAttribute('data-diff') === draft.diff));
      }

      function renderLobbyGrid() {
        champGridEl.innerHTML = '';
        // 밴 단계: 상대 진영 챔피언 · 픽 단계: 내 진영 챔피언
        const faction = draft.phase === 'ban' ? otherTeam(draft.side) : draft.side;
        const list = CHAMPIONS.filter(c => c.team === faction && true);
        list.forEach((c) => {
          const banned = c.id === draft.blueBan || c.id === draft.redBan, btn = document.createElement('button');
          btn.type = 'button'; btn.disabled = banned; btn.className = 'ch' + (c.id === draft.hoveredId ? ' on' : ''); btn.title = c.name + ' · ' + c.role;
          btn.innerHTML = '<span class="im"><img src="' + faceSrc(c.id) + '" alt=""></span><b>' + c.name + '</b>';
          btn.addEventListener('pointerenter', () => { if (!banned) snd2('hover'); });
          btn.addEventListener('click', () => {
            draft.hoveredId = c.id; snd2('select');
            updateLobbyPreview(c); stage.show(c.id, true);
            [...champGridEl.children].forEach(x => x.classList.toggle('on', x === btn));
            btnConfirmDraft.disabled = false;
          });
          champGridEl.appendChild(btn);
        });
        if (!draft.hoveredId) { const f = list.filter(c => c.id !== draft.blueBan && c.id !== draft.redBan), c = f[Math.floor(Math.random() * f.length)]; updateLobbyPreview(c); stage.show(c.id); }
      }
      const snd2 = (n, o) => { if (window.BioSound) BioSound.play(n, o); };

      function ccSummary(c) {
        const out = [];
        ['q','w','e','r'].forEach(k => { const cc = c.skills[k].cc; if (!cc) return; Object.keys(cc).forEach(t => { if (CC_INFO[t] && out.indexOf(CC_INFO[t].name) < 0) out.push(CC_INFO[t].name); }); });
        return out.length ? out.join('·') : '-';
      }
      function updateLobbyPreview(c) {
        $('prev-name').textContent = c.name;
        $('prev-tag').textContent = c.role + ' · 상태이상 ' + ccSummary(c);
        const st = [['체력', c.hp, 1000], ['공격력', c.ad, 100], ['방어력', c.arm, 65], ['속도', Math.round(c.ms * 48), 390], ['사거리', c.range, 7.5]];
        $('prev-stats').innerHTML = st.map(([n, v, m]) => '<span>' + n + '</span><i><u style="width:' + Math.min(100, v / m * 100) + '%"></u></i><b>' + v + '</b>').join('');
        $('prev-skills').innerHTML = ['q', 'w', 'e', 'r'].map(k => { const s = c.skills[k], t = { proj: '앞으로 쏘기', dash: '돌진', aoe: '주변 범위', shield: '보호막', heal: '회복', ult_nova: '주변 대폭발', ult_beam: '일직선 관통' }[s.type], cc = ccText(s.cc); return '<div class="ps"><div class="ic" style="background:' + skillIcon(c.id, k) + '"><b>' + k.toUpperCase() + '</b></div><div><span>' + s.name + '</span><small>' + t + (cc ? ' · ' + cc.split(' · ')[0] : '') + '</small></div></div>'; }).join('');
      }
      document.querySelectorAll('.side-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (draft.phase !== 'ban') return;
          draft.side = btn.getAttribute('data-side'); draft.hoveredId = null; btnConfirmDraft.disabled = true;
          savePref(); setPhaseText(); renderLobbyPicks(); renderLobbyGrid(); snd2('select');
        });
      });
      document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', () => { draft.diff = +btn.getAttribute('data-diff'); savePref(); renderLobbyPicks(); });
      });
      function setPhaseText() {
        const enemyName = draft.side === 'cell' ? '병원균' : '세포';
        if (draft.phase === 'ban') {
          $('draft-phase-title').textContent = '상대 ' + enemyName + ' 챔피언 1명을 금지하세요';
          $('draft-phase-sub').textContent = '먼저 진영과 난이도를 고르세요';
        } else {
          $('draft-phase-title').textContent = '플레이할 챔피언을 고르세요';
          $('draft-phase-sub').textContent = '나머지 다섯 명은 역할에 맞춰 자동으로 정해집니다';
        }
      }

      // 역할이 겹치지 않게 AI 팀원 고르기 (탱커/근접 1 · 원거리 1을 먼저 채움)
      function pickTeam(pool, have, n) {
        const out = [];
        const sh = pool.slice().sort(() => Math.random() - 0.5);
        const hasCls = cls => have.concat(out).some(id => { const c = CHAMPIONS.find(x => x.id === id); return c && cls.indexOf(c.cls) >= 0; });
        const need = [['tank', 'melee'], ['ranged'], ['assassin', 'melee', 'tank', 'ranged']];
        need.forEach(cls => {
          if (out.length >= n) return;
          if (hasCls(cls) && cls.length < 4) return;
          const c = sh.find(x => cls.indexOf(x.cls) >= 0 && out.indexOf(x.id) < 0 && have.indexOf(x.id) < 0);
          if (c) out.push(c.id);
        });
        sh.forEach(c => { if (out.length < n && out.indexOf(c.id) < 0 && have.indexOf(c.id) < 0) out.push(c.id); });
        return out;
      }
      function fillTeams(myId) {
        const mine = myPicks(), foe = enemyPicks();
        const banned = new Set([draft.blueBan, draft.redBan, myId]);
        mine[0] = myId;
        const allies = pickTeam(CHAMPIONS.filter(c => c.team === draft.side && !banned.has(c.id)), [myId], 2);
        mine[1] = allies[0]; mine[2] = allies[1];
        const foes = pickTeam(CHAMPIONS.filter(c => c.team === otherTeam(draft.side) && !banned.has(c.id)), [], 3);
        foe[0] = foes[0]; foe[1] = foes[1]; foe[2] = foes[2];
      }

      const TIPS = ['수풀 안에 있으면 상대에게 보이지 않아요', '공격이 나간 직후 움직이면 뒷동작이 끊겨요', '포탑은 우리 미니언이 앞에 있을 때 공격하세요', '눈덩이를 맞힌 뒤 F를 한 번 더 누르면 돌진해요', '골드를 모으면 운명의 카드를 고를 수 있어요', '본진의 빛나는 고리를 밟으면 앞쪽 포탑으로 이동해요'];
      let launching = false;
      async function launchMatchFromDraft() {
        if (launching) return; launching = true;
        const ids = draft.bluePicks.concat(draft.redPicks), LD = $('loading'), t0 = performance.now(), cards = {};
        ['blue', 'red'].forEach((k, s) => { const row = $('ld-' + k); row.innerHTML = ''; ids.slice(s * 3, s * 3 + 3).forEach((id, i) => { const c = CHAMPIONS.find(x => x.id === id), el = document.createElement('div'); el.className = 'ld ' + c.team + (c.team === draft.side && !i ? ' me' : ''); el.innerHTML = '<img src="' + faceSrc(id) + '" alt=""><div><b>' + c.name + '</b><small>' + c.role + '</small></div>'; row.appendChild(el); cards[id] = el; }); });
        $('ld-fill').style.width = '4%'; $('ld-tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
        LD.classList.remove('hidden'); $('lobby-screen').classList.add('hidden'); stage.stop(); Object.keys(protos).forEach(k => { if (ids.indexOf(k) < 0) { delete protos[k]; BioHero.free(k); } });
        const audio = window.BioSound ? BioSound.prep([...new Set(ids.map(id => ELEM[id]))]) : null;
        await loadHeroes(ids, (r, id) => { $('ld-fill').style.width = (4 + r * 76) + '%'; if (cards[id]) cards[id].classList.add('ok'); });
        await Promise.race([audio, new Promise(r => setTimeout(r, 4000))]);
        $('game-screen').classList.remove('hidden');
        await new Promise(r => setTimeout(r, 30));
        startBioAramMatch(draft.bluePicks, draft.redPicks, draft.side, draft.diff);
        match.pauses.add('load'); await prewarm(); $('ld-fill').style.width = '100%';
        await new Promise(r => setTimeout(r, Math.max(350, (DEBUG ? 0 : 1600) - (performance.now() - t0))));
        match.pauses.delete('load'); LD.classList.add('hidden'); launching = false;
        snd('bn_start');
      }

      // 적이 처음 보이거나 스킬을 처음 쓰는 순간에 멈칫하지 않도록, 로딩 화면 뒤에서 이번 판에 쓸 그림·셰이더·모델을 모두 올려 둠
      async function prewarm() {
        const rest = () => new Promise(r => setTimeout(r, 0)), T = new Set(), back = [];
        try {
          for (const c of match.champions) c.root.traverse(o => { if (o.isMesh && o.material.map) T.add(o.material.map); });
          SK.marks(match.champions.map(c => c.def.id)).forEach(n => T.add(FX.emblem(n)));
          for (const t of T) { renderer.initTexture(t); await rest(); }
          scene.traverse(o => { if (o.isMesh || o.isPoints) { if (o.frustumCulled) { o.frustumCulled = false; back.push([o, 'frustumCulled', true]); } if (!o.visible) { o.visible = true; back.push([o, 'visible', false]); } } });
          match.champions.forEach(c => { c.root.visible = true; });
          renderer.compile(scene, camera); await rest();
          renderer.render(scene, camera);
        } catch (e) { if (DEBUG) console.error(e); }
        back.forEach(([o, k, v]) => { o[k] = v; });
      }

      function setBanSlot(id, c) {
        const s = $(id); s.classList.toggle('on', !!c); s.innerHTML = c ? '<img src="' + faceSrc(c.id) + '" alt="">' : '<i data-ic="lock"></i>'; s.title = c ? c.name + ' 금지' : '';
      }
      function aiBan() {
        // 상대 AI는 내 진영 챔피언 하나를 금지
        const cand = CHAMPIONS.filter(c => c.team === draft.side && c.id !== draft.blueBan && c.id !== draft.redBan);
        return cand[Math.floor(Math.random() * cand.length)];
      }
      btnConfirmDraft.addEventListener('click', () => {
        if (!draft.hoveredId) return;
        if (draft.phase === 'ban') {
          const myBan = CHAMPIONS.find(c => c.id === draft.hoveredId);
          const foeBan = aiBan();
          if (draft.side === 'cell') { draft.blueBan = myBan.id; draft.redBan = foeBan.id; }
          else { draft.redBan = myBan.id; draft.blueBan = foeBan.id; }
          setBanSlot('ban-slot-blue', CHAMPIONS.find(c => c.id === draft.blueBan));
          setBanSlot('ban-slot-red', CHAMPIONS.find(c => c.id === draft.redBan));
          draft.phase = 'pick'; draft.hoveredId = null; btnConfirmDraft.disabled = true;
          btnConfirmDraft.className = 'btn go';
          btnConfirmDraft.textContent = '선택 확정'; snd2('ban');
          setPhaseText(); renderLobbyPicks(); renderLobbyGrid();
        } else if (draft.phase === 'pick') {
          if (launching || draft.locked) return; draft.locked = true;
          fillTeams(draft.hoveredId); renderLobbyPicks(); snd2('lock'); stage.pose();
          setTimeout(launchMatchFromDraft, DEBUG ? 0 : 900);
        }
      });

      $('btn-quick-start').addEventListener('click', () => {
        if (launching || draft.locked) return; draft.locked = true; snd2('lock');
        const foeBan = CHAMPIONS.filter(c => c.team === otherTeam(draft.side)).sort(() => Math.random() - 0.5)[0];
        const myBan = aiBan();
        if (draft.side === 'cell') { draft.blueBan = myBan.id; draft.redBan = foeBan.id; } else { draft.redBan = myBan.id; draft.blueBan = foeBan.id; }
        const mineOpts = CHAMPIONS.filter(c => c.team === draft.side && c.id !== myBan.id);
        fillTeams(mineOpts[Math.floor(Math.random() * mineOpts.length)].id);
        renderLobbyPicks();
        launchMatchFromDraft();
      });

      function resetDraft() {
        draft.locked = false; draft.phase = 'ban'; draft.blueBan = null; draft.redBan = null; draft.hoveredId = null;
        draft.bluePicks = [null, null, null]; draft.redPicks = [null, null, null];
        setBanSlot('ban-slot-blue', null); setBanSlot('ban-slot-red', null);
        btnConfirmDraft.className = 'btn ban';
        btnConfirmDraft.textContent = '금지하기'; btnConfirmDraft.disabled = true;
        setPhaseText(); renderLobbyPicks(); renderLobbyGrid();
      }

      // 4. 소리 (audio.js의 BioSound에 이름으로 부탁) · 화면 중심에서 멀수록 작게, 좌우 위치 반영
      // =========================================================================
      let soundOn = true, simFast = false;
      try { soundOn = localStorage.getItem('bioAramSound') !== '0'; } catch (e) {}
      function snd(name, u, o) {
        if (simFast || !window.BioSound) return;
        let v = 1, pan = 0;
        if (u && !u.isPlayer) {
          const dx = u.x - match.camPos.x, dz = u.z - match.camPos.z, d = Math.hypot(dx, dz);
          if (d > 26) return;
          v = clamp(1.1 - d / 24, 0.06, 0.8);
          pan = clamp((dx * Math.cos(match.camYaw) - dz * Math.sin(match.camYaw)) / 14, -0.8, 0.8);
        }
        BioSound.play(name, Object.assign({ v, pan }, o));
      }

      // =========================================================================
      // 5. 3D 준비: 전장(world.js) · 영웅(hero.js+anim.js) · 이펙트(fx.js+skills.js)
      // =========================================================================
      const FX = window.BioFX, SK = window.BioSkillFX, WD = window.BioWorld;
      const HERO_S = 1.45;                    // 영웅 모델 → 게임 크기
      let engineReady = false;
      let scene, camera, renderer, clickPlane;
      let rafId = null;

      const BRIDGE_HALF_LEN = 72;
      const LANE_HALF_W = 5.8;
      const BASE_HALF_W = 8.8;
      // 수풀 7곳
      const BUSHES = [
        { x: -30, z: -4.4, rx: 3.1, rz: 1.4 },
        { x: -4.5, z: -5.1, rx: 3.3, rz: 1.5 },
        { x:  4.5, z: -5.1, rx: 3.3, rz: 1.5 },
        { x:  30, z: -4.4, rx: 3.1, rz: 1.4 },
        { x: -16, z:  4.4, rx: 2.8, rz: 1.3 },
        { x:  16, z:  4.4, rx: 2.8, rz: 1.3 },
        { x:   0, z: -6.4, rx: 2.6, rz: 1.2 }
      ];
      const RELICS_DEF = [
        { x: -29, z: 3.6 }, { x: -10, z: 3.7 }, { x: 10, z: 3.7 }, { x: 29, z: 3.6 }
      ];
      const PORTALS_DEF = [
        { team: 'cell', x: -63.0, z: -4.8, destX: -24.5, destZ: -1.8 },
        { team: 'germ', x:  63.0, z: -4.8, destX:  24.5, destZ: -1.8 }
      ];

      function getBridgeBoundsZ(x) {
        const ax = Math.abs(x);
        let hw = LANE_HALF_W;
        if (ax > 46) hw = LANE_HALF_W + (BASE_HALF_W - LANE_HALF_W) * Math.min(1, (ax - 46) / 10);
        else if (ax < 12) hw = LANE_HALF_W + Math.cos((ax / 12) * Math.PI * 0.5) * 0.9;
        let minZ = -hw, maxZ = hw;
        if (ax < 10) minZ -= Math.cos((ax / 10) * Math.PI * 0.5) * 2.1;
        return { minZ, maxZ };
      }

      // 화면에 뜨는 숫자 (피해·골드·회복) : 처음에 톡 튀었다가 포물선으로 떨어짐
      const floatingLayer = $('floating-layer');
      const floatTexts = [], ftPool = [];
      function spawnFloatingText(wx, wy, wz, text, colorHex, fontSize = '15px', cls) {
        if (simFast) return;
        if (floatTexts.length > 40) { const o = floatTexts.shift(); o.el.style.display = 'none'; ftPool.push(o.el); }
        const el = ftPool.pop() || floatingLayer.appendChild(document.createElement('div'));
        el.className = 'float-txt' + (cls ? ' ' + cls : ''); el.style.display = '';
        el.textContent = text; el.style.color = colorHex; el.style.fontSize = fontSize;
        const life = cls === 'crit' ? 1.0 : cls === 'gold' ? 1.1 : 0.8;
        floatTexts.push({ el, pos: new THREE.Vector3(wx, wy + 0.5, wz), vx: cls === 'gold' ? 0 : (Math.random() - 0.5) * 60, vy: cls === 'gold' ? 34 : 95, ox: 0, oy: 0, g: cls === 'gold' ? 0 : 230, life, maxLife: life });
      }

      // Global match state
      const match = {
        active: false, over: false, pauses: new Set(),
        get paused() { return this.pauses.size > 0; },
        time: 0, blueKills: 0, redKills: 0, side: 'cell', diff: 1,
        champions: [], minions: [], dying: [], structures: [], projectiles: [],
        relics: [], portals: [], wards: [],
        player: null, selected: null, hover: null, firstBlood: false,
        augPending: 0, rerolls: 2, augOpen: false,
        camLocked: true, camPos: new THREE.Vector3(-48, 0, 0),
        camYaw: -0.78, camPitch: 0.86, camDist: 19, camZoom: 19, shake: 0,
        cursorWorld: new THREE.Vector3(0, 0, 0),
        waveTimer: 1.2, aMove: false, structKills: 0
      };

      // 공유 지오메트리·재질
      const GEO = {}, MAT = {};
      const geoOf = (k, f) => GEO[k] || (GEO[k] = f());

      // 바닥 표시: 스킬 방향·범위, 사거리 원, 포탑 사거리, 선택, 눈덩이 표식, 이동 클릭
      const IND = {};
      function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
      function buildIndicators() {
        const flat = (tex, col, op, order) => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); m.position.y = 0.09; m.renderOrder = order || 5; m.visible = false; scene.add(m); return m; };
        const ringT = canvasTex(512, 512, (x) => { x.translate(256, 256); const g = x.createRadialGradient(0, 0, 150, 0, 0, 250); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(0.9, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 250, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 246, 0, 7); x.stroke(); x.globalAlpha = 0.6; x.lineWidth = 10; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(0, 0, 238, i * 1.571 - 0.12, i * 1.571 + 0.12); x.stroke(); } });
        const arrowT = canvasTex(128, 512, (x) => { const g = x.createLinearGradient(0, 512, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = g; x.fillRect(26, 60, 76, 452); x.fillStyle = '#fff'; x.fillRect(22, 60, 5, 452); x.fillRect(101, 60, 5, 452); x.beginPath(); x.moveTo(64, 2); x.lineTo(124, 66); x.lineTo(100, 66); x.lineTo(64, 34); x.lineTo(28, 66); x.lineTo(4, 66); x.fill(); });
        const clickT = canvasTex(256, 256, (x) => { x.translate(128, 128); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 44); x.lineTo(24, 92); x.lineTo(0, 78); x.lineTo(-24, 92); x.fill(); } x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 34, 0, 7); x.stroke(); });
        IND.atk = flat(ringT, 0x3ad8ff, 0.8); IND.skill = flat(ringT, 0x4ac8ff, 0.85); IND.turret = flat(ringT, 0xff4058, 0.6);
        IND.line = flat(arrowT, 0x4ac8ff, 0.75); IND.line.geometry.translate(0, 0, -0.5);
        IND.sel = flat(ringT, 0xffffff, 0.9); IND.mark = flat(FX.emblem('frost'), 0x9cf2ff, 1); IND.click = flat(clickT, 0x5cff9a, 1, 6);
        MAT.laser = new THREE.MeshBasicMaterial({ color: 0xff4a4a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
      }

      function onResize() {
        const vp = $('viewport');
        const w = vp.clientWidth || window.innerWidth || 800, h = vp.clientHeight || window.innerHeight || 520;
        camera.aspect = w / h; camera.updateProjectionMatrix();
        // 세로 화면(휴대폰)에서는 좌우가 좁아지므로 카메라를 조금 멀리
        if (!match.userZoom) match.camDist = match.camZoom = 19 * Math.pow(Math.min(2, Math.max(1, 1.15 / camera.aspect)), 0.55);
        renderer.setSize(w, h, false);
        WD.resize(h * renderer.getPixelRatio());
      }
      function initThreeSceneOnce() {
        if (engineReady) return;
        engineReady = true;
        const vp = $('viewport');
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(40, (vp.clientWidth || 800) / (vp.clientHeight || 520), 0.5, 220);
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        if (window.BioDevice && BioDevice.tuneGL && !renderer.__bioT) BioDevice.tuneGL(renderer);
        BioHero.tuneShadow(renderer);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        vp.appendChild(renderer.domElement);
        const Q = window.BioDevice ? (BioDevice.type === 'pc' ? 1 : BioDevice.lowPower ? 0.5 : 0.7) : 1;
        FX.init(scene, camera, Q);
        WD.build({ scene, bounds: getBridgeBoundsZ, half: BRIDGE_HALF_LEN, bushes: BUSHES, relics: RELICS_DEF, portals: PORTALS_DEF, quality: Q });
        RELICS_DEF.forEach((r, i) => match.relics.push({ x: r.x, z: r.z, fx: WD.relics[i], ready: true, cd: 0 }));
        PORTALS_DEF.forEach(p => match.portals.push(p));
        clickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        buildIndicators();
        bindGameInputs();
        window.addEventListener('resize', onResize);
      }

      const stage = (() => {
        let R3 = null, sc, cam, raf = null, cur = null, id = null, last = 0, yaw = 0, drag = null, motes, disc, t = 0, idle = 0, fit = null;
        function init() {
          const cv = $('stage'); R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R3.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); if (window.BioDevice && BioDevice.tuneGL) BioDevice.tuneGL(R3);
          sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
          sc.add(new THREE.HemisphereLight(0xe8f2ff, 0x5a688c, 0.8)); const k = new THREE.DirectionalLight(0xfff0d8, 0.62); k.position.set(2.5, 4, 5); sc.add(k); const b = new THREE.DirectionalLight(0x5ab8ff, 0.5); b.position.set(-3, 2, -4); sc.add(b);
          const { merge, M, G } = BioKit; const ped = new THREE.Mesh(merge([{ g: G.cyl(1.05, 1.18, 0.16, 48), m: M(0, -0.09, 0), c: '#33507a', c2: '#8fb0d8' }, { g: G.cyl(1.24, 1.34, 0.12, 48), m: M(0, -0.22, 0), c: '#1a2a48', c2: '#4a6a98' }, { g: G.tor(1.1, 0.03, 8, 60), m: M(0, 0.0, 0, Math.PI / 2), c: '#c8a45c', c2: '#ffe9a8' }]), new THREE.MeshLambertMaterial({ vertexColors: true })); sc.add(ped);
          disc = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: FX.emblem('level'), color: 0x6ad8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = 0.012; sc.add(disc);
          const n = 90, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = (Math.random() - 0.5) * 9; P[i * 3 + 1] = Math.random() * 4 - 0.6; P[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.6; }
          motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), new THREE.PointsMaterial({ color: 0xe4f4ff, size: 0.028, transparent: true, opacity: 0.75, depthWrite: false })); sc.add(motes);
          cv.addEventListener('pointerdown', e => { drag = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (drag !== null) { yaw += (e.clientX - drag) * 0.012; drag = e.clientX; } }); const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          window.addEventListener('resize', size);
        }
        // 화면 배치에서 비어 있는 가운데 칸에 영웅이 들어가도록 카메라를 맞춤
        function size() {
          if (!raf) return; const W = window.innerWidth, H = window.innerHeight, q = s => document.querySelector(s).getBoundingClientRect(), a = q('#blue-picks'), b = q('#red-picks'), i = q('.lb-info'), d = q('.lb-dock'), p = W < 700 && H > 480, tb = !p && H > W;
          const L = p ? 0 : a.right, Rr = p ? W : tb ? b.left : i.left, T = p ? a.bottom + 4 : q('.lb-top').bottom - 6, B = p || tb ? i.top - 2 : d.top + 14, w = Math.max(60, Rr - L), h = Math.max(60, B - T);
          R3.setSize(W, H, false); cam.aspect = W / H; const need = Math.max(2.15 / h, 2.5 / w) * H; cam.position.set(0, 0.95, need / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.lookAt(0, 0.62, 0); cam.setViewOffset(W, H, W / 2 - (L + Rr) / 2, H / 2 - (T + B) / 2, W, H); cam.updateProjectionMatrix();
        }
        function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; disc.rotation.y += dt * 0.15; const p = motes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 0.22; if (y < -0.7) y = 3.4; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.08); } p.needsUpdate = true; if (cur) { if (drag === null) yaw += (0.12 - yaw) * dt * 0.8; cur.g.rotation.y = yaw; idle += dt; if (idle > 6) { idle = 0; cur.anim.play(['atk', 'q', 'win'][Math.floor(Math.random() * 3)], { dur: 0.9 }); } cur.anim.update(dt, {}); } R3.render(sc, cam); }
        return {
          start() { if (!R3) init(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } requestAnimationFrame(size); }, stop() { if (raf) cancelAnimationFrame(raf); raf = null; if (cur) sc.remove(cur.g); cur = null; id = null; },
          pose() { if (cur) { idle = 0; cur.anim.play('win', { dur: 1.1 }); } },
          show(nid, act) {
            requestAnimationFrame(size); if (id === nid && cur) { if (act) { idle = 0; cur.anim.play('atk', { dur: 0.6 }); } return; } id = nid;
            loadHeroes([nid], () => {}).then(() => { if (id !== nid || !protos[nid]) return; if (cur) sc.remove(cur.g); const inst = BioHero.make(protos[nid]), g = new THREE.Group(); g.add(inst.root); sc.add(g); cur = { g, anim: BioAnim.make(inst, nid) }; yaw = act ? -0.9 : 0.12; idle = 0; cur.anim.play(act ? 'win' : 'atk', { dur: act ? 1.1 : 0.7 }); disc.material.color.set(CHAMPIONS.find(c => c.id === nid).team === 'cell' ? 0x6ad8ff : 0xff7aa8); });
          }
        };
      })();

      // =========================================================================
      // 6. 영웅 불러오기 (판에 나오는 6명만) · 화면용 껍데기
      // =========================================================================
      const faceSrc = id => 'bio-aram/heroes/' + id + '-face.jpg';
      const protos = {};
      function loadHeroes(ids, onStep) {
        let n = 0;
        const one = (id, left) => protos[id] ? Promise.resolve() : BioHero.load(id).then(p => { protos[id] = p; }, () => left ? new Promise(r => setTimeout(r, 500)).then(() => one(id, left - 1)) : null);
        return Promise.all(ids.map(id => one(id, 2).then(() => onStep(++n / ids.length, id))));
      }
      // 모델을 못 불러왔을 때도 판은 진행되게 하는 간단한 대역
      function standIn(def) {
        const root = new THREE.Group(), c = new THREE.Color(def.color), M = o => new THREE.MeshLambertMaterial(o), add = (g, m, y, x, z) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y, z || 0); root.add(o); };
        add(new THREE.SphereGeometry(0.36, 16, 12), M({ color: c }), 0.92); add(new THREE.CylinderGeometry(0.16, 0.3, 0.6, 12), M({ color: c.clone().multiplyScalar(0.7) }), 0.32);
        [-0.12, 0.12].forEach(x => add(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a1420 }), 0.98, x, 0.34));
        const at = (y) => (a, b) => { const v = b || a; return v.set(0, y, 0.2).applyMatrix4(root.matrixWorld); };
        return { root, anim: { update() {}, play() {}, stop() {}, clip: 'slash', hand: at(0.6), chest: at(0.7), head: at(1.1) } };
      }
      function buildHero(def) {
        const holder = new THREE.Group(); holder.scale.setScalar(HERO_S);
        let root, anim; const mats = [];
        if (protos[def.id]) {
          const inst = BioHero.make(protos[def.id]); root = inst.root; anim = BioAnim.make(inst, def.id);
          root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.castShadow = !!o.material.isMeshLambertMaterial; o.userData.tr = o.material.transparent; o.userData.op = o.material.opacity; mats.push(o); } });
        } else { const s = standIn(def); root = s.root; anim = s.anim; root.traverse(o => { if (o.isMesh) { o.userData.op = 1; mats.push(o); } }); }
        holder.add(root); scene.add(holder);
        return { holder, anim, mats };
      }

      // =========================================================================
      // 8. 구조물 (넥서스·쌍둥이 포탑·억제기·포탑 2개) & 3v3 챔피언
      // =========================================================================
      const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
      const TCOL = { cell: [0x35d6ff, 0xe4fcff], germ: [0xff4a94, 0xffe0ee] };

      function clearMatchEntities() {
        match.champions.forEach(c => { scene.remove(c.root); c.mats.forEach(m => m.material.dispose()); c.root.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.dispose) o.skeleton.dispose(); }); c.tag.remove(); });
        match.structures.forEach(s => { scene.remove(s.root); if (s.laser) scene.remove(s.laser); });
        match.projectiles.forEach(p => p.fx && p.fx.end());
        match.wards.forEach(w => { scene.remove(w.root); });
        FX.clear();
        floatTexts.forEach(f => f.el.remove()); floatTexts.length = 0;
        match.champions = []; match.minions = []; match.dying = []; match.structures = []; match.projectiles = []; match.wards = [];
        WD.minBegin(); WD.minEnd();
        match.relics.forEach(r => { r.ready = true; r.cd = 0; r.fx.set(true); });
        $('kill-feed').innerHTML = '';
      }

      const S_R = { nexus: 2.5, inhib: 1.55, turret: 1.2 };       // 몸으로 막히는 반지름
      function spawnStructure(team, type, x, z, maxHp, tier) {
        const v = WD.structure(team, type), isCell = team === 'cell';
        v.root.position.set(x, 0, z); scene.add(v.root);
        const s = { root: v.root, v, team, type, tier, x, z, hp: maxHp, maxHp, lag: 1, atkCd: 0, alive: true, prot: false, r: S_R[type],
          arm: type === 'turret' ? 35 : 25, range: 7.5, target: null, heat: 0, heatTarget: null, aggroLock: 0, respawnT: 0, laser: null, charge: 0,
          name: type === 'nexus' ? (isCell ? 'DNA 넥서스' : '캡시드 넥서스') : type === 'inhib' ? '억제기' : (tier === 4 ? '쌍둥이 포탑' : tier + '차 포탑') };
        if (type === 'turret') {
          s.laser = new THREE.Mesh(geoOf('laser', () => { const g = new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5); return g; }), MAT.laser);
          s.laser.visible = false; s.laser.renderOrder = 9; scene.add(s.laser);
        }
        match.structures.push(s);
      }

      function newCC() { return { stun:0, root:0, silence:0, slowT:0, slowPct:0, poisonT:0, poisonDps:0, poisonSrc:null, poisonTick:0, knockT:0, kvx:0, kvz:0, max:{} }; }

      function spawnChampion(champId, team, isPlayer, slotIdx) {
        const def = CHAMPIONS.find(c => c.id === champId);
        const h = buildHero(def);
        const sx = team === 'cell' ? -63 : 63, sz = (slotIdx - 1) * 2.4, rot = team === 'cell' ? Math.PI/2 : -Math.PI/2;
        h.holder.position.set(sx, 0, sz); h.holder.rotation.y = rot;

        const tag = document.createElement('div');
        tag.className = 'ctag ' + (team === match.side ? 'ally' : 'foe') + (isPlayer ? ' me' : '');
        tag.innerHTML = '<div class="cc hidden"><span class="ci"></span><span class="cl"></span><i><b></b></i></div><span class="nm">' + def.name + '</span><canvas width="212" height="46"></canvas><span class="mk hidden"><i data-ic="snow"></i></span>';
        floatingLayer.appendChild(tag);

        return {
          def, team, isPlayer, root: h.holder, anim: h.anim, mats: h.mats, tag, slot: slotIdx, r: 0.42,
          x: sx, z: sz, y: 0, rotY: rot, face: rot, vx: 0, vz: 0, lag: 1, deadT: 0,
          maxHp: def.hp, hp: def.hp, maxMp: def.mp, mp: def.mp, shield: 0, shieldT: 0,
          ad: def.ad, arm: def.arm, range: def.range, ms: def.ms,
          atkCdBase: def.attackType === 'ranged' ? 0.80 : 0.76, atkCd: 0, atk: null, cast: null, buf: null,
          cdr: 0, mpRegen: 7, mpCostMult: 1, lifesteal: 0, crit: 0, aoeBonus: 0,
          onHitBolt: 0, snowBonus: 0, snowCdMult: 1, killRush: false, rushTimer: 0,
          dmgReduce: 0, thorns: 0, hpRegenPct: 0, executeBonus: 0, bushAmbush: 0, ambushT: 0, resetOnKill: false,
          qPierce: false, kiteMs: 0, kiteT: 0, lowHpAd: 0, splash: 0, dashMult: 1, dashRange: 0, ccDur: 1, tenacity: 0,
          skillMult: { q:1, w:1, e:1, r:1 }, skillCdr: { q:0, w:0, e:0, r:0 },
          cds: { q:0, w:0, e:0, r:0, d:0, f:0 }, cdMax: { q:1, w:1, e:1, r:1, d:26, f:10 },
          level: 1, xp: 0, moveTarget: null, attackTarget: null, aMovePt: null, alive: true, respawnTimer: 0,
          bush: -1, wasBush: false, vis: { cell: true, germ: true }, revealT: 0, invuln: 0, flashT: 0, combatT: 0, lastHitT: -9, harassT: 0,
          cc: newCC(), dash: null, snowMark: null, portalCd: 0,
          k: 0, d: 0, a: 0, cs: 0, streak: 0, multi: 0, multiT: -99,
          gold: 500, earned: 0, nextAug: 200, augStep: 250, augs: {}, augList: [], hits: new Map(),
          items: { hp: 2, mp: 1, ward: 1 },
          ai: { t: Math.random() * 0.3, state: 'lane', wardT: 25 + Math.random() * 30, ambushT: 0, ambushCd: 0 }
        };
      }

      function startBioAramMatch(blueIds, redIds, side, diff) {
        initThreeSceneOnce();
        clearMatchEntities();

        match.side = side || 'cell'; match.diff = diff == null ? 1 : diff;
        match.active = true; match.over = false; match.pauses.clear();
        match.time = 0; match.blueKills = 0; match.redKills = 0; match.firstBlood = false;
        match.augPending = 0; match.rerolls = 2; match.augOpen = false; match.selected = null; match.hover = null; match.aMove = false;
        match.structKills = 0; match.goldAcc = 0; match.waveTimer = 2.5; match.shake = 0; match.endT = 0;
        match.userZoom = false; match.camLocked = true; match.camYaw = match.side === 'cell' ? -0.78 : -0.78 + Math.PI; mmBg = null;
        WD.side(match.side);
        bannerQ.length = 0; bannerTimer = 0; $('banner').classList.add('hidden');
        setT('btn-cam-lock', '카메라 고정 (Y)');

        ['gameover-modal', 'augment-modal', 'shop-modal', 'death-screen', 'pause-menu', 'scoreboard'].forEach(id => $(id).classList.add('hidden'));
        $('viewport').classList.remove('dead');
        $('active-augments').innerHTML = '';

        // 구조물: 1차 포탑(1) → 2차 포탑(2) → 억제기(3) → 쌍둥이 포탑(4) → 넥서스(5)
        [['cell', -1], ['germ', 1]].forEach(([team, s]) => {
          spawnStructure(team, 'nexus', s * 56, 0, 5200, 5);
          spawnStructure(team, 'turret', s * 52.5, -3.2, 3000, 4);
          spawnStructure(team, 'turret', s * 52.5,  3.2, 3000, 4);
          spawnStructure(team, 'inhib', s * 44, 0, 3200, 3);
          spawnStructure(team, 'turret', s * 33, 0, 3500, 2);
          spawnStructure(team, 'turret', s * 20, 0, 3500, 1);
        });

        [[blueIds, 'cell'], [redIds, 'germ']].forEach(([ids, team]) => ids.forEach((cid, i) => {
          const ch = spawnChampion(cid, team, match.side === team && i === 0, i);
          match.champions.push(ch);
          if (ch.isPlayer) match.player = ch;
        }));
        if (DEBUG && /[?&]auto/.test(location.search)) match.player.autoPilot = true;

        match.camPos.set(match.player.x, 0, match.player.z);
        setupPlayerHud();
        renderAugChips();
        announce('적의 넥서스를 파괴하세요! 골드를 모으면 운명의 카드 3장 중 하나를 고릅니다');
        queueBanner('바이오 칼바람에 오신 것을 환영합니다', '미니언이 곧 출격합니다', '#f0e6d2', '');
        match.champions.forEach(c => { if (c.team === match.side) SK.C.spawn(c); });
        if (window.BioSound) BioSound.music('battle');

        onResize();
        FX.warm();
        if (rafId) cancelAnimationFrame(rafId);
        lastTick = performance.now();
        rafId = requestAnimationFrame(gameLoop);
      }

      // =========================================================================
      // 9. 알림·배너·킬 피드·파티클
      // =========================================================================
      let announceTimer = 0;
      function announce(msg) {
        const el = $('announcer');
        el.textContent = msg; el.classList.remove('hidden');
        announceTimer = 3.5;
      }
      const bannerQ = [];
      let bannerTimer = 0;
      function queueBanner(title, sub, col, snd) {
        if (bannerQ.length > 4) bannerQ.shift();
        bannerQ.push({ title, sub, col, snd });
        if (bannerTimer <= 0) nextBanner();
      }
      function nextBanner() {
        const b = bannerQ.shift(); const el = $('banner');
        if (!b) { el.classList.add('hidden'); return; }
        el.style.setProperty('--c', b.col);
        el.innerHTML = '<div class="bn-wing"></div><div class="bn-t">' + b.title + '</div>' + (b.sub ? '<div class="bn-s">' + b.sub + '</div>' : '');
        el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
        bannerTimer = 2.6;
        if (b.snd) { snd('bn_' + b.snd); if (window.BioSound && !simFast && b.snd !== 'start') BioSound.say(b.title); }
      }
      const badge = (id, me) => '<img class="fc" src="' + faceSrc(id) + '" alt="">';
      function unitIcon(u) {
        if (!u) return '<span class="kf-i">?</span>';
        if (u.def) return '<span class="kf-i ' + u.team + '">' + badge(u.def.id) + '</span>';
        return '<span class="kf-i ' + u.team + '"><i data-ic="' + (u.type ? 'castle' : 'microbe') + '"></i></span>';
      }
      function feedAdd(killer, victim) {
        const el = document.createElement('div');
        const good = victim.team !== match.side;
        el.className = 'kf ' + (good ? 'good' : 'bad') + ((killer && killer.isPlayer) || victim.isPlayer ? ' me' : '');
        el.innerHTML = unitIcon(killer) + '<span class="kf-x"><i data-ic="sword"></i></span>' + unitIcon(victim);
        const box = $('kill-feed');
        box.prepend(el);
        while (box.children.length > 5) box.lastChild.remove();
        setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 7000);
      }

      const _v3 = new THREE.Vector3();
      function nearCam(u, r) { return Math.hypot(u.x - match.camPos.x, u.z - match.camPos.z) < (r || match.camDist * 1.25); }
      const seenByPlayer = u => !u.def || u.team === match.side || u.vis[match.side];
      function addShake(a) { match.shake = Math.min(0.6, Math.max(match.shake, a)); }

      // =========================================================================
      // 10. 골드·경험치·레벨·강화 카드 (임계치 큐)
      // =========================================================================
      function giveGold(ch, amount, wx, wz, reason) {
        if (!ch || !ch.def) return;
        ch.gold += amount;
        ch.earned += amount;
        if (ch.isPlayer) {
          if (wx !== undefined && wz !== undefined) { spawnFloatingText(wx, 1.2, wz, '+' + amount, '#ffd75a', amount >= 100 ? '22px' : '15px', 'gold'); if (canSee({ x: wx, z: wz })) { SK.C.coin(wx, wz); snd('gold'); } }
          if (reason) announce(reason + ' (+' + amount + 'G)');
        }
        // 한 번에 큰 골드가 들어와 기준을 여러 번 넘어도 하나도 빠뜨리지 않고 차례로 쌓음
        while (ch.earned >= ch.nextAug) {
          ch.nextAug += ch.augStep;
          ch.augStep += 50;
          if (ch.isPlayer) match.augPending++;
          else aiTakeAugment(ch);
        }
        if (ch.isPlayer && match.augPending > 0 && DEBUG && ch.autoPilot) { match.augPending--; aiTakeAugment(ch); }
        if (ch.isPlayer && match.augPending > 0 && !match.augOpen && !match.over) openAugmentModal();
      }
      const xpNeed = lv => 120 + lv * 80;
      function giveXp(ch, amt) {
        if (!ch || !ch.def || ch.level >= 18) return;
        ch.xp += amt;
        while (ch.level < 18 && ch.xp >= xpNeed(ch.level)) { ch.xp -= xpNeed(ch.level); levelUp(ch); }
      }
      function levelUp(ch) {
        ch.level++;
        const d = ch.def;
        const hp = d.hp * 0.085, ad = d.ad * 0.055, mp = d.mp * 0.05;
        ch.maxHp += hp; ch.hp += hp; ch.ad += ad; ch.arm += 1.6; ch.maxMp += mp; ch.mp += mp;
        if (ch.alive && canSee(ch) && seenByPlayer(ch)) SK.C.level(ch);
        if (ch.isPlayer) { spawnFloatingText(ch.x, 2.4, ch.z, '레벨 ' + ch.level, '#8ff4ff', '19px', 'gold'); snd('level'); }
      }
      // 카드 3장 뽑기: 역할군 특화 카드는 내 역할만, 조금 더 자주 나옴
      function rollCards(ch, n) {
        const pool = AUGMENT_POOL.filter(c => !c.cls || c.cls === ch.def.cls)
          .map(c => ({ c, w: Math.random() * (c.cls ? 1.6 : 1) * (c.tier === 'prism' ? 0.7 : 1) }))
          .sort((a, b) => b.w - a.w);
        return pool.slice(0, n).map(x => x.c);
      }
      function takeAugment(ch, card) {
        card.apply(ch);
        ch.augs[card.id] = (ch.augs[card.id] || 0) + 1;
        if (ch.augList.indexOf(card) < 0) ch.augList.push(card);
      }
      function aiTakeAugment(ch) {
        const cards = rollCards(ch, 3);
        takeAugment(ch, cards[Math.floor(Math.random() * cards.length)]);
      }
      const TIER = { silver: '은빛 운명', gold: '황금 운명', prism: '무지개 운명' }, TIER_C = { silver: 0xb8d4f0, gold: 0xffcf5a, prism: 0xe07aff };
      function openAugmentModal() {
        if (match.augOpen) return;
        match.augOpen = true; match.pauses.add('aug'); match.augLock = 0;
        $('augment-modal').classList.remove('hidden');
        snd('cardOpen');
        drawAugCards(rollCards(match.player, 3));
      }
      function drawAugCards(cards) {
        const p = match.player;
        match.augCards = cards; match.augLock = performance.now() + 420;       // 뒤집히는 동안 잘못 누르지 않게
        const wrap = $('augment-cards-wrap');
        wrap.innerHTML = '';
        $('aug-pending').textContent = match.augPending > 1 ? '남은 선택 ' + match.augPending + '번' : '';
        $('rr-n').textContent = match.rerolls; $('btn-reroll').disabled = match.rerolls <= 0;
        cards.forEach((card, i) => {
          const have = p.augs[card.id] || 0, el = document.createElement('button');
          el.type = 'button'; el.className = 'tarot t-' + card.tier; el.style.setProperty('--i', i);
          el.setAttribute('aria-label', card.title + ' — ' + card.desc);
          el.innerHTML = '<span class="tr-in"><span class="tr-back"></span><span class="tr-front"><span class="tr-foil"></span>' +
            '<span class="tr-info"><b>' + card.title + '</b><em>' + TIER[card.tier] + (card.cls ? ' · ' + CLS_NAME[card.cls] + ' 전용' : '') + '</em><span>' + card.desc + '</span><small>' + (have ? '보유 ' + have + '장 → ' + (have + 1) + '중첩' : '새로운 카드') + '</small></span></span></span>' + (COARSE ? '' : '<kbd>' + (i + 1) + '</kbd>');
          el.querySelector('.tr-back').appendChild(BioTarot.back());
          el.querySelector('.tr-front').prepend(BioTarot.card(card));
          el.addEventListener('click', () => chooseAug(card, el));
          el.addEventListener('pointerenter', () => snd('hover'));
          el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.setProperty('--rx', (-y * 14).toFixed(1) + 'deg'); el.style.setProperty('--ry', (x * 18).toFixed(1) + 'deg'); el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(0) + '%'); el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(0) + '%'); });
          el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
          wrap.appendChild(el);
          // 설명이 긴 카드는 종이 칸에 들어갈 때까지 글자를 줄임
          const inf = el.querySelector('.tr-info'), nm = inf.children[0], ds = inf.children[2], tall = () => [...inf.children].reduce((h, c) => h + c.offsetHeight, 0);
          for (let f = parseFloat(getComputedStyle(ds).fontSize), t = parseFloat(getComputedStyle(nm).fontSize), n = 0; n < 8 && tall() > inf.clientHeight - 2; n++) { f -= 0.5; t -= 0.5; ds.style.fontSize = Math.max(8.5, f) + 'px'; nm.style.fontSize = Math.max(10.5, t) + 'px'; ds.style.lineHeight = 1.2; ds.style.letterSpacing = '-.04em'; }
          setTimeout(() => snd('cardFlip'), 160 + i * 110);
        });
      }
      function chooseAug(card, el) {
        if (!card || !match.augOpen || performance.now() < match.augLock) return;
        match.augLock = 1e15;
        const p = match.player, wrap = $('augment-cards-wrap');
        takeAugment(p, card);
        renderAugChips();
        match.augPending = Math.max(0, match.augPending - 1);
        snd('cardPick', null, { tier: card.tier });
        [...wrap.children].forEach((c, i) => c.classList.add(match.augCards[i] === card ? 'picked' : 'gone'));
        setTimeout(() => {
          if (!match.active || match.over) return;
          if (match.augPending > 0) { drawAugCards(rollCards(p, 3)); return; }
          $('augment-modal').classList.add('hidden');
          match.augOpen = false; match.pauses.delete('aug');
          if (p.alive) SK.C.augment(p, TIER_C[card.tier]);
          announce('운명의 카드: ' + card.title + (p.augs[card.id] > 1 ? ' ×' + p.augs[card.id] : ''));
        }, 520);
      }
      function renderAugChips() {
        const p = match.player; if (!p) return;
        const box = $('active-augments'); box.innerHTML = '';
        p.augList.forEach(c => { const n = p.augs[c.id], el = document.createElement('span'); el.className = 'aug-chip t-' + c.tier; el.title = c.title + ' — ' + c.desc; el.appendChild(BioTarot.chip(c)); if (n > 1) el.insertAdjacentHTML('beforeend', '<b>' + n + '</b>'); box.appendChild(el); });
      }

      // =========================================================================
      // 11. 피해·상태이상(CC)·처치
      // =========================================================================
      const NOOPT = {};
      function dealDamage(attacker, target, rawDmg, o) {
        o = o || NOOPT;
        if (!target || !target.alive || match.over) return 0;
        if (target.type && target.prot) {
          if (attacker && attacker.isPlayer && (target._protTxt || 0) < match.time) {
            target._protTxt = match.time + 0.9;
            spawnFloatingText(target.x, 2.8, target.z, '무적! 앞 건물부터', '#9cd8ff', '14px', 'gold');
          }
          return 0;
        }
        if (target.invuln > 0) return 0;
        let dmg = rawDmg;
        if (target.type && match.time > 720) dmg *= 1 + (match.time - 720) / 240;       // 12분이 지나면 건물이 점점 약해져 판이 끝없이 늘어지지 않음
        // 미니언 없이 구조물을 치면 피해 크게 감소 (뒷문 방어)
        if (target.type && attacker && attacker.def && !U[attacker.team].minions.some(m => m.alive && Math.hypot(m.x - target.x, m.z - target.z) < 10)) {
          dmg *= 0.35;
          if (attacker.isPlayer && (target._bdTxt || 0) < match.time) { target._bdTxt = match.time + 1.5; spawnFloatingText(target.x, 3.2, target.z, '미니언 없이 공격: 피해 -65%', '#ffb36b', '13px', 'gold'); }
        }
        if (attacker && attacker.def) {
          if (attacker.team !== match.side) dmg *= DIFF[match.diff].dmg;
          if (attacker.executeBonus && target.def && target.hp < target.maxHp * 0.4) dmg *= 1 + attacker.executeBonus;
        }
        if (!o.trueDmg) {
          const arm = target.arm || 12;
          dmg = dmg * (100 / (100 + arm));
          if (!o.dot) dmg = Math.max(8, dmg);
        }
        if (target.dmgReduce) dmg *= 1 - target.dmgReduce;
        let rem = dmg;
        if (target.shield > 0) {
          const abs = Math.min(target.shield, rem);
          target.shield -= abs; rem -= abs;
        }
        target.hp -= rem;
        if (DEBUG && window.__dmg) { const k = (attacker && attacker.team ? attacker.team : '?') + ':' + (attacker ? (attacker.def ? 'C' : attacker.kind ? 'M' : attacker.type ? 'S' : 'X') : 'N') + '>' + (target.def ? 'C' : target.kind ? 'M' : 'S') + (o.skill ? 's' : o.auto ? 'a' : o.dot ? 'd' : ''); window.__dmg[k] = (window.__dmg[k] || 0) + rem; }
        if (target.def || target.kind) target.flashT = 0.07;
        if (target.isPlayer && rem > target.maxHp * 0.04 && !simFast) { const v = $('hurt'); v.style.opacity = Math.min(1, 0.35 + rem / target.maxHp * 2.5); clearTimeout(v._t); v._t = setTimeout(() => { v.style.opacity = 0; }, 90); if (!o.dot) snd('hurt'); }
        if (attacker && attacker.isPlayer) {
          if (o.dot) {
            target._dotAcc = (target._dotAcc || 0) + dmg;
            if ((target._dotT || 0) <= match.time) { target._dotT = match.time + 0.5; spawnFloatingText(target.x, 1.3, target.z, Math.round(target._dotAcc), '#b0ff6b', '13px'); target._dotAcc = 0; }
          } else if (!simFast) {
            spawnFloatingText(target.x, target.type ? 2.4 : target.kind ? 0.7 : 1.2, target.z, Math.round(dmg) + (o.crit ? '!' : ''), o.crit ? '#ffb02e' : o.skill ? '#7ad0ff' : '#ffa45c', (o.crit ? 26 : Math.min(24, 13 + dmg / 40)).toFixed(0) + 'px', o.crit ? 'crit' : '');
          }
        } else if (target.isPlayer && rem > 1 && !o.dot && !simFast) {
          spawnFloatingText(target.x, 1.7, target.z, '-' + Math.round(rem), '#ff5a5a', Math.min(20, 12 + rem / 30).toFixed(0) + 'px');
        }
        if (attacker && attacker.def) {
          if (attacker.bush >= 0 && !o.dot) attacker.revealT = 1.0;
          attacker.combatT = 3;
          if (target.def && attacker.team !== target.team) {
            target.hits.set(attacker, match.time);
            attacker.harassT = 1.6;
            turretAggro(attacker, target);
          }
          if (attacker.lifesteal > 0 && !o.dot && !o.thorn) { attacker.hp = Math.min(attacker.maxHp, attacker.hp + rem * attacker.lifesteal); if (canSee(attacker) && Math.random() < 0.4) FX.emit(attacker.x, 0.9, attacker.z, { n: 3, cell: 'glow', c: [0xff4a5a, 0xffb0b0], r: 0.4, up: [0.8, 1.8], size: [0.12, 0.22], life: [0.3, 0.6] }); }
        }
        if (target.def) { target.combatT = 3; target.lastHitT = match.time; }
        if (o.auto && target.thorns > 0 && attacker && attacker.alive && (attacker.def || attacker.kind)) dealDamage(target, attacker, target.thorns + target.arm * 0.4, { thorn: true });
        if (o.crit && attacker && (attacker.isPlayer || target.isPlayer)) addShake(0.2);
        if (o.ult && (attacker && attacker.isPlayer || target.isPlayer || nearCam(target, 14))) addShake(0.32);
        if (target.hp <= 0) { target.hp = 0; onDeath(attacker, target); }
        return dmg;
      }

      function applyCC(src, tgt, cc, power) {
        if (!cc || !tgt || !tgt.alive || tgt.type || tgt.invuln > 0) return;
        const C = tgt.cc;
        const dur = ((src && src.ccDur) || 1) * (1 - (tgt.tenacity || 0)) * (tgt.kind === 'super' ? 0.5 : 1);
        const setMax = (k, v) => { if (v > (C[k] || 0)) C.max[k] = v; };
        if (cc.stun) { setMax('stun', cc.stun * dur); C.stun = Math.max(C.stun, cc.stun * dur); }
        if (cc.root) { setMax('root', cc.root * dur); C.root = Math.max(C.root, cc.root * dur); }
        if (cc.silence) { setMax('silence', cc.silence * dur); C.silence = Math.max(C.silence, cc.silence * dur); }
        if (cc.slow) { C.slowPct = C.slowT > 0 ? Math.max(C.slowPct, cc.slow[0]) : cc.slow[0]; if (cc.slow[1] * dur > C.slowT) C.max.slowT = cc.slow[1] * dur; C.slowT = Math.max(C.slowT, cc.slow[1] * dur); }
        if (cc.poison) {
          C.poisonDps = Math.max(C.poisonT > 0 ? C.poisonDps : 0, cc.poison[0] * (power || 1));
          if (cc.poison[1] * dur > C.poisonT) C.max.poisonT = cc.poison[1] * dur;
          C.poisonT = Math.max(C.poisonT, cc.poison[1] * dur); C.poisonSrc = src;
        }
        if ((cc.knock || cc.pull) && src) {
          let dx = tgt.x - src.x, dz = tgt.z - src.z; const d = Math.hypot(dx, dz) || 0.01; dx /= d; dz /= d;
          let dd = cc.knock || 0;
          if (cc.pull) dd = -Math.min(cc.pull, Math.max(0, d - 1.3));
          const T = 0.26;
          C.knockT = T; C.max.knockT = T; C.kvx = dx * dd / T; C.kvz = dz * dd / T; C.pull = !!cc.pull;
          tgt.dash = null;
        }
        if (tgt.def) {
          tgt.ccBy = src && src.def ? src.def.ccFlavor : '';
          if ((cc.stun || cc.root || cc.silence || cc.knock || cc.pull) && canSee(tgt)) snd('cc', tgt);
        }
      }
      const canAct = u => !(u.cc.stun > 0 || u.cc.knockT > 0);
      const canMove = u => canAct(u) && u.cc.root <= 0;
      const canCast = u => canAct(u) && u.cc.silence <= 0;
      function msOf(u) {
        let ms = u.ms;
        if (u.def) {
          if (u.rushTimer > 0) ms += 2.5;
          if (u.kiteT > 0) ms += u.kiteMs;
          if (u.bush >= 0 && u.bushAmbush) ms += 1.5;
        }
        if (u.cc.slowT > 0) ms *= 1 - u.cc.slowPct;
        return ms;
      }
      function clampToBridge(u, pad) {
        pad = pad || 0.6;
        u.x = clamp(u.x, -BRIDGE_HALF_LEN + 1.4, BRIDGE_HALF_LEN - 1.4);
        const b = getBridgeBoundsZ(u.x);
        u.z = clamp(u.z, b.minZ + pad, b.maxZ - pad);
      }
      function updateCC(u, dt) {
        const C = u.cc;
        if (C.stun > 0) C.stun -= dt;
        if (C.root > 0) C.root -= dt;
        if (C.silence > 0) C.silence -= dt;
        if (C.slowT > 0) C.slowT -= dt;
        if (C.knockT > 0) { C.knockT -= dt; u.x += C.kvx * dt; u.z += C.kvz * dt; clampToBridge(u); }
        if (C.poisonT > 0) {
          C.poisonT -= dt; C.poisonTick -= dt;
          if (C.poisonTick <= 0) { C.poisonTick = 0.5; dealDamage(C.poisonSrc, u, C.poisonDps * 0.5, { dot: true, trueDmg: true }); }
        }
      }
      // 머리 위에 보여 줄 가장 강한 상태이상
      function topCC(u) {
        const C = u.cc;
        if (C.stun > 0) return ['stun', C.stun, C.max.stun];
        if (C.knockT > 0) return [C.pull ? 'pull' : 'knock', C.knockT, C.max.knockT];
        if (C.silence > 0) return ['silence', C.silence, C.max.silence];
        if (C.root > 0) return ['root', C.root, C.max.root];
        if (C.slowT > 0) return ['slow', C.slowT, C.max.slowT];
        if (C.poisonT > 0) return ['poison', C.poisonT, C.max.poisonT];
        return null;
      }

      // 부시 은신 · 와드 시야
      function bushAt(x, z) {
        for (let i = 0; i < BUSHES.length; i++) {
          const b = BUSHES[i];
          if (((x - b.x) / b.rx) ** 2 + ((z - b.z) / b.rz) ** 2 <= 1) return i;
        }
        return -1;
      }
      const WARD_R = 4.3;
      const occ = { cell: new Set(), germ: new Set() };
      function computeVision() {
        occ.cell.clear(); occ.germ.clear();
        match.champions.forEach(c => { if (c.alive && c.bush >= 0) occ[c.team].add(c.bush); });
        match.minions.forEach(m => { if (m.alive && m.bush >= 0) occ[m.team].add(m.bush); });
        match.champions.forEach(c => {
          for (const t of ['cell', 'germ']) {
            let v = true;
            if (c.team !== t && c.bush >= 0 && c.revealT <= 0) {
              v = occ[t].has(c.bush);
              if (!v) for (const w of match.wards) if (w.team === t && Math.hypot(w.x - c.x, w.z - c.z) <= WARD_R) { v = true; break; }
            }
            c.vis[t] = v;
          }
        });
      }
      const visibleTo = (u, team) => !u.def || u.team === team || u.vis[team];

      function turretAggro(att, victim) {
        for (const s of match.structures) {
          if (!s.alive || s.type !== 'turret' || s.team !== victim.team) continue;
          if (dist(s, att) <= s.range && dist(s, victim) <= s.range + 2.5) {
            if (s.target !== att) { s.target = att; s.heat = 0; }
            s.aggroLock = 2.5;
          }
        }
      }
      function turretWarn() {
        snd('warn');
        const v = $('danger'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
        announce('포탑이 나를 조준합니다! 사거리 밖으로 피하세요');
      }

      function creditChampion(att, tgt) {
        if (att && att.def) return att;
        let best = null, bt = -1;
        if (tgt.hits) tgt.hits.forEach((t, c) => { if (match.time - t < 10 && t > bt && c.team !== tgt.team) { bt = t; best = c; } });
        return best;
      }
      function onDeath(att, tgt) {
        tgt.alive = false;
        if (tgt.def) champDeath(att, tgt);
        else if (tgt.kind) minionDeath(att, tgt);
        else if (tgt.type) structureDeath(att, tgt);
      }
      function resetQWE(c) { c.cds.q = 0; c.cds.w = 0; c.cds.e = 0; }
      function champDeath(att, v) {
        v.deadT = 0; v.atk = null; v.cast = null; v.buf = null; v.moving = false; v.y = 0; v.flashT = 0; v.anim.stop();
        if (canSee(v) && seenByPlayer(v)) { SK.C.death(v); snd('champDie', v); }
        v.respawnTimer = Math.min(40, 7 + v.level * 1.4 + match.time / 60 * 0.5);
        v.d++; v.dash = null; v.cc = newCC(); v.snowMark = null; v.shield = 0;
        match.champions.forEach(c => { if (c.snowMark && c.snowMark.target === v) c.snowMark = null; if (c.attackTarget === v) c.attackTarget = null; });
        const killer = creditChampion(att, v);
        const kTeam = otherTeam(v.team);
        if (kTeam === 'cell') match.blueKills++; else match.redKills++;
        const shutdown = v.streak >= 3;
        v.streak = 0;
        const assists = [];
        v.hits.forEach((t, c) => { if (c !== killer && c.team === kTeam && match.time - t < 10) assists.push(c); });
        v.hits.clear();
        if (killer) {
          killer.k++; killer.streak++;
          killer.multi = (match.time - killer.multiT < 10) ? killer.multi + 1 : 1;
          killer.multiT = match.time;
          giveGold(killer, 240 + (shutdown ? 150 : 0), v.x, v.z, killer.isPlayer ? '적 챔피언 ' + v.def.name + ' 처치!' + (shutdown ? ' (제압 보너스)' : '') : null);
          giveXp(killer, 60 + v.level * 14);
          if (killer.killRush) { killer.hp = Math.min(killer.maxHp, killer.hp + killer.maxHp * 0.35); killer.rushTimer = 4.0; }
          if (killer.resetOnKill) resetQWE(killer);
        }
        assists.forEach(a => {
          a.a++;
          giveGold(a, 110, v.x, v.z, a.isPlayer ? '어시스트!' : null);
          giveXp(a, 40 + v.level * 8);
          if (a.resetOnKill) resetQWE(a);
        });
        feedAdd(killer || att, v);
        const good = kTeam === match.side;
        const nm = c => c ? c.def.name : '';
        let any = false;
        if (!match.firstBlood) { match.firstBlood = true; queueBanner('퍼스트 블러드!', nm(killer) + ' → ' + v.def.name, '#ff5a5a', 'first'); any = true; }
        if (shutdown) { queueBanner('제압!', nm(killer) + '이(가) ' + v.def.name + '의 연속 처치를 끊었습니다', '#ffb347', 'shutdown'); any = true; }
        if (killer && killer.multi === 2) { queueBanner('더블킬!', nm(killer), '#ffe27a', 'multi'); any = true; }
        else if (killer && killer.multi >= 3) { queueBanner('트리플킬!', nm(killer), '#ff7ad9', 'multi'); any = true; }
        else if (killer && killer.streak === 3) { queueBanner('연속 처치 중!', nm(killer) + ' · 3연속', '#9cf2ff', 'kill'); any = true; }
        else if (killer && killer.streak === 5) { queueBanner('전장의 지배자!', nm(killer) + ' · 5연속', '#ffd23f', 'multi'); any = true; }
        if (match.champions.filter(c => c.team === v.team).every(c => !c.alive)) { queueBanner('에이스!', (good ? '우리' : '상대') + ' 팀이 적을 전멸시켰습니다', '#ffd23f', 'ace'); any = true; }
        if (!any) { if (killer && killer.isPlayer) queueBanner('적을 처치했습니다', v.def.name, '#ffe27a', 'kill'); else if (v.isPlayer) queueBanner('쓰러졌습니다', nm(killer) + '에게 당했습니다', '#ff7a7a', 'slain'); else queueBanner(good ? '적이 쓰러졌습니다' : '아군이 당했습니다', nm(killer) + (killer ? ' → ' : '') + v.def.name, good ? '#8fe4ff' : '#ff8a8a', good ? 'kill' : 'bad'); }
        if (v.isPlayer) showDeath(killer || att);
        if (match.selected === v && v.team !== match.side) match.selected = null;
      }
      function minionDeath(att, m) {
        if (match.selected === m) match.selected = null;
        if (canSee(m)) { const a = att || m, d = Math.hypot(m.x - a.x, m.z - a.z) || 1; match.dying.push(Object.assign({}, m, { dt: 0, kx: (m.x - a.x) / d * 2.6, kz: (m.z - a.z) / d * 2.6, sw: null })); SK.C.minionDie(m); snd('minionDie', m); }
        const kTeam = otherTeam(m.team);
        const gv = m.kind === 'super' ? 90 : m.kind === 'cannon' ? 75 : m.kind === 'melee' ? 35 : 30;
        const xp = m.kind === 'super' ? 90 : m.kind === 'cannon' ? 60 : m.kind === 'melee' ? 30 : 25;
        const lh = att && att.def ? att : null;
        if (lh) { lh.cs++; giveGold(lh, gv, m.x, m.z); }
        U[kTeam].champs.forEach(c => {
          if (Math.hypot(c.x - m.x, c.z - m.z) < 14) {
            giveXp(c, xp);
            if (c !== lh) giveGold(c, 15, c.isPlayer ? m.x : undefined, m.z);
          }
        });
      }
      function structureDeath(att, s) {
        const kTeam = otherTeam(s.team);
        const killer = att && att.def ? att : creditChampion(null, s);
        if (s.laser) s.laser.visible = false;
        if (match.selected === s) match.selected = null;
        s.v.destroy(); s.charge = 0;
        if (!simFast && nearCam(s, 40)) SK.C.structure(s.x, s.z, TCOL[s.team][0], s.type === 'nexus');
        snd(s.type === 'nexus' ? 'nexusFall' : 'towerFall', nearCam(s, 24) ? s : null);
        addShake(nearCam(s) ? 0.55 : 0.12);
        if (s.type === 'nexus') { match.endCam = s; SK.C.structure(s.x, s.z, TCOL[s.team][0], true); gameOver(s.team !== match.side); return; }
        match.champions.forEach(c => { if (c.team === kTeam) { giveGold(c, 110 + (c === killer ? 60 : 0), c.isPlayer ? s.x : undefined, s.z); giveXp(c, 80); } });
        if (kTeam === match.side) match.structKills++;
        const good = kTeam === match.side;
        feedAdd(killer || { kind: 'melee', team: kTeam }, s);
        if (s.type === 'inhib') {
          s.respawnT = 120;
          queueBanner('억제기 파괴!', (good ? '우리 팀 슈퍼 미니언 출격!' : '상대 슈퍼 미니언이 몰려옵니다!') + ' · 120초 뒤 재생성', good ? '#7cf7ff' : '#ff7a8a', 'inhib');
          makeMinion(kTeam, 'super', kTeam === 'cell' ? -49 : 49, 0);
        } else {
          queueBanner('포탑 파괴!', (good ? '우리 팀이 ' : '상대 팀이 ') + s.name + '을(를) 무너뜨렸습니다', good ? '#7cf7ff' : '#ff7a8a', good ? 'tower' : 'bad');
        }
      }

      // =========================================================================
      // 12. 투사체·스킬·소환사 주문·아이템
      // =========================================================================
      const NOFX = pos => ({ mesh: { position: pos }, step() {}, end() {} });
      const canSee = (u, r) => !simFast && nearCam(u, r);
      // o.fx: 보이는 투사체 만들기 함수 (화면 밖·빠른 시험에서는 위치만 계산)
      function fireProjectile(owner, tx, tz, dmg, speed, rad, o) {
        o = o || NOOPT;
        const dx = tx - owner.x, dz = tz - owner.z, len = Math.max(0.01, Math.hypot(dx, dz)), ang = Math.atan2(dx, dz);
        const show = o.fx && canSee(owner, match.camDist * 1.6);
        const fx = show ? o.fx(ang) : NOFX({ x: 0, y: 0, z: 0 });
        const p = fx.mesh.position; p.x = owner.x + (dx/len) * 0.6; p.y = o.y || 0.95; p.z = owner.z + (dz/len) * 0.6;
        if (show && owner.anim && !o.y) { owner.anim.hand('R', _v3); p.x = _v3.x; p.y = Math.max(0.6, _v3.y); p.z = _v3.z; }
        const maxDist = o.maxDist || speed * 0.9;
        match.projectiles.push({
          fx, mesh: fx.mesh, owner, team: owner.team, vx: (dx/len)*speed, vz: (dz/len)*speed, speed, ang,
          dmg, rad, life: o.homing ? 4 : maxDist / speed, y0: p.y,
          homing: o.homing || null, pierce: !!o.pierce, hitSet: o.pierce ? new Set() : null, cc: o.cc || null, power: o.power || 1,
          snow: !!o.snow, skill: !!o.skill, key: o.key, auto: !!o.auto, crit: !!o.crit, trueDmg: !!o.trueDmg, turret: !!o.turret
        });
      }
      function hitProj(pr, u) {
        dealDamage(pr.owner, u, pr.dmg, { skill: pr.skill, auto: pr.auto, crit: pr.crit, trueDmg: pr.trueDmg });
        if (pr.cc) applyCC(pr.owner, u, pr.cc, pr.power);
        if (pr.snow && (u.def || u.kind) && pr.owner.def) {
          pr.owner.snowMark = { target: u, t: 3 };
          if (pr.owner.isPlayer) announce('눈덩이 적중! 3초 안에 F를 다시 누르면 대상에게 돌진합니다');
        }
        if (!canSee(u)) return;
        const p = pr.mesh.position, C = SK.C, tc = TCOL[pr.team];
        if (pr.snow) { C.snowHit(p.x, 0.9, p.z); snd('snowHit', u); }
        else if (pr.turret) { C.tower(u.x, u.z, tc[0], tc[1]); snd('towerHit', u); if (u.isPlayer) addShake(0.3); }
        else if (pr.skill) { SK.hit(pr.owner, pr.key, u.x, u.type ? 1.3 : 0.85, u.z, pr.ang); snd('hit' + pr.key, u, { el: elemOf(pr.owner) }); if (pr.owner.isPlayer || u.isPlayer) addShake(0.1); }
        else if (pr.owner.def) { SK.atkHit(pr.owner, u, pr.crit); snd(pr.crit ? 'crit' : 'atkHit', u, { el: elemOf(pr.owner) }); }
        else { C.hitSmall(p.x, p.y, p.z, tc[0]); snd('minionHit', u); }
      }
      // 영웅마다 다른 소리 재질
      const ELEM = { rbc: 'water', neutrophil: 'metal', macrophage: 'dark', tcell: 'blade', bcell: 'light', platelet: 'cloth', neuron: 'zap', stemcell: 'water', muscle: 'fist', fatcell: 'fist', influenza: 'ice', corona: 'dark', ecoli: 'acid', staph: 'fist', strep: 'chain', salmonella: 'fire', tb: 'stone', hpylori: 'metal', noro: 'crystal', candida: 'spore' };
      const elemOf = c => c && c.def ? ELEM[c.def.id] : 'light';

      function skillPower(ch, key) { return (ch.skillMult[key] || 1) * (1 + (ch.level - 1) * 0.045); }
      function aoeHit(ch, x, z, r, dmg, cc, power, o) {
        const L = U[otherTeam(ch.team)];
        let n = 0;
        for (const arr of [L.champs, L.minions, L.structs]) for (const e of arr) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - x, e.z - z) <= r + (e.type ? 1.2 : 0.3)) {
            dealDamage(ch, e, dmg, o);
            if (cc && !e.type) applyCC(ch, e, cc, power);
            if (canSee(e)) { if (n < 5) SK.hit(ch, o.key || 'q', e.x, e.type ? 1.3 : 0.8, e.z, Math.atan2(e.x - x, e.z - z)); if (!n) snd('hit' + (o.key || 'q'), e, { el: elemOf(ch) }); }
            n++;
          }
        }
        if (n && ch.isPlayer) addShake(o.ult ? 0.4 : 0.16);
        return n;
      }
      function healAllies(ch, r, amt, self) {
        U[ch.team].champs.forEach(a => {
          if (!a.alive || (a === ch && !self) || dist(a, ch) > r) return;
          a.hp = Math.min(a.maxHp, a.hp + amt);
          if (a.isPlayer || (ch.isPlayer && a !== ch)) spawnFloatingText(a.x, 1.6, a.z, '+' + Math.round(amt), '#5dff8f', '15px', 'heal');
          if (canSee(a)) SK.C.healUp(a);
        });
      }

      // 스킬: 시전 시간(windup) 동안 발이 묶였다가 발동. 시전 중에 누른 스킬은 잠깐 기억했다가 이어서 나감(선입력)
      const WINDUP = { proj: 0.2, ult_beam: 0.45, aoe: 0.2, ult_nova: 0.36, dash: 0.05, shield: 0, heal: 0 };
      const BUFFER = 0.45;
      function castSkill(ch, key, targetX, targetZ) {
        if (!ch.alive || match.over) return false;
        const busy = ch.cast || (ch.dash && !ch.dash.soft);
        if (ch.isPlayer && (busy || (ch.cds[key] > 0 && ch.cds[key] < 0.35))) { ch.buf = { key, x: targetX, z: targetZ, t: BUFFER }; return false; }
        if (busy) return false;
        if (ch.cds[key] > 0) { if (ch.isPlayer) snd('error'); return false; }
        if (!canCast(ch)) { if (ch.isPlayer) { announce(ch.cc.silence > 0 ? '침묵 상태! 스킬을 쓸 수 없습니다' : '행동 불가 상태입니다!'); snd('error'); } return false; }
        const sk = ch.def.skills[key];
        if (sk.type === 'dash' && ch.cc.root > 0) { if (ch.isPlayer) { announce('속박 상태! 돌진할 수 없습니다'); snd('error'); } return false; }
        const mpCost = Math.round(sk.mp * ch.mpCostMult);
        if (ch.mp < mpCost) { if (ch.isPlayer) { announce('마나가 부족합니다! (2번 마나 포션 사용)'); snd('error'); } return false; }
        ch.mp -= mpCost;
        const totalCdr = Math.min(0.65, ch.cdr + (ch.skillCdr[key] || 0));
        ch.cds[key] = ch.cdMax[key] = sk.cd * (1 - totalCdr);
        if (ch.atk) { ch.atk = null; ch.atkCd = 0; }              // 평타 준비 중이었다면 취소하고 스킬 먼저
        if (Math.hypot(targetX - ch.x, targetZ - ch.z) > 0.2 && sk.type !== 'shield' && sk.type !== 'heal') ch.rotY = Math.atan2(targetX - ch.x, targetZ - ch.z);
        if (sk.type !== 'shield' && sk.type !== 'heal' && ch.bush >= 0) ch.revealT = 1.0;
        const w = WINDUP[sk.type] || 0, rad = sk.type === 'aoe' || sk.type === 'ult_nova' ? (sk.rad || 3.8) + ch.aoeBonus : 0;
        ch.cast = { key, sk, t: w, x: targetX, z: targetZ, rad, ang: ch.rotY };
        if (!simFast) {
          const dur = sk.type === 'dash' ? 0.5 : w + (key === 'r' ? 0.6 : 0.42);
          ch.anim.play(key, { dur, hit: Math.max(0.12, w / dur) });
          if (seenByPlayer(ch) && nearCam(ch)) { SK.cast(ch, key, sk, { windup: w, rad, ang: ch.rotY }); snd('cast' + key, ch, { el: elemOf(ch), type: sk.type }); }
        }
        if (w <= 0) releaseCast(ch);
        return true;
      }
      function releaseCast(ch) {
        const { key, sk, x, z, rad, ang } = ch.cast; ch.cast = null;
        const mult = skillPower(ch, key), isUlt = key === 'r', cc = sk.cc, o = { skill: true, ult: isUlt, key };
        const shown = !simFast && seenByPlayer(ch) && nearCam(ch);
        const fxFire = () => { if (shown) { SK.fire(ch, key, sk, { rad, ang, windup: 0 }); snd('fire' + key, ch, { el: elemOf(ch), type: sk.type }); } };

        if (sk.type === 'proj') {
          const f = { skill: true, key, cc, power: mult, maxDist: 13, pierce: key === 'q' && ch.qPierce, fx: a => SK.skillProj(ch, key, a) };
          fxFire();
          fireProjectile(ch, ch.x + Math.sin(ang) * 5, ch.z + Math.cos(ang) * 5, (sk.dmg + ch.ad * 0.6) * mult, 20, 0.85, f);
        } else if (sk.type === 'ult_beam') {
          fxFire(); castBeam(ch, sk, ang, (sk.dmg + ch.ad * 0.6) * mult, mult);
        } else if (sk.type === 'dash') {
          let dx = x - ch.x, dz = z - ch.z, len = Math.hypot(dx, dz);
          if (len < 0.3) { dx = Math.sin(ch.rotY); dz = Math.cos(ch.rotY); len = 1; }
          const dd = Math.min(5.6 + ch.dashRange, Math.max(1.5, len));
          const end = { x: ch.x + (dx / len) * dd, z: ch.z + (dz / len) * dd };
          clampToBridge(end, 0.7); pushOutOfStructs(end, 0.5);
          const dm = (sk.dmg + ch.ad * 0.5) * mult * ch.dashMult;
          ch.moveTarget = null;
          ch.dash = { tx: end.x, tz: end.z, spd: 24, t: 0.6, key, onEnd: () => {
            if (canSee(ch) && seenByPlayer(ch)) { SK.land(ch, key); snd('land', ch, { el: elemOf(ch) }); }
            aoeHit(ch, ch.x, ch.z, 3.0 + ch.aoeBonus, dm, cc, mult, o);
          } };
          fxFire();
        } else if (sk.type === 'shield') {
          ch.shield += sk.val * mult; ch.shieldT = 5; fxFire();
          if (cc && cc.ally) U[ch.team].champs.forEach(a => { if (a !== ch && a.alive && dist(a, ch) < 6) { a.shield += sk.val * mult * 0.5; a.shieldT = 5; } });
        } else if (sk.type === 'heal') {
          const v = sk.val * mult; fxFire();
          ch.hp = Math.min(ch.maxHp, ch.hp + v);
          if (ch.isPlayer) spawnFloatingText(ch.x, 1.5, ch.z, '+' + Math.round(v), '#5dff8f', '17px', 'heal');
          if (cc && cc.ally) healAllies(ch, 6, v * 0.6, false);
        } else {
          fxFire();
          aoeHit(ch, ch.x, ch.z, rad, (sk.dmg + ch.ad * 0.55) * mult, cc, mult, o);
          if (cc && cc.ally) healAllies(ch, rad + 1, 120 * mult, true);
        }
      }

      // 직선형 궁극기: 경로 위의 모든 적을 관통
      function castBeam(ch, sk, ang, dmg, mult) {
        const dx = Math.sin(ang), dz = Math.cos(ang), L = 15, W = 1.5, cc = sk.cc, exec = cc && cc.exec, E = U[otherTeam(ch.team)];
        let hits = 0;
        for (const arr of [E.champs, E.minions, E.structs]) for (const e of arr) {
          if (!e.alive) continue;
          const rx = e.x - ch.x, rz = e.z - ch.z, along = rx * dx + rz * dz;
          if (along < -0.6 || along > L) continue;
          if (Math.abs(rx * dz - rz * dx) > W + (e.type ? 1.2 : 0.35)) continue;
          let d = dmg;
          if (exec && e.def && e.hp < e.maxHp * 0.35) d *= 1 + exec;
          dealDamage(ch, e, d, { skill: true, ult: true });
          if (cc && !e.type) applyCC(ch, e, cc, mult);
          if (canSee(e) && hits < 6) SK.hit(ch, 'r', e.x, e.type ? 1.3 : 0.85, e.z, ang);
          hits++;
        }
        if (hits && canSee(ch)) snd('hitr', ch, { el: elemOf(ch) });
        if (ch.isPlayer || (hits && canSee(ch))) addShake(0.4);
      }

      function castSummoner(ch, key, tx, tz) {
        if (!ch.alive || match.over || !canAct(ch)) return;
        if (key === 'd') {
          if (ch.cds.d > 0) { if (ch.isPlayer) snd('error'); return; }
          ch.cds.d = ch.cdMax.d = 26;
          const show = canSee(ch) && seenByPlayer(ch);
          if (show) { SK.C.flashOut(ch.x, ch.z); snd('flash', ch); }
          const dx = tx - ch.x, dz = tz - ch.z, len = Math.max(0.01, Math.hypot(dx, dz)), dd = Math.min(6.4, len);
          ch.x += (dx/len)*dd; ch.z += (dz/len)*dd;
          clampToBridge(ch, 0.7); pushOutOfStructs(ch, 0.45);
          ch.rotY = ch.face = Math.atan2(dx, dz);
          ch.moveTarget = null; ch.dash = null;               // 시전 중인 스킬은 끊기지 않음 (점멸 연계)
          if (ch.cast) ch.cast.ang = Math.atan2(ch.cast.x - ch.x, ch.cast.z - ch.z);
          if (show) SK.C.flashIn(ch.x, ch.z);
        } else if (key === 'f') {
          const mk = ch.snowMark;
          if (mk && mk.t > 0 && mk.target.alive && visibleTo(mk.target, ch.team)) {
            if (ch.cc.root > 0) return;
            const tg = mk.target;
            ch.snowMark = null; ch.invuln = 1.2; ch.moveTarget = null; ch.cast = null;
            ch.dash = { target: tg, spd: 30, t: 1.2, invuln: true, snow: true, onEnd: () => {
              dealDamage(ch, tg, 45 + ch.level * 7 + ch.snowBonus * 0.6, { skill: true });
              if (canSee(tg)) { SK.C.snowHit(tg.x, 0.8, tg.z); snd('snowHit', tg); }
              if (ch.isPlayer) addShake(0.25);
              ch.attackTarget = tg;
            } };
            if (canSee(ch)) { FX.trail(() => ch.dash ? _dv.set(ch.x, 0.7, ch.z) : null, 0x9fe0ff, { c2: 0xffffff, w: 0.8, n: 16 }); snd('snowDash', ch); }
            return;
          }
          if (ch.cds.f > 0) { if (ch.isPlayer) snd('error'); return; }
          ch.cds.f = ch.cdMax.f = 10 * ch.snowCdMult;
          ch.rotY = Math.atan2(tx - ch.x, tz - ch.z);
          if (!simFast) ch.anim.play('toss', { dur: 0.42, hit: 0.3 });
          fireProjectile(ch, tx, tz, 80 + ch.snowBonus, 22, 0.95, { snow: true, skill: true, maxDist: 16, fx: a => SK.missile({ kind: 'snow', c: [0x9fe0ff, 0xffffff], ang: a, s: 1.15, w: 0.34, spin: 11, roll: 1, em: ['snow'] }) });
          if (canSee(ch)) snd('snowThrow', ch);
        }
      }
      const _dv = new THREE.Vector3();

      function placeWard(team, x, z) {
        x = clamp(x, -BRIDGE_HALF_LEN + 2, BRIDGE_HALF_LEN - 2);
        const b = getBridgeBoundsZ(x);
        z = clamp(z, b.minZ + 0.6, b.maxZ - 0.6);
        const grp = new THREE.Group(); grp.position.set(x, 0, z);
        if (!MAT.ward) MAT.ward = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2410 });
        const { merge, M, G } = BioKit;
        grp.add(new THREE.Mesh(geoOf('ward', () => merge([{ g: G.cyl(0.05, 0.09, 0.62, 6), m: M(0, 0.3, 0), c: '#6a4a2a', c2: '#c89a4a' }, { g: G.sph(0.19, 14, 10), m: M(0, 0.78, 0), c: '#ffd35c', c2: '#fff6c8' }, { g: G.sph(0.085, 10, 8), m: M(0, 0.78, 0.14), c: '#1c6a8a' }, { g: G.cone(0.05, 0.2, 5), m: M(-0.16, 0.95, 0, 0, 0, 0.7), c: '#c89a4a' }, { g: G.cone(0.05, 0.2, 5), m: M(0.16, 0.95, 0, 0, 0, -0.7), c: '#c89a4a' }])), MAT.ward));
        grp.visible = team === match.side;          // 상대 와드는 보이지 않음 (투명 와드)
        scene.add(grp);
        if (grp.visible && !simFast) { FX.decal('aim', x, z, WARD_R, 0xffe27a, { life: 1.6 }); FX.ring(x, z, WARD_R, 0xffe27a, { life: 0.7 }); }
        const mine = match.wards.filter(w => w.team === team);
        if (mine.length >= 3) { const old = mine[0]; scene.remove(old.root); match.wards.splice(match.wards.indexOf(old), 1); }
        match.wards.push({ root: grp, team, x, z, life: 45 });
      }
      function useItem(ch, slot, wx, wz) {
        if (!ch || !ch.alive || match.over) return;
        if (slot === 1 && ch.items.hp > 0) {
          ch.items.hp--; const v = Math.round(150 + ch.maxHp * 0.06); ch.hp = Math.min(ch.maxHp, ch.hp + v);
          if (canSee(ch)) { SK.C.healUp(ch); snd('potion', ch); }
          if (ch.isPlayer) spawnFloatingText(ch.x, 1.5, ch.z, '+' + v, '#5dff8f', '16px', 'heal');
        } else if (slot === 2 && ch.items.mp > 0) {
          ch.items.mp--; ch.mp = Math.min(ch.maxMp, ch.mp + 150);
          if (canSee(ch)) { SK.C.mana(ch); snd('potion', ch); }
          if (ch.isPlayer) spawnFloatingText(ch.x, 1.5, ch.z, '+150', '#5ab8ff', '16px', 'heal');
        } else if (slot === 3 && ch.items.ward > 0) {
          ch.items.ward--;
          placeWard(ch.team, wx, wz);
          if (ch.isPlayer) { announce('투명 와드 설치! 45초 동안 주변 부시 안의 적이 보입니다'); snd('ward'); }
        } else if (ch.isPlayer) snd('error');
      }

      // =========================================================================
      // 13. 조작 (우클릭 이동·공격 / 좌클릭 대상 선택 / A+좌클릭 어택땅 / 카메라)
      // =========================================================================
      const keysDown = {};
      const mouse = { x: 0, y: 0, in: false };
      let spaceHeld = false, rightHeld = false, rightDrag = false, aim = null, lastRightCmd = 0, lastPtr = COARSE ? 'touch' : 'mouse';
      let hoverSkill = null;

      function pickUnit(x, z, filter) {
        let best = null, bd = 1e9;
        const test = (u, r) => {
          if (!u.alive || !filter(u)) return;
          const d = Math.hypot(u.x - x, u.z - z);
          if (d < r && d - (u.def ? 0.5 : 0) < bd) { bd = d - (u.def ? 0.5 : 0); best = u; }
        };
        match.champions.forEach(u => { if (seenByPlayer(u)) test(u, 1.35); });
        match.minions.forEach(u => test(u, 0.95));
        match.structures.forEach(u => test(u, u.type === 'nexus' ? 3.2 : 2.4));
        return best;
      }
      function flashRing(x, z, col) {
        const c = IND.click; c.material.color.set(col); c.position.set(x, 0.1, z); c._t = 0; c.visible = true;
      }
      function moveOrder(p, x, z) {
        const tx = clamp(x, -BRIDGE_HALF_LEN + 1.4, BRIDGE_HALF_LEN - 1.4);
        const b = getBridgeBoundsZ(tx);
        const tz = clamp(z, b.minZ + 0.7, b.maxZ - 0.7);
        p.moveTarget = { x: tx, z: tz }; p.attackTarget = null; p.aMovePt = null; p.idleT = 0; p.buf = null;
        if (!rightDrag) flashRing(tx, tz, 0x4cff9c);
      }
      // 우클릭(터치는 탭): 적이면 공격, 아니면 이동
      function smartCommand() {
        const p = match.player; if (!p || !p.alive) return;
        const cw = match.cursorWorld;
        const enemy = pickUnit(cw.x, cw.z, u => u.team !== p.team);
        if (enemy) {
          p.attackTarget = enemy; p.moveTarget = null; p.aMovePt = null;
          flashRing(enemy.x, enemy.z, 0xff4a4a);
          if (lastPtr === 'touch') match.selected = enemy;
        } else moveOrder(p, cw.x, cw.z);
      }
      // A + 좌클릭: 커서에서 가장 가까운 적을 공격 (없으면 그곳까지 공격하며 이동)
      function attackMoveCommand() {
        const p = match.player; if (!p || !p.alive) return;
        const cw = match.cursorWorld;
        let best = null, bd = 7;
        const E = U[otherTeam(p.team)];
        for (const arr of [E.champs, E.minions, E.structs]) for (const u of arr) {
          if (!u.alive || !visibleTo(u, p.team) || (u.type && u.prot)) continue;
          const d = Math.hypot(u.x - cw.x, u.z - cw.z);
          if (d < bd) { bd = d; best = u; }
        }
        if (best) { p.attackTarget = best; p.moveTarget = null; p.aMovePt = null; flashRing(best.x, best.z, 0xff4a4a); }
        else { moveOrder(p, cw.x, cw.z); p.aMovePt = { x: p.moveTarget.x, z: p.moveTarget.z }; flashRing(cw.x, cw.z, 0xff9b3d); }
      }
      function selectAt() {
        const cw = match.cursorWorld;
        match.selected = pickUnit(cw.x, cw.z, () => true);
      }
      // 터치는 커서가 없으므로 사거리 안 가장 가까운 적을 자동 조준
      function autoAim(p, range) {
        let best = null, bd = 1e9;
        const E = U[otherTeam(p.team)];
        const consider = (u, pen) => { if (!u.alive || !visibleTo(u, p.team)) return; const d = dist(u, p) + pen; if (d - pen <= range && d < bd) { bd = d; best = u; } };
        E.champs.forEach(u => consider(u, 0));
        if (!best) E.minions.forEach(u => consider(u, 0));
        if (!best && match.selected && match.selected.alive && match.selected.team !== p.team) best = match.selected;
        if (best) return { x: best.x, z: best.z };
        const mt = p.moveTarget;
        if (mt) return { x: mt.x, z: mt.z };
        return { x: p.x + Math.sin(p.rotY) * 5, z: p.z + Math.cos(p.rotY) * 5 };
      }
      const SKILL_RANGE = { proj: 13, ult_beam: 15, dash: 8, aoe: 4, ult_nova: 6, shield: 2, heal: 2 };
      function aimFor(p, key) {
        if (lastPtr !== 'touch') return { x: match.cursorWorld.x, z: match.cursorWorld.z };
        let r = 10;
        if (key === 'd') { const mt = p.moveTarget; return mt ? { x: mt.x, z: mt.z } : { x: p.x + Math.sin(p.rotY) * 6, z: p.z + Math.cos(p.rotY) * 6 }; }
        if (key === 'f') r = 15;
        else if (p.def.skills[key]) { const sk = p.def.skills[key]; r = SKILL_RANGE[sk.type] + (sk.rad || 0); }
        return autoAim(p, r);
      }
      function playerSkill(k) {
        const p = match.player; if (!p || match.paused || match.over) return;
        const a = aimFor(p, k);
        if (k === 'd' || k === 'f') castSummoner(p, k, a.x, a.z);
        else castSkill(p, k, a.x, a.z);
      }

      function bindGameInputs() {
        const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
        const dom = renderer.domElement;
        dom.addEventListener('contextmenu', e => e.preventDefault());

        const updateCursorWorld = (e) => {
          const r = dom.getBoundingClientRect();
          ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
          ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
          raycaster.setFromCamera(ndc, camera);
          if (raycaster.ray.intersectPlane(clickPlane, _v3)) match.cursorWorld.copy(_v3);
        };
        dom.addEventListener('pointermove', (e) => {
          mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true;
          if (e.pointerType !== 'touch') lastPtr = 'mouse';
          updateCursorWorld(e);
          if (e.pointerType !== 'touch' && match.active && !match.over) {     // 마우스를 올린 대상 강조 + 커서 바꾸기
            const u = pickUnit(match.cursorWorld.x, match.cursorWorld.z, () => true);
            match.hover = u; const cur = match.aMove ? 'amove' : u && u.team !== match.side ? 'foe' : ''; if (dom._c !== cur) { dom._c = cur; dom.dataset.cur = cur; }
          }
          if (rightHeld && match.active && !match.paused && !match.over) {
            const now = performance.now();
            if (now - lastRightCmd > 90) { lastRightCmd = now; rightDrag = true; smartCommand(); rightDrag = false; }
          }
        });
        dom.addEventListener('pointerdown', (e) => {
          lastPtr = e.pointerType === 'touch' ? 'touch' : 'mouse';
          if (!match.active || match.paused || match.over) return;
          updateCursorWorld(e);
          if (e.pointerType === 'touch') { smartCommand(); return; }
          if (e.button === 2) { match.aMove = false; rightHeld = true; lastRightCmd = performance.now(); smartCommand(); }
          else if (e.button === 0) {
            if (match.aMove) { attackMoveCommand(); match.aMove = false; }
            else selectAt();
          }
        });
        window.addEventListener('pointerup', (e) => { if (e.button === 2 || e.pointerType === 'touch') rightHeld = false; });
        document.addEventListener('mouseleave', () => { mouse.in = false; });
        window.addEventListener('blur', () => { mouse.in = false; spaceHeld = false; rightHeld = false; for (const k in keysDown) keysDown[k] = false; showScore(false); });
        dom.addEventListener('wheel', (e) => {
          e.preventDefault();
          match.userZoom = true; match.camZoom = Math.max(11, Math.min(34, match.camZoom + e.deltaY * 0.012));
        }, { passive: false });

        window.addEventListener('keydown', (e) => {
          const tg = e.target;
          if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
          if (!match.active) return;
          if (e.key === 'Tab') { e.preventDefault(); showScore(true); return; }
          if (match.over) return;
          const k = e.key.toLowerCase();
          if (e.key === 'Escape') {
            if (match.aMove) { match.aMove = false; return; }
            if (!$('shop-modal').classList.contains('hidden')) { toggleShop(); return; }
            if (!match.augOpen) togglePause();
            return;
          }
          if (match.augOpen) { if (k === '1' || k === '2' || k === '3') chooseAug(match.augCards[+k - 1]); return; }
          if (k === 'p') { toggleShop(); return; }
          if (match.paused) return;
          if (e.key.indexOf('Arrow') === 0) { keysDown[e.key] = true; e.preventDefault(); return; }
          if (e.code === 'Space') { e.preventDefault(); spaceHeld = true; return; }
          const p = match.player;
          if (e.repeat && 'qwerdf'.indexOf(k) >= 0) return;
          if (k === 'q' || k === 'w' || k === 'e' || k === 'r' || k === 'd' || k === 'f') playerSkill(k);
          else if (k === '1' || k === '2' || k === '3') { const a = aimFor(p, 'w'); useItem(p, +k, lastPtr === 'touch' ? p.x + Math.sin(p.rotY) * 3 : match.cursorWorld.x, lastPtr === 'touch' ? p.z + Math.cos(p.rotY) * 3 : match.cursorWorld.z); void a; }
          else if (k === 's') { p.moveTarget = null; p.attackTarget = null; p.aMovePt = null; p.buf = null; p.atk = null; p.idleT = -1.2; }
          else if (k === 'a') { match.aMove = true; dom.dataset.cur = dom._c = 'amove'; }
          else if (k === 'y') toggleCamLock();
          else if (k === 'x') attackMoveCommand();
        });
        window.addEventListener('keyup', (e) => {
          if (e.key === 'Tab') { showScore(false); return; }
          if (e.code === 'Space') spaceHeld = false;
          if (e.key.indexOf('Arrow') === 0) keysDown[e.key] = false;
        });

        ['q','w','e','r','d','f'].forEach(k => {
          const el = $('slot-' + k);
          el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hoverSkill = k; showTip(k, el); } });
          el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { hoverSkill = null; hideTip(); } });
          // 터치: 누른 채 끌면 방향을 정하고, 손을 떼면 시전. 그냥 톡 누르면 가까운 적을 자동 조준
          el.addEventListener('pointerdown', (e) => {
            if (e.pointerType !== 'touch') { if (e.button === 0) { lastPtr = 'mouse'; playerSkill(k); } return; }
            e.preventDefault(); lastPtr = 'touch'; el.setPointerCapture(e.pointerId);
            const r = el.getBoundingClientRect(); aim = { k, id: e.pointerId, x0: r.left + r.width / 2, y0: r.top + r.height / 2, dx: 0, dy: 0, on: false }; el.classList.add('press');
          });
          el.addEventListener('pointermove', (e) => { if (!aim || aim.id !== e.pointerId) return; aim.dx = e.clientX - aim.x0; aim.dy = e.clientY - aim.y0; if (Math.hypot(aim.dx, aim.dy) > 22) aim.on = true; });
          const up = (e, ok) => { if (!aim || aim.id !== e.pointerId) return; const a = aim; el.classList.remove('press'); if (ok) { const p = match.player; if (p && !match.paused && !match.over) { const t = a.on && Math.hypot(a.dx, a.dy) > 18 ? aimPoint(p, a) : aimFor(p, k); if (k === 'd' || k === 'f') castSummoner(p, k, t.x, t.z); else castSkill(p, k, t.x, t.z); } } aim = null; };
          el.addEventListener('pointerup', e => up(e, true)); el.addEventListener('pointercancel', e => up(e, false));
        });
        bindTouchPad();
        [1, 2, 3].forEach(n => {
          const el = $('item-' + n);
          el.addEventListener('click', () => { const p = match.player; if (!p || match.paused) return; useItem(p, n, lastPtr === 'touch' ? p.x + Math.sin(p.rotY) * 3 : match.cursorWorld.x, lastPtr === 'touch' ? p.z + Math.cos(p.rotY) * 3 : match.cursorWorld.z); });
        });

        $('btn-toggle-shop').addEventListener('click', toggleShop);
        $('btn-close-shop').addEventListener('click', toggleShop);
        document.querySelectorAll('.buy-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const p = match.player; if (!p) return;
            const type = btn.getAttribute('data-buy');
            const cost = type === 'ward' ? 75 : 50;
            if (p.gold < cost) { announce('골드가 부족합니다!'); snd('error'); return; }
            p.gold -= cost; p.items[type]++;
            snd('buy');
            $('shop-gold').textContent = Math.floor(p.gold) + 'G';
          });
        });
        $('btn-cam-lock').addEventListener('click', toggleCamLock);
        const sndBtn = () => { $('btn-sound').innerHTML = '<i data-ic="' + (soundOn ? 'speaker' : 'mute') + '"></i>'; $('pm-sound').textContent = '소리: ' + (soundOn ? '켜짐' : '꺼짐'); if (window.BioSound) BioSound.mute(!soundOn); };
        const toggleSound = () => { soundOn = !soundOn; try { localStorage.setItem('bioAramSound', soundOn ? '1' : '0'); } catch (e) {} sndBtn(); };
        sndBtn();
        $('btn-sound').addEventListener('click', toggleSound);
        $('pm-sound').addEventListener('click', toggleSound);
        $('btn-score').addEventListener('click', () => showScore($('scoreboard').classList.contains('hidden')));
        $('scoreboard').addEventListener('click', () => { if (COARSE) showScore(false); });
        $('btn-pause').addEventListener('click', () => togglePause());
        $('pm-resume').addEventListener('click', () => togglePause(false));
        $('pm-lobby').addEventListener('click', backToLobby);
        $('btn-play-again').addEventListener('click', backToLobby);
        $('btn-reroll').addEventListener('click', () => {
          if (match.rerolls <= 0 || !match.augOpen) return;
          match.rerolls--;
          drawAugCards(rollCards(match.player, 3));
          snd('reroll');
        });
        document.addEventListener('visibilitychange', () => {
          if (document.hidden && match.active && !match.over && !match.paused) togglePause(true);
        });

        // 미니맵: 대각선 지도 좌표를 정확히 되돌려 계산
        //  우클릭·터치 → 그 지점으로 이동 / 좌클릭 → 카메라가 고정이면 이동, 풀려 있으면 그 지점으로 카메라 이동
        const mm = $('minimap-canvas');
        mm.addEventListener('contextmenu', e => e.preventDefault());
        let mmDrag = false;
        const mmPoint = (e) => {
          const r = mm.getBoundingClientRect();
          return m2w((e.clientX - r.left) * (MMW / r.width), (e.clientY - r.top) * (MMH / r.height));
        };
        mm.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (!match.active || match.over) return;
          const [wx, wz] = mmPoint(e);
          const p = match.player;
          if (e.button === 0 && e.pointerType !== 'touch' && !match.camLocked) {
            match.camPos.set(clamp(wx, -BRIDGE_HALF_LEN, BRIDGE_HALF_LEN), 0, clamp(wz, -10, 10)); mmDrag = true;
            mm.setPointerCapture && mm.setPointerCapture(e.pointerId);
            return;
          }
          if (!p || !p.alive || match.paused) return;
          moveOrder(p, wx, wz);
        });
        mm.addEventListener('pointermove', (e) => { if (mmDrag) { const [wx, wz] = mmPoint(e); match.camPos.set(clamp(wx, -BRIDGE_HALF_LEN, BRIDGE_HALF_LEN), 0, clamp(wz, -10, 10)); } });
        mm.addEventListener('pointerup', () => { mmDrag = false; });
      }

      // 터치 전용: 왼쪽 이동 막대, 오른쪽 공격 단추 (이동하면서 누르고 있으면 알아서 치고 빠지기)
      const pad = { on: false, x: 0, z: 0, atk: false, tap: 0 };
      const toWorld = (sx, sy) => { const y = match.camYaw; return { x: Math.cos(y) * sx + Math.sin(y) * sy, z: -Math.sin(y) * sx + Math.cos(y) * sy }; };   // sy: 아래쪽이 +
      function aimPoint(p, a) { const L = Math.hypot(a.dx, a.dy) || 1, w = toWorld(a.dx / L, a.dy / L), r = skillReach(p, a.k) * Math.min(1, L / 78); return { x: p.x + w.x * r, z: p.z + w.z * r }; }
      function skillReach(p, k) { if (k === 'd') return 6.4; if (k === 'f') return 16; const sk = p.def.skills[k]; return sk.type === 'proj' ? 13 : sk.type === 'ult_beam' ? 15 : sk.type === 'dash' ? 5.6 + p.dashRange : (sk.rad || 3.8) + p.aoeBonus; }
      function bindTouchPad() {
        const st = $('stick'), nub = $('stick-nub'); let id = null;
        const mv = e => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = e.clientX - r.left - R, y = e.clientY - r.top - R; const l = Math.hypot(x, y) || 1, k = Math.min(1, R * 0.62 / l); x *= k; y *= k; nub.style.transform = 'translate(' + x + 'px,' + y + 'px)'; pad.on = l > 9; if (pad.on) { const w = toWorld(x / (l * k), y / (l * k)); pad.x = w.x; pad.z = w.z; } };
        st.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; st.setPointerCapture(id); lastPtr = 'touch'; mv(e); });
        st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
        const end = e => { if (e.pointerId !== id) return; id = null; if (pad.on && match.player) match.player.moveTarget = null; pad.on = false; nub.style.transform = ''; };
        st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
        const at = $('btn-atk');
        at.addEventListener('pointerdown', e => { e.preventDefault(); at.setPointerCapture(e.pointerId); pad.atk = true; pad.tap = 0.5; at.classList.add('press'); lastPtr = 'touch'; });
        const au = () => { pad.atk = false; at.classList.remove('press'); }; at.addEventListener('pointerup', au); at.addEventListener('pointercancel', au);
      }
      function padTarget(p) {
        const E = U[otherTeam(p.team)]; let best = null, bs = 1e9;
        for (const [L, pen] of [[E.champs, -4], [E.minions, 0], [E.structs, 1]]) for (const u of L) { if (!u.alive || !visibleTo(u, p.team) || (u.type && u.prot)) continue; const d = dist(u, p) - (u.type ? u.r : 0.3); if (d > p.range + 3) continue; const s = d + pen + (u === p.attackTarget ? -1 : 0) + (u.hp / u.maxHp); if (s < bs) { bs = s; best = u; } }
        return best;
      }
      function padDrive(p, dt) {
        if (pad.tap > 0) pad.tap -= dt;
        if (!pad.on && !pad.atk && pad.tap <= 0) return;
        const want = pad.atk || pad.tap > 0, tg = want ? padTarget(p) : null;
        if (pad.on) {
          if (tg && (p.atk || (p.atkCd <= 0 && dist(tg, p) <= p.range + (tg.type ? tg.r : 0.3)))) { if (!p.atk) p.attackTarget = tg; p.moveTarget = null; }
          else { p.attackTarget = null; p.aMovePt = null; p.moveTarget = { x: clamp(p.x + pad.x * 3, -BRIDGE_HALF_LEN + 1.4, BRIDGE_HALF_LEN - 1.4), z: p.z + pad.z * 3 }; }
        } else if (tg) { p.attackTarget = tg; p.moveTarget = null; }
        p.idleT = 0;
      }

      function toggleShop() {
        const m = $('shop-modal');
        const opening = m.classList.contains('hidden');
        m.classList.toggle('hidden');
        $('shop-gold').textContent = Math.floor(match.player ? match.player.gold : 0) + 'G';
        snd(opening ? 'open' : 'close');
      }
      function toggleCamLock() {
        match.camLocked = !match.camLocked;
        setT('btn-cam-lock', match.camLocked ? '카메라 고정 (Y)' : '카메라 해제 (Y)');
        if (!match.camLocked) announce('카메라 자유 이동: 화면 가장자리·방향키로 이동, Space를 누르고 있으면 내 챔피언을 따라갑니다');
      }
      function togglePause(force) {
        if (match.over || !match.active) return;
        const on = force == null ? !match.pauses.has('menu') : force;
        if (on) match.pauses.add('menu'); else match.pauses.delete('menu');
        $('pause-menu').classList.toggle('hidden', !on);
      }
      function backToLobby() {
        match.active = false; match.over = true; match.pauses.clear(); match.endT = 0; match.endCam = null;
        if (window.BioSound) BioSound.music('lobby');
        if (rafId) cancelAnimationFrame(rafId); rafId = null;
        clearMatchEntities();
        ['gameover-modal', 'pause-menu', 'scoreboard', 'death-screen', 'augment-modal', 'shop-modal'].forEach(id => $(id).classList.add('hidden'));
        hideTip();
        $('game-screen').classList.add('hidden');
        $('lobby-screen').classList.remove('hidden');
        stage.start(); resetDraft();
      }
      const skillIcon = (id, k) => { const i = CHAMPIONS.findIndex(c => c.id === id) * 4 + 'qwer'.indexOf(k); return 'url(bio-aram/skills.jpg) ' + (i % 10) / 9 * 100 + '% ' + Math.floor(i / 10) / 7 * 100 + '% / 1000% 800%'; };
      function setupPlayerHud() {
        const p = match.player, d = p.def;
        $('hud-portrait').src = faceSrc(d.id);
        ['q','w','e','r'].forEach(k => { $('icon-' + k).style.background = skillIcon(d.id, k); $('mana-' + k).textContent = d.skills[k].mp; });
        const al = $('allies'); al.innerHTML = '';
        match.allies = match.champions.filter(c => c.team === match.side && !c.isPlayer).map(c => { const el = document.createElement('div'); el.className = 'ally'; el.innerHTML = '<div class="al-p"><img src="' + faceSrc(c.def.id) + '" alt=""><b></b><span></span></div><i><u></u></i>'; al.appendChild(el); return { c, el, lv: el.querySelector('b'), t: el.querySelector('span'), hp: el.querySelector('u') }; });
      }
      function skillReady(k) { const el = $('slot-' + k); el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); snd('ready'); }

      // 스킬 툴팁 (스킬명·효과·피해량·쿨타임·마나·상태이상) + 바닥 범위 표시
      const TYPE_NAME = { proj:'투사체 (첫 적중 대상)', dash:'돌진 후 주변 피해', aoe:'내 주변 범위 피해', shield:'보호막', heal:'체력 회복', ult_nova:'궁극기 · 주변 대폭발', ult_beam:'궁극기 · 직선 관통 광선' };
      function ccText(cc) {
        if (!cc) return '';
        const out = [];
        if (cc.stun) out.push('기절 ' + cc.stun + '초');
        if (cc.root) out.push('속박 ' + cc.root + '초');
        if (cc.silence) out.push('침묵 ' + cc.silence + '초');
        if (cc.slow) out.push('둔화 ' + Math.round(cc.slow[0] * 100) + '% ' + cc.slow[1] + '초');
        if (cc.knock) out.push('밀치기 ' + cc.knock + 'm');
        if (cc.pull) out.push('끌어당김 ' + cc.pull + 'm');
        if (cc.poison) out.push('중독 초당 ' + cc.poison[0] + ' × ' + cc.poison[1] + '초');
        if (cc.exec) out.push('체력 35% 이하 적에게 피해 +' + Math.round(cc.exec * 100) + '%');
        if (cc.ally) out.push('주변 아군에게도 적용');
        return out.join(' · ');
      }
      function showTip(k, el) {
        const p = match.player; if (!p) return;
        const tip = $('skill-tip');
        let html = '';
        if (k === 'd') html = '<div class="tt-h"><b>D · 점멸</b><span>소환사 주문</span></div><div>커서 방향으로 최대 6.4m 순간이동</div><div class="tt-m">쿨타임 26초</div>';
        else if (k === 'f') html = '<div class="tt-h"><b>F · 표식 눈덩이</b><span>소환사 주문</span></div><div>눈덩이를 던져 맞히면 3초간 <b>표식</b>. 표식이 있는 동안 F를 다시 누르면 대상에게 <b>무적 고속 돌진</b> 후 추가 피해 ' + Math.round(45 + p.level * 7 + p.snowBonus * 0.6) + '</div><div class="tt-m">투사체 피해 ' + Math.round(80 + p.snowBonus) + ' · 사거리 16 · 쿨타임 ' + (10 * p.snowCdMult).toFixed(1) + '초</div>';
        else {
          const sk = p.def.skills[k], mult = skillPower(p, k);
          const cdr = Math.min(0.65, p.cdr + (p.skillCdr[k] || 0));
          let body = '';
          if (sk.type === 'shield') body = '보호막 <b>' + Math.round(sk.val * mult) + '</b> (5초)';
          else if (sk.type === 'heal') body = '체력 <b>' + Math.round(sk.val * mult) + '</b> 회복';
          else {
            const ratio = sk.type === 'dash' ? 0.5 : sk.type === 'aoe' || sk.type === 'ult_nova' ? 0.55 : 0.6;
            const dm = (sk.dmg + p.ad * ratio) * mult * (sk.type === 'dash' ? p.dashMult : 1);
            body = '피해 <b>' + Math.round(dm) + '</b> <small>(기본 ' + sk.dmg + ' + 공격력 ' + Math.round(ratio * 100) + '%)</small>';
          }
          const rng = sk.type === 'proj' ? '사거리 13' : sk.type === 'ult_beam' ? '길이 15 · 폭 3' : sk.type === 'dash' ? '돌진 ' + (5.6 + p.dashRange).toFixed(1) + 'm · 착지 범위 ' + (3 + p.aoeBonus).toFixed(1) : (sk.type === 'aoe' || sk.type === 'ult_nova') ? '반경 ' + ((sk.rad || 3.8) + p.aoeBonus).toFixed(1) : '자신';
          const cct = ccText(sk.cc);
          html = '<div class="tt-h"><b>' + k.toUpperCase() + ' · ' + sk.name + '</b><span>' + TYPE_NAME[sk.type] + '</span></div>' +
            '<div>' + body + ' · ' + rng + '</div>' +
            (cct ? '<div class="tt-cc">' + cct + (p.def.ccFlavor ? ' <small>(' + p.def.ccFlavor + ')</small>' : '') + '</div>' : '') +
            '<div class="tt-m">쿨타임 ' + (sk.cd * (1 - cdr)).toFixed(1) + '초 · 마나 ' + Math.round(sk.mp * p.mpCostMult) + '</div>';
        }
        tip.innerHTML = html;
        tip.classList.remove('hidden');
        const r = el.getBoundingClientRect();
        const tw = Math.min(300, window.innerWidth - 16);
        tip.style.width = tw + 'px';
        tip.style.left = clamp(r.left + r.width / 2 - tw / 2, 8, window.innerWidth - tw - 8) + 'px';
        tip.style.bottom = (window.innerHeight - r.top + 8) + 'px';
      }
      function hideTip() { $('skill-tip').classList.add('hidden'); }

      function updateIndicators(dt) {
        const p = match.player;
        IND.atk.visible = IND.skill.visible = IND.line.visible = IND.turret.visible = IND.sel.visible = IND.mark.visible = false;
        const ck = IND.click;
        if (ck.visible) { ck._t += dt / 0.42; if (ck._t >= 1) ck.visible = false; else { const e = 1 - (1 - ck._t) * (1 - ck._t); ck.scale.setScalar(1.5 - e * 0.85); ck.rotation.y = e * 0.8; ck.material.opacity = 1 - ck._t * ck._t; } }
        if (!p || match.over) return;
        const put = (m, x, z, r) => { m.visible = true; m.position.x = x; m.position.z = z; m.scale.set(r * 2.04, 1, r * 2.04); };
        if (p.alive && match.aMove) put(IND.atk, p.x, p.z, p.range + 0.3);
        const hk = aim ? aim.k : hoverSkill;
        if (p.alive && hk) {
          const cw = aim ? (aim.on ? aimPoint(p, aim) : aimFor(p, hk)) : match.cursorWorld, ang = Math.atan2(cw.x - p.x, cw.z - p.z), R = skillReach(p, hk);
          const line = (len, w) => { const m = IND.line; m.visible = true; m.position.x = p.x; m.position.z = p.z; m.rotation.y = ang + Math.PI; m.scale.set(w * 1.5, 1, len); };
          const ty = hk === 'd' ? 'dash' : hk === 'f' ? 'proj' : p.def.skills[hk].type;
          if (ty === 'proj') line(R, 1.5); else if (ty === 'ult_beam') line(R, 3);
          else if (ty === 'dash') { put(IND.skill, p.x, p.z, R); line(Math.min(R, Math.max(1.2, Math.hypot(cw.x - p.x, cw.z - p.z))), 1.1); }
          else put(IND.skill, p.x, p.z, ty === 'shield' || ty === 'heal' ? (p.def.skills[hk].cc && p.def.skills[hk].cc.ally ? 6 : 1.3) : R);
        }
        // 가까운 적 포탑 사거리
        let near = null, nd = 1e9;
        for (const s of U[otherTeam(p.team)].structs) {
          if (s.type !== 'turret') continue;
          const d = dist(s, p);
          if (d < s.range + 3.5 && d < nd) { nd = d; near = s; }
        }
        if (near && p.alive) { put(IND.turret, near.x, near.z, near.range); IND.turret.material.opacity = near.target === p ? 0.95 : 0.4; }
        const sel = match.selected;
        if (sel && sel.alive && seenByPlayer(sel)) { put(IND.sel, sel.x, sel.z, sel.type ? sel.r + 0.7 : sel.kind ? 0.6 : 0.85); IND.sel.material.color.set(sel.team === match.side ? 0x7cf7ff : 0xff4a4a); IND.sel.rotation.y += dt; }
        const mk = p.snowMark;
        if (mk && mk.t > 0 && mk.target.alive) { put(IND.mark, mk.target.x, mk.target.z, 1.1 + Math.sin(match.time * 10) * 0.08); IND.mark.rotation.y += dt * 4; }
      }

      // Tab 전적표
      function showScore(on) {
        const el = $('scoreboard');
        if (!match.active && on) return;
        el.classList.toggle('hidden', !on);
        if (on) renderScore();
      }
      function scoreRows(team) {
        return match.champions.filter(c => c.team === team).map(c =>
          '<div class="sb-row' + (c.isPlayer ? ' me' : '') + (c.alive ? '' : ' dead') + '">' +
            '<div class="sb-por"><img src="' + faceSrc(c.def.id) + '" alt=""><span class="sb-lv">' + c.level + '</span></div>' +
            '<div class="sb-nm"><b>' + c.def.name + (c.isPlayer ? ' (나)' : '') + '</b><small>' + CLS_NAME[c.def.cls] + (c.alive ? '' : ' · 부활 ' + Math.ceil(c.respawnTimer) + '초') + '</small></div>' +
            '<div class="sb-kda">' + c.k + ' / ' + c.d + ' / ' + c.a + '</div>' +
            '<div class="sb-cs">' + c.cs + '</div>' +
            '<div class="sb-aug">' + (c.augList.map(a => '<span class="t-' + a.tier + '" title="' + a.title + ' — ' + a.desc + '"><img src="' + BioTarot.chipURL(a) + '" alt="">' + (c.augs[a.id] > 1 ? '<b>' + c.augs[a.id] + '</b>' : '') + '</span>').join('') || '<i>카드 없음</i>') + '</div>' +
          '</div>').join('');
      }
      function renderScore(target) {
        const html = '<div class="sb-team blue"><div class="sb-th"><span>세포 (블루)' + (match.side === 'cell' ? ' · 우리 팀' : '') + '</span><b>' + match.blueKills + '</b></div>' +
          '<div class="sb-head"><span></span><span>챔피언</span><span>K / D / A</span><span>CS</span><span>강화 카드</span></div>' + scoreRows('cell') + '</div>' +
          '<div class="sb-team red"><div class="sb-th"><span>병원균 (레드)' + (match.side === 'germ' ? ' · 우리 팀' : '') + '</span><b>' + match.redKills + '</b></div>' +
          '<div class="sb-head"><span></span><span>챔피언</span><span>K / D / A</span><span>CS</span><span>강화 카드</span></div>' + scoreRows('germ') + '</div>';
        (target || $('sb-body')).innerHTML = html;
        if (!target) $('sb-time').textContent = fmtTime(match.time);
      }
      const fmtTime = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');

      // 사망 화면
      function showDeath(killer) {
        $('death-screen').classList.remove('hidden');
        $('viewport').classList.add('dead');
        $('death-by').textContent = killer && killer.def ? killer.def.name + '에게 처치당했습니다' : killer && killer.type ? '포탑에게 처치당했습니다' : '처치당했습니다';
      }
      function hideDeath() { $('death-screen').classList.add('hidden'); $('viewport').classList.remove('dead'); }

      // =========================================================================
      // 14. 미니언 · 슈퍼 미니언 (그리기는 world.js 인스턴싱, 여기서는 위치·상태만)
      // =========================================================================
      const MR = { melee: 0.36, caster: 0.36, cannon: 0.5, super: 0.72 };
      function makeMinion(team, kind, x, z) {
        const g = 1 + match.time / 60 * 0.07, ga = 1 + match.time / 60 * 0.05;
        const maxHp = (kind === 'super' ? 1500 : kind === 'cannon' ? 220 : kind === 'melee' ? 115 : 75) * g;
        match.minions.push({
          team, kind, x, z, r: MR[kind], face: team === 'cell' ? Math.PI / 2 : -Math.PI / 2, ph: Math.random() * 6, mv: 0, at: 0, fl: 0, hop: 0, lag: 1, sw: null,
          hp: maxHp, maxHp, ad: (kind === 'super' ? 58 : kind === 'cannon' ? 20 : 11) * ga, arm: kind === 'super' ? 30 : 8,
          range: kind === 'super' ? 1.9 : kind === 'melee' ? 1.4 : kind === 'cannon' ? 5 : 4.5, ms: kind === 'super' ? 3.0 : kind === 'cannon' ? 3.3 : 3.6,
          atkCd: 0.2, alive: true, cc: newCC(), bush: -1, target: null, retarget: 0, flashT: 0
        });
      }
      function spawnMinionWave() {
        const form = [
          { kind:'melee', dx:0, dz:-1.4 }, { kind:'melee', dx:0, dz:0 }, { kind:'melee', dx:0, dz:1.4 },
          { kind:'cannon', dx:-1.8, dz:0 }, { kind:'caster', dx:-3.2, dz:-1.1 }, { kind:'caster', dx:-3.2, dz:1.1 }
        ];
        // 억제기 바로 앞에서 출발
        form.forEach(f => ['cell','germ'].forEach(team => makeMinion(team, f.kind, team === 'cell' ? (-47.5 + f.dx) : (47.5 - f.dx), f.dz + 3 * (f.dz >= 0 ? 1 : -1) * 0)));
        // 상대 억제기가 부서져 있으면 그 팀에서 거대 슈퍼 미니언이 함께 출격
        ['cell', 'germ'].forEach(team => { if (inhibDown(otherTeam(team))) makeMinion(team, 'super', team === 'cell' ? -48 : 48, 0); });
      }
      function inhibDown(team) { const s = match.structures.find(x => x.team === team && x.type === 'inhib'); return !!(s && !s.alive); }
      function pickMinionTarget(m) {
        const E = U[otherTeam(m.team)];
        let best = null, bs = 1e9;
        for (const u of E.minions) { if (!u.alive) continue; const d = dist(u, m); if (d < 9.5 && d < bs) { bs = d; best = u; } }
        for (const u of E.champs) {
          if (!u.alive || !visibleTo(u, m.team)) continue;
          const d = dist(u, m);
          if (d >= 9.5) continue;
          const sc = d + 3 - (u.harassT > 0 ? 6 : 0);
          if (sc < bs) { bs = sc; best = u; }
        }
        for (const s of E.structs) { if (!s.alive || s.prot) continue; const d = dist(s, m) - 1.2; if (d < 10 && d + 1 < bs) { bs = d + 1; best = s; } }
        return best;
      }
      const turnTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
      function updateMinions(dt, t) {
        const ms = match.minions;
        for (let i = ms.length - 1; i >= 0; i--) {
          const m = ms[i];
          if (!m.alive) { ms.splice(i, 1); continue; }
          updateCC(m, dt);
          if (!m.alive) continue;
          if (m.flashT > 0) m.flashT -= dt;
          m.bush = bushAt(m.x, m.z);
          m.retarget -= dt; if (m.atkCd > 0) m.atkCd -= dt;
          const tv = m.target, fw = m.team === 'cell' ? 1 : -1;
          if (m.retarget <= 0 || !tv || !tv.alive || (tv.def && !visibleTo(tv, m.team)) || (tv.type && tv.prot)) { m.retarget = 0.45; m.target = pickMinionTarget(m); }
          const tg = m.target;
          let dir = null, moving = false;
          if (!canAct(m)) m.sw = null;
          else if (m.sw) {                                       // 휘두르는 중: 절반 지점에 맞음
            const w = m.sw; w.t += dt / 0.62; dir = Math.atan2(w.tg.x - m.x, w.tg.z - m.z);
            if (!w.done && w.t >= 0.52) {
              w.done = true;
              if (w.tg.alive) {
                if (m.kind === 'melee' || m.kind === 'super') { dealDamage(m, w.tg, m.ad, { auto: true }); if (canSee(m)) { SK.C.hitSmall((m.x + w.tg.x) / 2, 0.7, (m.z + w.tg.z) / 2, TCOL[m.team][0]); snd('minionHit', m); } }
                else fireProjectile(m, w.tg.x, w.tg.z, m.ad, m.kind === 'cannon' ? 13 : 12, 0.55, { homing: w.tg, auto: true, y: m.kind === 'cannon' ? 1 : 0.95, fx: a => SK.missile({ kind: 'orbS', c: TCOL[m.team], ang: a, s: m.kind === 'cannon' ? 1.1 : 0.6, w: 0, em: ['glow'], er: 0.05, halo: 1.6 }) });
              }
            }
            if (w.t >= 1) m.sw = null;
          } else if (tg) {
            const d = dist(tg, m), reach = m.range + (tg.type ? tg.r : 0.3);
            if (d <= reach) {
              dir = Math.atan2(tg.x - m.x, tg.z - m.z);
              if (m.atkCd <= 0) { m.atkCd = m.kind === 'cannon' ? 1.4 : m.kind === 'super' ? 1.2 : 1.05; m.sw = { t: 0, tg, done: false }; }
            } else if (canMove(m)) { const w = steer(m, tg.x, tg.z, tg), sp = msOf(m) * dt; m.x += w.x * sp; m.z += w.z * sp; dir = Math.atan2(w.x, w.z); moving = true; }
          } else if (canMove(m)) { const w = steer(m, m.x + fw * 6, m.z * 0.7, null), sp = msOf(m) * dt; m.x += w.x * sp; m.z += w.z * sp; dir = Math.atan2(w.x, w.z); moving = true; }
          // 살아 있는 적 구조물은 지나갈 수 없음 (무적 상태여도 막힘)
          for (const s of U[otherTeam(m.team)].structs) {
            if (!s.alive || Math.abs(s.x - m.x) > 6) continue;
            const lim = s.x - fw * (s.r + 0.3);
            if (fw > 0 ? m.x > lim : m.x < lim) { if (Math.abs(s.z - m.z) < 2.4 || s.type !== 'turret') m.x = lim; }
          }
          if (dir !== null) m.face = turnTo(m.face, dir, Math.min(1, dt * 14));
          m.mv += ((moving ? 1 : 0) - m.mv) * Math.min(1, dt * 12);
          if (moving) m.ph += dt * msOf(m) * 3.3 / (m.kind === 'super' ? 1.7 : 1);
          m.at = m.sw ? Math.max(0.001, m.sw.t) : 0; m.fl = m.flashT > 0 ? 1 : 0;
          m.hop = m.cc.knockT > 0 ? Math.sin((1 - m.cc.knockT / 0.26) * Math.PI) * 0.7 : 0;
          m.lag += (Math.min(m.lag, 1) - m.hp / m.maxHp > 0 ? -Math.min(m.lag - m.hp / m.maxHp, dt * 0.9) : m.hp / m.maxHp - m.lag);
        }
        // 서로 겹치지 않게 (같은 팀은 옆으로 비켜서고, 싸우는 미니언은 덜 밀림)
        for (let i = 0; i < ms.length; i++) {
          const a = ms[i]; if (!a.alive) continue;
          for (let j = i + 1; j < ms.length; j++) {
            const b = ms[j]; if (!b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, R = a.r + b.r, d2 = dx * dx + dz * dz;
            if (d2 >= R * R) continue;
            const d = Math.sqrt(d2) || 0.01, push = R - d, wa = a.sw ? 0.2 : 1, wb = b.sw ? 0.2 : 1, s = push / (wa + wb) * 0.6;
            const nx = d2 > 1e-5 ? dx / d : 0, nz = d2 > 1e-5 ? dz / d : (i % 2 ? 1 : -1), side = Math.abs(nz) < 0.2 ? (i % 2 ? 0.5 : -0.5) : 0;
            a.x -= nx * s * wa; a.z -= (nz + side) * s * wa; b.x += nx * s * wb; b.z += (nz + side) * s * wb;
          }
          clampToBridge(a, 0.5);
        }
      }
      function drawMinions(dt) {
        WD.minBegin();
        const px = match.camPos.x, R = match.camDist * 2.2, H = { melee: 1.42, caster: 1.6, cannon: 1.7, super: 2.6 };
        for (const m of match.minions) {
          if (Math.abs(m.x - px) > R) continue;
          WD.minPut(m);
          WD.bar(m.x, H[m.kind] + m.hop, m.z, m.kind === 'super' ? 1.5 : m.kind === 'cannon' ? 1.1 : 0.9, m.hp / m.maxHp, m.lag, m.team === match.side, 0);
        }
        for (let i = match.dying.length - 1; i >= 0; i--) {   // 쓰러지는 미니언: 뒤로 튕겨 넘어지며 사라짐
          const m = match.dying[i]; m.dt += dt; const u = m.dt / 0.55;
          if (u >= 1) { match.dying.splice(i, 1); continue; }
          m.tilt = -Math.min(1, u * 2.2) * 1.45; m.hop = Math.sin(Math.min(1, u * 1.6) * Math.PI) * 0.35; m.x += m.kx * dt * (1 - u); m.z += m.kz * dt * (1 - u); m.scale = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1; m.fl = u < 0.12 ? 1 : 0; m.at = 0; m.mv = 0;
          WD.minPut(m);
        }
        for (const s of match.structures) {
          if (!s.alive || Math.abs(s.x - px) > R) continue;
          const r = s.hp / s.maxHp; s.lag += s.lag > r ? -Math.min(s.lag - r, dt * 0.25) : r - s.lag;
          WD.bar(s.x, s.type === 'turret' ? 5.0 : s.type === 'nexus' ? 5.4 : 3.3, s.z, s.type === 'nexus' ? 3.2 : 2.4, r, s.lag, s.team === match.side, Math.round(s.maxHp / 500));
        }
        WD.minEnd();
      }

      // =========================================================================
      // 15. 구조물 (보호막·억제기 재생성·포탑 어그로·경고 레이저)
      // =========================================================================
      function updateStructures(dt, t) {
        for (const s of match.structures) {
          if (!simFast) s.v.tick(dt, t, s.charge);
          if (!s.alive) {
            if (s.type === 'inhib' && s.respawnT > 0) {
              s.respawnT -= dt;
              if (s.respawnT <= 0) {
                s.alive = true; s.hp = s.maxHp; s.lag = 1; s.v.revive();
                if (canSee(s)) SK.C.portal(s.x, s.z, TCOL[s.team][0]);
                queueBanner('억제기 재생성', (s.team === match.side ? '우리' : '상대') + ' 억제기가 다시 살아났습니다', '#c9a2ff', 'inhibUp');
              }
            }
            continue;
          }
          s.prot = U[s.team].structs.some(o => o.alive && o.tier < s.tier);
          s.v.dome.visible = s.prot;
          if (s.type !== 'turret') continue;
          s.atkCd -= dt; s.aggroLock -= dt;
          const ok = u => u && u.alive && dist(u, s) <= s.range && visibleTo(u, s.team) && !(u.invuln > 0);
          if (!ok(s.target)) {
            s.target = null;
            let best = null, bd = 1e9;
            const E = U[otherTeam(s.team)];
            for (const u of E.minions) { if (!ok(u)) continue; const d = dist(u, s); if (d < bd) { bd = d; best = u; } }
            if (!best) for (const u of E.champs) { if (!ok(u)) continue; const d = dist(u, s); if (d < bd) { bd = d; best = u; } }
            s.target = best;
          }
          const tg = s.target;
          if (tg && tg.isPlayer && s.prevTarget !== tg) turretWarn();
          s.prevTarget = tg;
          s.charge = tg ? clamp(1 - s.atkCd / 0.6, 0, 1) : 0;
          // 붉은 조준 광선 (챔피언을 노릴 때)
          if (tg && tg.def && seenByPlayer(tg)) {
            s.laser.visible = true;
            s.laser.position.set(s.x, s.v.muzzle, s.z);
            s.laser.lookAt(tg.x, 0.9, tg.z);
            const w = (tg.isPlayer ? 1.3 : 0.8) + Math.sin(t * 22) * 0.3;
            s.laser.scale.set(w, w, Math.hypot(tg.x - s.x, tg.z - s.z, s.v.muzzle - 0.9));
          } else s.laser.visible = false;
          if (tg && s.atkCd <= 0) {
            s.atkCd = 1.15;
            if (tg.def) { s.heat = s.heatTarget === tg ? Math.min(3, s.heat + 1) : 0; }
            else s.heat = 0;
            s.heatTarget = tg;
            const dmg = tg.def ? (100 + tg.maxHp * 0.07 + match.time / 60 * 5) * (1 + 0.3 * s.heat) : (tg.kind === 'super' ? 90 : tg.maxHp * 0.42);
            const c = TCOL[s.team];
            fireProjectile({ x: s.x, z: s.z, team: s.team }, tg.x, tg.z, dmg, 17, 0.75, { homing: tg, y: s.v.muzzle, turret: true, trueDmg: !tg.def, fx: a => SK.missile({ kind: 'orbS', c, ang: a, s: 1.5 + s.heat * 0.3, w: 0.42, n: 18, em: ['spark', 'glow'], er: 0.02, halo: 1.9 }) });
            if (canSee(s)) { FX.emit(s.x, s.v.muzzle, s.z, { cell: 'star', c: [0xffffff], size: [2.4, 2.4], life: [0.16, 0.16] }); snd('towerShot', s); }
          }
        }
      }

      // =========================================================================
      // 16. AI (포탑 회피 · 유물/부시 매복 · 스킬·눈덩이·점멸 · 와드)
      // =========================================================================
      function turretDanger(ch, x, z, margin) {
        for (const s of U[otherTeam(ch.team)].structs) {
          if (s.type !== 'turret' || !s.alive) continue;
          if (Math.hypot(s.x - x, s.z - z) > s.range + (margin || 0)) continue;
          if (s.target === ch) return s;
          const tanked = U[ch.team].minions.some(m => m.alive && Math.hypot(m.x - s.x, m.z - s.z) < s.range - 0.4);
          if (!tanked) return s;
        }
        return null;
      }
      function attackSpot(ch, u) {
        const d = dist(u, ch) || 0.01, r = Math.min(d, ch.range);
        return { x: u.x + (ch.x - u.x) / d * r, z: u.z + (ch.z - u.z) / d * r };
      }
      function aiPickTarget(ch, hpR) {
        const E = U[otherTeam(ch.team)];
        let best = null, bs = 1e9;
        for (const u of E.champs) {
          if (!u.alive || !visibleTo(u, ch.team)) continue;
          const d = dist(u, ch);
          if (d > ch.range + 6.5) continue;
          const uR = u.hp / u.maxHp;
          const sp = attackSpot(ch, u);
          if (turretDanger(ch, sp.x, sp.z, 0.5) && !(uR < 0.15 && hpR > 0.65)) continue;
          const sc = d - (1 - uR) * 6 - 1.5;
          if (sc < bs) { bs = sc; best = u; }
        }
        for (const u of E.minions) {
          if (!u.alive) continue;
          const d = dist(u, ch);
          if (d > ch.range + 4.5) continue;
          const sp = attackSpot(ch, u);
          if (turretDanger(ch, sp.x, sp.z, 0.3)) continue;
          let sc = d + 2.5;
          if (u.hp < ch.ad * 1.05) sc -= 2.5;
          if (sc < bs) { bs = sc; best = u; }
        }
        for (const s of E.structs) {
          if (!s.alive || s.prot) continue;
          const d = dist(s, ch) - 1.4;
          if (d > ch.range + 4) continue;
          if (s.type === 'turret' && turretDanger(ch, s.x, s.z, 0)) continue;
          const sc = d + 1.2;
          if (sc < bs) { bs = sc; best = s; }
        }
        return best;
      }
      function lead(ch, u, spd) {
        const t = Math.min(0.7, dist(u, ch) / (spd || 19));
        return { x: u.x + (u.vx || 0) * t, z: u.z + (u.vz || 0) * t };
      }
      function aiSkills(ch, tg, D, hpR) {
        if (!canCast(ch) || ch.dash) return;
        if (Math.random() > D.skill) return;
        const S = ch.def.skills;
        const champ = tg && tg.def ? tg : null;
        const d = tg ? dist(tg, ch) : 99;
        const E = U[otherTeam(ch.team)];
        const countIn = (arr, r) => arr.reduce((n, u) => n + (u.alive && visibleTo(u, ch.team) && dist(u, ch) <= r ? 1 : 0), 0);
        for (const key of ['r', 'q', 'e', 'w']) {
          if (ch.cds[key] > 0) continue;
          const sk = S[key];
          if (ch.mp < sk.mp * ch.mpCostMult) continue;
          let go = false, aim = tg ? { x: tg.x, z: tg.z } : { x: ch.x, z: ch.z };
          if (sk.type === 'proj') { if (tg && d < 12.5 && (champ || key === 'q')) { go = true; aim = lead(ch, tg, 19); } }
          else if (sk.type === 'ult_beam') { if (champ && d < 14) { go = true; aim = lead(ch, tg, 60); } }
          else if (sk.type === 'dash') {
            if (champ) go = d < 5.6 + ch.dashRange + 2 && d > 1.6 && hpR > 0.35 && !turretDanger(ch, tg.x, tg.z, 0.5);
            else go = tg && key !== 'r' && countIn(E.minions, 4) >= 3 && d < 6;
          } else if (sk.type === 'aoe' || sk.type === 'ult_nova') {
            const r = (sk.rad || 3.8) + ch.aoeBonus;
            const n = countIn(E.champs, r);
            if (key === 'r') go = n >= 2 || (n >= 1 && champ && champ.hp / champ.maxHp < 0.55);
            else go = n >= 1 || countIn(E.minions, r) >= 3;
          } else if (sk.type === 'shield') go = hpR < 0.8 && match.time - ch.lastHitT < 1.2;
          else if (sk.type === 'heal') go = hpR < 0.6 || (sk.cc && sk.cc.ally && U[ch.team].champs.some(a => a.alive && a !== ch && dist(a, ch) < 6 && a.hp / a.maxHp < 0.5));
          if (go && castSkill(ch, key, aim.x, aim.z)) return;
        }
        // 눈덩이: 던지기 → 표식이 있고 유리하면 돌진
        if (champ && ch.cds.f <= 0 && !ch.snowMark && d < 13 && d > 3 && Math.random() < 0.3) { const a = lead(ch, champ, 22); castSummoner(ch, 'f', a.x, a.z); return; }
        const mk = ch.snowMark;
        if (mk && mk.target.def && hpR > 0.5 && mk.target.hp / mk.target.maxHp < 0.55 && !turretDanger(ch, mk.target.x, mk.target.z, 0.5)) { castSummoner(ch, 'f'); return; }
        // 점멸로 마무리
        if (champ && ch.cds.d <= 0 && champ.hp < champ.maxHp * 0.15 && d > ch.range && d < ch.range + 5.5 && hpR > 0.4 && Math.random() < 0.5 && !turretDanger(ch, tg.x, tg.z, 0.5)) castSummoner(ch, 'd', tg.x, tg.z);
      }
      function aiLanePos(ch, fw) {
        const A = U[ch.team], E = U[otherTeam(ch.team)];
        let front = -1e9;
        for (const m of A.minions) if (m.alive) front = Math.max(front, m.x * fw);
        let own = -1e9;
        for (const s of A.structs) if (s.alive && s.type === 'turret') own = Math.max(own, s.x * fw);
        let tx = front > -1e8 ? front - (ch.def.attackType === 'ranged' ? 3.2 : 1.4) : own + 3;
        for (const s of E.structs) {
          if (!s.alive || s.type !== 'turret') continue;
          const tanked = A.minions.some(m => m.alive && Math.hypot(m.x - s.x, m.z - s.z) < s.range - 0.4);
          if (!tanked) tx = Math.min(tx, s.x * fw - (s.range + 1.3));
        }
        // 부활 직후 본진이면 포털로 빠르게 복귀
        const inBase = ch.x * fw < -59;
        if (inBase && tx > -40) {
          const pt = match.portals.find(p => p.team === ch.team);
          if (pt) return { x: pt.x, z: pt.z };
        }
        const z = (ch.slot - 1) * 2.0 + Math.sin(match.time * 0.4 + ch.slot) * 0.8;
        return { x: tx * fw, z };
      }
      function nearestBush(ch, fw, maxD, ahead) {
        let best = null, bd = maxD;
        BUSHES.forEach((b, i) => {
          if (ahead != null && b.x * fw > ch.x * fw + ahead) return;
          const d = Math.hypot(b.x - ch.x, b.z - ch.z);
          if (d < bd) { bd = d; best = { b, i }; }
        });
        return best;
      }
      function aiRetreat(ch, threats, hpR, fw, homeX) {
        ch.attackTarget = null;
        // 궁지에 몰리면 돌진·점멸로 탈출
        const close = threats.find(u => dist(u, ch) < 4);
        if (close && hpR < 0.25) {
          const S = ch.def.skills;
          const dk = ['q', 'w', 'e'].find(k => S[k].type === 'dash' && ch.cds[k] <= 0 && ch.mp >= S[k].mp * ch.mpCostMult);
          if (dk && canCast(ch)) castSkill(ch, dk, ch.x - fw * 6, ch.z);
          else if (ch.cds.d <= 0) castSummoner(ch, 'd', ch.x - fw * 7, ch.z);
        }
        const S = ch.def.skills;
        ['w', 'q', 'e'].forEach(k => { const sk = S[k]; if ((sk.type === 'heal' || sk.type === 'shield') && ch.cds[k] <= 0 && ch.mp >= sk.mp * ch.mpCostMult) castSkill(ch, k, ch.x, ch.z); });
        // 마무리할 수 있는 적이 바로 앞이면 반격
        const weak = threats.find(u => u.hp / u.maxHp < 0.15 && dist(u, ch) <= ch.range + 0.5);
        if (weak && hpR > 0.12) { ch.attackTarget = weak; ch.moveTarget = null; return; }
        const E = U[otherTeam(ch.team)];
        // 가까운 ATP 회복 유물
        let relic = null, rd = 26;
        for (const r of match.relics) {
          if (!r.ready || r.x * fw > ch.x * fw + 8) continue;
          if (E.champs.some(e => e.alive && visibleTo(e, ch.team) && Math.hypot(e.x - r.x, e.z - r.z) < 4.5)) continue;
          const d = Math.hypot(r.x - ch.x, r.z - ch.z);
          if (d < rd) { rd = d; relic = r; }
        }
        if (relic) { ch.moveTarget = { x: relic.x, z: relic.z }; return; }
        // 부시에 숨어 매복 (근처에 적이 없을 때)
        if (hpR > 0.22 && !threats.some(u => dist(u, ch) < 5.5) && ch.ai.ambushCd <= 0) {
          const nb = nearestBush(ch, fw, 8, 1);
          if (nb) { ch.ai.state = 'ambush'; ch.ai.ambushT = 6; ch.ai.bush = nb; ch.moveTarget = { x: nb.b.x, z: nb.b.z }; return; }
        }
        ch.moveTarget = { x: homeX, z: 0 };
      }
      function aiWard(ch, fw, el) {
        ch.ai.wardT -= el;
        if (ch.ai.wardT > 0 || ch.items.ward <= 0) return;
        const nb = nearestBush(ch, fw, 9);
        if (!nb) return;
        if (match.wards.some(w => w.team === ch.team && Math.hypot(w.x - nb.b.x, w.z - nb.b.z) < 3)) { ch.ai.wardT = 8; return; }
        useItem(ch, 3, nb.b.x, nb.b.z);
        ch.ai.wardT = 50 + Math.random() * 25;
      }
      function aiThink(ch, dt) {
        const ai = ch.ai;
        ai.t -= dt;
        if (ai.ambushCd > 0) ai.ambushCd -= dt;
        if (ai.t > 0) return;
        const D = ch.team === match.side ? DIFF[1] : DIFF[match.diff];
        const el = D.react * (0.75 + Math.random() * 0.5);
        ai.t = el;
        const fw = ch.team === 'cell' ? 1 : -1, homeX = ch.team === 'cell' ? -64 : 64;
        const hpR = ch.hp / ch.maxHp;
        const E = U[otherTeam(ch.team)], A = U[ch.team];
        const threats = E.champs.filter(u => u.alive && visibleTo(u, ch.team) && dist(u, ch) < 9);
        const allies = A.champs.filter(u => u.alive && u !== ch && dist(u, ch) < 9).length;
        const inBase = ch.x * fw < -59;
        if (inBase) { ch.items.hp = Math.max(ch.items.hp, 2); ch.items.mp = Math.max(ch.items.mp, 1); }
        if (hpR < 0.42 && ch.items.hp > 0 && !inBase && ch.combatT > 0) useItem(ch, 1);
        if (ch.mp < ch.maxMp * 0.18 && ch.items.mp > 0 && !inBase) useItem(ch, 2);
        aiWard(ch, fw, el);
        // 상태 전환: 체력이 낮거나 수적으로 불리하면 회복하러
        if (ai.state === 'heal') { if (hpR > 0.85) ai.state = 'lane'; }
        else if (ai.state !== 'ambush' && (hpR < 0.3 || (hpR < 0.45 && threats.length > allies + 1))) ai.state = 'heal';
        // 포탑에 조준당하면 즉시 사거리 밖으로
        const aimed = E.structs.find(s => s.alive && s.type === 'turret' && s.target === ch);
        if (aimed && ai.state !== 'heal') {
          ch.attackTarget = null;
          ch.moveTarget = { x: aimed.x - fw * (aimed.range + 2.2), z: ch.z };
          return;
        }
        if (ai.state === 'ambush') {
          ai.ambushT -= el;
          const prey = threats.find(u => dist(u, ch) <= ch.range + 2 && u.hp / u.maxHp <= hpR + 0.15);
          if (prey) { ai.state = hpR < 0.3 ? 'heal' : 'lane'; ai.ambushCd = 12; ch.attackTarget = prey; ch.moveTarget = null; aiSkills(ch, prey, D, hpR); return; }
          if (ai.ambushT <= 0 || threats.some(u => dist(u, ch) < 3)) { ai.state = hpR < 0.6 ? 'heal' : 'lane'; ai.ambushCd = 15; }
          else { if (ch.bush < 0 && ai.bush) ch.moveTarget = { x: ai.bush.b.x, z: ai.bush.b.z }; else ch.moveTarget = null; ch.attackTarget = null; return; }
        }
        if (ai.state === 'heal') { aiRetreat(ch, threats, hpR, fw, homeX); return; }
        const tg = aiPickTarget(ch, hpR);
        if (tg) aiSkills(ch, tg, D, hpR);
        if (tg) {
          ch.attackTarget = tg; ch.moveTarget = null;
          // 원거리는 근접 챔피언이 붙으면 뒤로 빠지며 싸움 (카이팅)
          if (ch.def.attackType === 'ranged' && ch.atkCd > 0.25) {
            const melee = threats.find(u => u.def.attackType === 'melee' && dist(u, ch) < 2.8);
            if (melee) { ch.attackTarget = null; ch.moveTarget = { x: ch.x - (melee.x - ch.x) * 1.4, z: ch.z - (melee.z - ch.z) * 1.4 }; }
          }
        } else {
          ch.attackTarget = null;
          // 암살자: 앞쪽 부시에서 잠복
          if (ch.def.cls === 'assassin' && hpR > 0.6 && ai.ambushCd <= 0 && threats.length === 0 && E.champs.some(u => u.alive && visibleTo(u, ch.team) && dist(u, ch) < 14)) {
            const nb = nearestBush(ch, fw, 7, 3);
            if (nb && !turretDanger(ch, nb.b.x, nb.b.z, 0)) { ai.state = 'ambush'; ai.ambushT = 5; ai.bush = nb; ch.moveTarget = { x: nb.b.x, z: nb.b.z }; return; }
          }
          ch.moveTarget = aiLanePos(ch, fw);
        }
        // 지금 서 있는 곳이 포탑 위험 지대면 빠져나옴
        if (!ch.attackTarget || ch.attackTarget.kind) {
          const dz = turretDanger(ch, ch.x, ch.z, 0.2);
          if (dz) { ch.attackTarget = null; ch.moveTarget = { x: dz.x - fw * (dz.range + 1.6), z: ch.z }; }
        }
      }
      // 플레이어: 가만히 있으면 사거리 안 적을 자동 공격 · 어택땅 이동 중이면 지나가며 공격
      function playerAuto(p, dt) {
        padDrive(p, dt);
        if (p.attackTarget || p.dash || p.cast || pad.on) return;
        p.idleT = (p.idleT || 0) + dt;
        const scan = p.aMovePt ? p.range + 2 : (!p.moveTarget && p.idleT > 0.4 ? p.range + 0.3 : 0);
        if (!scan) return;
        let best = null, bd = scan;
        const E = U[otherTeam(p.team)];
        for (const arr of [E.champs, E.minions, E.structs]) for (const u of arr) {
          if (!u.alive || !visibleTo(u, p.team) || (u.type && u.prot)) continue;
          const d = dist(u, p) - (u.type ? 1.4 : 0);
          if (d < bd) { bd = d; best = u; }
        }
        if (best) { p.attackTarget = best; p.moveTarget = null; }
      }

      // =========================================================================
      // 17. 챔피언 갱신 (이동·공격·돌진·상태이상·모션)
      // =========================================================================
      function respawn(ch) {
        ch.alive = true; ch.hp = ch.maxHp; ch.mp = ch.maxMp; ch.shield = 0; ch.lag = 1;
        ch.x = ch.team === 'cell' ? -63 : 63; ch.z = (ch.slot - 1) * 2.4; ch.y = 0;
        ch.moveTarget = null; ch.attackTarget = null; ch.aMovePt = null; ch.dash = null; ch.atk = null; ch.cast = null; ch.buf = null; ch.deadT = 0;
        ch.cc = newCC(); ch.invuln = 0; ch.hits.clear(); ch.ai.state = 'lane'; ch.anim.stop();
        if (canSee(ch) || ch.isPlayer) { SK.C.spawn(ch); }
        if (ch.isPlayer) { hideDeath(); match.camPos.set(ch.x, 0, ch.z); snd('respawn'); announce('부활! 본진의 포털(빛나는 고리)을 밟으면 1차 포탑 근처로 순간이동합니다'); }
      }

      // ---------- 이동 물리 ----------
      // 구조물이 길을 막으면 옆으로 돌아가는 방향을 돌려줌 (직선 이동 + 접선 우회)
      const _st = { x: 0, z: 0 };
      function steer(u, tx, tz, goal) {
        let dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz) || 0.001; dx /= d; dz /= d;
        for (const s of match.structures) {
          if (!s.alive || s === goal || Math.abs(s.x - u.x) > 7) continue;
          const R = s.r + u.r + 0.12, ox = s.x - u.x, oz = s.z - u.z, al = ox * dx + oz * dz;
          if (al < -0.2 || al - R > d) continue;
          const cr = ox * dz - oz * dx;                        // 양수면 장애물이 왼쪽
          if (Math.abs(cr) >= R) continue;
          const od = Math.hypot(ox, oz), side = u._sd === s && u._sv ? u._sv : (Math.abs(cr) < 0.15 ? (u.z >= s.z ? (ox > 0 ? 1 : -1) : (ox > 0 ? -1 : 1)) : cr > 0 ? 1 : -1);
          u._sd = s; u._sv = side; u._st = 0.3;
          const a = Math.atan2(ox, oz), sp = Math.asin(Math.min(1, R / Math.max(od, R + 0.001))) + 0.04, na = a - side * sp;
          dx = Math.sin(na); dz = Math.cos(na); break;
        }
        if (u._sd && !(u._st > 0)) u._sd = null; if (u._st > 0) u._st -= 0.016;
        _st.x = dx; _st.z = dz; return _st;
      }
      function pushOutOfStructs(u, r) {
        for (const s of match.structures) { if (!s.alive) continue; const dx = u.x - s.x, dz = u.z - s.z, R = s.r + r, d = Math.hypot(dx, dz); if (d < R) { const k = d > 0.01 ? R / d : 1; if (d > 0.01) { u.x = s.x + dx * k; u.z = s.z + dz * k; } else u.z += R; } }
      }
      // 유닛끼리 몸이 막힘: 미니언은 거의 안 밀리고, 챔피언이 옆으로 미끄러져 돌아감
      // 롤처럼 움직이는 쪽만 비켜 감: 가만히 서 있는 영웅은 밀리지 않음
      function collide(ch, mx, mz) {
        const still = !mx && !mz; ch.still = still;
        for (const team of ['cell', 'germ']) {
          for (const m of U[team].minions) {
            if (!m.alive) continue;
            const dx = ch.x - m.x, dz = ch.z - m.z, R = ch.r + m.r * 0.85, d2 = dx * dx + dz * dz;
            if (d2 >= R * R) continue;
            const d = Math.sqrt(d2) || 0.01, p = R - d, nx = dx / d, nz = dz / d, w = still ? 0.08 : team === ch.team ? 0.55 : 0.85;
            ch.x += nx * p * w; ch.z += nz * p * w; m.x -= nx * p * (1 - w); m.z -= nz * p * (1 - w);
            const head = -(nx * mx + nz * mz); if (head > 0.75) { const s = (nx * mz - nz * mx) >= 0 ? 1 : -1; ch.x += -nz * s * p * 0.9; ch.z += nx * s * p * 0.9; }
          }
          for (const o of U[team].champs) {
            if (o === ch || !o.alive || o.dash) continue;
            const dx = ch.x - o.x, dz = ch.z - o.z, R = 0.78, d2 = dx * dx + dz * dz;
            if (d2 >= R * R) continue;
            if (still && !o.still) continue;
            const d = Math.sqrt(d2) || 0.01, p = (R - d) * (still ? 0.5 : 1), nx = dx / d, nz = dz / d; ch.x += nx * p; ch.z += nz * p;
            if (!still && -(nx * mx + nz * mz) > 0.6) { const s = (nx * mz - nz * mx) >= 0 ? 1 : -1; ch.x += -nz * s * p * 0.8; ch.z += nx * s * p * 0.8; }
          }
        }
        pushOutOfStructs(ch, ch.r);
      }

      // ---------- 기본 공격: 선딜(취소 가능) → 타격 → 후딜(이동으로 캔슬 가능) ----------
      const WIND = { ranged: 0.24, melee: 0.27 };
      function startAttack(ch, tg) {
        const w = Math.min(0.3, ch.atkCdBase * WIND[ch.def.attackType] + 0.02);
        ch.atkCd = ch.atkCdBase;
        ch.atk = { tg, t: w, crit: Math.random() < ch.crit };
        if (!simFast) {
          const dur = Math.min(0.72, Math.max(w + 0.18, ch.atkCdBase * 0.92));
          ch.anim.play('atk', { dur, hit: w / dur });
          if (canSee(ch) && seenByPlayer(ch)) snd(ch.def.attackType === 'ranged' ? 'atkCast' : 'swing', ch, { el: elemOf(ch) });
        }
      }
      function releaseAttack(ch) {
        const { tg, crit } = ch.atk; ch.atk = null;
        if (!tg.alive) { ch.atkCd = 0; return; }
        let dmg = ch.ad + ch.onHitBolt + (ch.lowHpAd && ch.hp < ch.maxHp * 0.5 ? ch.lowHpAd : 0);
        if (ch.ambushT > 0 && ch.bushAmbush) { dmg += ch.bushAmbush; ch.ambushT = 0; }
        if (crit) dmg *= 1.65;
        if (ch.kiteMs) ch.kiteT = 1.2;
        if (ch.def.attackType === 'ranged') {
          fireProjectile(ch, tg.x, tg.z, dmg, 21, 0.75, { homing: tg, auto: true, crit, fx: a => SK.autoProj(ch, a, crit) });
        } else {
          const show = canSee(ch) && seenByPlayer(ch);
          if (show) { SK.atkSwing(ch, tg, crit); SK.atkHit(ch, tg, crit); snd(crit ? 'crit' : 'atkHit', tg, { el: elemOf(ch) }); }
          dealDamage(ch, tg, dmg, { auto: true, crit });
          if (ch.onHitBolt && show) FX.bolt([ch.x, 1, ch.z], [tg.x, 0.8, tg.z], 0x9ae8ff, { life: 0.12 });
          if (ch.splash) {
            const E = U[otherTeam(ch.team)];
            for (const arr of [E.champs, E.minions]) for (const u of arr) if (u !== tg && u.alive && dist(u, tg) < 2.3) dealDamage(ch, u, dmg * ch.splash, {});
          }
        }
      }

      function updateChampion(ch, dt, t) {
        if (!ch.alive) {
          ch.respawnTimer -= dt;
          if (ch.respawnTimer <= 0) respawn(ch);
          return;
        }
        const fw = ch.team === 'cell' ? 1 : -1;
        const px = ch.x, pz = ch.z;
        ch.mp = Math.min(ch.maxMp, ch.mp + ch.mpRegen * dt);
        ch.hp = Math.min(ch.maxHp, ch.hp + (1.5 + ch.maxHp * ch.hpRegenPct) * dt);
        if (ch.x * fw < -61) { ch.hp = Math.min(ch.maxHp, ch.hp + (95 + ch.maxHp * 0.06) * dt); ch.mp = Math.min(ch.maxMp, ch.mp + 85 * dt); }
        // 상대 본진(분수)에 들어가면 강한 피해 → 부활 지점 공격 방지
        if (ch.x * fw > 60.5) dealDamage({ team: otherTeam(ch.team), x: ch.x, z: ch.z }, ch, 420 * dt, { dot: true, trueDmg: true });
        if (!ch.alive) return;
        for (const k of ['q','w','e','r','d','f']) if (ch.cds[k] > 0) { ch.cds[k] = Math.max(0, ch.cds[k] - dt); if (!ch.cds[k] && ch.isPlayer) skillReady(k); }
        if (ch.atkCd > 0) ch.atkCd -= dt;
        if (ch.rushTimer > 0) ch.rushTimer -= dt;
        if (ch.kiteT > 0) ch.kiteT -= dt;
        if (ch.revealT > 0) ch.revealT -= dt;
        if (ch.invuln > 0 && !(ch.dash && ch.dash.invuln)) ch.invuln -= dt;
        if (ch.combatT > 0) ch.combatT -= dt;
        if (ch.harassT > 0) ch.harassT -= dt;
        if (ch.flashT > 0) ch.flashT -= dt;
        if (ch.portalCd > 0) ch.portalCd -= dt;
        if (ch.shield > 0) { ch.shieldT -= dt; if (ch.shieldT <= 0) ch.shield = 0; }
        if (ch.snowMark) { ch.snowMark.t -= dt; if (ch.snowMark.t <= 0 || !ch.snowMark.target.alive) ch.snowMark = null; }
        if (ch.ambushT > 0) ch.ambushT -= dt;
        updateCC(ch, dt);
        if (!ch.alive) return;
        const b = bushAt(ch.x, ch.z);
        if (b < 0 && ch.bush >= 0 && ch.bushAmbush) ch.ambushT = 3;
        if (ch.isPlayer && b !== ch.bush && !simFast) snd('bush', ch);
        ch.bush = b;

        if (!canAct(ch)) { ch.atk = null; if (ch.cast) ch.cast = null; ch.buf = null; }   // 기절·공중에 뜨면 준비 동작이 끊김
        if (ch.isPlayer && !ch.autoPilot) playerAuto(ch, dt);
        else aiThink(ch, dt);
        if (!ch.alive) return;

        // 스킬 시전 진행 / 선입력
        if (ch.cast) { ch.cast.t -= dt; if (ch.cast.t <= 0) releaseCast(ch); }
        else if (ch.buf) { ch.buf.t -= dt; const bf = ch.buf; if (bf.t <= 0) ch.buf = null; else if (!ch.dash && ch.cds[bf.key] <= 0) { ch.buf = null; castSkill(ch, bf.key, bf.x, bf.z); } }

        let moving = false, mx = 0, mz = 0;
        const step1 = (tx, tz, goal, lim) => { const w = steer(ch, tx, tz, goal), sp = Math.min(lim, msOf(ch) * dt); mx = w.x; mz = w.z; ch.x += mx * sp; ch.z += mz * sp; ch.rotY = Math.atan2(mx, mz); moving = true; };
        if (ch.dash) {
          const ds = ch.dash;
          ds.t -= dt;
          const tx = ds.target ? ds.target.x : ds.tx, tz = ds.target ? ds.target.z : ds.tz;
          const dx = tx - ch.x, dz = tz - ch.z, d = Math.hypot(dx, dz);
          const step = ds.spd * dt, stopAt = ds.target ? 1.0 : 0.02;
          if (!canAct(ch) && !ds.invuln) ch.dash = null;
          else if (d <= step + stopAt || ds.t <= 0 || (ds.target && !ds.target.alive)) {
            if (d > 0.001 && d <= step + stopAt) { const mv = Math.max(0, d - stopAt); ch.x += dx / d * mv; ch.z += dz / d * mv; }
            ch.dash = null;
            if (ds.invuln) ch.invuln = 0.15;
            if (ds.onEnd && (!ds.target || ds.target.alive)) ds.onEnd();
          } else {
            ch.x += dx / d * step; ch.z += dz / d * step; ch.rotY = Math.atan2(dx, dz);
            if (canSee(ch) && seenByPlayer(ch)) { if (ds.key) SK.dashTick(ch, ds.key, dt); else FX.emit(ch.x, 0.5, ch.z, { n: 2, cell: 'snow', c: [0x9fe0ff, 0xffffff], r: 0.4, sp: [0.3, 1.4], up: [0.2, 1.4], size: [0.12, 0.28], life: [0.3, 0.6], spin: 5 }); }
          }
        } else if (canAct(ch) && !ch.cast) {
          let tg = ch.attackTarget;
          if (tg && (!tg.alive || !visibleTo(tg, ch.team))) { ch.attackTarget = tg = null; }
          if (ch.atk && ch.atk.tg !== tg && (tg || ch.moveTarget || !ch.atk.tg.alive)) { ch.atk = null; ch.atkCd = 0; ch.anim.stop(); }   // 새 명령 → 선딜 취소
          if (ch.atk) {
            ch.rotY = Math.atan2(ch.atk.tg.x - ch.x, ch.atk.tg.z - ch.z);
            ch.atk.t -= dt; if (ch.atk.t <= 0) releaseAttack(ch);
          } else if (tg) {
            const d = dist(tg, ch), reach = ch.range + (tg.type ? tg.r + 0.1 : 0.3);
            if (d <= reach) {
              ch.rotY = Math.atan2(tg.x - ch.x, tg.z - ch.z);
              if (ch.atkCd <= 0) startAttack(ch, tg);
            } else if (canMove(ch)) step1(tg.x, tg.z, tg, Math.max(0, d - reach + 0.05));
          } else if (ch.moveTarget && canMove(ch)) {
            const d = Math.hypot(ch.moveTarget.x - ch.x, ch.moveTarget.z - ch.z);
            if (d > 0.08) {
              if (ch.anim.clip && ch.atkCd > 0 && !simFast) ch.anim.stop();      // 이동하면 평타 후딜 모션을 바로 끊음 (카이팅)
              step1(ch.moveTarget.x, ch.moveTarget.z, null, d);
              // 몸에 막혀 제자리걸음이면 도착으로 처리
              ch.stuck = Math.hypot(ch.x - (ch._lx || 0), ch.z - (ch._lz || 0)) < 0.004 ? (ch.stuck || 0) + dt : 0; ch._lx = ch.x; ch._lz = ch.z;
              if (ch.stuck > 0.5 || (d < 0.7 && ch.stuck > 0.1)) { ch.moveTarget = null; ch.aMovePt = null; ch.stuck = 0; }
            } else { ch.moveTarget = null; ch.aMovePt = null; }
          }
        }
        if (!ch.dash) collide(ch, mx, mz);
        clampToBridge(ch);
        const idt = 1 / Math.max(dt, 0.001);
        ch.vx = ch.vx * 0.7 + (ch.x - px) * idt * 0.3; ch.vz = ch.vz * 0.7 + (ch.z - pz) * idt * 0.3;
        ch.moving = moving; if (moving || ch.dash) ch.idleT = 0;

        // 포털 (같은 팀 누구나)
        for (const p of match.portals) {
          if (p.team === ch.team && ch.portalCd <= 0 && Math.hypot(ch.x - p.x, ch.z - p.z) < 1.3) {
            if (canSee(ch)) { SK.C.portal(ch.x, ch.z, TCOL[ch.team][0]); snd('portal', ch); }
            ch.x = p.destX; ch.z = p.destZ; ch.moveTarget = null; ch.portalCd = 3;
            if (ch.isPlayer) { match.camPos.set(ch.x, 0, ch.z); announce('소포체 고속 포털로 1차 방어탑 근처에 순간이동했습니다!'); }
            if (canSee(ch) || ch.isPlayer) SK.C.portal(ch.x, ch.z, TCOL[ch.team][0]);
          }
        }
        ch.y = ch.cc.knockT > 0 ? Math.sin((1 - ch.cc.knockT / 0.26) * Math.PI) * 1.0 : 0;
      }

      // 화면에 그리기: 몸을 부드럽게 돌리고 동작 재생, 피격 번쩍임, 부시 안 반투명, 상태이상 표시
      function renderChampion(ch, dt) {
        const vis = seenByPlayer(ch) && (ch.alive || ch.deadT < 2.6) && !(ch.alive && Math.abs(ch.x - match.camPos.x) > match.camDist * 2.4);
        ch.root.visible = vis;
        if (!ch.alive) ch.deadT += dt;
        if (!vis) return;
        const f0 = ch.face; ch.face = turnTo(ch.face, ch.rotY, 1 - Math.exp(-dt * 22));
        ch.root.position.set(ch.x, ch.y, ch.z); ch.root.rotation.y = ch.face;
        const A = ch.anim;
        A.update(dt, { move: ch.alive && ch.moving && !ch.cast && !ch.atk ? clamp(msOf(ch) / 7.2, 0.5, 1.5) : ch.dash && !A.clip ? 1.4 : 0, stun: ch.alive && ch.cc.stun > 0, turn: dt > 0 ? (ch.face - f0) / dt : 0, dead: !ch.alive });
        const fl = ch.flashT > 0 ? 1 : 0, bush = ch.alive && ch.bush >= 0 ? 1 : 0, hov = match.hover === ch ? 1 : 0, key = fl + bush * 2 + hov * 4;
        if (ch._mk !== key) {
          ch._mk = key;
          const foe = ch.team !== match.side;
          ch.mats.forEach(o => { const m = o.material; if (m.emissive) m.emissive.setHex(fl ? 0x8a8078 : hov ? (foe ? 0x5a1014 : 0x103a4a) : 0); m.transparent = !!(bush || o.userData.tr); m.opacity = o.userData.op * (bush ? 0.55 : 1); });
        }
        if (!ch.alive || dt <= 0) return;
        ch._ccT = (ch._ccT || 0) + dt;
        if (ch._ccT > 0.07) {
          ch._ccT = 0; const C = ch.cc, X = SK.C;
          if (C.stun > 0) X.stun(ch); if (C.slowT > 0) X.slow(ch); if (C.poisonT > 0) X.poison(ch); if (C.root > 0) X.root(ch); if (C.silence > 0) X.silence(ch);
        }
        // 발소리와 발밑 눈가루
        if (ch.moving) { const s = Math.floor(A.phase / Math.PI); if (s !== ch._fs) { ch._fs = s; FX.emit(ch.x, 0.08, ch.z, { n: 2, cell: 'smoke', c: [0xc8d8ee], sp: [0.2, 0.7], up: [0.2, 0.6], size: [0.2, 0.4], life: [0.25, 0.45], add: false, a: 0.35 }); if (ch.isPlayer) snd('step', ch); } }
      }

      // =========================================================================
      // 18. 미니맵 (대각선 지도 + 정확한 역변환)
      // =========================================================================
      const MMW = 168, MMH = 136;
      const mmCanvas = $('minimap-canvas');
      const mmCtx = mmCanvas.getContext('2d');
      let mmBg = null; const mmFace = {};
      mmCanvas.width = MMW * 2; mmCanvas.height = MMH * 2; mmCtx.scale(2, 2);
      const flipS = () => match.side === 'cell' ? 1 : -1;
      function w2m(wx, wz) {
        const s = flipS(); wx *= s; wz *= s;
        const t = (wx + BRIDGE_HALF_LEN) / (BRIDGE_HALF_LEN * 2), u = wz / BASE_HALF_W;
        return [16 + t * 136 + u * 7, 118 - t * 100 + u * 9];
      }
      // mx = 16 + 136t + 7u, my = 118 - 100t + 9u 를 t, u에 대해 풀어서 되돌림
      function m2w(mx, my) {
        const A = mx - 16, B = 118 - my;
        const t = (9 * A + 7 * B) / 1924;
        const u = (A - 136 * t) / 7;
        const s = flipS();
        return [(-BRIDGE_HALF_LEN + t * BRIDGE_HALF_LEN * 2) * s, u * BASE_HALF_W * s];
      }
      function drawMinimap() {
        if (!mmBg) {                                        // 다리 그림은 한 번만 그려 둠
          mmBg = document.createElement('canvas'); mmBg.width = MMW * 2; mmBg.height = MMH * 2; const c = mmBg.getContext('2d'); c.scale(2, 2);
          const g = c.createLinearGradient(0, MMH, MMW, 0); g.addColorStop(0, '#0b2a44'); g.addColorStop(0.5, '#14203a'); g.addColorStop(1, '#3a1434'); c.fillStyle = g; c.fillRect(0, 0, MMW, MMH);
          c.globalAlpha = 0.35; for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? '#6a88b0' : '#22304c'; const a = (i * 73) % MMW, b = (i * 131) % MMH; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 5, b + 2); c.lineTo(a + 1, b + 6); c.fill(); } c.globalAlpha = 1;
          const path = () => { c.beginPath(); for (let i = 0; i <= 60; i++) { const x = -71 + i / 60 * 142, q = w2m(x * flipS(), getBridgeBoundsZ(x).minZ * flipS()); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } for (let i = 60; i >= 0; i--) { const x = -71 + i / 60 * 142, q = w2m(x * flipS(), getBridgeBoundsZ(x).maxZ * flipS()); c.lineTo(q[0], q[1]); } c.closePath(); };
          c.lineJoin = 'round'; path(); c.strokeStyle = '#0a1220'; c.lineWidth = 7; c.stroke(); path(); c.fillStyle = '#7e8fae'; c.strokeStyle = '#d6e4f8'; c.lineWidth = 2.4; c.stroke(); c.fill();
        }
        mmCtx.clearRect(0, 0, MMW, MMH); mmCtx.drawImage(mmBg, 0, 0, MMW, MMH);
        BUSHES.forEach(b => { const [bx, by] = w2m(b.x, b.z); mmCtx.fillStyle = '#2f8a6c'; mmCtx.beginPath(); mmCtx.ellipse(bx, by, 4, 2.6, -0.6, 0, 6.28); mmCtx.fill(); });
        match.relics.forEach(r => { if (!r.ready) return; const [a, b] = w2m(r.x, r.z); mmCtx.fillStyle = '#6dffa4'; mmCtx.fillRect(a - 0.8, b - 2.4, 1.6, 4.8); mmCtx.fillRect(a - 2.4, b - 0.8, 4.8, 1.6); });
        match.wards.forEach(w => {
          if (w.team !== match.side) return;
          const [wx,wy] = w2m(w.x, w.z);
          mmCtx.fillStyle = '#ffe27a'; mmCtx.beginPath(); mmCtx.arc(wx,wy,3.2,0,6.28); mmCtx.fill();
        });
        match.structures.forEach(s => {
          const [sx,sy] = w2m(s.x, s.z);
          const col = s.team === match.side ? '#4ac4ff' : '#ff4f5e';
          if (!s.alive) { if (s.type === 'inhib') { mmCtx.strokeStyle = col; mmCtx.lineWidth = 1; mmCtx.strokeRect(sx-2.5, sy-2.5, 5, 5); } return; }
          mmCtx.fillStyle = col;
          mmCtx.strokeStyle = '#0a1220'; mmCtx.lineWidth = 1.4; const q = s.type === 'nexus' ? 4.6 : 3.2; mmCtx.beginPath(); mmCtx.moveTo(sx, sy - q * 1.3); mmCtx.lineTo(sx + q, sy); mmCtx.lineTo(sx, sy + q * 1.1); mmCtx.lineTo(sx - q, sy); mmCtx.closePath(); mmCtx.stroke(); mmCtx.fill();
          if (s.prot) { mmCtx.strokeStyle = 'rgba(200,240,255,.7)'; mmCtx.lineWidth = 1; mmCtx.strokeRect(sx-3.5, sy-3.5, 7, 7); }
        });
        match.minions.forEach(m => {
          if (!m.alive) return;
          const [mx,my] = w2m(m.x, m.z);
          mmCtx.fillStyle = m.team === match.side ? '#7cf7ff' : '#ff7aa8';
          const r = m.kind === 'super' ? 2.4 : 1.2;
          mmCtx.fillRect(mx-r, my-r, r*2, r*2);
        });
        match.champions.forEach(c => {
          if (!c.alive || !seenByPlayer(c)) return;
          const [cx,cy] = w2m(c.x, c.z);
          const im = mmFace[c.def.id] || (mmFace[c.def.id] = Object.assign(new Image(), { src: faceSrc(c.def.id) })), r = 7.5;
          mmCtx.save(); mmCtx.beginPath(); mmCtx.arc(cx, cy, r, 0, 6.28); mmCtx.fillStyle = c.def.color; mmCtx.fill(); mmCtx.clip(); if (im.complete && im.width) mmCtx.drawImage(im, 16, 0, 200, 200, cx - r, cy - r, r * 2, r * 2); mmCtx.restore();
          mmCtx.lineWidth = 1.8; mmCtx.strokeStyle = c.isPlayer ? '#ffe27a' : c.team === match.side ? '#4ac4ff' : '#ff4f5e'; mmCtx.beginPath(); mmCtx.arc(cx, cy, r, 0, 6.28); mmCtx.stroke();
        });
        // 카메라가 보는 곳
        const [vx, vy] = w2m(match.camPos.x, match.camPos.z);
        const vw = match.camDist * 1.1;
        mmCtx.strokeStyle = 'rgba(255,255,255,.55)'; mmCtx.lineWidth = 1;
        mmCtx.strokeRect(vx - vw * 0.7, vy - vw * 0.45, vw * 1.4, vw * 0.9);
      }

      // =========================================================================
      // 19. HUD (값이 바뀔 때만 DOM 갱신)
      // =========================================================================
      const _txt = {}, _sty = {};
      function setT(id, v) { v = String(v); if (_txt[id] !== v) { _txt[id] = v; const el = $(id); if (el) el.textContent = v; } }
      function setW(id, pct) { const v = Math.max(0, Math.min(100, pct)).toFixed(1) + '%'; if (_sty[id] !== v) { _sty[id] = v; const el = $(id); if (el) el.style.width = v; } }
      function setCls(el, cls, on) { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); }

      function updateHudUI() {
        const p = match.player; if (!p) return;
        setT('score-blue', match.blueKills);
        setT('score-red', match.redKills);
        setT('game-timer', fmtTime(match.time));
        setT('hud-kda', p.k + '/' + p.d + '/' + p.a);
        setT('hud-cs', p.cs);
        setT('hud-gold-top', Math.floor(p.gold) + 'G');
        setT('hud-gold', Math.floor(p.gold) + 'G');
        setT('hud-level', p.level);
        setW('bar-xp', p.level >= 18 ? 100 : (p.xp / xpNeed(p.level)) * 100);
        setT('st-ad', Math.round(p.ad));
        setT('st-arm', Math.round(p.arm));
        setT('st-rng', p.def.attackType === 'melee' ? '근접' : '원거리');
        setT('st-ms', Math.round(msOf(p) * 48));
        { const T = Math.max(p.maxHp, p.hp + p.shield); setW('bar-hp', p.hp / T * 100); setW('bar-shield', p.shield / T * 100); setW('bar-lag', p.lag * p.maxHp / T * 100); }
        setT('txt-hp', Math.ceil(p.hp) + ' / ' + Math.ceil(p.maxHp) + (p.shield > 1 ? ' (+' + Math.ceil(p.shield) + ')' : ''));
        setW('bar-mp', (p.mp / p.maxMp) * 100);
        setT('txt-mp', Math.ceil(p.mp) + ' / ' + Math.ceil(p.maxMp));
        const blocked = !canCast(p);
        ['q','w','e','r','d','f'].forEach(k => {
          const cd = p.cds[k], show = cd > 0.03, slot = $('slot-' + k), el = $('cd-' + k);
          setCls(slot, 'cool', show);
          if (show) { setT('cdn-' + k, cd < 1 ? cd.toFixed(1) : Math.ceil(cd)); const a = Math.round((1 - cd / (p.cdMax[k] || cd)) * 360); if (el._a !== a) { el._a = a; el.style.setProperty('--a', a + 'deg'); } }
          if (k !== 'd' && k !== 'f') { setCls(slot, 'nomana', p.mp < p.def.skills[k].mp * p.mpCostMult); setCls(slot, 'locked', blocked); }
          setCls(slot, 'casting', !!(p.cast && p.cast.key === k));
        });
        for (const a of match.allies || []) { const v = a.c.alive ? Math.round(a.c.hp / a.c.maxHp * 100) : 0; if (a._v !== v) { a._v = v; a.hp.style.width = v + '%'; } if (a._l !== a.c.level) a.lv.textContent = a._l = a.c.level; const d = a.c.alive ? '' : Math.ceil(a.c.respawnTimer); if (a._d !== d) { a._d = d; a.t.textContent = d; a.el.classList.toggle('dead', d !== ''); } }
        setCls($('slot-f'), 'recast', !!(p.snowMark && p.snowMark.t > 0));
        setT('cnt-hp-pot', p.items.hp);
        setT('cnt-mp-pot', p.items.mp);
        setT('cnt-ward', p.items.ward);
        setW('bar-aug', Math.min(1, (p.earned - (p.nextAug - p.augStep + 50)) / (p.augStep - 50)) * 100);
        setT('hud-aug-txt', Math.max(0, Math.ceil(p.nextAug - p.earned)) + 'G');
        // 사망 카운트다운
        if (!p.alive) setT('death-count', Math.max(1, Math.ceil(p.respawnTimer)));
        // 대상 정보창
        updateTargetHud();
        if (!$('scoreboard').classList.contains('hidden') && (frameN % 15 === 0)) renderScore();
      }
      function updateTargetHud() {
        const u = match.selected;
        const box = $('target-hud');
        if (!u || !u.alive || !seenByPlayer(u)) { if (u && u.def && !seenByPlayer(u)) match.selected = null; setCls(box, 'hidden', true); return; }
        setCls(box, 'hidden', false);
        setCls(box, 'foe', u.team !== match.side);
        const icon = $('th-icon');
        let key;
        if (u.def) key = 'c' + u.def.id; else if (u.kind) key = 'm' + u.kind + u.team; else key = 's' + u.type + u.team;
        if (box._k !== key) {
          box._k = key;
          icon.className = u.team;
          if (u.def) icon.innerHTML = badge(u.def.id);
          else icon.innerHTML = '<i data-ic="' + (u.kind ? 'microbe' : 'castle') + '"></i>';
        }
        const nm = u.def ? u.def.name : u.kind ? (u.kind === 'super' ? '거대 슈퍼 미니언' : u.kind === 'cannon' ? '대포 미니언' : u.kind === 'melee' ? '근거리 미니언' : '원거리 미니언') : u.name;
        setT('th-name', nm + (u.team === match.side ? '' : ' (적)'));
        setT('th-lv', u.def ? 'Lv ' + u.level : u.type ? (u.prot ? '무적 보호막' : '공격 가능') : '');
        setW('th-hpbar', (u.hp / u.maxHp) * 100);
        setT('th-hp', Math.ceil(u.hp) + ' / ' + Math.ceil(u.maxHp) + (u.shield > 1 ? ' (+' + Math.ceil(u.shield) + ')' : ''));
        let st = '방어 ' + Math.round(u.arm || 12);
        if (u.def) st = '공격 ' + Math.round(u.ad) + ' · ' + st + ' · 이속 ' + Math.round(msOf(u) * 48) + ' · ' + u.k + '/' + u.d + '/' + u.a;
        else if (u.kind) st = '공격 ' + Math.round(u.ad) + ' · ' + st;
        else if (u.type === 'turret') st = '사거리 7.5 · ' + st + (u.target ? ' · 조준: ' + (u.target.def ? u.target.def.name : '미니언') : '');
        setT('th-stats', st);
        const cc = u.cc ? topCC(u) : null;
        setT('th-cc', cc ? CC_INFO[cc[0]].name + ' ' + cc[1].toFixed(1) + '초' : '');
      }
      // 챔피언 머리 위: 레벨 칸 + 체력(100마다 눈금)·보호막·마나 막대, 상태이상
      const EASE_LAG = 0.55;
      function drawTag(ch) {
        const c = ch.tag.children[2], x = c._x || (c._x = c.getContext('2d')), W = 212, H = 46, me = ch.isPlayer, ally = ch.team === match.side;
        x.clearRect(0, 0, W, H);
        const box = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
        box(0, 4, 42, 40, '#05080d'); box(40, 4, 172, 34, '#05080d');                         // 바깥 테두리
        const lg = x.createLinearGradient(0, 6, 0, 42); lg.addColorStop(0, me ? '#4a5a2c' : ally ? '#1f4a6c' : '#6a2030'); lg.addColorStop(1, '#0a1018'); x.fillStyle = lg; x.fillRect(3, 7, 36, 34);
        x.strokeStyle = me ? '#ffe08a' : ally ? '#6cc8f0' : '#f07a80'; x.lineWidth = 2; x.strokeRect(3, 7, 36, 34);
        x.fillStyle = '#fff'; x.font = '800 24px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch.level, 21, 25);
        const X = 44, Y = 8, L = 164, tot = Math.max(ch.maxHp, ch.hp + ch.shield), h = L * ch.hp / tot, sh = L * ch.shield / tot, lag = L * ch.lag * ch.maxHp / tot;
        box(X, Y, L, 19, '#10161e'); if (lag > h) box(X + h, Y, lag - h, 19, '#f4e6d0');
        const g = x.createLinearGradient(0, Y, 0, Y + 19), K = me ? ['#8cf06a', '#3cb43c', '#1f7a2c'] : ally ? ['#7ad0ff', '#2f94e0', '#17589c'] : ['#ff8a80', '#dc3a3e', '#8c1c28']; g.addColorStop(0, K[0]); g.addColorStop(0.45, K[1]); g.addColorStop(1, K[2]); x.fillStyle = g; x.fillRect(X, Y, h, 19);
        if (sh > 0) { const s2 = x.createLinearGradient(0, Y, 0, Y + 19); s2.addColorStop(0, '#fff'); s2.addColorStop(1, '#a8b8c8'); x.fillStyle = s2; x.fillRect(X + h, Y, sh, 19); }
        x.fillStyle = 'rgba(0,0,0,.75)'; for (let v = 100; v < tot; v += 100) { const big = v % 1000 === 0; x.fillRect(X + L * v / tot - (big ? 1.5 : 0.75), Y, big ? 3 : 1.5, big ? 19 : 11); }
        box(X, 30, L, 6, '#10161e'); const mg = x.createLinearGradient(0, 30, 0, 36); mg.addColorStop(0, '#7ab8ff'); mg.addColorStop(1, '#2a62c8'); x.fillStyle = mg; x.fillRect(X, 30, L * ch.mp / ch.maxMp, 6);
      }
      function updateTags(dt) {
        const w = window.innerWidth, h = window.innerHeight;
        for (const ch of match.champions) {
          const el = ch.tag, r = ch.hp / ch.maxHp;
          ch.lag += ch.lag > r ? -Math.min(ch.lag - r, dt * EASE_LAG) : r - ch.lag;
          const vis = ch.alive && seenByPlayer(ch);
          if (!vis) { if (el._v !== 0) { el._v = 0; el.style.display = 'none'; } continue; }
          _v3.set(ch.x, 2.45 + ch.y, ch.z).project(camera);
          if (_v3.z > 1 || Math.abs(_v3.x) > 1.25 || Math.abs(_v3.y) > 1.3) { if (el._v !== 0) { el.style.display = 'none'; el._v = 0; } continue; }
          if (el._v !== 1) { el._v = 1; el.style.display = ''; }
          el.style.transform = 'translate(' + ((_v3.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-_v3.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-100%)';
          const key = Math.round(ch.hp) + '|' + Math.round(ch.shield) + '|' + Math.round(ch.mp / 4) + '|' + ch.level + '|' + Math.round(ch.lag * 200) + '|' + Math.round(ch.maxHp);
          if (el._k !== key) { el._k = key; drawTag(ch); }
          const ccEl = el.children[0], c = topCC(ch);
          if (c) {
            if (ccEl._k !== c[0]) { ccEl._k = c[0]; const info = CC_INFO[c[0]]; ccEl.children[0].textContent = info.icon; ccEl.children[1].textContent = info.name; ccEl.style.setProperty('--cc', info.col); ccEl.classList.remove('hidden'); }
            ccEl.children[2].firstChild.style.width = Math.max(0, Math.min(100, c[1] / (c[2] || c[1] || 1) * 100)).toFixed(0) + '%';
          } else if (ccEl._k) { ccEl._k = null; ccEl.classList.add('hidden'); }
          const marked = match.player && match.player.snowMark && match.player.snowMark.target === ch;
          setCls(el.children[3], 'hidden', !marked);
        }
      }

      // =========================================================================
      // 20. 메인 루프
      // =========================================================================
      const U = { cell: { champs: [], minions: [], structs: [] }, germ: { champs: [], minions: [], structs: [] } };
      function buildUnitLists() {
        for (const t of ['cell', 'germ']) { U[t].champs.length = 0; U[t].minions.length = 0; U[t].structs.length = 0; }
        for (const c of match.champions) if (c.alive) U[c.team].champs.push(c);
        for (const m of match.minions) if (m.alive) U[m.team].minions.push(m);
        for (const s of match.structures) if (s.alive) U[s.team].structs.push(s);
      }
      let lastTick = performance.now(), frameN = 0;
      let simSpeed = 1;
      if (DEBUG) { const m = /speed=(\d+)/.exec(location.search); if (m) simSpeed = Math.max(1, Math.min(40, +m[1])); }
      function step(dt) {
        match.time += dt;
        const t = match.time;
        buildUnitLists();
        if (announceTimer > 0) { announceTimer -= dt; if (announceTimer <= 0) $('announcer').classList.add('hidden'); }
        if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) nextBanner(); }

        match.waveTimer -= dt;
        if (match.waveTimer <= 0 && match.minions.length < 40) { spawnMinionWave(); match.waveTimer = 17.0; }
        // 칼바람식 자동 골드·경험치
        match.goldAcc += dt;
        if (match.goldAcc >= 1) {
          match.goldAcc -= 1;
          // 뒤처진 팀은 킬 차이만큼 조금 더 받음 (한쪽으로 너무 빨리 기울지 않게)
          const gap = { cell: Math.max(0, match.redKills - match.blueKills), germ: Math.max(0, match.blueKills - match.redKills) };
          match.champions.forEach(c => { giveGold(c, 3 + Math.min(3, gap[c.team] * 0.3)); if (c.alive) giveXp(c, 4 + Math.min(3, gap[c.team] * 0.3)); });
        }
        if ((frameN % 600) === 0) match.champions.forEach(c => { if (!c.isPlayer && c.items.ward < 2 && t > 60) c.items.ward++; });

        // ATP 회복 유물
        match.relics.forEach(r => {
          if (!r.ready) { r.cd -= dt; if (r.cd <= 0) { r.ready = true; r.fx.set(true); if (canSee(r)) FX.ring(r.x, r.z, 1.4, 0x4dff9a, { life: 0.6 }); } return; }
          for (const ch of match.champions) {
            if (ch.alive && Math.hypot(ch.x - r.x, ch.z - r.z) < 1.35) {
              r.ready = false; r.cd = 16; r.fx.set(false);
              const v = Math.round(110 + ch.maxHp * 0.12);
              ch.hp = Math.min(ch.maxHp, ch.hp + v); ch.mp = Math.min(ch.maxMp, ch.mp + 120);
              if (canSee(r)) { SK.C.healUp(ch); FX.column(r.x, r.z, 1, 4.5, 0x4dff9a, { c2: 0xffffff, life: 0.8 }); snd('relic', ch); }
              if (ch.isPlayer) spawnFloatingText(ch.x, 1.5, ch.z, '+' + v, '#5dff8f', '17px', 'heal');
              break;
            }
          }
        });

        for (let i = match.wards.length - 1; i >= 0; i--) {
          match.wards[i].life -= dt;
          if (match.wards[i].life <= 0) { scene.remove(match.wards[i].root); match.wards.splice(i, 1); }
        }

        computeVision();
        for (const ch of match.champions) updateChampion(ch, dt, t);
        if (match.over) return;
        buildUnitLists();
        updateMinions(dt, t);
        updateStructures(dt, t);
        if (match.over) return;

        // 투사체: 유도(평타·포탑) / 직선(스킬샷, 관통 가능)
        for (let i = match.projectiles.length - 1; i >= 0; i--) {
          const pr = match.projectiles[i], P = pr.mesh.position;
          pr.life -= dt;
          let done = pr.life <= 0;
          if (!done && pr.homing) {
            const h = pr.homing;
            if (!h.alive || (h.def && !visibleTo(h, pr.team) && !pr.turret)) { pr.homing = null; pr.lost = true; pr.life = Math.min(pr.life, 0.12); }
            else {
              const dx = h.x - P.x, dz = h.z - P.z, d = Math.hypot(dx, dz), ty = h.type ? 1.4 : h.kind ? 0.6 : 0.9;
              if (d < 0.4 + (h.type ? h.r : 0) + pr.speed * dt) { hitProj(pr, h); done = true; }
              else { pr.vx = dx / d * pr.speed; pr.vz = dz / d * pr.speed; P.y += (ty - P.y) * Math.min(1, pr.speed * dt / d); if (pr.fx.vis) pr.mesh.rotation.y = Math.atan2(dx, dz); }
            }
          }
          if (!done) {
            P.x += pr.vx * dt; P.z += pr.vz * dt;
            if (!pr.homing && !pr.lost) {
              P.y += (0.85 - P.y) * Math.min(1, dt * 8);
              const E = U[otherTeam(pr.team)], px = P.x, pz = P.z;
              outer: for (const arr of [E.champs, E.minions, E.structs]) for (const u of arr) {
                if (!u.alive) continue;
                if (Math.hypot(u.x - px, u.z - pz) < pr.rad + (u.type ? u.r : 0.4)) {
                  if (pr.pierce) { if (pr.hitSet.has(u)) continue; pr.hitSet.add(u); hitProj(pr, u); }
                  else { hitProj(pr, u); done = true; break outer; }
                }
              }
            }
            if (!done) pr.fx.step(dt);
          }
          if (done) { pr.fx.end(); match.projectiles.splice(i, 1); }
        }
      }

      const _camT = new THREE.Vector3();
      function gameLoop(now) {
        rafId = requestAnimationFrame(gameLoop);
        const rdt = Math.min(0.05, (now - lastTick) / 1000);
        lastTick = now;
        if (!match.active) return;
        frameN++;
        let vdt = 0;
        if (!match.paused && !match.over) {
          if (simSpeed > 1) { simFast = true; for (let i = 0; i < simSpeed && !match.over; i++) step(0.05); simFast = false; vdt = rdt; }
          else { step(rdt); vdt = rdt; }
        } else if (match.over && match.endT > 0) { match.endT -= rdt; vdt = rdt; for (const s of match.structures) s.v.tick(rdt, match.time); if (match.endT <= 0) showResult(); }

        // 카메라: 고정(Y) 또는 Space를 누르고 있으면 따라감 · 해제 시 가장자리/방향키 이동
        const p = match.player;
        const follow = match.camLocked || spaceHeld;
        if (match.over && match.endCam) match.camPos.lerp(_camT.set(match.endCam.x, 0, match.endCam.z), Math.min(1, rdt * 4));
        else if (p && follow) {
          _camT.set(p.x, 0, p.z);
          match.camPos.lerp(_camT, 1 - Math.exp(-rdt * 16));
        } else if (!match.paused) {
          let ex = 0, ey = 0;
          if (keysDown.ArrowLeft) ex -= 1; if (keysDown.ArrowRight) ex += 1;
          if (keysDown.ArrowUp) ey += 1; if (keysDown.ArrowDown) ey -= 1;
          if (!COARSE && mouse.in && document.hasFocus()) {
            const E = 18, w = window.innerWidth, h = window.innerHeight;
            if (mouse.x <= E) ex -= 1; else if (mouse.x >= w - E) ex += 1;
            if (mouse.y <= E) ey += 1; else if (mouse.y >= h - E) ey -= 1;
          }
          if (ex || ey) {
            const y = match.camYaw, sp = 30 * (match.camDist / 19) * rdt;
            // 화면 오른쪽 = (cos y, -sin y), 화면 위쪽 = (-sin y, -cos y)
            match.camPos.x += (Math.cos(y) * ex - Math.sin(y) * ey) * sp;
            match.camPos.z += (-Math.sin(y) * ex - Math.cos(y) * ey) * sp;
            match.camPos.x = clamp(match.camPos.x, -BRIDGE_HALF_LEN, BRIDGE_HALF_LEN);
            match.camPos.z = clamp(match.camPos.z, -11, 11);
          }
        }
        match.camDist += (match.camZoom - match.camDist) * (1 - Math.exp(-rdt * 14));
        let sx = 0, sz = 0, sy = 0;
        if (match.shake > 0.005) {
          const a = match.shake;
          sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a * 0.6; sz = (Math.random() - 0.5) * a;
          match.shake *= Math.exp(-9 * rdt);
        } else match.shake = 0;
        camera.position.set(
          match.camPos.x + Math.sin(match.camYaw) * Math.cos(match.camPitch) * match.camDist + sx,
          0.4 + Math.sin(match.camPitch) * match.camDist + sy,
          match.camPos.z + Math.cos(match.camYaw) * Math.cos(match.camPitch) * match.camDist + sz
        );
        camera.lookAt(match.camPos.x + sx * 0.5, 0.4, match.camPos.z + sz * 0.5);

        for (const ch of match.champions) renderChampion(ch, vdt);
        drawMinions(vdt);
        FX.update(vdt);
        WD.update(vdt, match.camPos);
        updateIndicators(rdt);
        updateTags(vdt);

        const w = window.innerWidth, h = window.innerHeight;
        for (let i = floatTexts.length - 1; i >= 0; i--) {
          const ft = floatTexts[i];
          if (!match.paused) { ft.life -= rdt; ft.vy -= ft.g * rdt; ft.ox += ft.vx * rdt; ft.oy -= ft.vy * rdt; }
          if (ft.life <= 0) { ft.el.style.display = 'none'; ftPool.push(ft.el); floatTexts.splice(i, 1); continue; }
          _v3.copy(ft.pos).project(camera);
          const age = ft.maxLife - ft.life, sc = age < 0.12 ? 1.7 - age / 0.12 * 0.7 : 1;
          ft.el.style.transform = 'translate(' + ((_v3.x * 0.5 + 0.5) * w + ft.ox).toFixed(1) + 'px,' + ((-_v3.y * 0.5 + 0.5) * h + ft.oy).toFixed(1) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(2) + ')';
          ft.el.style.opacity = Math.min(1, ft.life * 3.5);
        }

        updateHudUI();
        if ((frameN & 1) === 0) drawMinimap();
        renderer.render(scene, camera);
      }

      // =========================================================================
      // 21. 판 끝 · 결과 · 랭킹
      // =========================================================================
      function calcScore(win) {
        const p = match.player;
        const raw = (win ? 1000 : 0) + p.k * 100 + p.a * 50 + p.cs * 4 + match.structKills * 80 - p.d * 40;
        return Math.max(0, Math.round(raw * DIFF[match.diff].mult));
      }
      function gameOver(win) {
        if (match.over) return;
        match.over = true;
        hideDeath(); hideTip(); aim = null;
        $('augment-modal').classList.add('hidden'); match.augOpen = false; $('announcer').classList.add('hidden');
        const winTeam = win ? match.side : otherTeam(match.side);
        if (!simFast) match.champions.forEach(c => { if (c.alive) { c.cast = c.atk = c.dash = null; c.moving = false; if (c.team === winTeam) c.anim.play('win', { dur: 1.2, hold: true }); } });
        const p = match.player;
        const sec = Math.round(match.time);
        const score = calcScore(win);
        match.endT = simFast ? 0.01 : 2.8; match.endWin = win;       // 넥서스가 무너지는 장면을 보여 준 뒤 결과창
        $('viewport').classList.remove('dead');
        $('gameover-title').textContent = win ? '승리' : '패배'; $('gameover-modal').className = win ? 'hidden win' : 'hidden lose'; $('go-face').src = faceSrc(p.def.id);
        const winSide = win ? match.side : otherTeam(match.side);
        $('gameover-sub').textContent = (winSide === 'cell' ? '세포 팀이 병원균 넥서스를 무너뜨리고 인체를 지켜냈습니다!' : '병원균 팀이 세포 넥서스를 감염시켰습니다!') +
          ' · ' + DIFF[match.diff].name + ' · ' + fmtTime(match.time);
        $('go-score').innerHTML = '점수 <b>' + score.toLocaleString('ko-KR') + '</b> <small>(' + (win ? '승리 1000 + ' : '') + '킬 ' + p.k + '×100 + 어시 ' + p.a + '×50 + CS ' + p.cs + '×4 + 구조물 ' + match.structKills + '×80 − 데스 ' + p.d + '×40' + (DIFF[match.diff].mult !== 1 ? ', 난이도 ×' + DIFF[match.diff].mult : '') + ')</small>';
        renderScore($('go-board'));
        $('scoreboard').classList.add('hidden');
        if (window.BioSound) BioSound.music(null);
        try {
          const st = JSON.parse(localStorage.getItem('bioAramStats') || '{}') || {};
          st.games = (st.games || 0) + 1; if (win) st.wins = (st.wins || 0) + 1;
          if (!st.best || score > st.best) st.best = score;
          localStorage.setItem('bioAramStats', JSON.stringify(st));
        } catch (e) {}
        if (window.BioGoal && !DEBUG) setTimeout(() => {
          BioGoal.result('bio-aram', score, {
            text: (win ? '승리' : '패배') + ' · ' + score.toLocaleString('ko-KR') + '점 · ' + p.k + '/' + p.d + '/' + p.a,
            rank: { v: BioGoal.key([[score, 100000, 1], [win ? 1 : 0, 2, 1], [sec, 36000, -1]]),
              f: { score, res: (win ? '승리' : '패배') + ' · ' + DIFF[match.diff].name, kda: p.k + '/' + p.d + '/' + p.a, char: p.def.name, time: sec } }
          });
        }, 4600);
      }
      function showResult() { $('gameover-modal').classList.remove('hidden'); snd(match.endWin ? 'victory' : 'defeat'); }

      window.addEventListener('load', () => {
        document.documentElement.classList.toggle('touch', COARSE);
        stage.start(); resetDraft();
        if (window.BioSound) BioSound.music('lobby');
      });
      if (DEBUG) window.__aram = { get info() { return { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scene: scene.children.length, fx: FX.count, ft: floatTexts.length }; }, match, U, step, castSkill, castSummoner, dealDamage, applyCC, giveGold, startBioAramMatch, draft, gameOver, rollCards, m2w, w2m, visibleTo, CHAMPIONS, get camera() { return camera; }, get renderer() { return renderer; }, playerSkill, openAugmentModal, queueBanner, spawnFloatingText, pad, get simSpeed() { return simSpeed; }, set simSpeed(v) { simSpeed = v; } };
})();
