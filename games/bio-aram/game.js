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
        const isBlue = team === 'cell';
        const el = document.createElement('div');
        el.className = 'p-2 rounded-xl border flex items-center gap-2 min-w-[140px] ' + (isBlue ? '' : 'flex-row-reverse text-right ') +
          (mine ? (isBlue ? 'border-[#38c6d9] bg-[#132638]' : 'border-[#e05278] bg-[#2a1220]') : (isBlue ? 'border-[#253b4f] bg-[#0e1b29]' : 'border-[#4f2538] bg-[#1f101a]'));
        el.innerHTML =
          '<div class="w-9 h-9 rounded-lg flex items-center justify-center text-base font-bold shrink-0" style="background:' + (c ? c.color : (isBlue ? '#1b2b3b' : '#331a27')) + '">' + (c ? c.emoji : (mine ? '나' : 'AI')) + '</div>' +
          '<div class="min-w-0"><div class="text-xs font-extrabold truncate">' + (c ? c.name : (mine ? '플레이어 (선택 대기)' : (isBlue ? '아군 세포 AI' : '병원균 AI'))) + (mine && c ? ' <span class="text-[#ffe27a]">(나)</span>' : '') + '</div>' +
          '<div class="text-[10px] ' + (isBlue ? 'text-[#7ea3bd]' : 'text-[#bd7e96]') + ' truncate">' + (c ? c.role + ' · ' + CLS_NAME[c.cls] : (isBlue ? '블루 팀' : '레드 팀')) + '</div></div>';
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
        const list = CHAMPIONS.filter(c => c.team === faction && (draft.filter === 'all' || c.cls === draft.filter));
        list.forEach((c) => {
          const isBanned = (c.id === draft.blueBan || c.id === draft.redBan);
          const isSelected = (c.id === draft.hoveredId);
          const btn = document.createElement('button');
          btn.type = 'button'; btn.disabled = isBanned;
          btn.className = 'relative p-2 rounded-xl border text-left transition flex flex-col gap-1 ' +
            (isBanned ? 'opacity-35 border-red-900 bg-[#1a0d10] cursor-not-allowed'
              : isSelected ? 'border-[#ffe27a] bg-[#21344a] shadow-[0_0_12px_rgba(255,226,122,0.3)]'
              : 'border-[#2c3b4c] bg-[#101c28] hover:border-[#c8aa6e]');
          btn.innerHTML =
            '<div class="flex items-center justify-between gap-1">' +
              '<div class="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0" style="background:' + c.color + '">' + c.emoji + '</div>' +
              '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold ' + (c.attackType === 'melee' ? 'bg-[#36281c] text-[#f5b971]' : 'bg-[#1a3345] text-[#7cf7ff]') + '">' + CLS_NAME[c.cls] + '</span>' +
            '</div>' +
            '<div class="text-xs font-extrabold text-[#f0e6d2] truncate mt-0.5">' + c.name + '</div>' +
            '<div class="text-[10px] text-[#8fa4b8] truncate">' + c.role + '</div>' +
            (isBanned ? '<div class="absolute inset-0 flex items-center justify-center font-black text-xs text-red-400 bg-black/45 rounded-xl">BANNED</div>' : '');
          btn.addEventListener('click', () => {
            draft.hoveredId = c.id;
            updateLobbyPreview(c);
            renderLobbyGrid();
            btnConfirmDraft.disabled = false;
          });
          champGridEl.appendChild(btn);
        });
      }

      function ccSummary(c) {
        const out = [];
        ['q','w','e','r'].forEach(k => { const cc = c.skills[k].cc; if (!cc) return; Object.keys(cc).forEach(t => { if (CC_INFO[t] && out.indexOf(CC_INFO[t].name) < 0) out.push(CC_INFO[t].name); }); });
        return out.length ? out.join('·') : '-';
      }
      function updateLobbyPreview(c) {
        const pi = $('prev-icon');
        pi.textContent = c.emoji; pi.style.background = c.color;
        $('prev-name').textContent = c.name;
        $('prev-tag').textContent = (c.team === 'cell' ? '세포' : '병원균') + ' · ' + c.role + ' (' + CLS_NAME[c.cls] + ')';
        $('prev-stats').textContent = '체력 ' + c.hp + ' · 공격력 ' + c.ad + ' · 방어력 ' + c.arm + ' · ' + (c.attackType === 'melee' ? '근거리' : '원거리') + ' · 상태이상 ' + ccSummary(c) + (c.ccFlavor ? ' (' + c.ccFlavor + ')' : '');
        $('prev-skills').textContent = 'Q ' + c.skills.q.name + ' | W ' + c.skills.w.name + ' | E ' + c.skills.e.name + ' | R ' + c.skills.r.name;
      }

      function setFilterBtns() {
        document.querySelectorAll('.filter-btn').forEach(b => {
          b.className = b.getAttribute('data-filter') === draft.filter
            ? 'filter-btn px-2.5 py-1 rounded text-xs font-bold bg-[#c8aa6e] text-[#0b131c]'
            : 'filter-btn px-2.5 py-1 rounded text-xs font-bold bg-[#162333] text-[#c8aa6e] border border-[#4a3b20]';
        });
      }
      document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => { draft.filter = btn.getAttribute('data-filter'); setFilterBtns(); renderLobbyGrid(); });
      });
      document.querySelectorAll('.side-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (draft.phase !== 'ban') return;
          draft.side = btn.getAttribute('data-side'); draft.hoveredId = null; btnConfirmDraft.disabled = true;
          savePref(); setPhaseText(); renderLobbyPicks(); renderLobbyGrid();
        });
      });
      document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', () => { draft.diff = +btn.getAttribute('data-diff'); savePref(); renderLobbyPicks(); });
      });
      function setPhaseText() {
        const enemyName = draft.side === 'cell' ? '병원균' : '세포';
        if (draft.phase === 'ban') {
          $('draft-phase-title').textContent = '1단계: 상대(' + enemyName + ') 챔피언 1명 금지 (BAN)';
          $('draft-phase-sub').textContent = '진영과 난이도를 고른 뒤 금지할 챔피언을 선택하세요';
        } else {
          $('draft-phase-title').textContent = '2단계: 플레이할 챔피언을 선택하세요 (PICK)';
          $('draft-phase-sub').textContent = '확정하면 양 팀 3v3 조합이 완성되어 바로 전장에 들어갑니다';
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

      function launchMatchFromDraft() {
        $('lobby-screen').classList.add('hidden');
        $('game-screen').classList.remove('hidden');
        startBioAramMatch(draft.bluePicks, draft.redPicks, draft.side, draft.diff);
      }

      function setBanSlot(id, c) {
        const s = $(id);
        if (!c) { s.textContent = '대기'; s.style.background = ''; s.title = ''; return; }
        s.textContent = c.emoji; s.style.background = c.color; s.title = c.name + ' 밴됨';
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
          btnConfirmDraft.className = 'lol-btn-primary px-6 py-2.5 rounded-lg text-sm tracking-wide';
          btnConfirmDraft.textContent = '선택 확정 (LOCK IN)';
          setPhaseText(); renderLobbyPicks(); renderLobbyGrid();
        } else if (draft.phase === 'pick') {
          fillTeams(draft.hoveredId);
          renderLobbyPicks();
          launchMatchFromDraft();
        }
      });

      $('btn-quick-start').addEventListener('click', () => {
        const foeBan = CHAMPIONS.filter(c => c.team === otherTeam(draft.side)).sort(() => Math.random() - 0.5)[0];
        const myBan = aiBan();
        if (draft.side === 'cell') { draft.blueBan = myBan.id; draft.redBan = foeBan.id; } else { draft.redBan = myBan.id; draft.blueBan = foeBan.id; }
        const mineOpts = CHAMPIONS.filter(c => c.team === draft.side && c.id !== myBan.id);
        fillTeams(mineOpts[Math.floor(Math.random() * mineOpts.length)].id);
        renderLobbyPicks();
        launchMatchFromDraft();
      });

      function resetDraft() {
        draft.phase = 'ban'; draft.blueBan = null; draft.redBan = null; draft.hoveredId = null;
        draft.bluePicks = [null, null, null]; draft.redPicks = [null, null, null];
        setBanSlot('ban-slot-blue', null); setBanSlot('ban-slot-red', null);
        btnConfirmDraft.className = 'lol-btn-ban px-6 py-2.5 rounded-lg text-sm tracking-wide';
        btnConfirmDraft.textContent = '밴 확정 (BAN)'; btnConfirmDraft.disabled = true;
        setPhaseText(); renderLobbyPicks(); renderLobbyGrid();
      }

      // 4. WEB AUDIO SFX
      // =========================================================================
      let audioCtx = null, soundOn = true, simFast = false;
      try { soundOn = localStorage.getItem('bioAramSound') !== '0'; } catch (e) {}
      function sfx(f1, f2, dur, type = 'triangle', vol = 0.06, delay = 0) {
        if (!soundOn || simFast) return;
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (!audioCtx) return;
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const t = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(t); osc.stop(t + dur);
      }

      // =========================================================================
      // 5. 3D ENGINE, COMPLETE LUSH MAP & BESPOKE 20-CHAMPION MICRO-VOXEL SCULPTOR
      // =========================================================================
      let engineReady = false;
      let scene, camera, renderer, sunLight, hemiLight, clickPlane, clickRing;
      let voxelMat, voxelMatTrans, paperTex;
      let rafId = null;

      const BRIDGE_HALF_LEN = 72;
      const LANE_HALF_W = 5.8;
      const BASE_HALF_W = 8.8;

      // 7 Swaying Villi Bushes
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

      function makePaperTex(hex, grain = 18) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const ctx = c.getContext('2d'); ctx.fillStyle = hex; ctx.fillRect(0, 0, 256, 256);
        const img = ctx.getImageData(0, 0, 256, 256); const d = img.data;
        let s = 4242; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
        for (let i = 0; i < d.length; i += 4) {
          const n = (rnd() - 0.5) * grain;
          d[i] = Math.min(255, Math.max(0, d[i] + n));
          d[i+1] = Math.min(255, Math.max(0, d[i+1] + n));
          d[i+2] = Math.min(255, Math.max(0, d[i+2] + n));
        }
        ctx.putImageData(img, 0, 0);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        return tex;
      }

      class VoxelGrid {
        constructor() { this.map = new Map(); }
        set(x, y, z, hex) { this.map.set(Math.round(x) + ',' + Math.round(y) + ',' + Math.round(z), hex); }
        has(x, y, z) { return this.map.has(x + ',' + y + ',' + z); }
        box(x0, y0, z0, x1, y1, z1, hex) {
          for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++)
            this.set(x, y, z, typeof hex === 'function' ? hex(x, y, z) : hex);
        }
        ellipsoid(cx, cy, cz, rx, ry, rz, hex) {
          for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
            for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
              for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
                const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz;
                if (dx*dx + dy*dy + dz*dz <= 1) {
                  const col = typeof hex === 'function' ? hex(x, y, z) : hex;
                  if (col) this.set(x, y, z, col);
                }
              }
        }
        line(x0, y0, z0, x1, y1, z1, hex) {
          const st = Math.max(Math.abs(x1-x0), Math.abs(y1-y0), Math.abs(z1-z0), 1) * 2;
          for (let i = 0; i <= st; i++) {
            const t = i / st;
            this.set(x0+(x1-x0)*t, y0+(y1-y0)*t, z0+(z1-z0)*t, hex);
          }
        }
        buildGeo(size = 0.08) {
          const pos = [], norm = [], col = [], uv = [];
          const faces = [
            { d:[1,0,0],  c:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]], s:0.94 },
            { d:[-1,0,0], c:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]], s:0.86 },
            { d:[0,1,0],  c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]], s:1.05 },
            { d:[0,-1,0], c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]], s:0.72 },
            { d:[0,0,1],  c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]], s:0.98 },
            { d:[0,0,-1], c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]], s:0.82 }
          ];
          const tc = new THREE.Color(), idx = [0,1,2,0,2,3], fuv = [[0,0],[1,0],[1,1],[0,1]];
          for (const [k, hex] of this.map.entries()) {
            const [x, y, z] = k.split(',').map(Number);
            tc.set(hex);
            for (let f = 0; f < 6; f++) {
              const fa = faces[f];
              if (this.has(x+fa.d[0], y+fa.d[1], z+fa.d[2])) continue;
              const r = Math.min(1, tc.r * fa.s), g = Math.min(1, tc.g * fa.s), b = Math.min(1, tc.b * fa.s);
              for (let j = 0; j < 6; j++) {
                const ci = idx[j], pt = fa.c[ci];
                pos.push((x+pt[0]-0.5)*size, (y+pt[1]-0.5)*size, (z+pt[2]-0.5)*size);
                norm.push(fa.d[0], fa.d[1], fa.d[2]);
                col.push(r, g, b);
                uv.push(fuv[ci][0], fuv[ci][1]);
              }
            }
          }
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geom.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
          geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
          geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          return geom;
        }
        build(size = 0.08, mat = voxelMat) {
          const m = new THREE.Mesh(this.buildGeo(size), mat);
          m.castShadow = true; m.receiveShadow = true;
          return m;
        }
      }

      // BESPOKE 20-CHAMPION MICRO-VOXEL SCULPTOR (Every single champion looks distinct!)
      function buildBespokeChampModel(c) {
        const root = new THREE.Group();
        const bodyG = new THREE.Group();
        const weaponG = new THREE.Group();
        bodyG.add(weaponG);
        root.add(bodyG);

        const g = new VoxelGrid();
        const w = new VoxelGrid();
        const id = c.id;

        if (id === 'rbc') {
          g.ellipsoid(0, 9, 0, 5.8, 5.8, 3.0, '#de423a');
          g.ellipsoid(0, 15, 0, 3.8, 2.0, 3.4, '#b8251e'); // cap
          g.ellipsoid(0, 10, -5, 4.0, 4.0, 3.2, '#73d0f5'); // oxygen bubble backpack
          g.set(-2, 10, 3, '#261816'); g.set(2, 10, 3, '#261816');
          g.box(-3, 0, -1, -1, 4, 1, '#a8221c'); g.box(1, 0, -1, 3, 4, 1, '#a8221c');
        } else if (id === 'neutrophil') {
          g.ellipsoid(0, 13, 0, 4.5, 4.3, 4.3, '#e3dccf');
          g.box(-3, 11, 3, 3, 14, 4, '#352b26'); g.set(-2, 12, 4, '#ffe899'); g.set(2, 12, 4, '#ffe899');
          g.box(-4, 4, -3, 4, 10, 3, '#d6cebf');
          g.box(-7, 4, 1, -4, 11, 3, '#f2efe6'); g.box(-6, 6, 3, -5, 9, 4, '#3896a3'); // cross shield
          w.line(5, 6, 2, 5, 16, 4, '#d9e7f0'); w.box(4, 6, 1, 6, 7, 3, '#d9a336'); // sword
        } else if (id === 'macrophage') {
          g.ellipsoid(0, 10, 0, 7.2, 6.6, 6.4, '#ebe6f7');
          [[-6,15,0],[0,17,0],[6,15,0],[-7,10,2],[7,10,2]].forEach(([x,y,z]) => g.ellipsoid(x,y,z,1.8,1.8,1.8,'#d6ccf0'));
          g.set(-2, 11, 6, '#2d2438'); g.set(2, 11, 6, '#2d2438'); g.box(-1, 8, 6, 1, 9, 6, '#e86882');
        } else if (id === 'tcell') {
          g.ellipsoid(0, 13, 0, 4.2, 4.0, 4.0, '#242f4d');
          g.box(-3, 12, 3, 3, 14, 4, '#f2d0b6'); g.set(-2, 13, 4, '#1a2033'); g.set(2, 13, 4, '#1a2033');
          g.line(4, 14, -1, 9, 16, -4, '#171f33'); // headband
          g.box(-3, 4, -2, 3, 10, 2, '#2b395c');
          w.line(4, 7, 2, 11, 14, 8, '#42f5ff'); // glowing cyan katana!
        } else if (id === 'bcell') {
          g.ellipsoid(0, 13, 0, 4.8, 4.6, 4.6, '#2d7d8a');
          g.ellipsoid(0, 12.5, 1.5, 3.4, 3.2, 3.2, '#7bd2db');
          g.set(-2, 13, 4, '#173840'); g.set(2, 13, 4, '#173840');
          g.box(-4, 2, -3, 4, 9, 3, '#2d7d8a'); g.box(-2, 2, 3, 2, 9, 3, '#e8b948');
          // Floating golden Y-antibodies around B-cell!
          [[-7,14,0],[7,14,0]].forEach(([ox,oy,oz]) => {
            w.box(ox, oy-2, oz, ox, oy, oz, '#f5c542'); w.set(ox-1, oy+1, oz, '#ffe27a'); w.set(ox+1, oy+1, oz, '#ffe27a');
          });
        } else if (id === 'platelet') {
          g.ellipsoid(0, 10, 0, 4.4, 4.0, 3.8, '#f7ce4f');
          g.ellipsoid(0, 14, 0, 4.8, 2.4, 4.6, '#f2b729'); // yellow hard hat
          g.set(-2, 10, 4, '#2e2116'); g.set(2, 10, 4, '#2e2116');
          g.box(-3, 3, -2, 3, 7, 2, '#4c7fb8'); // blue overalls
          w.ellipsoid(-6, 7, 1, 2.0, 2.0, 1.4, '#f2ebe0'); // bandage roll
        } else if (id === 'neuron') {
          g.ellipsoid(0, 13, 0, 4.2, 4.0, 3.8, '#62d9eb');
          g.line(-3, 16, 0, -7, 21, 0, '#3baec7'); g.line(0, 17, 0, 1, 22, -1, '#7cf0ff'); g.line(3, 16, 0, 7, 20, 0, '#3baec7'); // dendrites!
          g.set(-2, 13, 4, '#1a3c4a'); g.set(2, 13, 4, '#1a3c4a');
          g.box(-4, 2, -3, 4, 9, 3, '#29659e'); g.box(-4, 2, -3, 4, 3, 3, '#f2c744');
          w.line(5, 6, 1, 8, 13, 4, '#784c2c'); w.ellipsoid(8, 14, 4, 1.8, 1.8, 1.8, '#fff059'); // spark wand!
        } else if (id === 'stemcell') {
          g.ellipsoid(0, 12, 0, 5.2, 5.4, 4.8, (x,y,z) => (x+y+z)%3===0 ? '#f5d4f7' : ((x+y)%2===0 ? '#ccf2ff' : '#fff4cc'));
          g.ellipsoid(0, 6, 0, 3.0, 2.6, 3.0, '#e3d9ff');
          g.set(-2, 12, 5, '#5a4578'); g.set(2, 12, 5, '#5a4578');
          w.line(5, 6, 1, 7, 15, 3, '#8a593b'); w.ellipsoid(7, 16, 3, 1.6, 1.6, 1.6, '#ff7ab8'); // rainbow brush!
        } else if (id === 'muscle') {
          g.ellipsoid(0, 14, 0, 4.0, 4.0, 3.8, (x,y) => y%2===0 ? '#e37662' : '#cf5e4c');
          g.set(-2, 14, 4, '#2b1612'); g.set(2, 14, 4, '#2b1612');
          g.box(-5, 5, -3, 5, 11, 3, '#e37662'); g.box(-4, 4, -3, 4, 6, 3, '#3b2c27');
          w.box(-8, 8, -2, -5, 14, 2, '#f08975'); w.box(5, 8, -2, 8, 14, 2, '#f08975'); // flexing biceps!
        } else if (id === 'fatcell') {
          g.ellipsoid(0, 8, 0, 6.8, 6.4, 6.2, '#f7d979');
          g.ellipsoid(0, 14, 0, 5.0, 3.0, 4.6, '#fff6db'); // nightcap
          g.set(-2, 10, 6, '#574226'); g.set(2, 10, 6, '#574226');
          w.ellipsoid(0, 7, 6.5, 2.4, 2.6, 2.0, '#ffbf2b'); // golden energy droplet!
        } else if (id === 'influenza') {
          g.ellipsoid(0, 11, 0, 5.0, 4.8, 4.6, '#8d7ec9');
          [[0,18,0],[-5,16,0],[5,16,0],[-7,12,0],[7,12,0]].forEach(([x,y,z]) => g.line(0,11,0,x,y,z,'#614ea8'));
          g.box(-4, 4, -3, 4, 8, 3, '#2b2833'); // punk vest
          g.set(-2, 11, 5, '#1f1630'); g.set(2, 11, 5, '#1f1630');
        } else if (id === 'corona') {
          g.ellipsoid(0, 11, 0, 5.4, 5.4, 5.2, '#a83c73');
          [[-8,13,0],[8,13,0],[-6,17,0],[6,17,0],[0,13,-8]].forEach(([x,y,z]) => { g.line(0,11,0,x,y,z,'#8c2c5d'); g.ellipsoid(x,y,z,1.3,1.3,1.3,'#ff5e9c'); });
          g.box(-3, 17, -3, 3, 19, 3, '#f2c138'); // gold crown!
          g.set(-2, 12, 5, '#2b0f1e'); g.set(2, 12, 5, '#2b0f1e');
          w.line(6, 4, 2, 6, 15, 2, '#e3b22d'); w.ellipsoid(6, 16, 2, 1.5, 1.5, 1.5, '#ff3366'); // royal scepter!
        } else if (id === 'ecoli') {
          g.ellipsoid(0, 10, 0, 4.0, 6.8, 3.8, '#75b848');
          g.box(-4, 12, 3, 4, 15, 5, '#6e4e35'); g.set(-2, 13, 5, '#c9f0ff'); g.set(2, 13, 5, '#c9f0ff'); // goggles
          w.line(0, 14, -3, 6, 17, -9, '#538c2e'); w.line(0, 9, -3, -6, 10, -9, '#538c2e'); // flagella!
        } else if (id === 'staph') {
          [[0,11,1,4],[ -5,13,-1,3],[5,13,-1,3],[-4,7,0,2.8],[4,7,0,2.8],[0,16,-1,3]].forEach(([x,y,z,r]) => g.ellipsoid(x,y,z,r,r,r,'#ebb634'));
          g.box(-4, 13, -2, 4, 14, 5, '#d43b33'); // red bandana!
          g.set(-2, 11, 5, '#3b240b'); g.set(2, 11, 5, '#3b240b');
        } else if (id === 'strep') {
          for (let k = 0; k < 4; k++) {
            const ox = (k - 1.5) * 4.8;
            g.ellipsoid(ox, 7, -k, 2.8, 2.8, 2.8, k%2===0 ? '#4ca3cf' : '#5db4de');
            g.set(ox-1, 8, -k+3, '#163547'); g.set(ox+1, 8, -k+3, '#163547');
          }
        } else if (id === 'salmonella') {
          g.ellipsoid(0, 10, 0, 4.0, 6.6, 3.8, '#de6f35');
          g.box(-4, 12, 2, 4, 14, 4, '#241e1c'); g.set(-2, 13, 4, '#fff'); g.set(2, 13, 4, '#fff'); // bandit mask
          w.line(5, 6, 1, 5, 14, 2, '#d9e3eb'); w.box(4, 14, 2, 6, 16, 2, '#ffffff'); // silver fork!
        } else if (id === 'tb') {
          g.box(-5, 12, -4, 5, 18, 4, '#474247'); g.box(-4, 13, 4, 4, 16, 5, '#1f1b1f');
          g.box(-3, 14, 5, -1, 15, 5, '#ff3333'); g.box(1, 14, 5, 3, 15, 5, '#ff3333'); // glowing red eyes
          g.box(-6, 4, -4, 6, 12, 4, '#595257'); g.box(-5, 7, 4, 5, 10, 5, '#8c3232'); // heavy crimson armor
        } else if (id === 'hpylori') {
          for (let y = 3; y <= 13; y++) g.ellipsoid(Math.cos(y*0.7)*2, y, Math.sin(y*0.7)*2, 2.6, 1.4, 2.6, y%2===0 ? '#de529a' : '#bf3b7f');
          g.ellipsoid(0, 15, 0, 4.0, 3.8, 3.8, '#c79744'); g.ellipsoid(0, 15, 2.5, 2.4, 2.4, 2.0, '#a3e7f5'); // brass diving helmet
          w.box(3, 8, 1, 6, 11, 3, '#e0a938'); w.line(6, 9, 2, 12, 9, 2, '#d9e7f0'); // spinning drill!
        } else if (id === 'noro') {
          for (let x=-6;x<=6;x++) for (let y=4;y<=16;y++) for (let z=-6;z<=6;z++)
            if (Math.abs(x)+Math.abs(y-10)+Math.abs(z) <= 8.5) g.set(x,y,z, (x+y)%3===0 ? '#3a8b94' : '#266169');
          g.box(-3, 11, 5, -1, 12, 5, '#ffe642'); g.box(1, 11, 5, 3, 12, 5, '#ffe642'); // glowing yellow crystal eyes
        } else {
          // candida
          g.ellipsoid(0, 8, 0, 5.0, 4.8, 4.6, '#e3d8eb');
          g.ellipsoid(0, 14, 0, 7.0, 1.6, 6.6, '#7a5a94'); g.ellipsoid(0, 16.5, 0, 3.8, 2.6, 3.8, '#8d6aa8'); // mushroom witch hat
          g.set(-2, 11, 4, '#3d2c4a'); g.set(2, 11, 4, '#3d2c4a');
          w.line(-6, 2, 1, -6, 14, 1, '#7a5233'); w.ellipsoid(-6, 15, 1, 1.5, 1.5, 1.5, '#d98cff'); // spore staff!
        }

        const sz = 0.082;
        const bMesh = g.build(sz);
        const wMesh = w.map.size > 0 ? w.build(sz) : null;
        bodyG.add(bMesh);
        if (wMesh) weaponG.add(wMesh);

        const meshes = wMesh ? [bMesh, wMesh] : [bMesh];
        const box = new THREE.Box3().setFromObject(bodyG);
        const baseY = isFinite(box.min.y) ? -box.min.y : 0;
        bodyG.position.y = baseY;
        return { root, bodyG, weaponG, meshes, baseY };
      }

      // =========================================================================
      // 6. FLASHY 3D SKILL VFX SYSTEM (20 Distinct Skill Effects!)
      // =========================================================================
      const vfxList = [];

      // keepGeo: 공유 지오메트리(재사용) → 제거할 때 geometry.dispose() 하지 않음
      function addVfx(mesh, life, updateFn, keepGeo) {
        if (vfxList.length > 140) { const o = vfxList.shift(); scene.remove(o.mesh); disposeMesh(o.mesh, o.keepGeo); }
        scene.add(mesh);
        vfxList.push({ mesh, life, maxLife: life, updateFn, keepGeo: !!keepGeo });
      }
      function disposeMesh(m, keepGeo) {
        if (!m) return;
        if (!keepGeo && m.geometry && !(m.geometry.userData && m.geometry.userData.shared)) m.geometry.dispose();
        const mt = m.material;
        if (mt && !(mt.userData && mt.userData.shared)) { if (Array.isArray(mt)) mt.forEach(x => x.dispose()); else mt.dispose(); }
      }

      function spawnSkillVfx(ch, sk, tx, tz) {
        const theme = ch.def.vfx;
        const col = sk.col || (ch.team === 'cell' ? 0x5ef2ff : 0xff6fa8);
        const isUlt = sk.type === 'ult_nova' || sk.type === 'ult_beam';
        const rad = (sk.rad || 3.4) + ch.aoeBonus;

        // 1. Expanding Glowing Ground Shockwave Ring (for almost every cast, styled per theme!)
        const ringGeo = new THREE.RingGeometry(0.4, isUlt ? 1.1 : 0.75, theme === 'crystal' || theme === 'corona' ? 6 : 32);
        const ringMat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(ch.x, 0.14, ch.z);
        addVfx(ring, isUlt ? 0.85 : 0.52, (m, p) => {
          m.scale.setScalar(1 + p * (isUlt ? rad * 1.15 : rad * 0.85));
          m.rotation.z += 0.08;
          m.material.opacity = (1 - p) * 0.9;
        });

        // 2. Theme-specific Heroic 3D VFX!
        if (sk.type === 'shield' || sk.type === 'heal') {
          // Glowing Translucent Energy Dome + Rising Aura Pillars!
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(1.45, 16, 12),
            new THREE.MeshBasicMaterial({ color: col, wireframe: theme === 'knight' || theme === 'crystal', transparent: true, opacity: 0.42 })
          );
          dome.position.set(ch.x, 0.9, ch.z);
          addVfx(dome, 0.75, (m, p) => {
            m.position.set(ch.x, 0.9, ch.z);
            m.scale.setScalar(0.85 + Math.sin(p * Math.PI) * 0.55);
            m.rotation.y += 0.12;
            m.material.opacity = (1 - p) * 0.48;
          });
        } else if (theme === 'lightning') {
          // Towering Sky-to-Ground Electric Lightning Bolts!
          const count = isUlt ? 5 : 2;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * 6.28;
            const bx = (isUlt ? ch.x + Math.cos(ang) * 2.4 : tx);
            const bz = (isUlt ? ch.z + Math.sin(ang) * 2.4 : tz);
            const bolt = new THREE.Mesh(
              new THREE.CylinderGeometry(0.18, 0.45, 12, 6),
              new THREE.MeshBasicMaterial({ color: 0xfff566, transparent: true, opacity: 0.95 })
            );
            bolt.position.set(bx, 6, bz);
            addVfx(bolt, 0.42, (m, p) => {
              m.scale.set(1.4 - p, 1, 1.4 - p);
              m.rotation.y += 0.4;
              m.material.opacity = 1 - p;
            });
          }
        } else if (theme === 'slash') {
          // Giant Glowing Katana Crescent Arc Sweeping Forward!
          const arc = new THREE.Mesh(
            new THREE.TorusGeometry(isUlt ? 3.2 : 2.0, 0.22, 6, 20, Math.PI * 1.15),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
          );
          arc.rotation.x = Math.PI / 2;
          arc.rotation.z = Math.atan2(tx - ch.x, tz - ch.z) - Math.PI / 2;
          arc.position.set(ch.x, 0.85, ch.z);
          addVfx(arc, 0.4, (m, p) => {
            m.rotation.z += 0.25;
            m.scale.setScalar(0.9 + p * 0.8);
            m.material.opacity = 1 - p;
          });
        } else if (theme === 'antibody' || theme === 'corona') {
          // Orbiting Giant Golden Y-Antibody / Crimson Crown Pillars!
          const cnt = isUlt ? 8 : 4;
          for (let i = 0; i < cnt; i++) {
            const ang = (i / cnt) * 6.28;
            const pil = new THREE.Mesh(
              new THREE.OctahedronGeometry(isUlt ? 0.55 : 0.38, 0),
              new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92 })
            );
            pil.position.set(ch.x + Math.cos(ang)*1.2, 1.1, ch.z + Math.sin(ang)*1.2);
            addVfx(pil, 0.65, (m, p) => {
              const rNow = 1.2 + p * (rad * 0.9);
              const aNow = ang + p * 3.8;
              m.position.set(ch.x + Math.cos(aNow)*rNow, 1.1 + Math.sin(p*Math.PI)*1.2, ch.z + Math.sin(aNow)*rNow);
              m.rotation.x += 0.2; m.rotation.y += 0.2;
              m.material.opacity = 1 - p;
            });
          }
        } else if (theme === 'bubbles' || theme === 'prism' || theme === 'spore') {
          // Rising Translucent Oxygen Bubbles / Rainbow Prism Orbs / Purple Spore Cloud!
          const cols = theme === 'prism' ? [0xff7ab8, 0x78f0ff, 0xffe46b, 0xc48cff] : [col, 0xffffff];
          for (let i = 0; i < (isUlt ? 14 : 7); i++) {
            const a = Math.random() * 6.28, r = 0.6 + Math.random() * (rad * 0.7);
            const sp = new THREE.Mesh(
              new THREE.IcosahedronGeometry(0.35 + Math.random() * 0.35, 1),
              new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0.72 })
            );
            sp.position.set(ch.x + Math.cos(a)*r, 0.4, ch.z + Math.sin(a)*r);
            addVfx(sp, 0.7, (m, p) => {
              m.position.y += 0.09;
              m.scale.setScalar(1 + p * 0.7);
              m.material.opacity = (1 - p) * 0.75;
            });
          }
        } else if (theme === 'crystal' || theme === 'frost' || theme === 'quake') {
          // Erupting 3D Crystal Spikes / Ground-Crack Pillars around the champion!
          const cnt = isUlt ? 10 : 5;
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * 6.28;
            const r = isUlt ? 3.2 : 2.1;
            const cone = new THREE.Mesh(
              new THREE.ConeGeometry(0.45, isUlt ? 3.2 : 2.1, 4),
              new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })
            );
            cone.position.set(ch.x + Math.cos(a)*r, 0.1, ch.z + Math.sin(a)*r);
            addVfx(cone, 0.6, (m, p) => {
              const h = Math.sin(p * Math.PI);
              m.scale.set(1, Math.max(0.05, h * 1.25), 1);
              m.position.y = h * 1.1;
              m.material.opacity = 1 - p * 0.85;
            });
          }
        } else if (theme === 'drill' || theme === 'vortex' || theme === 'acid') {
          // Spinning 3D Vortex Cone / Tornado Spiral!
          const vor = new THREE.Mesh(
            new THREE.ConeGeometry(isUlt ? 3.2 : 2.0, 4.2, 8, 1, true),
            new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, wireframe: true, transparent: true, opacity: 0.85 })
          );
          vor.rotation.x = Math.PI;
          vor.position.set(ch.x, 2.0, ch.z);
          addVfx(vor, 0.65, (m, p) => {
            m.position.set(ch.x, 2.0, ch.z);
            m.rotation.y += 0.35;
            m.scale.setScalar(0.8 + p * 0.8);
            m.material.opacity = 1 - p;
          });
        }
        burst(ch.x, 0.5, ch.z, col, isUlt ? 24 : 12, isUlt ? 4.8 : 3.4);
      }

      // Floating 3D-to-Screen Gold & Damage Popups!

      // Floating 3D-to-Screen Gold & Damage Popups!
      const floatingLayer = $('floating-layer');
      const floatTexts = [];
      function spawnFloatingText(wx, wy, wz, text, colorHex, fontSize = '15px') {
        if (floatTexts.length > 48) { const o = floatTexts.shift(); o.el.remove(); }
        const el = document.createElement('div');
        el.className = 'float-txt';
        el.textContent = text;
        el.style.color = colorHex;
        el.style.fontSize = fontSize;
        floatingLayer.appendChild(el);
        floatTexts.push({ el, pos: new THREE.Vector3(wx, wy, wz), vy: 1.8, life: 1.05, maxLife: 1.05 });
      }

      // Global match state
      const match = {
        active: false, over: false, pauses: new Set(),
        get paused() { return this.pauses.size > 0; },
        time: 0, blueKills: 0, redKills: 0, side: 'cell', diff: 1,
        champions: [], minions: [], structures: [], projectiles: [], particles: [],
        relics: [], portals: [], wards: [], bushStrands: [], animProps: [], flames: [], drops: [], mascots: [], abyss: [],
        player: null, selected: null, firstBlood: false,
        augPending: 0, rerolls: 2, augOpen: false,
        camLocked: true, camPos: new THREE.Vector3(-48, 0, 0),
        camYaw: -0.78, camPitch: 0.72, camDist: 19.5, shake: 0,
        cursorWorld: new THREE.Vector3(0, 0, 0), cursorFresh: false,
        waveTimer: 1.2, clickRingLife: 0, aMove: false, superWave: { cell: 0, germ: 0 },
        feed: [], structKills: 0
      };
      let dropInst = null, abyssInst = null, strandInst = null;
      const MINION_GEOS = {};

      // 공유 지오메트리·재질 (투사체·파티클은 새로 만들지 않고 재사용 → 메모리/GC 부담 없음)
      const SHARED = (o) => { o.userData.shared = true; return o; };
      const GEO = {};
      const MAT = new Map();
      function sharedGeo(key, make) { return GEO[key] || (GEO[key] = SHARED(make())); }
      function glowMat(col) {
        const k = 'g' + col;
        let m = MAT.get(k);
        if (!m) { m = SHARED(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6 })); MAT.set(k, m); }
        return m;
      }
      let flashMat = null;

      function makeHpBar(width, isPlayer, team) {
        const grp = new THREE.Group();
        const bg = new THREE.Mesh(sharedGeo('hpbg' + width, () => new THREE.PlaneGeometry(width, 0.16)), hpMat(0x0b1218));
        const col = isPlayer ? 0x46d170 : (team === match.side ? 0x38c6d9 : 0xe05278);
        const fill = new THREE.Mesh(sharedGeo('hpfill' + width, () => new THREE.PlaneGeometry(width - 0.06, 0.11)), hpMat(col));
        fill.position.z = 0.01;
        grp.add(bg, fill);
        return { grp, fill, maxW: width - 0.06 };
      }
      function hpMat(col) {
        const k = 'hp' + col;
        let m = MAT.get(k);
        if (!m) { m = SHARED(new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); MAT.set(k, m); }
        return m;
      }
      function setHpBar(bar, r) {
        r = Math.max(0.01, Math.min(1, r));
        if (bar._r === r) return;
        bar._r = r;
        bar.fill.scale.x = r;
        bar.fill.position.x = -(1 - r) * (bar.maxW / 2);
      }

      // 바닥 인디케이터 (공격 사거리 원, 스킬 범위·방향, 포탑 사거리, 포탑 경고 레이저)
      const IND = {};
      function buildIndicators() {
        flashMat = SHARED(new THREE.MeshBasicMaterial({ color: 0xffffff }));
        [voxelMat, voxelMatTrans].forEach(m => m && SHARED(m));
        Object.values(MINION_GEOS).forEach(g => SHARED(g));
        const ring = (col, op) => {
          const m = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 64), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: false }));
          m.rotation.x = -Math.PI / 2; m.position.y = 0.07; m.visible = false; scene.add(m); return m;
        };
        IND.atk = ring(0x7cf7ff, 0.75);         // 어택땅 사거리 원
        IND.skill = ring(0xffe27a, 0.7);        // 스킬 범위 원
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
        disc.rotation.x = -Math.PI / 2; disc.position.y = 0.065; disc.visible = false; scene.add(disc); IND.disc = disc;
        const lg = new THREE.PlaneGeometry(1, 1); lg.translate(0, 0.5, 0);
        const line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
        line.rotation.x = -Math.PI / 2; line.position.y = 0.075; line.visible = false; scene.add(line); IND.line = line;
        IND.turret = ring(0xff4d5e, 0.55);       // 적 포탑 사거리
        const sel = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false }));
        sel.rotation.x = -Math.PI / 2; sel.position.y = 0.08; sel.visible = false; scene.add(sel); IND.sel = sel;
        // 눈덩이 표식 (대상 발밑에서 도는 눈꽃 고리)
        const mk = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 6), new THREE.MeshBasicMaterial({ color: 0x9cf2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }));
        mk.rotation.x = -Math.PI / 2; mk.position.y = 0.09; mk.visible = false; scene.add(mk); IND.mark = mk;
        // 무적 보호막 (구조물)
        GEO.shieldDome = SHARED(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2));
        GEO.laser = SHARED((() => { const g = new THREE.BoxGeometry(0.09, 0.09, 1); g.translate(0, 0, 0.5); return g; })());
      }

      function onResize() {
        const vp = $('viewport');
        const w = vp.clientWidth || window.innerWidth || 800, h = vp.clientHeight || window.innerHeight || 520;
        camera.aspect = w / h; camera.updateProjectionMatrix();
        // 세로 화면(휴대폰)에서는 좌우가 좁아지므로 카메라를 조금 멀리
        if (!match.userZoom) match.camDist = 19.5 * Math.pow(Math.min(2, Math.max(1, 1.15 / camera.aspect)), 0.7);
        renderer.setSize(w, h, false);
      }
      // 7. BUILD THE 100% COMPLETE, LUSH 3D MICRO-VOXEL HOWLING ABYSS MAP!
      // =========================================================================
      function initThreeSceneOnce() {
        if (engineReady) return;
        engineReady = true;
        const vp = document.getElementById('viewport');
        scene = new THREE.Scene();
        scene.background = new THREE.Color('#c8baa6');
        scene.fog = new THREE.Fog('#c8baa6', 44, 150);

        camera = new THREE.PerspectiveCamera(40, (vp.clientWidth || 800) / (vp.clientHeight || 520), 0.2, 280);
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        if (window.BioDevice && BioDevice.tuneGL && !renderer.__bioT) BioDevice.tuneGL(renderer);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;
        vp.appendChild(renderer.domElement);

        paperTex = makePaperTex('#ffffff', 18);
        voxelMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: paperTex, roughness: 0.88, metalness: 0.04 });
        voxelMatTrans = new THREE.MeshStandardMaterial({ vertexColors: true, map: paperTex, roughness: 0.85, transparent: true, opacity: 0.45 });

        hemiLight = new THREE.HemisphereLight(0xfff6e5, 0x9c866e, 0.65);
        scene.add(hemiLight);
        sunLight = new THREE.DirectionalLight(0xfff0d4, 0.74);
        sunLight.position.set(14, 34, 22);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 1024; sunLight.shadow.mapSize.height = 1024;
        const sc = 28;
        sunLight.shadow.camera.left = -sc; sunLight.shadow.camera.right = sc;
        sunLight.shadow.camera.top = sc; sunLight.shadow.camera.bottom = -sc;
        sunLight.shadow.camera.near = 4; sunLight.shadow.camera.far = 92;
        scene.add(sunLight);

        clickPlane = new THREE.Mesh(new THREE.PlaneGeometry(160, 32), new THREE.MeshBasicMaterial({ visible: false }));
        clickPlane.rotation.x = -Math.PI / 2; clickPlane.position.y = 0.02;
        scene.add(clickPlane);

        clickRing = new THREE.Mesh(
          new THREE.RingGeometry(0.32, 0.48, 24),
          new THREE.MeshBasicMaterial({ color: 0x46d170, side: THREE.DoubleSide, transparent: true, opacity: 0 })
        );
        clickRing.rotation.x = -Math.PI / 2; clickRing.position.y = 0.06;
        scene.add(clickRing);

        // 1) Bridge Deck with Braided DNA Double-Helix Mosaic
        const tileStep = 0.85, tiles = [], tc = new THREE.Color();
        for (let x = -BRIDGE_HALF_LEN; x <= BRIDGE_HALF_LEN; x += tileStep) {
          const { minZ, maxZ } = getBridgeBoundsZ(x);
          for (let z = minZ; z <= maxZ; z += tileStep) {
            const sideT = (x + BRIDGE_HALF_LEN) / (BRIDGE_HALF_LEN * 2);
            const isBorder = (z - minZ < 0.9) || (maxZ - z < 0.9);
            const dna1 = Math.sin(x * 0.24) * 1.9, dna2 = Math.sin(x * 0.24 + Math.PI) * 1.9;
            const onDNA = Math.abs(x) < 52 && (Math.abs(z - dna1) < 0.45 || Math.abs(z - dna2) < 0.45);
            const dC = Math.hypot(x, z);
            let hex;
            if (isBorder) hex = sideT < 0.45 ? '#548c96' : (sideT > 0.55 ? '#875491' : '#9c8b72');
            else if (dC > 3.1 && dC < 4.2) hex = '#c9a66b';
            else if (onDNA) hex = sideT < 0.48 ? '#6fb8c4' : (sideT > 0.52 ? '#b37dc2' : '#c9b083');
            else {
              const chk = ((Math.round(x/tileStep) + Math.round(z/tileStep)) & 1) === 0;
              hex = sideT < 0.35 ? (chk ? '#c6dfe2' : '#b7d3d6') : (sideT > 0.65 ? (chk ? '#dbc7de' : '#ceb6d1') : (chk ? '#e4d8c2' : '#d8cab0'));
            }
            tiles.push({ x, y: isBorder ? -0.11 : -0.15, z, h: isBorder ? 0.46 : 0.3, hex });
          }
        }
        const deckInst = new THREE.InstancedMesh(new THREE.BoxGeometry(tileStep*0.98, 1, tileStep*0.98), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9 }), tiles.length);
        deckInst.receiveShadow = true;
        const dummy = new THREE.Object3D();
        tiles.forEach((t, i) => {
          dummy.position.set(t.x, t.y, t.z); dummy.scale.set(1, t.h, 1); dummy.updateMatrix();
          deckInst.setMatrixAt(i, dummy.matrix); tc.set(t.hex); deckInst.setColorAt(i, tc);
        });
        deckInst.instanceMatrix.needsUpdate = true; deckInst.instanceColor.needsUpdate = true;
        scene.add(deckInst);

        // 2) Both Base Fountains + Shopkeeper NPC Stalls!
        [['cell', -67], ['germ', 67]].forEach(([team, xPos]) => {
          const isCell = team === 'cell';
          const fg = new VoxelGrid();
          for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) {
            const d = Math.hypot(x, z);
            if (d <= 12 && d >= 9.5) fg.set(x, 1, z, isCell ? '#4aa3b0' : '#944a9e');
            else if (d < 9.5) fg.set(x, 0, z, isCell ? '#9bf0f7' : '#d88cf0');
          }
          const fm = fg.build(0.24); fm.position.set(xPos, 0.02, 0); scene.add(fm);

          const sh = new VoxelGrid();
          sh.box(-6,0,-4,6,3,4, isCell ? '#b88e65' : '#63485c');
          sh.box(-7,4,-5,7,5,5, isCell ? '#d45b43' : '#7c4dbd');
          sh.ellipsoid(0,6,-1,2.4,2.4,2.4, isCell ? '#f5e1c8' : '#b89ec9');
          sh.box(-3,4,2,-2,5,2,'#ff6b6b'); sh.box(2,4,2,3,6,2,'#5ce6ff');
          const sm = sh.build(0.16); sm.position.set(xPos + (isCell ? -2 : 2), 0.15, -6.5);
          sm.rotation.y = isCell ? 0.5 : -0.5; scene.add(sm);
        });

        // 3) Massive Under-Bridge Support Pillars + Terraced Biological Cliffs!
        const cliffBlocks = [];
        for (let x = -64; x <= 64; x += 14) {
          const { minZ, maxZ } = getBridgeBoundsZ(x);
          const col = x < -10 ? '#77989e' : (x > 10 ? '#917496' : '#ad9d86');
          [minZ + 0.6, maxZ - 0.6].forEach(zS => {
            for (let y = -1; y >= -14; y -= 1.3) cliffBlocks.push({ x, y, z: zS, sx: 1.1, sy: 1.3, sz: 1.1, col });
          });
        }
        const addCliffs = (cx, cz, n, c1, c2) => {
          for (let i = 0; i < n; i++) {
            const a = (i/n)*6.28 + cx*0.1, r = 2.5 + (i%4)*2.4, h = 3.2 + ((i*7)%6)*1.6, w = 2.8 + (i%3)*1.4;
            cliffBlocks.push({ x: cx + Math.cos(a)*r, y: -4.5 + h/2, z: cz + Math.sin(a)*r, sx: w, sy: h, sz: w, col: i%2===0 ? c1 : c2 });
          }
        };
        addCliffs(-66, -15, 9, '#4f6d82', '#64859c'); addCliffs(-64, 15, 9, '#4f6d82', '#5f7e94');
        addCliffs( 66, -15, 9, '#78576d', '#946c86'); addCliffs( 64, 15, 9, '#78576d', '#8c647e');
        addCliffs( 34,  16, 8, '#6d7857', '#86946b');

        const cInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.94 }), cliffBlocks.length);
        cliffBlocks.forEach((b, i) => {
          dummy.position.set(b.x, b.y, b.z); dummy.scale.set(b.sx, b.sy, b.sz); dummy.updateMatrix();
          cInst.setMatrixAt(i, dummy.matrix); tc.set(b.col); cInst.setColorAt(i, tc);
        });
        cInst.instanceMatrix.needsUpdate = true; cInst.instanceColor.needsUpdate = true;
        scene.add(cInst);

        // 4) Blooming Bioluminescent Cellular Trees / Flora!
        [
          { x:-64, z:-9.6, col:'#48b8d6' }, { x:-58, z:9.8, col:'#5ccce8' }, { x:-48, z:-9.2, col:'#3b9ec4' },
          { x:-6.5, z:-8.6, col:'#f279a6' }, { x:6.5, z:-8.6, col:'#ff96bd' },
          { x:48, z:-9.2, col:'#e86898' }, { x:58, z:9.8, col:'#f279a6' }, { x:64, z:-9.6, col:'#ff8fb8' }
        ].forEach(fs => {
          const tg = new VoxelGrid();
          tg.box(-1,0,-1,1,7,1,'#5c4b42'); tg.ellipsoid(0,9,0,4.2,3.0,4.2,fs.col); tg.ellipsoid(2,10,-1,2.4,1.8,2.4,'#fff0f6');
          const tm = tg.build(0.22); tm.position.set(fs.x, -0.3, fs.z); scene.add(tm);
        });

        // 5) Horned Guardian Statues + Glowing Braziers + Hanging Collagen Chains!
        const statueXs = [-46, -28, -14, 14, 28, 46];
        const chainPts = [];
        statueXs.forEach((sx, idx) => {
          const { minZ, maxZ } = getBridgeBoundsZ(sx);
          [-1, 1].forEach(side => {
            const zE = side < 0 ? minZ - 0.5 : maxZ + 0.5;
            const g = new VoxelGrid();
            const c1 = sx < 0 ? '#74989e' : '#7a6380', c2 = sx < 0 ? '#4d737a' : '#573d5e';
            g.box(-3,0,-3,3,2,3,c2); g.box(-2,3,-2,2,9,2,c1);
            g.line(-2,8,side*2,-4,13,side*4,c2); g.line(2,8,side*2,4,13,side*4,c2);
            g.box(-2,10,-2,2,11,2,'#4a3d35');
            const m = g.build(0.22); m.position.set(sx, 0, zE); scene.add(m);
            const fl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), new THREE.MeshStandardMaterial({ color:'#ff943b', emissive:'#e85d1a', emissiveIntensity:0.75 }));
            fl.position.set(sx, 2.75, zE); scene.add(fl);
            match.flames.push({ mesh: fl, baseY: 2.75, phase: idx + side });
          });
          if (idx < statueXs.length - 1 && statueXs[idx+1] - sx <= 28) {
            const x1 = sx, x2 = statueXs[idx+1];
            [-1, 1].forEach(side => {
              const z1 = side < 0 ? getBridgeBoundsZ(x1).minZ - 1.1 : getBridgeBoundsZ(x1).maxZ + 1.1;
              const z2 = side < 0 ? getBridgeBoundsZ(x2).minZ - 1.1 : getBridgeBoundsZ(x2).maxZ + 1.1;
              for (let k = 1; k < 14; k++) {
                const f = k / 14;
                chainPts.push([x1 + (x2-x1)*f, 1.5 - Math.sin(f*Math.PI)*1.8, z1 + (z2-z1)*f]);
              }
            });
          }
        });

        // 콜라겐 사슬: 고리 하나하나를 따로 그리지 않고 한 번에 (InstancedMesh)
        const chainInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: '#6b5e54', roughness: 0.85 }), chainPts.length);
        chainPts.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); chainInst.setMatrixAt(i, dummy.matrix); });
        chainInst.instanceMatrix.needsUpdate = true; scene.add(chainInst);

        // 6) Cascading Bioluminescent Lymphatic Waterfall + Glowing River + Abyssal Blood Cells!
        const wf = new THREE.Mesh(new THREE.BoxGeometry(5.5, 16, 1.4), new THREE.MeshStandardMaterial({ color:'#72c8f0', emissive:'#2c7ea6', emissiveIntensity:0.25, transparent:true, opacity:0.72 }));
        wf.position.set(22, -7.2, 10.6); wf.rotation.x = 0.22; scene.add(wf);
        const river = new THREE.Mesh(new THREE.PlaneGeometry(38, 50), new THREE.MeshStandardMaterial({ color:'#6bb8db', emissive:'#2a6f91', emissiveIntensity:0.2, transparent:true, opacity:0.55 }));
        river.rotation.x = -Math.PI/2; river.position.set(16, -13.5, 4); scene.add(river);
        // 물방울·심연 적혈구도 InstancedMesh 한 개씩 (그리기 호출 58번 → 2번)
        dropInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.68, 0.36), new THREE.MeshStandardMaterial({ color:'#d4f5ff', emissive:'#6ad1f7', emissiveIntensity:0.45 }), 22);
        for (let i = 0; i < 22; i++) {
          const ox = 22 + (Math.random()-0.5)*4.5, oy = -Math.random()*14;
          match.drops.push({ x: ox, y: oy, ox, spd: 6 + Math.random()*3 });
        }
        scene.add(dropInst);
        abyssInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.28, 0.65), new THREE.MeshStandardMaterial({ color:'#d95b52', roughness:0.85 }), 36);
        for (let i = 0; i < 36; i++) {
          const y = -3.2 - Math.random()*10;
          match.abyss.push({ x: (Math.random()-0.5)*145, y, z: (Math.random()<0.5?-1:1)*(9.5+Math.random()*16), baseY: y, rx: 0, spd: 1.5 + Math.random()*1.4, phase: Math.random()*6.28 });
        }
        scene.add(abyssInst);

        // 7) 7 Organic Swaying Villi Bushes
        // 융모 부시: 가닥 224개를 InstancedMesh 하나로 (흔들림은 행렬만 갱신)
        const strandGeo = new THREE.BoxGeometry(0.16, 0.96, 0.16); strandGeo.translate(0, 0.48, 0);
        const bCols = ['#539c62', '#66b375', '#448552', '#7ac787'];
        strandInst = new THREE.InstancedMesh(strandGeo, new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.85 }), BUSHES.length * 32);
        strandInst.castShadow = true;
        let si = 0;
        BUSHES.forEach(b => {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(b.rx*0.86, b.rx*0.94, 0.08, 14), new THREE.MeshStandardMaterial({ color:'#457d50', roughness:0.95 }));
          pad.scale.set(1, 1, b.rz / b.rx); pad.position.set(b.x, 0.04, b.z); scene.add(pad);
          for (let i = 0; i < 32; i++) {
            const a = Math.random() * 6.28, r = Math.sqrt(Math.random());
            const sx = b.x + Math.cos(a) * b.rx * r * 0.88, sz = b.z + Math.sin(a) * b.rz * r * 0.88;
            tc.set(bCols[i % 4]); strandInst.setColorAt(si, tc);
            match.bushStrands.push({ sx, sz, sy: 0.7 + Math.random() * 0.75, phase: sx * 0.6 + sz });
            si++;
          }
        });
        strandInst.instanceColor.needsUpdate = true;
        scene.add(strandInst);

        // 8) ATP 회복 유물 4개 + 소포체 포털 2개 + 다리 위 마스코트 세포 2마리
        RELICS_DEF.forEach(rd => {
          const grp = new THREE.Group(); grp.position.set(rd.x, 0, rd.z);
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.12, 16), new THREE.MeshStandardMaterial({ color:'#d1c4ac', map:paperTex }));
          pad.position.y = 0.06; grp.add(pad);
          const cg = new VoxelGrid(); cg.box(-1,0,-1,1,5,1,'#54d97c'); cg.box(-3,2,-1,3,3,1,'#9bffb8');
          const orb = cg.build(0.11); orb.position.y = 0.55; grp.add(orb);
          const wave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.15, 32), new THREE.MeshBasicMaterial({ color:0x54d97c, side:THREE.DoubleSide, transparent:true, opacity:0 }));
          wave.rotation.x = -Math.PI/2; wave.position.y = 0.15; grp.add(wave);
          scene.add(grp);
          match.relics.push({ x:rd.x, z:rd.z, orb, wave, ready:true, cd:0, waveAnim:0 });
        });

        PORTALS_DEF.forEach(p => {
          const grp = new THREE.Group(); grp.position.set(p.x, 0, p.z);
          const col = p.team === 'cell' ? 0x45d3e8 : 0xc668f0;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.16, 8, 20), new THREE.MeshStandardMaterial({ color:col, emissive:col, emissiveIntensity:0.4 }));
          ring.position.y = 1.15; grp.add(ring);
          scene.add(grp);
          match.portals.push({ ...p, ring });
        });

        const pg = new VoxelGrid();
        pg.ellipsoid(0,4,0,3.4,3.0,3.2,'#fff7e6'); pg.set(-2,7,0,'#c7a47b'); pg.set(2,7,0,'#c7a47b');
        pg.set(-1,5,3,'#2b221c'); pg.set(1,5,3,'#2b221c'); pg.box(-1,3,3,1,3,4,'#f58c9b');
        const mascotGeo = pg.buildGeo(0.08);
        [[-2.5, -5.8], [2.8, -5.6]].forEach(([px, pz], idx) => {
          const m = new THREE.Mesh(mascotGeo, voxelMat); m.castShadow = true; m.position.set(px, 0.05, pz); scene.add(m);
          match.mascots.push({ mesh: m, x: px, z: pz, phase: idx * 2.5 });
        });

        // 9) Pre-build 6 Detailed Micro-Voxel Minion Geometries
        const sz = 0.056;
        const makeMinionGeo = (team, kind) => {
          const g = new VoxelGrid();
          if (team === 'cell' && kind === 'melee') {
            g.ellipsoid(0,9,0,3,3,3,'#e8f4f5'); g.box(-2,8,2,2,10,3,'#2b4752'); g.box(-3,3,-2,3,6,2,'#3a919e');
            g.box(-5,3,1,-3,8,3,'#f2efe6'); g.line(4,3,1,4,10,3,'#d6e3eb');
          } else if (team === 'cell' && kind === 'caster') {
            g.ellipsoid(0,9,0,3,3.3,3,'#2d7d8a'); g.box(-3,1,-2,3,6,2,'#2d7d8a'); g.line(4,1,1,4,10,2,'#8a5934'); g.set(4,11,2,'#ffe46b');
          } else if (team === 'cell' && kind === 'cannon') {
            g.box(-5,2,-5,5,6,5,'#4696a3'); g.ellipsoid(0,9,-2,2.6,2.6,2.6,'#ebe6f7'); g.box(-2,5,3,2,8,10,'#2e6a75'); g.box(-2,6,10,2,7,11,'#ffe46b');
          } else if (team === 'germ' && kind === 'melee') {
            g.ellipsoid(0,8,0,3.2,3,3,'#a33b6e'); g.box(-3,3,-2,3,6,2,'#5e2348'); g.line(4,3,1,5,10,3,'#4a3d47'); g.ellipsoid(5,10,3,1.4,1.4,1.4,'#d94878');
          } else if (team === 'germ' && kind === 'caster') {
            g.ellipsoid(0,10,0,4.2,1.4,4.2,'#7a458c'); g.ellipsoid(0,7,0,2.8,2.6,2.8,'#d8c5e3'); g.box(-3,1,-2,3,5,2,'#5c316b'); g.ellipsoid(4,11,2,1.4,1.4,1.4,'#e078ff');
          } else {
            g.box(-5,2,-5,5,7,5,'#473e47'); g.box(-5,4,-4,5,6,4,'#8c2b48'); g.box(-2,5,3,2,8,10,'#302830'); g.box(-2,6,10,2,7,11,'#ff4da6');
          }
          return g.buildGeo(kind === 'cannon' ? sz * 1.15 : sz);
        };
        ['cell','germ'].forEach(tm => ['melee','caster','cannon'].forEach(kd => {
          MINION_GEOS[tm + '_' + kd] = makeMinionGeo(tm, kd);
        }));

        buildIndicators();
        bindGameInputs();
        window.addEventListener('resize', onResize);
      }

      // =========================================================================

      // =========================================================================
      // 8. 구조물 (넥서스·쌍둥이 포탑·억제기·포탑 2개) & 3v3 챔피언
      // =========================================================================
      const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
      function disposeTree(obj) { if (obj) obj.traverse(o => { if (o.isMesh) disposeMesh(o); }); }

      function clearMatchEntities() {
        [...match.champions, ...match.minions, ...match.structures].forEach(e => {
          if (e.root) { scene.remove(e.root); disposeTree(e.root); }
          if (e.laser) scene.remove(e.laser);
          if (e.tag) e.tag.remove();
        });
        match.projectiles.forEach(p => scene.remove(p.mesh));
        match.particles.forEach(p => { scene.remove(p.mesh); partPool.push(p.mesh); });
        match.wards.forEach(w => { scene.remove(w.root); });
        vfxList.forEach(v => { scene.remove(v.mesh); disposeMesh(v.mesh, v.keepGeo); }); vfxList.length = 0;
        floatTexts.forEach(f => f.el.remove()); floatTexts.length = 0;
        match.champions = []; match.minions = []; match.structures = [];
        match.projectiles = []; match.particles = []; match.wards = []; match.animProps = [];
        $('kill-feed').innerHTML = '';
      }

      function domeMat(team) {
        const k = 'dome' + team;
        let m = MAT.get(k);
        if (!m) { m = SHARED(new THREE.MeshBasicMaterial({ color: team === 'cell' ? 0x7cf7ff : 0xff7ad9, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })); MAT.set(k, m); }
        return m;
      }
      function laserMat(hot) {
        const k = 'laser' + (hot ? 1 : 0);
        let m = MAT.get(k);
        if (!m) { m = SHARED(new THREE.MeshBasicMaterial({ color: hot ? 0xff2a2a : 0xff7a7a, transparent: true, opacity: 0.8, depthWrite: false })); MAT.set(k, m); }
        return m;
      }

      function spawnStructure(team, type, x, z, maxHp, tier) {
        const grp = new THREE.Group(); grp.position.set(x, 0, z);
        const isCell = team === 'cell';
        const base = new VoxelGrid();
        const spin = new VoxelGrid();

        if (type === 'nexus') {
          for (let ix=-9;ix<=9;ix++) for (let iz=-9;iz<=9;iz++) {
            const d = Math.hypot(ix, iz);
            if (d<=9) base.set(ix,0,iz, isCell ? '#4f919c' : '#783b80');
            if (d<=6) base.set(ix,1,iz, isCell ? '#7bc2cd' : '#a158a8');
          }
          if (isCell) {
            spin.ellipsoid(0, 7, 0, 3.6, 3.6, 3.6, '#5ef0ff');
            for (let y=0;y<=15;y++) {
              const a = y*0.48;
              spin.set(Math.cos(a)*5, y, Math.sin(a)*5, '#f7c948');
              spin.set(Math.cos(a+Math.PI)*5, y, Math.sin(a+Math.PI)*5, '#2f8c96');
            }
          } else {
            spin.ellipsoid(0, 8, 0, 4.8, 4.8, 4.8, '#a83c73');
            [[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,0,-1],[1,1,0],[-1,1,0]].forEach(([dx,dy,dz]) => {
              spin.line(0,8,0,dx*7,8+dy*7,dz*7,'#75204d'); spin.ellipsoid(dx*7,8+dy*7,dz*7,1.4,1.4,1.4,'#ff599e');
            });
          }
        } else if (type === 'inhib') {
          base.ellipsoid(0,1,0,6.5,1.4,6.5, isCell ? '#52939e' : '#733e7d');
          if (isCell) { spin.ellipsoid(0,4,0,5,2.8,3.2,'#e68c4c'); spin.box(-2,4,-1,2,5,1,'#ffe36e'); }
          else { for (let a=0;a<20;a++){ const ang=(a/20)*6.28; spin.ellipsoid(Math.cos(ang)*4,4,Math.sin(ang)*4,1,1,1, a%2===0?'#c864f0':'#ff6ba8'); } }
        } else {
          base.box(-4,0,-4,4,2,4, isCell ? '#6c9ea6' : '#6c4573');
          base.box(-3,3,-3,3,12,3, isCell ? '#cde3e6' : '#523857');
          base.box(-4,12,-4,4,14,4, isCell ? '#328290' : '#8f356b');
          if (isCell) { spin.box(0,0,0,0,4,0,'#f5c542'); spin.line(0,4,0,-3,7,0,'#ffe27a'); spin.line(0,4,0,3,7,0,'#ffe27a'); }
          else { spin.ellipsoid(0,3,0,2.2,2.2,2.2,'#ff4d94'); spin.line(-4,3,0,4,3,0,'#c72c6c'); }
        }

        grp.add(base.build(type === 'nexus' ? 0.21 : 0.15));
        const spinMesh = spin.build(type === 'nexus' ? 0.18 : 0.14);
        spinMesh.position.y = type === 'turret' ? 2.4 : 0.5;
        grp.add(spinMesh);
        match.animProps.push({ obj: spinMesh, baseY: spinMesh.position.y, speed: isCell ? 1.1 : -1.2 });

        // 앞 건물이 살아 있는 동안 켜지는 무적 보호막
        const dome = new THREE.Mesh(GEO.shieldDome, domeMat(team));
        dome.scale.setScalar(type === 'nexus' ? 2.6 : type === 'inhib' ? 1.75 : 1.5);
        dome.scale.y *= type === 'turret' ? 2.4 : 1.6;
        dome.visible = false; grp.add(dome);

        const hpBar = makeHpBar(type === 'nexus' ? 2.2 : 1.5, false, team);
        hpBar.grp.position.y = type === 'turret' ? 3.9 : 3.2;
        grp.add(hpBar.grp);
        scene.add(grp);
        const s = { root: grp, team, type, tier, x, z, hp: maxHp, maxHp, hpBar, atkCd: 0, alive: true, prot: false, dome,
          arm: type === 'turret' ? 35 : 25, range: 7.5, target: null, heat: 0, heatTarget: null, aggroLock: 0, respawnT: 0, laser: null,
          name: type === 'nexus' ? (isCell ? 'DNA 넥서스' : '캡시드 넥서스') : type === 'inhib' ? '억제기' : (tier === 4 ? '쌍둥이 포탑' : tier + '차 포탑') };
        if (type === 'turret') {
          s.laser = new THREE.Mesh(GEO.laser, laserMat(false));
          s.laser.visible = false; scene.add(s.laser);
        }
        match.structures.push(s);
      }

      function newCC() { return { stun:0, root:0, silence:0, slowT:0, slowPct:0, poisonT:0, poisonDps:0, poisonSrc:null, poisonTick:0, knockT:0, kvx:0, kvz:0, max:{} }; }

      function spawnChampion(champId, team, isPlayer, slotIdx) {
        const def = CHAMPIONS.find(c => c.id === champId);
        const built = buildBespokeChampModel(def);
        const hpBar = makeHpBar(1.35, isPlayer, team);
        hpBar.grp.position.y = 2.15;
        built.root.add(hpBar.grp);

        const sx = team === 'cell' ? -63 : 63;
        const sz = (slotIdx - 1) * 2.4;
        built.root.position.set(sx, 0, sz);
        built.root.rotation.y = team === 'cell' ? Math.PI/2 : -Math.PI/2;
        scene.add(built.root);

        const tag = document.createElement('div');
        tag.className = 'ctag ' + (team === match.side ? 'ally' : 'foe') + (isPlayer ? ' me' : '');
        tag.innerHTML = '<span class="lv">1</span><span class="nm">' + def.name + '</span><div class="cc hidden"><span class="ci"></span><span class="cl"></span><i><b></b></i></div><span class="mk hidden">❄</span>';
        floatingLayer.appendChild(tag);

        return {
          def, team, isPlayer, root: built.root, bodyG: built.bodyG, weaponG: built.weaponG,
          meshes: built.meshes, baseY: built.baseY, hpBar, tag, slot: slotIdx,
          x: sx, z: sz, y: 0, rotY: built.root.rotation.y, vx: 0, vz: 0,
          maxHp: def.hp, hp: def.hp, maxMp: def.mp, mp: def.mp, shield: 0, shieldT: 0,
          ad: def.ad, arm: def.arm, range: def.range, ms: def.ms,
          atkCdBase: def.attackType === 'ranged' ? 0.80 : 0.76, atkCd: 0,
          cdr: 0, mpRegen: 7, mpCostMult: 1, lifesteal: 0, crit: 0, aoeBonus: 0,
          onHitBolt: 0, snowBonus: 0, snowCdMult: 1, killRush: false, rushTimer: 0,
          dmgReduce: 0, thorns: 0, hpRegenPct: 0, executeBonus: 0, bushAmbush: 0, ambushT: 0, resetOnKill: false,
          qPierce: false, kiteMs: 0, kiteT: 0, lowHpAd: 0, splash: 0, dashMult: 1, dashRange: 0, ccDur: 1, tenacity: 0,
          skillMult: { q:1, w:1, e:1, r:1 }, skillCdr: { q:0, w:0, e:0, r:0 },
          cds: { q:0, w:0, e:0, r:0, d:0, f:0 },
          level: 1, xp: 0, moveTarget: null, attackTarget: null, aMovePt: null, alive: true, respawnTimer: 0,
          bush: -1, wasBush: false, vis: { cell: true, germ: true }, revealT: 0, invuln: 0, flashT: 0, combatT: 0, lastHitT: -9, harassT: 0,
          cc: newCC(), dash: null, snowMark: null, portalCd: 0,
          k: 0, d: 0, a: 0, cs: 0, streak: 0, multi: 0, multiT: -99,
          gold: 500, earned: 0, nextAug: 200, augStep: 250, augs: {}, augList: [], hits: new Map(),
          items: { hp: 2, mp: 1, ward: 1 },
          ai: { t: Math.random() * 0.3, state: 'lane', wardT: 25 + Math.random() * 30, ambushT: 0, ambushCd: 0 },
          animT: Math.random() * 6, castAnimT: 0, swingT: 0, _mat: null
        };
      }

      function startBioAramMatch(blueIds, redIds, side, diff) {
        initThreeSceneOnce();
        clearMatchEntities();

        match.side = side || 'cell'; match.diff = diff == null ? 1 : diff;
        match.active = true; match.over = false; match.pauses.clear();
        match.time = 0; match.blueKills = 0; match.redKills = 0; match.firstBlood = false;
        match.augPending = 0; match.rerolls = 2; match.augOpen = false; match.selected = null; match.aMove = false;
        match.structKills = 0; match.goldAcc = 0; match.waveTimer = 0.8; match.shake = 0;
        match.userZoom = false; match.camLocked = true; match.camYaw = match.side === 'cell' ? -0.78 : -0.78 + Math.PI;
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

        blueIds.forEach((cid, i) => {
          const ch = spawnChampion(cid, 'cell', match.side === 'cell' && i === 0, i);
          match.champions.push(ch);
          if (ch.isPlayer) match.player = ch;
        });
        redIds.forEach((cid, i) => {
          const ch = spawnChampion(cid, 'germ', match.side === 'germ' && i === 0, i);
          match.champions.push(ch);
          if (ch.isPlayer) match.player = ch;
        });
        if (DEBUG && /[?&]auto/.test(location.search)) match.player.autoPilot = true;

        match.camPos.set(match.player.x, 0, match.player.z);
        setupPlayerHud();
        renderAugChips();
        announce('생명과학 칼바람 3v3 개시! 골드를 모으면 강화 카드 3장 중 하나를 고릅니다 · Tab 전적표 · Esc 메뉴');
        sfx(440, 880, 0.2, 'triangle', 0.08);

        onResize();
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
      const JINGLE = {
        first: [[392, 0], [523, 0.09], [659, 0.18], [784, 0.27], [1047, 0.4]],
        multi: [[523, 0], [659, 0.08], [784, 0.16], [1047, 0.26]],
        kill: [[523, 0], [784, 0.1]],
        shutdown: [[880, 0], [698, 0.1], [988, 0.22]],
        ace: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [1319, 0.42]],
        tower: [[220, 0], [165, 0.16]],
        bad: [[440, 0], [349, 0.14], [262, 0.3]],
        inhib: [[196, 0], [262, 0.16], [392, 0.32]]
      };
      function playJingle(name) {
        const j = JINGLE[name]; if (!j) return;
        const type = name === 'tower' || name === 'bad' ? 'sawtooth' : 'triangle';
        j.forEach(([f, d]) => sfx(f, f * 1.01, 0.22, type, 0.06, d));
      }
      function queueBanner(title, sub, col, snd) {
        if (bannerQ.length > 4) bannerQ.shift();
        bannerQ.push({ title, sub, col, snd });
        if (bannerTimer <= 0) nextBanner();
      }
      function nextBanner() {
        const b = bannerQ.shift(); const el = $('banner');
        if (!b) { el.classList.add('hidden'); return; }
        el.innerHTML = '<div class="bn-t" style="color:' + b.col + '">' + b.title + '</div>' + (b.sub ? '<div class="bn-s">' + b.sub + '</div>' : '');
        el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
        bannerTimer = 2.3;
        playJingle(b.snd);
      }
      function unitIcon(u) {
        if (!u) return '<span class="kf-i" style="background:#555">?</span>';
        if (u.def) return '<span class="kf-i" style="background:' + u.def.color + '">' + u.def.emoji + '</span><span class="kf-n">' + u.def.name + '</span>';
        if (u.type) return '<span class="kf-i" style="background:' + (u.team === 'cell' ? '#2f8c96' : '#8f356b') + '">🏰</span><span class="kf-n">' + u.name + '</span>';
        if (u.kind) return '<span class="kf-i" style="background:' + (u.team === 'cell' ? '#2f8c96' : '#8f356b') + '">🦠</span><span class="kf-n">미니언</span>';
        return '<span class="kf-i" style="background:#555">' + (u.icon || '?') + '</span><span class="kf-n">' + (u.name || '') + '</span>';
      }
      function feedAdd(killer, victim) {
        const el = document.createElement('div');
        const good = victim.team !== match.side;
        el.className = 'kf ' + (good ? 'good' : 'bad') + ((killer && killer.isPlayer) || victim.isPlayer ? ' me' : '');
        el.innerHTML = unitIcon(killer) + '<span class="kf-x">⚔</span>' + unitIcon(victim);
        const box = $('kill-feed');
        box.prepend(el);
        while (box.children.length > 5) box.lastChild.remove();
        setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 7000);
      }

      // 파티클: 메시를 버리지 않고 모아 두었다가 다시 씀 (지오메트리·재질 공유)
      const PART_MAX = 240;
      const partPool = [];
      function burst(x, y, z, col, cnt = 10, spd = 3.2) {
        if (simFast) return;
        if (window.BioDevice && BioDevice.glScale < 0.8) cnt = Math.ceil(cnt * 0.55);
        cnt = Math.min(cnt, PART_MAX - match.particles.length);
        const geo = sharedGeo('part', () => new THREE.BoxGeometry(0.15, 0.15, 0.15));
        const mat = glowMat(col);
        for (let i = 0; i < cnt; i++) {
          let m = partPool.pop();
          if (!m) m = new THREE.Mesh(geo, mat); else m.material = mat;
          m.position.set(x, y + 0.6, z); scene.add(m);
          const a = Math.random() * 6.28, s = (0.4 + Math.random() * 0.8) * spd;
          match.particles.push({ mesh: m, vx: Math.cos(a)*s, vy: 1.6 + Math.random()*2.6, vz: Math.sin(a)*s, life: 0.45 + Math.random()*0.25 });
        }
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
          if (wx !== undefined && wz !== undefined) spawnFloatingText(wx, 1.5, wz, '+' + amount + 'G', '#ffe259', amount >= 100 ? '20px' : '15px');
          if (reason) announce(reason + ' (+' + amount + 'G)');
        }
        // 한 번에 큰 골드가 들어와 기준을 여러 번 넘어도 하나도 빠뜨리지 않고 차례로 쌓음
        while (ch.earned >= ch.nextAug) {
          ch.nextAug += ch.augStep;
          ch.augStep += 50;
          if (ch.isPlayer) match.augPending++;
          else aiTakeAugment(ch);
        }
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
        if (ch.alive && seenByPlayer(ch) && nearCam(ch)) burst(ch.x, 0.3, ch.z, 0x7cf7ff, 10, 2.4);
        if (ch.isPlayer) { spawnFloatingText(ch.x, 2.4, ch.z, 'LEVEL UP! ' + ch.level, '#7cf7ff', '17px'); sfx(520, 1040, 0.18, 'triangle', 0.06); }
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
      function openAugmentModal() {
        if (match.augOpen) return;
        match.augOpen = true; match.pauses.add('aug');
        drawAugCards(rollCards(match.player, 3));
        $('augment-modal').classList.remove('hidden');
        sfx(400, 720, 0.2, 'sine', 0.08);
      }
      function drawAugCards(cards) {
        const p = match.player;
        match.augCards = cards;
        const wrap = $('augment-cards-wrap');
        wrap.innerHTML = '';
        $('aug-pending').textContent = match.augPending > 1 ? '연속 달성! 남은 카드 선택 ' + match.augPending + '번' : '';
        const rr = $('btn-reroll');
        rr.textContent = '🎲 주사위 리롤 (' + match.rerolls + '/2)';
        rr.disabled = match.rerolls <= 0;
        cards.forEach((card, i) => {
          const div = document.createElement('button');
          div.type = 'button';
          const tierLabel = card.tier === 'prism' ? '프리즘 등급' : (card.tier === 'gold' ? '골드 등급' : '실버 등급');
          const tierCol = card.tier === 'prism' ? 'text-[#e38cff]' : (card.tier === 'gold' ? 'text-[#ffe27a]' : 'text-[#b5cde0]');
          const have = p.augs[card.id] || 0;
          div.className = 'augment-card tier-' + card.tier + ' rounded-2xl p-3 sm:p-4 text-left flex flex-col justify-between gap-2 sm:gap-3 cursor-pointer';
          div.innerHTML =
            '<div>' +
              '<div class="flex items-center justify-between mb-2">' +
                '<span class="text-2xl sm:text-3xl">' + card.icon + '</span>' +
                '<span class="text-[10px] font-extrabold uppercase tracking-wider ' + tierCol + '">' + tierLabel + '</span>' +
              '</div>' +
              (card.cls ? '<span class="role-badge">' + CLS_NAME[card.cls] + ' 특화</span>' : '') +
              '<h3 class="text-base font-black text-white">' + card.title + '</h3>' +
              '<p class="text-xs text-[#b5c4d1] mt-1.5 leading-relaxed">' + card.desc + '</p>' +
              '<div class="stack-line">' + (have ? '보유 ' + have + '중첩 → <b>' + (have + 1) + '중첩</b>' : '새 카드') + '</div>' +
            '</div>' +
            '<div class="text-center py-1.5 rounded-lg bg-[#c8aa6e]/15 border border-[#c8aa6e]/50 text-xs font-extrabold text-[#ffe27a]">' + (COARSE ? '' : '[' + (i + 1) + '] ') + '이 강화 선택하기</div>';
          div.addEventListener('click', () => chooseAug(card));
          wrap.appendChild(div);
        });
      }
      function chooseAug(card) {
        if (!card || !match.augOpen) return;
        const p = match.player;
        takeAugment(p, card);
        renderAugChips();
        match.augPending = Math.max(0, match.augPending - 1);
        sfx(520, 1040, 0.22, 'triangle', 0.09);
        burst(p.x, 0.4, p.z, 0xffe27a, 24, 4.4);
        announce('✨ 강화 적용: ' + card.title + (p.augs[card.id] > 1 ? ' ×' + p.augs[card.id] : '') + '!');
        if (match.augPending > 0) {
          drawAugCards(rollCards(p, 3));
          const w = $('augment-cards-wrap'); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop');
        } else {
          $('augment-modal').classList.add('hidden');
          match.augOpen = false; match.pauses.delete('aug');
        }
      }
      function renderAugChips() {
        const p = match.player; if (!p) return;
        $('active-augments').innerHTML = p.augList.map(c => {
          const n = p.augs[c.id];
          return '<span class="aug-chip tier-' + c.tier + '" title="' + c.title + ' — ' + c.desc + '">' + c.icon + (n > 1 ? '<b>×' + n + '</b>' : '') + '</span>';
        }).join('');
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
            spawnFloatingText(target.x, 2.8, target.z, '무적 · 앞 건물부터!', '#9cd8ff', '13px');
          }
          return 0;
        }
        if (target.invuln > 0) return 0;
        let dmg = rawDmg;
        // 미니언 없이 구조물을 치면 피해 크게 감소 (뒷문 방어)
        if (target.type && attacker && attacker.def && !U[attacker.team].minions.some(m => m.alive && Math.hypot(m.x - target.x, m.z - target.z) < 10)) {
          dmg *= 0.35;
          if (attacker.isPlayer && (target._bdTxt || 0) < match.time) { target._bdTxt = match.time + 1.5; spawnFloatingText(target.x, 3.2, target.z, '아군 미니언 없이 공격: 피해 -65%', '#ffb36b', '12px'); }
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
        if (target.def || target.kind) target.flashT = 0.09;
        if (attacker && attacker.isPlayer) {
          if (o.dot) {
            target._dotAcc = (target._dotAcc || 0) + dmg;
            if ((target._dotT || 0) <= match.time) { target._dotT = match.time + 0.5; spawnFloatingText(target.x + (Math.random()-0.5)*0.5, 1.3, target.z, '-' + Math.round(target._dotAcc), '#9cff6b', '11px'); target._dotAcc = 0; }
          } else if (!simFast) {
            spawnFloatingText(target.x + (Math.random()-0.5)*0.4, 1.15, target.z, (o.crit ? '' : '-') + Math.round(dmg) + (o.crit ? '!' : ''),
              o.crit ? '#ff9b3d' : (o.skill ? '#ffe27a' : '#ffffff'), o.crit ? '19px' : '12px');
          }
        } else if (target.isPlayer && rem > 1 && !o.dot && !simFast) {
          spawnFloatingText(target.x + (Math.random()-0.5)*0.4, 1.7, target.z, '-' + Math.round(rem), '#ff6b6b', '11px');
        }
        if (attacker && attacker.def) {
          if (attacker.bush >= 0 && !o.dot) attacker.revealT = 1.0;
          attacker.combatT = 3;
          if (target.def && attacker.team !== target.team) {
            target.hits.set(attacker, match.time);
            attacker.harassT = 1.6;
            turretAggro(attacker, target);
          }
          if (attacker.lifesteal > 0 && !o.dot && !o.thorn) attacker.hp = Math.min(attacker.maxHp, attacker.hp + rem * attacker.lifesteal);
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
          if (tgt.isPlayer && (cc.stun || cc.root || cc.silence || cc.knock || cc.pull)) sfx(300, 160, 0.14, 'square', 0.045);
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
        sfx(880, 880, 0.08, 'square', 0.05); sfx(880, 880, 0.08, 'square', 0.05, 0.13); sfx(1180, 1180, 0.1, 'square', 0.04, 0.26);
        const v = $('danger'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
        announce('⚠ 포탑이 나를 조준합니다! 사거리 밖으로 피하세요');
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
        burst(v.x, 0.4, v.z, v.team === 'cell' ? 0x5ef2ff : 0xff6fa8, 18, 3.6);
        v.root.visible = false;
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
        if (!match.firstBlood) { match.firstBlood = true; queueBanner('퍼스트 블러드!', nm(killer) + ' ⚔ ' + v.def.name, '#ff5a5a', 'first'); any = true; }
        if (shutdown) { queueBanner('제압!', nm(killer) + '이(가) ' + v.def.name + '의 연속 처치를 끊었습니다', '#ffb347', 'shutdown'); any = true; }
        if (killer && killer.multi === 2) { queueBanner('더블킬!', nm(killer), '#ffe27a', 'multi'); any = true; }
        else if (killer && killer.multi >= 3) { queueBanner('트리플킬!', nm(killer), '#ff7ad9', 'multi'); any = true; }
        else if (killer && killer.streak === 3) { queueBanner('연속 처치 중!', nm(killer) + ' · 3연속', '#9cf2ff', 'kill'); any = true; }
        else if (killer && killer.streak === 5) { queueBanner('전장의 지배자!', nm(killer) + ' · 5연속', '#ffd23f', 'multi'); any = true; }
        if (match.champions.filter(c => c.team === v.team).every(c => !c.alive)) { queueBanner('에이스!', (good ? '우리' : '상대') + ' 팀이 적을 전멸시켰습니다', '#ffd23f', 'ace'); any = true; }
        if (!any) playJingle(good ? 'kill' : 'bad');
        if (v.isPlayer) showDeath(killer || att);
        if (match.selected === v && v.team !== match.side) match.selected = null;
      }
      function minionDeath(att, m) {
        scene.remove(m.root);
        if (match.selected === m) match.selected = null;
        if (!simFast && nearCam(m)) burst(m.x, 0.3, m.z, m.team === 'cell' ? 0x5ef2ff : 0xff6fa8, 8, 2.6);
        const kTeam = otherTeam(m.team);
        const gv = m.kind === 'super' ? 90 : m.kind === 'cannon' ? 75 : m.kind === 'melee' ? 35 : 30;
        const xp = m.kind === 'super' ? 90 : m.kind === 'cannon' ? 60 : m.kind === 'melee' ? 30 : 25;
        const lh = att && att.def ? att : null;
        if (lh) { lh.cs++; giveGold(lh, gv, m.x, m.z); if (lh.isPlayer) sfx(680, 960, 0.08, 'sine', 0.05); }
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
        burst(s.x, 1.2, s.z, s.team === 'cell' ? 0x5ef2ff : 0xff6fa8, 30, 5);
        addShake(nearCam(s) ? 0.35 : 0.1);
        if (s.type === 'nexus') { s.root.visible = false; gameOver(s.team !== match.side); return; }
        match.champions.forEach(c => { if (c.team === kTeam) { giveGold(c, 110 + (c === killer ? 60 : 0), c.isPlayer ? s.x : undefined, s.z); giveXp(c, 80); } });
        if (kTeam === match.side) match.structKills++;
        const good = kTeam === match.side;
        feedAdd(killer || { icon: '🦠', name: '미니언', team: kTeam }, s);
        if (s.type === 'inhib') {
          s.root.visible = false; s.respawnT = 120;
          queueBanner('억제기 파괴!', (good ? '우리 팀 슈퍼 미니언 출격!' : '상대 슈퍼 미니언이 몰려옵니다!') + ' · 120초 뒤 재생성', good ? '#7cf7ff' : '#ff7a8a', 'inhib');
          makeMinion(kTeam, 'super', kTeam === 'cell' ? -49 : 49, 0);
        } else {
          scene.remove(s.root);
          queueBanner('포탑 파괴!', (good ? '우리 팀이 ' : '상대 팀이 ') + s.name + '을(를) 무너뜨렸습니다', good ? '#7cf7ff' : '#ff7a8a', good ? 'tower' : 'bad');
        }
      }

      // =========================================================================
      // 12. 투사체·스킬·소환사 주문·아이템
      // =========================================================================
      function fireProjectile(owner, tx, tz, dmg, col, speed = 18, rad = 0.8, shape = 'box', o) {
        o = o || NOOPT;
        const dx = tx - owner.x, dz = tz - owner.z;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        const geo = sharedGeo('pr_' + shape, () =>
          shape === 'beam' ? new THREE.CylinderGeometry(0.28, 0.28, 1.8, 8) :
          shape === 'orb' ? new THREE.IcosahedronGeometry(0.36, 1) :
          shape === 'snow' ? new THREE.IcosahedronGeometry(0.42, 0) : new THREE.BoxGeometry(0.3, 0.3, 0.3));
        const m = new THREE.Mesh(geo, glowMat(col));
        m.position.set(owner.x + (dx/len)*0.7, o.y || 0.7, owner.z + (dz/len)*0.7);
        scene.add(m);
        const maxDist = o.maxDist || speed * 0.9;
        match.projectiles.push({
          mesh: m, owner, team: owner.team, vx: (dx/len)*speed, vz: (dz/len)*speed, speed,
          dmg, col, rad, life: o.homing ? 3 : maxDist / speed,
          homing: o.homing || null, pierce: !!o.pierce, hitSet: o.pierce ? new Set() : null, cc: o.cc || null, power: o.power || 1,
          snow: !!o.snow, skill: !!o.skill, auto: !!o.auto, crit: !!o.crit, trueDmg: !!o.trueDmg, turret: !!o.turret
        });
      }
      function hitProj(pr, u) {
        dealDamage(pr.owner, u, pr.dmg, { skill: pr.skill, auto: pr.auto, crit: pr.crit, trueDmg: pr.trueDmg });
        if (pr.cc) applyCC(pr.owner, u, pr.cc, pr.power);
        if (pr.snow && (u.def || u.kind) && pr.owner.def) {
          pr.owner.snowMark = { target: u, t: 3 };
          if (pr.owner.isPlayer) { announce('❄ 눈덩이 적중! 3초 안에 F를 다시 누르면 무적 돌진'); sfx(900, 1400, 0.12, 'sine', 0.07); }
        }
        if (!simFast && nearCam(u)) burst(pr.mesh.position.x, 0.5, pr.mesh.position.z, pr.col, pr.auto ? 5 : 10, 3.0);
      }

      function skillPower(ch, key) { return (ch.skillMult[key] || 1) * (1 + (ch.level - 1) * 0.045); }
      function aoeHit(ch, x, z, r, dmg, cc, power, o) {
        const L = U[otherTeam(ch.team)];
        let n = 0;
        for (const arr of [L.champs, L.minions, L.structs]) for (const e of arr) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - x, e.z - z) <= r + (e.type ? 1.2 : 0)) {
            dealDamage(ch, e, dmg, o);
            if (cc && !e.type) applyCC(ch, e, cc, power);
            n++;
          }
        }
        return n;
      }
      function healAllies(ch, r, amt, self) {
        U[ch.team].champs.forEach(a => {
          if (!a.alive || (a === ch && !self) || dist(a, ch) > r) return;
          a.hp = Math.min(a.maxHp, a.hp + amt);
          if (a.isPlayer || (ch.isPlayer && a !== ch)) spawnFloatingText(a.x, 1.6, a.z, '+' + Math.round(amt) + ' HP', '#46d170', '13px');
          if (nearCam(a)) burst(a.x, 0.4, a.z, 0x46d170, 6, 2);
        });
      }

      function castSkill(ch, key, targetX, targetZ) {
        if (!ch.alive || ch.cds[key] > 0 || match.over) return false;
        if (!canCast(ch)) { if (ch.isPlayer) announce(ch.cc.silence > 0 ? '🔇 침묵 상태! 스킬을 쓸 수 없습니다' : '행동 불가 상태입니다!'); return false; }
        const sk = ch.def.skills[key];
        if (sk.type === 'dash' && (ch.cc.root > 0 || ch.dash)) { if (ch.isPlayer && ch.cc.root > 0) announce('⛓ 속박 상태! 돌진할 수 없습니다'); return false; }
        const mpCost = Math.round(sk.mp * ch.mpCostMult);
        if (ch.mp < mpCost) {
          if (ch.isPlayer) announce('마나가 부족합니다! (2번 마나 포션 사용)');
          return false;
        }
        ch.mp -= mpCost;
        const totalCdr = Math.min(0.65, ch.cdr + (ch.skillCdr[key] || 0));
        ch.cds[key] = sk.cd * (1 - totalCdr);
        ch.castAnimT = 0.55;
        const mult = skillPower(ch, key);
        const col = sk.col || (ch.team === 'cell' ? 0x5ef2ff : 0xff6fa8);
        const isUlt = key === 'r';
        const cc = sk.cc;
        if (Math.hypot(targetX - ch.x, targetZ - ch.z) > 0.2) ch.rotY = Math.atan2(targetX - ch.x, targetZ - ch.z);
        if (sk.type !== 'shield' && sk.type !== 'heal' && ch.bush >= 0) ch.revealT = 1.0;
        const shown = seenByPlayer(ch) && nearCam(ch);
        if (ch.isPlayer || shown) sfx(isUlt ? 280 : 480, isUlt ? 1020 : 780, 0.18, 'triangle', ch.isPlayer ? 0.08 : 0.035);
        if (shown && !simFast) spawnSkillVfx(ch, sk, targetX, targetZ);
        const o = { skill: true, ult: isUlt };

        if (sk.type === 'proj') {
          fireProjectile(ch, targetX, targetZ, (sk.dmg + ch.ad * 0.6) * mult, col, 19, 0.9, 'orb', { skill: true, cc, power: mult, maxDist: 13, pierce: key === 'q' && ch.qPierce });
        } else if (sk.type === 'ult_beam') {
          castBeam(ch, sk, targetX, targetZ, (sk.dmg + ch.ad * 0.6) * mult, col, mult);
        } else if (sk.type === 'dash') {
          let dx = targetX - ch.x, dz = targetZ - ch.z, len = Math.hypot(dx, dz);
          if (len < 0.3) { dx = Math.sin(ch.rotY); dz = Math.cos(ch.rotY); len = 1; }
          const dd = Math.min(5.6 + ch.dashRange, Math.max(1.5, len));
          const end = { x: ch.x + (dx / len) * dd, z: ch.z + (dz / len) * dd };
          clampToBridge(end, 0.7);
          const dm = (sk.dmg + ch.ad * 0.5) * mult * ch.dashMult;
          ch.moveTarget = null;
          ch.dash = { tx: end.x, tz: end.z, spd: 30, t: 0.6, onEnd: () => {
            if (seenByPlayer(ch) && nearCam(ch) && !simFast) spawnSkillVfx(ch, { ...sk, type: 'aoe', rad: 3.0 }, ch.x, ch.z);
            aoeHit(ch, ch.x, ch.z, 3.0 + ch.aoeBonus, dm, cc, mult, o);
          } };
        } else if (sk.type === 'shield') {
          ch.shield += sk.val * mult; ch.shieldT = 5;
          if (cc && cc.ally) U[ch.team].champs.forEach(a => { if (a !== ch && a.alive && dist(a, ch) < 6) { a.shield += sk.val * mult * 0.5; a.shieldT = 5; } });
        } else if (sk.type === 'heal') {
          const v = sk.val * mult;
          ch.hp = Math.min(ch.maxHp, ch.hp + v);
          if (ch.isPlayer) spawnFloatingText(ch.x, 1.5, ch.z, '+' + Math.round(v) + ' HP', '#46d170', '14px');
          if (cc && cc.ally) healAllies(ch, 6, v * 0.6, false);
        } else {
          const r = (sk.rad || 3.8) + ch.aoeBonus;
          aoeHit(ch, ch.x, ch.z, r, (sk.dmg + ch.ad * 0.55) * mult, cc, mult, o);
          if (cc && cc.ally) healAllies(ch, r + 1, 120 * mult, true);
        }
        return true;
      }

      // 직선형 궁극기: 경로 위의 모든 적을 관통
      function castBeam(ch, sk, tx, tz, dmg, col, mult) {
        let dx = tx - ch.x, dz = tz - ch.z, len = Math.hypot(dx, dz);
        if (len < 0.3) { dx = Math.sin(ch.rotY); dz = Math.cos(ch.rotY); len = 1; }
        dx /= len; dz /= len;
        const L = 15, W = 1.5;
        const cc = sk.cc, exec = cc && cc.exec;
        const E = U[otherTeam(ch.team)];
        let hits = 0;
        for (const arr of [E.champs, E.minions, E.structs]) for (const e of arr) {
          if (!e.alive) continue;
          const rx = e.x - ch.x, rz = e.z - ch.z;
          const along = rx * dx + rz * dz;
          if (along < -0.6 || along > L) continue;
          if (Math.abs(rx * dz - rz * dx) > W + (e.type ? 1.2 : 0.35)) continue;
          let d = dmg;
          if (exec && e.def && e.hp < e.maxHp * 0.35) d *= 1 + exec;
          dealDamage(ch, e, d, { skill: true, ult: true });
          if (cc && !e.type) applyCC(ch, e, cc, mult);
          if (!simFast && nearCam(e)) burst(e.x, 0.5, e.z, col, 8, 3);
          hits++;
        }
        if (seenByPlayer(ch) && nearCam(ch, 30) && !simFast) {
          const geo = sharedGeo('beamL', () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, 0.5); return g; });
          const mk = (c, w, h, op) => {
            const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }));
            b.position.set(ch.x, 0.85, ch.z); b.rotation.y = Math.atan2(dx, dz); b.scale.set(w, h, L);
            addVfx(b, 0.5, (m, p) => { m.scale.x = w * (1 - p * 0.85) + 0.04; m.scale.y = h * (1 - p * 0.7) + 0.04; m.material.opacity = op * (1 - p); }, true);
          };
          mk(col, W * 1.35, 0.55, 0.75);
          mk(0xffffff, W * 0.45, 0.3, 0.95);
        }
        if (hits && (ch.isPlayer || nearCam(ch, 16))) addShake(0.35);
      }

      function castSummoner(ch, key, tx, tz) {
        if (!ch.alive || match.over || !canAct(ch)) return;
        if (key === 'd') {
          if (ch.cds.d > 0) return;
          ch.cds.d = 26;
          burst(ch.x, 0.5, ch.z, 0xffe27a, 14, 3.0);
          const dx = tx - ch.x, dz = tz - ch.z;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          const dd = Math.min(6.4, len);
          ch.x += (dx/len)*dd; ch.z += (dz/len)*dd;
          clampToBridge(ch, 0.7);
          ch.moveTarget = null; ch.dash = null;
          burst(ch.x, 0.5, ch.z, 0xffe27a, 18, 3.8);
          if (ch.isPlayer || nearCam(ch)) sfx(720, 1200, 0.12, 'sine', ch.isPlayer ? 0.08 : 0.03);
        } else if (key === 'f') {
          const mk = ch.snowMark;
          if (mk && mk.t > 0 && mk.target.alive && visibleTo(mk.target, ch.team)) {
            if (ch.cc.root > 0) return;
            const tg = mk.target;
            ch.snowMark = null;
            ch.invuln = 1.2;
            ch.moveTarget = null;
            ch.dash = { target: tg, spd: 32, t: 1.2, invuln: true, snow: true, onEnd: () => {
              dealDamage(ch, tg, 45 + ch.level * 7 + ch.snowBonus * 0.6, { skill: true });
              burst(tg.x, 0.5, tg.z, 0x9cf2ff, 20, 4);
              if (ch.isPlayer) { addShake(0.22); sfx(1200, 500, 0.18, 'triangle', 0.08); }
              ch.attackTarget = tg;
            } };
            if (ch.isPlayer) { announce('❄ 눈덩이 돌진! (돌진 중 무적)'); sfx(600, 1500, 0.2, 'sine', 0.08); }
            return;
          }
          if (ch.cds.f > 0) return;
          ch.cds.f = 10 * ch.snowCdMult;
          fireProjectile(ch, tx, tz, 80 + ch.snowBonus, 0x9cf2ff, 22, 0.95, 'snow', { snow: true, skill: true, maxDist: 16 });
          if (ch.isPlayer || nearCam(ch)) sfx(640, 320, 0.14, 'triangle', ch.isPlayer ? 0.07 : 0.03);
        }
      }

      const WARD_GEO = {};
      function placeWard(team, x, z) {
        x = clamp(x, -BRIDGE_HALF_LEN + 2, BRIDGE_HALF_LEN - 2);
        const b = getBridgeBoundsZ(x);
        z = clamp(z, b.minZ + 0.6, b.maxZ - 0.6);
        if (!WARD_GEO.tot) {
          WARD_GEO.tot = SHARED(new THREE.BoxGeometry(0.24, 0.72, 0.24));
          WARD_GEO.ring = SHARED(new THREE.RingGeometry(WARD_R - 0.15, WARD_R, 40));
          WARD_GEO.totMat = SHARED(new THREE.MeshStandardMaterial({ color:'#ffe27a', emissive:'#e8a838', emissiveIntensity:0.65 }));
          WARD_GEO.ringMat = SHARED(new THREE.MeshBasicMaterial({ color:0xffe27a, side:THREE.DoubleSide, transparent:true, opacity:0.35, depthWrite: false }));
        }
        const grp = new THREE.Group(); grp.position.set(x, 0, z);
        const tot = new THREE.Mesh(WARD_GEO.tot, WARD_GEO.totMat); tot.position.y = 0.36; grp.add(tot);
        const ring = new THREE.Mesh(WARD_GEO.ring, WARD_GEO.ringMat); ring.rotation.x = -Math.PI/2; ring.position.y = 0.05; grp.add(ring);
        grp.visible = team === match.side;          // 상대 와드는 보이지 않음 (투명 와드)
        scene.add(grp);
        const mine = match.wards.filter(w => w.team === team);
        if (mine.length >= 3) { const old = mine[0]; scene.remove(old.root); match.wards.splice(match.wards.indexOf(old), 1); }
        match.wards.push({ root: grp, team, x, z, life: 45 });
      }
      function useItem(ch, slot, wx, wz) {
        if (!ch || !ch.alive || match.over) return;
        if (slot === 1 && ch.items.hp > 0) {
          ch.items.hp--; const v = Math.round(150 + ch.maxHp * 0.06); ch.hp = Math.min(ch.maxHp, ch.hp + v);
          if (nearCam(ch)) burst(ch.x, 0.5, ch.z, 0x46d170, 14, 2.6);
          if (ch.isPlayer) { spawnFloatingText(ch.x, 1.5, ch.z, '+' + v + ' HP', '#46d170', '14px'); sfx(440, 680, 0.12, 'sine', 0.07); }
        } else if (slot === 2 && ch.items.mp > 0) {
          ch.items.mp--; ch.mp = Math.min(ch.maxMp, ch.mp + 150);
          if (nearCam(ch)) burst(ch.x, 0.5, ch.z, 0x47b2ff, 14, 2.6);
          if (ch.isPlayer) { spawnFloatingText(ch.x, 1.5, ch.z, '+150 MP', '#47b2ff', '14px'); sfx(520, 780, 0.12, 'sine', 0.07); }
        } else if (slot === 3 && ch.items.ward > 0) {
          ch.items.ward--;
          placeWard(ch.team, wx, wz);
          if (ch.isPlayer) { announce('👁️ 투명 와드 설치! 45초 동안 주변 부시 안의 적이 보입니다'); sfx(600, 880, 0.12, 'sine', 0.06); }
        }
      }

      // =========================================================================
      // 13. 조작 (우클릭 이동·공격 / 좌클릭 대상 선택 / A+좌클릭 어택땅 / 카메라)
      // =========================================================================
      const keysDown = {};
      const mouse = { x: 0, y: 0, in: false };
      let spaceHeld = false, rightHeld = false, lastRightCmd = 0, lastPtr = COARSE ? 'touch' : 'mouse';
      let hoverSkill = null;

      function pickUnit(x, z, filter) {
        let best = null, bd = 1e9;
        const test = (u, r) => {
          if (!u.alive || !filter(u)) return;
          const d = Math.hypot(u.x - x, u.z - z);
          if (d < r && d < bd) { bd = d; best = u; }
        };
        match.champions.forEach(u => { if (seenByPlayer(u)) test(u, 1.6); });
        match.minions.forEach(u => test(u, 1.05));
        match.structures.forEach(u => test(u, u.type === 'nexus' ? 3.2 : 2.4));
        return best;
      }
      function flashRing(x, z, col) {
        clickRing.material.color.set(col);
        clickRing.position.set(x, 0.06, z);
        match.clickRingLife = 0.45;
      }
      function moveOrder(p, x, z) {
        const tx = clamp(x, -BRIDGE_HALF_LEN + 1.4, BRIDGE_HALF_LEN - 1.4);
        const b = getBridgeBoundsZ(tx);
        const tz = clamp(z, b.minZ + 0.7, b.maxZ - 0.7);
        p.moveTarget = { x: tx, z: tz }; p.attackTarget = null; p.aMovePt = null; p.idleT = 0;
        flashRing(tx, tz, 0x46d170);
      }
      // 우클릭(터치는 탭): 적이면 공격, 아니면 이동
      function smartCommand() {
        const p = match.player; if (!p || !p.alive) return;
        const cw = match.cursorWorld;
        const enemy = pickUnit(cw.x, cw.z, u => u.team !== p.team);
        if (enemy) {
          p.attackTarget = enemy; p.moveTarget = null; p.aMovePt = null;
          flashRing(enemy.x, enemy.z, 0xe05278);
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
        if (best) { p.attackTarget = best; p.moveTarget = null; p.aMovePt = null; flashRing(best.x, best.z, 0xe05278); }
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
          const hits = raycaster.intersectObject(clickPlane);
          if (hits.length) match.cursorWorld.copy(hits[0].point);
        };
        dom.addEventListener('pointermove', (e) => {
          mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true;
          if (e.pointerType !== 'touch') lastPtr = 'mouse';
          updateCursorWorld(e);
          if (rightHeld && match.active && !match.paused && !match.over) {
            const now = performance.now();
            if (now - lastRightCmd > 140) { lastRightCmd = now; smartCommand(); }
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
          match.userZoom = true; match.camDist = Math.max(11, Math.min(46, match.camDist + e.deltaY * 0.015));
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
          else if (k === 's') { p.moveTarget = null; p.attackTarget = null; p.aMovePt = null; }
          else if (k === 'a') { match.aMove = true; }
          else if (k === 'y') toggleCamLock();
        });
        window.addEventListener('keyup', (e) => {
          if (e.key === 'Tab') { showScore(false); return; }
          if (e.code === 'Space') spaceHeld = false;
          if (e.key.indexOf('Arrow') === 0) keysDown[e.key] = false;
        });

        ['q','w','e','r','d','f'].forEach(k => {
          const el = $('slot-' + k);
          el.addEventListener('click', () => playerSkill(k));
          el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hoverSkill = k; showTip(k, el); } });
          el.addEventListener('pointerleave', () => { hoverSkill = null; hideTip(); });
        });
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
            if (p.gold < cost) { announce('골드가 부족합니다!'); return; }
            p.gold -= cost; p.items[type]++;
            sfx(600, 900, 0.1, 'sine', 0.07);
            $('shop-gold').textContent = Math.floor(p.gold) + 'G';
          });
        });
        $('btn-cam-lock').addEventListener('click', toggleCamLock);
        const sndBtn = () => { $('btn-sound').textContent = soundOn ? '🔊' : '🔇'; $('pm-sound').textContent = '효과음: ' + (soundOn ? '켜짐' : '꺼짐'); };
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
          sfx(300, 900, 0.18, 'square', 0.05);
          const w = $('augment-cards-wrap'); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop');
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

      function toggleShop() {
        const m = $('shop-modal');
        const opening = m.classList.contains('hidden');
        m.classList.toggle('hidden');
        $('shop-gold').textContent = Math.floor(match.player ? match.player.gold : 0) + 'G';
        if (opening) sfx(460, 620, 0.08, 'sine', 0.05);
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
        match.active = false; match.over = true; match.pauses.clear();
        if (rafId) cancelAnimationFrame(rafId); rafId = null;
        clearMatchEntities();
        ['gameover-modal', 'pause-menu', 'scoreboard', 'death-screen', 'augment-modal', 'shop-modal'].forEach(id => $(id).classList.add('hidden'));
        hideTip();
        $('game-screen').classList.add('hidden');
        $('lobby-screen').classList.remove('hidden');
        resetDraft();
      }
      function setupPlayerHud() {
        const p = match.player, d = p.def;
        const port = $('hud-portrait');
        port.textContent = d.emoji; port.style.background = d.color;
        ['q','w','e','r'].forEach(k => {
          $('icon-' + k).textContent = d.skills[k].icon;
          $('mana-' + k).textContent = d.skills[k].mp;
          $('slot-' + k).title = '';
        });
        $('slot-d').title = ''; $('slot-f').title = '';
      }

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

      function updateIndicators() {
        const p = match.player;
        IND.atk.visible = IND.skill.visible = IND.disc.visible = IND.line.visible = IND.turret.visible = IND.sel.visible = IND.mark.visible = false;
        if (!p || match.over) return;
        if (p.alive && match.aMove) {
          IND.atk.visible = true; IND.atk.position.set(p.x, 0.07, p.z); IND.atk.scale.setScalar(p.range);
        }
        if (p.alive && hoverSkill) {
          const cw = match.cursorWorld;
          let ang = Math.atan2(cw.x - p.x, cw.z - p.z);
          const ring = (r) => { IND.skill.visible = IND.disc.visible = true; IND.skill.position.set(p.x, 0.07, p.z); IND.disc.position.set(p.x, 0.065, p.z); IND.skill.scale.setScalar(r); IND.disc.scale.setScalar(r); };
          const line = (len, w) => { IND.line.visible = true; IND.line.position.set(p.x, 0.075, p.z); IND.line.rotation.set(-Math.PI / 2, 0, ang + Math.PI); IND.line.scale.set(w, len, 1); };
          if (hoverSkill === 'd') ring(6.4);
          else if (hoverSkill === 'f') line(16, 1.3);
          else {
            const sk = p.def.skills[hoverSkill];
            if (sk.type === 'proj') line(13, p.qPierce && hoverSkill === 'q' ? 1.9 : 1.6);
            else if (sk.type === 'ult_beam') line(15, 3.0);
            else if (sk.type === 'dash') { ring(5.6 + p.dashRange); line(Math.min(5.6 + p.dashRange, Math.hypot(cw.x - p.x, cw.z - p.z)), 1.2); }
            else if (sk.type === 'aoe' || sk.type === 'ult_nova') ring((sk.rad || 3.8) + p.aoeBonus);
            else ring(sk.cc && sk.cc.ally ? 6 : 1.4);
          }
        }
        // 가까운 적 포탑 사거리
        let near = null, nd = 1e9;
        for (const s of U[otherTeam(p.team)].structs) {
          if (s.type !== 'turret') continue;
          const d = dist(s, p);
          if (d < s.range + 3.5 && d < nd) { nd = d; near = s; }
        }
        if (near && p.alive) { IND.turret.visible = true; IND.turret.position.set(near.x, 0.07, near.z); IND.turret.scale.setScalar(near.range); IND.turret.material.opacity = near.target === p ? 0.95 : 0.45; }
        const sel = match.selected;
        if (sel && sel.alive && seenByPlayer(sel)) {
          IND.sel.visible = true; IND.sel.position.set(sel.x, 0.08, sel.z);
          IND.sel.scale.setScalar(sel.type ? (sel.type === 'nexus' ? 3 : 2) : sel.kind ? 0.8 : 1.1);
          IND.sel.material.color.set(sel.team === match.side ? 0x7cf7ff : 0xff6b7a);
        }
        const mk = p.snowMark;
        if (mk && mk.t > 0 && mk.target.alive) {
          IND.mark.visible = true; IND.mark.position.set(mk.target.x, 0.09, mk.target.z);
          IND.mark.rotation.z += 0.08; IND.mark.scale.setScalar(1 + Math.sin(match.time * 10) * 0.08);
        }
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
            '<div class="sb-por" style="background:' + c.def.color + '">' + c.def.emoji + '<span class="sb-lv">' + c.level + '</span></div>' +
            '<div class="sb-nm"><b>' + c.def.name + (c.isPlayer ? ' (나)' : '') + '</b><small>' + CLS_NAME[c.def.cls] + (c.alive ? '' : ' · 부활 ' + Math.ceil(c.respawnTimer) + '초') + '</small></div>' +
            '<div class="sb-kda">' + c.k + ' / ' + c.d + ' / ' + c.a + '</div>' +
            '<div class="sb-cs">' + c.cs + '</div>' +
            '<div class="sb-aug">' + (c.augList.map(a => '<span title="' + a.title + '">' + a.icon + (c.augs[a.id] > 1 ? '<b>' + c.augs[a.id] + '</b>' : '') + '</span>').join('') || '<i>카드 없음</i>') + '</div>' +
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
        sfx(330, 110, 0.5, 'sawtooth', 0.06);
      }
      function hideDeath() { $('death-screen').classList.add('hidden'); $('viewport').classList.remove('dead'); }

      // =========================================================================
      // 14. 미니언 · 슈퍼 미니언
      // =========================================================================
      function makeMinion(team, kind, x, z) {
        const root = new THREE.Group();
        const geoKind = kind === 'super' ? 'melee' : kind;
        const mesh = new THREE.Mesh(MINION_GEOS[team + '_' + geoKind], voxelMat);
        mesh.castShadow = true; root.add(mesh);
        if (kind === 'super') mesh.scale.setScalar(1.75);
        const hpBar = makeHpBar(kind === 'super' ? 1.3 : 0.75, false, team);
        hpBar.grp.position.y = kind === 'super' ? 1.85 : kind === 'cannon' ? 1.25 : 0.98;
        root.add(hpBar.grp);
        root.position.set(x, 0.06, z);
        root.rotation.y = team === 'cell' ? Math.PI/2 : -Math.PI/2;
        scene.add(root);
        const g = 1 + match.time / 60 * 0.07, ga = 1 + match.time / 60 * 0.05;
        const maxHp = (kind === 'super' ? 1500 : kind === 'cannon' ? 220 : kind === 'melee' ? 115 : 75) * g;
        match.minions.push({
          root, mesh, hpBar, team, kind, x, z,
          hp: maxHp, maxHp, ad: (kind === 'super' ? 58 : kind === 'cannon' ? 20 : 11) * ga, arm: kind === 'super' ? 30 : 8,
          range: kind === 'super' ? 1.9 : kind === 'melee' ? 1.6 : 4.5, ms: kind === 'super' ? 2.9 : kind === 'cannon' ? 3.0 : 3.6,
          atkCd: 0.4, alive: true, phase: Math.random()*6, cc: newCC(), bush: -1, target: null, retarget: 0, flashT: 0, _mat: null
        });
      }
      function spawnMinionWave() {
        const form = [
          { kind:'melee', dx:0, dz:-1.4 }, { kind:'melee', dx:0, dz:0 }, { kind:'melee', dx:0, dz:1.4 },
          { kind:'cannon', dx:-1.8, dz:0 }, { kind:'caster', dx:-3.2, dz:-1.1 }, { kind:'caster', dx:-3.2, dz:1.1 }
        ];
        form.forEach(f => {
          ['cell','germ'].forEach(team => makeMinion(team, f.kind, team === 'cell' ? (-49 + f.dx) : (49 - f.dx), f.dz));
        });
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
      function updateMinions(dt, t) {
        const fwOf = team => team === 'cell' ? 1 : -1;
        for (let i = match.minions.length - 1; i >= 0; i--) {
          const m = match.minions[i];
          if (!m.alive) { match.minions.splice(i, 1); continue; }
          updateCC(m, dt);
          if (!m.alive) continue;
          if (m.flashT > 0) m.flashT -= dt;
          m.bush = bushAt(m.x, m.z);
          m.retarget -= dt;
          const tv = m.target;
          if (m.retarget <= 0 || !tv || !tv.alive || (tv.def && !visibleTo(tv, m.team)) || (tv.type && tv.prot)) { m.retarget = 0.45; m.target = pickMinionTarget(m); }
          const tg = m.target;
          const fw = fwOf(m.team);
          if (canAct(m)) {
            if (tg) {
              const d = dist(tg, m), reach = m.range + (tg.type ? 1.3 : 0.2);
              if (d <= reach) {
                m.atkCd -= dt;
                if (m.atkCd <= 0) {
                  m.atkCd = m.kind === 'cannon' ? 1.4 : m.kind === 'super' ? 1.2 : 1.05;
                  if (m.kind === 'melee' || m.kind === 'super') dealDamage(m, tg, m.ad, { auto: true });
                  else fireProjectile(m, tg.x, tg.z, m.ad, m.team === 'cell' ? 0x5ef2ff : 0xe078ff, 14, 0.55, 'box', { homing: tg, auto: true });
                }
              } else if (canMove(m)) {
                const sp = msOf(m) * dt;
                m.x += (tg.x - m.x) / d * sp; m.z += (tg.z - m.z) / d * sp;
              }
            } else if (canMove(m)) {
              m.x += fw * msOf(m) * dt;
              m.z += (0 - m.z) * Math.min(1, dt * 0.25);
            }
          }
          // 살아 있는 적 구조물은 지나갈 수 없음 (무적 상태여도 막힘)
          for (const s of U[otherTeam(m.team)].structs) {
            if (!s.alive) continue;
            const lim = s.x - fw * 1.6;
            if (fw > 0 ? m.x > lim : m.x < lim) { if (Math.abs(s.z - m.z) < 2.4 || s.type !== 'turret') m.x = lim; }
          }
          clampToBridge(m, 0.5);
        }
        // 같은 팀 미니언끼리 살짝 밀어내기 (겹침 방지)
        const ms = match.minions;
        for (let i = 0; i < ms.length; i++) {
          const a = ms[i]; if (!a.alive) continue;
          for (let j = i + 1; j < ms.length; j++) {
            const b = ms[j]; if (!b.alive || b.team !== a.team) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
            if (d2 < 0.5 && d2 > 0.0001) { const d = Math.sqrt(d2), push = (0.71 - d) * 0.5; a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push; }
          }
        }
        for (const m of ms) {
          if (!m.alive) continue;
          const hop = m.cc.knockT > 0 ? Math.sin((1 - m.cc.knockT / 0.26) * Math.PI) * 0.6 : Math.abs(Math.sin(t*8 + m.phase))*0.08;
          m.root.position.set(m.x, 0.06 + hop, m.z);
          const want = m.flashT > 0 ? flashMat : voxelMat;
          if (m._mat !== want) { m._mat = want; m.mesh.material = want; }
          faceCam(m.hpBar.grp, m.root);
          setHpBar(m.hpBar, m.hp / m.maxHp);
        }
      }

      // =========================================================================
      // 15. 구조물 (보호막·억제기 재생성·포탑 어그로·경고 레이저)
      // =========================================================================
      function updateStructures(dt, t) {
        for (const s of match.structures) {
          if (!s.alive) {
            if (s.type === 'inhib' && s.respawnT > 0) {
              s.respawnT -= dt;
              if (s.respawnT <= 0) {
                s.alive = true; s.hp = s.maxHp; s.root.visible = true;
                queueBanner('억제기 재생성', (s.team === match.side ? '우리' : '상대') + ' 억제기가 다시 살아났습니다', '#c9a2ff', 'inhib');
              }
            }
            continue;
          }
          s.prot = U[s.team].structs.some(o => o.alive && o.tier < s.tier);
          s.dome.visible = s.prot;
          if (s.prot) s.dome.material.opacity = 0.16 + Math.sin(t * 3) * 0.05;
          faceCam(s.hpBar.grp, s.root);
          setHpBar(s.hpBar, s.hp / s.maxHp);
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
          // 붉은 조준 레이저 (챔피언을 노릴 때)
          if (tg && tg.def && seenByPlayer(tg)) {
            s.laser.visible = true;
            s.laser.material = laserMat(tg.isPlayer);
            s.laser.position.set(s.x, 3.05, s.z);
            s.laser.lookAt(tg.x, 1.0, tg.z);
            s.laser.scale.set(1 + Math.sin(t * 20) * 0.25, 1 + Math.sin(t * 20) * 0.25, Math.hypot(tg.x - s.x, tg.z - s.z, 2.05));
          } else s.laser.visible = false;
          if (tg && s.atkCd <= 0) {
            s.atkCd = 1.15;
            if (tg.def) { s.heat = s.heatTarget === tg ? Math.min(3, s.heat + 1) : 0; }
            else s.heat = 0;
            s.heatTarget = tg;
            const dmg = tg.def ? (100 + tg.maxHp * 0.07 + match.time / 60 * 5) * (1 + 0.3 * s.heat) : (tg.kind === 'super' ? 90 : tg.maxHp * 0.42);
            fireProjectile({ x: s.x, z: s.z, team: s.team }, tg.x, tg.z, dmg, s.team === 'cell' ? 0xffe27a : 0xff4d94, 21, 0.75, 'orb', { homing: tg, y: 2.7, turret: true, trueDmg: !tg.def });
            if (nearCam(s)) sfx(200, 120, 0.12, 'square', 0.025);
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
        if (p.attackTarget || p.dash) return;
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
        ch.alive = true; ch.hp = ch.maxHp; ch.mp = ch.maxMp; ch.shield = 0;
        ch.x = ch.team === 'cell' ? -63 : 63; ch.z = (ch.slot - 1) * 2.4;
        ch.root.visible = true; ch.moveTarget = null; ch.attackTarget = null; ch.aMovePt = null; ch.dash = null;
        ch.cc = newCC(); ch.invuln = 0; ch.hits.clear(); ch.ai.state = 'lane';
        if (ch.isPlayer) { hideDeath(); match.camPos.set(ch.x, 0, ch.z); announce('부활! 본진의 포털(빛나는 고리)을 밟으면 1차 포탑 근처로 순간이동합니다'); }
      }
      function basicAttack(ch, tg) {
        ch.atkCd = ch.atkCdBase;
        const crit = Math.random() < ch.crit;
        let dmg = ch.ad + ch.onHitBolt + (ch.lowHpAd && ch.hp < ch.maxHp * 0.5 ? ch.lowHpAd : 0);
        if (ch.ambushT > 0 && ch.bushAmbush) { dmg += ch.bushAmbush; ch.ambushT = 0; }
        if (crit) dmg *= 1.65;
        if (ch.kiteMs) ch.kiteT = 1.2;
        ch.swingT = 0.22;
        const col = ch.def.skills.q.col || 0x7cf7ff;
        if (ch.def.attackType === 'ranged') {
          fireProjectile(ch, tg.x, tg.z, dmg, col, 20, 0.75, 'orb', { homing: tg, auto: true, crit });
        } else {
          dealDamage(ch, tg, dmg, { auto: true, crit });
          if (seenByPlayer(ch) && nearCam(ch) && !simFast) { slashVfx(ch, tg, col, crit); burst(tg.x, 0.5, tg.z, col, 5, 2.2); }
          if (ch.splash) {
            const E = U[otherTeam(ch.team)];
            for (const arr of [E.champs, E.minions]) for (const u of arr) if (u !== tg && u.alive && dist(u, tg) < 2.3) dealDamage(ch, u, dmg * ch.splash, {});
          }
        }
        if (ch.isPlayer) sfx(crit ? 520 : 380, 240, 0.07, 'triangle', crit ? 0.07 : 0.04);
      }
      // 근접 평타 슬래시 궤적 (공유 지오메트리, 재질만 새로 → 사라질 때 재질 정리)
      function slashVfx(ch, tg, col, crit) {
        const geo = sharedGeo('slash', () => new THREE.TorusGeometry(1, 0.075, 3, 20, Math.PI * 0.95));
        const c = new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.45);
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
        const ang = Math.atan2(tg.x - ch.x, tg.z - ch.z);
        const r = Math.max(1.1, Math.min(2.2, dist(tg, ch) * 0.75)) * (crit ? 1.25 : 1);
        m.position.set(ch.x, 0.9, ch.z);
        m.rotation.order = 'YXZ'; m.rotation.y = ang; m.rotation.x = Math.PI / 2 - 0.35;
        const dir = Math.random() < 0.5 ? 1 : -1;
        addVfx(m, 0.2, (mm, p) => { mm.rotation.z = Math.PI * 0.03 + dir * (-0.9 + p * 1.8); mm.scale.setScalar(r * (0.8 + p * 0.35)); mm.material.opacity = 0.95 * (1 - p); }, true);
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
        for (const k of ['q','w','e','r','d','f']) if (ch.cds[k] > 0) ch.cds[k] = Math.max(0, ch.cds[k] - dt);
        if (ch.atkCd > 0) ch.atkCd -= dt;
        if (ch.rushTimer > 0) ch.rushTimer -= dt;
        if (ch.kiteT > 0) ch.kiteT -= dt;
        if (ch.revealT > 0) ch.revealT -= dt;
        if (ch.invuln > 0 && !(ch.dash && ch.dash.invuln)) ch.invuln -= dt;
        if (ch.combatT > 0) ch.combatT -= dt;
        if (ch.harassT > 0) ch.harassT -= dt;
        if (ch.flashT > 0) ch.flashT -= dt;
        if (ch.swingT > 0) ch.swingT -= dt;
        if (ch.portalCd > 0) ch.portalCd -= dt;
        if (ch.shield > 0) { ch.shieldT -= dt; if (ch.shieldT <= 0) ch.shield = 0; }
        if (ch.snowMark) { ch.snowMark.t -= dt; if (ch.snowMark.t <= 0 || !ch.snowMark.target.alive) ch.snowMark = null; }
        if (ch.ambushT > 0) ch.ambushT -= dt;
        updateCC(ch, dt);
        if (!ch.alive) return;
        const b = bushAt(ch.x, ch.z);
        if (b < 0 && ch.bush >= 0 && ch.bushAmbush) ch.ambushT = 3;
        ch.bush = b;

        if (ch.isPlayer && !ch.autoPilot) playerAuto(ch, dt);
        else aiThink(ch, dt);

        let moving = false;
        if (ch.dash) {
          const ds = ch.dash;
          ds.t -= dt;
          const tx = ds.target ? ds.target.x : ds.tx, tz = ds.target ? ds.target.z : ds.tz;
          const dx = tx - ch.x, dz = tz - ch.z, d = Math.hypot(dx, dz);
          const step = ds.spd * dt, stopAt = ds.target ? 1.1 : 0.02;
          if (d <= step + stopAt || ds.t <= 0 || (ds.target && !ds.target.alive)) {
            if (d > 0.001 && d <= step + stopAt) { const mv = Math.max(0, d - stopAt); ch.x += dx / d * mv; ch.z += dz / d * mv; }
            ch.dash = null;
            if (ds.invuln) ch.invuln = 0.15;
            if (ds.onEnd && (!ds.target || ds.target.alive)) ds.onEnd();
          } else {
            ch.x += dx / d * step; ch.z += dz / d * step; ch.rotY = Math.atan2(dx, dz);
            if (!simFast && nearCam(ch) && Math.random() < 0.5) burst(ch.x, 0.1, ch.z, ds.snow ? 0x9cf2ff : (ch.def.skills.q.col || 0xffffff), 1, 0.6);
          }
          moving = true;
        } else if (canAct(ch)) {
          let tg = ch.attackTarget;
          if (tg && (!tg.alive || !visibleTo(tg, ch.team))) { ch.attackTarget = tg = null; }
          if (tg) {
            const d = dist(tg, ch);
            const reach = ch.range + (tg.type ? (tg.type === 'nexus' ? 2.4 : 1.4) : 0.3);
            if (d <= reach) {
              ch.rotY = Math.atan2(tg.x - ch.x, tg.z - ch.z);
              if (ch.atkCd <= 0) basicAttack(ch, tg);
            } else if (canMove(ch)) {
              const sp = msOf(ch) * dt;
              const nx = (tg.x - ch.x) / d, nz = (tg.z - ch.z) / d;
              ch.x += nx * sp; ch.z += nz * sp; ch.rotY = Math.atan2(nx, nz); moving = true;
            }
          } else if (ch.moveTarget && canMove(ch)) {
            const dx = ch.moveTarget.x - ch.x, dz = ch.moveTarget.z - ch.z, d = Math.hypot(dx, dz);
            if (d > 0.22) {
              const sp = Math.min(d, msOf(ch) * dt);
              ch.x += dx / d * sp; ch.z += dz / d * sp; ch.rotY = Math.atan2(dx, dz); moving = true;
            } else { ch.moveTarget = null; ch.aMovePt = null; }
          }
        }
        clampToBridge(ch);
        const idt = 1 / Math.max(dt, 0.001);
        ch.vx = ch.vx * 0.7 + (ch.x - px) * idt * 0.3; ch.vz = ch.vz * 0.7 + (ch.z - pz) * idt * 0.3;
        if (moving) ch.idleT = 0;

        // 포털 (같은 팀 누구나)
        for (const p of match.portals) {
          if (p.team === ch.team && ch.portalCd <= 0 && Math.hypot(ch.x - p.x, ch.z - p.z) < 1.3) {
            ch.x = p.destX; ch.z = p.destZ; ch.moveTarget = null; ch.portalCd = 3;
            if (nearCam(ch) || ch.isPlayer) burst(p.destX, 0.5, p.destZ, 0x45d3e8, 18, 3.8);
            if (ch.isPlayer) { announce('소포체 고속 포털로 1차 방어탑 근처에 순간이동했습니다!'); sfx(280, 920, 0.22, 'sine', 0.08); match.camPos.set(ch.x, 0, ch.z); }
          }
        }

        // 개성 있는 모션 (프로토타입 그대로) + 넉백 공중 뜨기·기절 흔들림
        ch.animT += dt;
        const mt = ch.def.motion;
        let bob = 0, tiltZ = 0, tiltX = 0, scaleY = 1;
        if (mt === 'hover') {
          bob = 0.22 + Math.sin(ch.animT * 3.8) * 0.14;
          tiltX = moving ? 0.16 : 0;
        } else if (mt === 'bounce' || mt === 'hop') {
          bob = moving ? Math.abs(Math.sin(ch.animT * 10)) * 0.34 : Math.abs(Math.sin(ch.animT * 4)) * 0.12;
          scaleY = 1 + (bob - 0.1) * 0.35;
        } else if (mt === 'spin') {
          bob = 0.12 + Math.sin(ch.animT * 6) * 0.08;
          ch.bodyG.rotation.y += dt * (moving ? 5.5 : 1.5);
        } else if (mt === 'stomp') {
          bob = moving ? Math.abs(Math.sin(ch.animT * 7.5)) * 0.14 : Math.sin(ch.animT * 2.5) * 0.03;
          tiltZ = moving ? Math.sin(ch.animT * 7.5) * 0.12 : 0;
        } else if (mt === 'ninja' || mt === 'sprint') {
          bob = moving ? Math.abs(Math.sin(ch.animT * 15)) * 0.18 : Math.sin(ch.animT * 4) * 0.04;
          tiltX = moving ? 0.22 : 0;
        } else {
          bob = moving ? Math.abs(Math.sin(ch.animT * 11)) * 0.14 : Math.sin(ch.animT * 3.5) * 0.05;
          tiltZ = moving ? Math.sin(ch.animT * 11) * 0.09 : 0;
        }
        if (ch.cc.knockT > 0) bob += Math.sin((1 - ch.cc.knockT / 0.26) * Math.PI) * 0.9;
        if (ch.cc.stun > 0) tiltZ += Math.sin(t * 18) * 0.12;

        if (ch.castAnimT > 0) {
          ch.castAnimT = Math.max(0, ch.castAnimT - dt);
          ch.weaponG.rotation.x = -Math.sin((ch.castAnimT / 0.55) * Math.PI) * 1.4;
          ch.weaponG.rotation.y = (0.55 - ch.castAnimT) * 10;
        } else if (ch.swingT > 0) {
          ch.weaponG.rotation.x = -Math.sin((ch.swingT / 0.22) * Math.PI) * 1.1;
          ch.weaponG.rotation.y = (0.22 - ch.swingT) * 6 - 0.6;
        } else {
          ch.weaponG.rotation.x *= 0.85;
          ch.weaponG.rotation.y = Math.sin(ch.animT * 3) * 0.15;
        }

        ch.bodyG.position.y = ch.baseY + bob;
        ch.bodyG.rotation.z = tiltZ;
        ch.bodyG.rotation.x = tiltX;
        ch.bodyG.scale.set(1 / Math.sqrt(scaleY), scaleY, 1 / Math.sqrt(scaleY));
        ch.root.position.set(ch.x, 0, ch.z);
        ch.root.rotation.y = ch.rotY;
      }
      // 체력바가 부모(몸통 회전)와 상관없이 항상 화면을 보도록
      const _Y = new THREE.Vector3(0, 1, 0), _fq = new THREE.Quaternion();
      function faceCam(grp, root) {
        _fq.setFromAxisAngle(_Y, -root.rotation.y);
        grp.quaternion.copy(_fq).multiply(camera.quaternion);
      }
      // 보이는지·피격 플래시·반투명(부시) 재질 반영
      function renderChampion(ch) {
        const vis = ch.alive && seenByPlayer(ch);
        ch.root.visible = vis;
        if (!vis) return;
        const want = ch.flashT > 0 ? flashMat : (ch.bush >= 0 ? voxelMatTrans : voxelMat);
        if (ch._mat !== want) { ch._mat = want; ch.meshes.forEach(m => { m.material = want; }); }
        faceCam(ch.hpBar.grp, ch.root);
        setHpBar(ch.hpBar, ch.hp / ch.maxHp);
      }

      // =========================================================================
      // 18. 미니맵 (대각선 지도 + 정확한 역변환)
      // =========================================================================
      const MMW = 168, MMH = 136;
      const mmCanvas = $('minimap-canvas');
      const mmCtx = mmCanvas.getContext('2d');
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
        mmCtx.clearRect(0, 0, MMW, MMH);
        mmCtx.fillStyle = '#0d1722'; mmCtx.fillRect(0, 0, MMW, MMH);
        mmCtx.strokeStyle = '#3c4e61'; mmCtx.lineWidth = 18; mmCtx.lineCap = 'round';
        const [x0,y0] = w2m(-68,0), [x1,y1] = w2m(68,0);
        mmCtx.beginPath(); mmCtx.moveTo(x0,y0); mmCtx.lineTo(x1,y1); mmCtx.stroke();
        BUSHES.forEach(b => {
          const [bx,by] = w2m(b.x, b.z);
          mmCtx.fillStyle = '#3b824d'; mmCtx.beginPath(); mmCtx.arc(bx,by,2.8,0,6.28); mmCtx.fill();
        });
        match.wards.forEach(w => {
          if (w.team !== match.side) return;
          const [wx,wy] = w2m(w.x, w.z);
          mmCtx.fillStyle = '#ffe27a'; mmCtx.beginPath(); mmCtx.arc(wx,wy,3.2,0,6.28); mmCtx.fill();
        });
        match.structures.forEach(s => {
          const [sx,sy] = w2m(s.x, s.z);
          const col = s.team === match.side ? '#38c6d9' : '#e05278';
          if (!s.alive) { if (s.type === 'inhib') { mmCtx.strokeStyle = col; mmCtx.lineWidth = 1; mmCtx.strokeRect(sx-2.5, sy-2.5, 5, 5); } return; }
          mmCtx.fillStyle = col;
          mmCtx.fillRect(sx-2.5, sy-2.5, 5, 5);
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
          mmCtx.fillStyle = c.isPlayer ? '#46d170' : (c.team === match.side ? '#38c6d9' : '#e05278');
          mmCtx.beginPath(); mmCtx.arc(cx, cy, c.isPlayer ? 4.5 : 3.5, 0, 6.28); mmCtx.fill();
          if (c.isPlayer) { mmCtx.strokeStyle = '#fff'; mmCtx.lineWidth = 1; mmCtx.stroke(); }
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
        setW('bar-hp', (p.hp / p.maxHp) * 100);
        setT('txt-hp', Math.ceil(p.hp) + ' / ' + Math.ceil(p.maxHp) + (p.shield > 1 ? ' (+' + Math.ceil(p.shield) + ')' : ''));
        setW('bar-shield', Math.min(100, (p.shield / p.maxHp) * 100));
        setW('bar-mp', (p.mp / p.maxMp) * 100);
        setT('txt-mp', Math.ceil(p.mp) + ' / ' + Math.ceil(p.maxMp));
        const blocked = !canCast(p);
        ['q','w','e','r','d','f'].forEach(k => {
          const el = $('cd-' + k);
          const cd = p.cds[k];
          const show = cd > 0.05;
          setCls(el, 'hidden', !show);
          if (show) setT('cd-' + k, cd < 1 ? cd.toFixed(1) : Math.ceil(cd));
          const slot = $('slot-' + k);
          if (k !== 'd' && k !== 'f') {
            const sk = p.def.skills[k];
            setCls(slot, 'nomana', p.mp < sk.mp * p.mpCostMult);
            setCls(slot, 'locked', blocked);
          }
        });
        setCls($('slot-f'), 'recast', !!(p.snowMark && p.snowMark.t > 0));
        setT('cnt-hp-pot', p.items.hp);
        setT('cnt-mp-pot', p.items.mp);
        setT('cnt-ward', p.items.ward);
        setW('bar-aug', Math.min(1, (p.earned - (p.nextAug - p.augStep + 50)) / (p.augStep - 50)) * 100);
        setT('hud-aug-txt', '카드 ' + Math.floor(p.earned) + '/' + p.nextAug + 'G');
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
          if (u.def) { icon.textContent = u.def.emoji; icon.style.background = u.def.color; }
          else if (u.kind) { icon.textContent = u.kind === 'super' ? '👾' : '🦠'; icon.style.background = u.team === 'cell' ? '#2f8c96' : '#8f356b'; }
          else { icon.textContent = u.type === 'nexus' ? '💠' : u.type === 'inhib' ? '🔶' : '🏰'; icon.style.background = u.team === 'cell' ? '#2f8c96' : '#8f356b'; }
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
        setT('th-cc', cc ? CC_INFO[cc[0]].icon + ' ' + CC_INFO[cc[0]].name + ' ' + cc[1].toFixed(1) + '초' : '');
      }
      // 챔피언 머리 위 이름표·레벨·상태이상 아이콘/게이지
      function updateTags() {
        const w = window.innerWidth, h = window.innerHeight;
        for (const ch of match.champions) {
          const el = ch.tag;
          const vis = ch.alive && seenByPlayer(ch);
          if (!vis) { if (el._v !== 0) { el._v = 0; el.style.display = 'none'; } continue; }
          _v3.set(ch.x, 2.55 + (ch.cc.knockT > 0 ? 0.6 : 0), ch.z).project(camera);
          if (_v3.z > 1) { el.style.display = 'none'; el._v = 0; continue; }
          if (el._v !== 1) { el._v = 1; el.style.display = ''; }
          el.style.transform = 'translate(' + ((_v3.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-_v3.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-100%)';
          const lv = el.firstChild;
          if (lv._t !== ch.level) { lv._t = ch.level; lv.textContent = ch.level; }
          const ccEl = el.children[2];
          const c = topCC(ch);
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
      const _dm = new THREE.Object3D();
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

        if (!simFast) {
          match.animProps.forEach((ap, i) => {
            ap.obj.rotation.y += dt * ap.speed;
            ap.obj.position.y = ap.baseY + Math.sin(t * 2.4 + i) * 0.12;
          });
          match.flames.forEach(f => { f.mesh.rotation.y += dt * 2; f.mesh.position.y = f.baseY + Math.sin(t*6 + f.phase)*0.08; });
          match.drops.forEach((d, i) => {
            d.y -= d.spd * dt;
            if (d.y < -14) { d.y = 0.2; d.x = d.ox; }
            _dm.position.set(d.x, d.y, 9.5 + (-d.y) * 0.22); _dm.rotation.set(0, 0, 0); _dm.scale.set(1, 1, 1); _dm.updateMatrix(); dropInst.setMatrixAt(i, _dm.matrix);
          });
          dropInst.instanceMatrix.needsUpdate = true;
          if ((frameN & 1) === 0) {
            match.abyss.forEach((a, i) => {
              a.x += a.spd * dt * 2; if (a.x > 75) a.x = -75;
              a.rx += dt;
              _dm.position.set(a.x, a.baseY + Math.sin(t * 1.5 + a.phase) * 0.4, a.z); _dm.rotation.set(a.rx, 0, 0); _dm.scale.set(1, 1, 1); _dm.updateMatrix(); abyssInst.setMatrixAt(i, _dm.matrix);
            });
            abyssInst.instanceMatrix.needsUpdate = true;
            match.bushStrands.forEach((s, i) => {
              _dm.position.set(s.sx, 0.04, s.sz); _dm.rotation.set(0, 0, Math.sin(t * 2.5 + s.phase) * 0.16); _dm.scale.set(1, s.sy, 1); _dm.updateMatrix(); strandInst.setMatrixAt(i, _dm.matrix);
            });
            strandInst.instanceMatrix.needsUpdate = true;
          }
          match.mascots.forEach(p => {
            p.mesh.position.y = 0.06 + Math.abs(Math.sin(t * 5.2 + p.phase)) * 0.22;
            p.mesh.rotation.y = Math.sin(t * 1.6 + p.phase) * 0.7;
          });
          match.portals.forEach(p => { p.ring.rotation.y += dt * 1.8; });
        }

        // ATP 회복 유물
        match.relics.forEach(r => {
          if (r.ready) {
            r.orb.rotation.y += dt * 1.8;
            for (const ch of match.champions) {
              if (ch.alive && r.ready && Math.hypot(ch.x - r.x, ch.z - r.z) < 1.35) {
                r.ready = false; r.cd = 16; r.waveAnim = 1; r.orb.visible = false;
                const v = Math.round(110 + ch.maxHp * 0.12);
                ch.hp = Math.min(ch.maxHp, ch.hp + v); ch.mp = Math.min(ch.maxMp, ch.mp + 120);
                burst(r.x, 0.5, r.z, 0x46d170, 16, 3.2);
                if (ch.isPlayer) { spawnFloatingText(ch.x, 1.5, ch.z, '+' + v + ' HP', '#46d170', '14px'); sfx(440, 880, 0.16, 'sine', 0.08); }
              }
            }
          } else { r.cd -= dt; if (r.cd <= 0) { r.ready = true; r.orb.visible = true; } }
          if (r.waveAnim > 0) {
            r.waveAnim = Math.max(0, r.waveAnim - dt * 1.2);
            r.wave.scale.setScalar(1 + (1 - r.waveAnim) * 4);
            r.wave.material.opacity = r.waveAnim * 0.8;
          } else r.wave.material.opacity = 0;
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
          const pr = match.projectiles[i];
          pr.life -= dt;
          let done = pr.life <= 0;
          if (!done && pr.homing) {
            const h = pr.homing;
            if (!h.alive || (h.def && !visibleTo(h, pr.team) && !pr.turret)) { pr.homing = null; pr.lost = true; pr.life = Math.min(pr.life, 0.12); }
            else {
              const dx = h.x - pr.mesh.position.x, dz = h.z - pr.mesh.position.z, d = Math.hypot(dx, dz);
              if (d < 0.55 + (h.type ? 1.2 : 0) + pr.speed * dt) { hitProj(pr, h); done = true; }
              else { pr.vx = dx / d * pr.speed; pr.vz = dz / d * pr.speed; }
            }
          }
          if (!done) {
            pr.mesh.position.x += pr.vx * dt; pr.mesh.position.z += pr.vz * dt;
            if (!pr.homing && !pr.lost) {
              const E = U[otherTeam(pr.team)], px = pr.mesh.position.x, pz = pr.mesh.position.z;
              outer: for (const arr of [E.champs, E.minions, E.structs]) for (const u of arr) {
                if (!u.alive) continue;
                if (Math.hypot(u.x - px, u.z - pz) < pr.rad + (u.type ? 1.3 : 0.45)) {
                  if (pr.pierce) { if (pr.hitSet.has(u)) continue; pr.hitSet.add(u); hitProj(pr, u); }
                  else { hitProj(pr, u); done = true; break outer; }
                }
              }
            }
          }
          if (done) { scene.remove(pr.mesh); disposeMesh(pr.mesh); match.projectiles.splice(i, 1); }
        }

        for (let i = vfxList.length - 1; i >= 0; i--) {
          const v = vfxList[i];
          v.life -= dt;
          if (v.life <= 0) { scene.remove(v.mesh); disposeMesh(v.mesh, v.keepGeo); vfxList.splice(i, 1); }
          else v.updateFn(v.mesh, 1 - v.life / v.maxLife);
        }
        for (let i = match.particles.length - 1; i >= 0; i--) {
          const pt = match.particles[i]; pt.life -= dt;
          if (pt.life <= 0) { scene.remove(pt.mesh); partPool.push(pt.mesh); match.particles.splice(i, 1); }
          else { pt.mesh.position.x += pt.vx*dt; pt.mesh.position.y += pt.vy*dt; pt.mesh.position.z += pt.vz*dt; pt.vy -= 7*dt; }
        }
        if (match.clickRingLife > 0) {
          match.clickRingLife = Math.max(0, match.clickRingLife - dt);
          clickRing.material.opacity = match.clickRingLife * 2;
        } else clickRing.material.opacity = 0;
      }

      const _camT = new THREE.Vector3();
      function gameLoop(now) {
        rafId = requestAnimationFrame(gameLoop);
        const rdt = Math.min(0.05, (now - lastTick) / 1000);
        lastTick = now;
        if (!match.active) return;
        frameN++;
        if (!match.paused && !match.over) {
          if (simSpeed > 1) { simFast = true; for (let i = 0; i < simSpeed && !match.over; i++) step(0.05); simFast = false; }
          else step(rdt);
        }

        // 카메라: 고정(Y) 또는 Space를 누르고 있으면 따라감 · 해제 시 가장자리/방향키 이동
        const p = match.player;
        const follow = match.camLocked || spaceHeld;
        if (p && follow) {
          _camT.set(p.x, 0.5, p.z);
          match.camPos.lerp(_camT, Math.min(1, rdt * (spaceHeld && !match.camLocked ? 12 : 7)));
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
            const y = match.camYaw, sp = 26 * (match.camDist / 19.5) * rdt;
            // 화면 오른쪽 = (cos y, -sin y), 화면 위쪽 = (-sin y, -cos y)
            match.camPos.x += (Math.cos(y) * ex - Math.sin(y) * ey) * sp;
            match.camPos.z += (-Math.sin(y) * ex - Math.cos(y) * ey) * sp;
            match.camPos.x = clamp(match.camPos.x, -BRIDGE_HALF_LEN, BRIDGE_HALF_LEN);
            match.camPos.z = clamp(match.camPos.z, -11, 11);
          }
        }
        let sx = 0, sz = 0, sy = 0;
        if (match.shake > 0.005) {
          const a = match.shake;
          sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a * 0.6; sz = (Math.random() - 0.5) * a;
          match.shake *= Math.exp(-9 * rdt);
        } else match.shake = 0;
        camera.position.set(
          match.camPos.x + Math.sin(match.camYaw) * Math.cos(match.camPitch) * match.camDist + sx,
          match.camPos.y + Math.sin(match.camPitch) * match.camDist + sy,
          match.camPos.z + Math.cos(match.camYaw) * Math.cos(match.camPitch) * match.camDist + sz
        );
        camera.lookAt(match.camPos.x + sx * 0.5, match.camPos.y, match.camPos.z + sz * 0.5);
        sunLight.position.set(match.camPos.x + 14, 34, match.camPos.z + 22);
        sunLight.target.position.copy(match.camPos); sunLight.target.updateMatrixWorld();

        for (const ch of match.champions) renderChampion(ch);
        updateIndicators();
        updateTags();

        const w = window.innerWidth, h = window.innerHeight;
        for (let i = floatTexts.length - 1; i >= 0; i--) {
          const ft = floatTexts[i];
          if (!match.paused) { ft.life -= rdt; ft.pos.y += ft.vy * rdt; }
          if (ft.life <= 0) { ft.el.remove(); floatTexts.splice(i, 1); continue; }
          _v3.copy(ft.pos).project(camera);
          ft.el.style.left = ((_v3.x * 0.5 + 0.5) * w) + 'px';
          ft.el.style.top = ((-_v3.y * 0.5 + 0.5) * h) + 'px';
          ft.el.style.opacity = Math.min(1, ft.life * 2.2);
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
        hideDeath(); hideTip();
        $('augment-modal').classList.add('hidden'); match.augOpen = false;
        const p = match.player;
        const sec = Math.round(match.time);
        const score = calcScore(win);
        $('gameover-title').textContent = win ? 'VICTORY!' : 'DEFEAT';
        $('gameover-title').style.color = win ? '#46d170' : '#e05278';
        const winSide = win ? match.side : otherTeam(match.side);
        $('gameover-sub').textContent = (winSide === 'cell' ? '세포 팀이 병원균 넥서스를 무너뜨리고 인체를 지켜냈습니다!' : '병원균 팀이 세포 넥서스를 감염시켰습니다!') +
          ' · ' + DIFF[match.diff].name + ' · ' + fmtTime(match.time);
        $('go-score').innerHTML = '점수 <b>' + score.toLocaleString('ko-KR') + '</b> <small>(' + (win ? '승리 1000 + ' : '') + '킬 ' + p.k + '×100 + 어시 ' + p.a + '×50 + CS ' + p.cs + '×4 + 구조물 ' + match.structKills + '×80 − 데스 ' + p.d + '×40' + (DIFF[match.diff].mult !== 1 ? ', 난이도 ×' + DIFF[match.diff].mult : '') + ')</small>';
        renderScore($('go-board'));
        $('gameover-modal').classList.remove('hidden');
        $('scoreboard').classList.add('hidden');
        playJingle(win ? 'ace' : 'bad');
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
        }, 1500);
      }

      window.addEventListener('load', () => {
        setFilterBtns(); setPhaseText();
        renderLobbyPicks();
        renderLobbyGrid();
      });
      if (DEBUG) window.__aram = { get info() { return { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scene: scene.children.length, vfx: vfxList.length, pool: partPool.length }; }, match, U, step, castSkill, castSummoner, dealDamage, applyCC, giveGold, startBioAramMatch, draft, gameOver, rollCards, m2w, w2m, visibleTo, CHAMPIONS, get simSpeed() { return simSpeed; }, set simSpeed(v) { simSpeed = v; } };
})();
