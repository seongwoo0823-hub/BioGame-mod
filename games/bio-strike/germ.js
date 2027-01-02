/* 바이오 스트라이크 감염체 뼈대·동작. BSGerm.load(id) → BSGerm.make(type) → {root, h, sc, update(dt,o), play(이름,길이), hit, die, flash, tint, weakAt, spheres, done, dispose, voice}
   뼈는 모두 기본 회전 0 으로 다시 세우고 '뿌리 기준 회전(W)·위치(P)'만 계산해 적는다.
   발은 세계 좌표에 붙어 한 발씩 옮기고(미끄러짐 없음), 몸은 관절마다 다른 스프링으로 따라가며, 쓰러질 때는 점 13개짜리 물리 인형이 된다 */
(function () {
  'use strict';
  const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, TAU = PI * 2, D = PI / 180, v3 = (x, y, z) => new V(x, y, z);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }, rnd = (a, b) => a + Math.random() * (b - a);
  const a1 = new V(), a2 = new V(), a3 = new V(), a4 = new V(), a5 = new V(), a6 = new V(), qa = new Q(), qb = new Q(), qc = new Q(), eu = new THREE.Euler(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), bx = new V(), by = new V(), bz = new V(), qv = new V();
  const E = (p, y, r, o) => o.setFromEuler(eu.set(p * D, y * D, r * D, 'YXZ'));
  // 두 방향(축 d, 기준 p)으로 회전을 만든다
  const basis = (d, p, m) => { by.copy(d).normalize(); bx.crossVectors(by, p); if (bx.lengthSq() < 1e-8) bx.set(1, 0, 0); bx.normalize(); bz.crossVectors(bx, by); return m.makeBasis(bx, by, bz); };
  const aim = (d0, p0, d, p, out) => { basis(d0, p0, m5).transpose(); basis(d, p, m4).multiply(m5); return out.setFromRotationMatrix(m4); };

  /* 몸가짐. h 게임 안 키(m) · gait: st 보폭(다리 길이 배수) sw 발이 떠 있는 비율 · lean 등 굽힘 · drop 엉덩이 낮춤 · sway 좌우 흔들림 · arm 팔 자세 · jit 떨림 · wt 무게감 */
  const CFG = {
    virus: { h: 1.72, st: 1.1, sw: .5, lean: 20, drop: .07, sway: .035, arm: 'reach', jit: .5, wt: .8, cough: 1, atk: ['swipeR', 'swipeL', 'lunge'] },
    corona: { h: 1.8, st: .8, sw: .36, lean: 4, drop: .02, sway: .03, arm: 'float', jit: .15, wt: 1, atk: ['burst'] },
    adeno: { h: 1.8, st: .8, sw: .38, lean: 10, drop: .05, sway: .04, arm: 'guard', jit: .1, wt: 1.1, atk: ['throw'] },
    bacteria: { h: 1.8, st: 1.05, sw: .48, lean: 30, drop: .1, sway: .05, arm: 'run', jit: .2, wt: 1.1, atk: ['swipeR', 'lunge'] },
    phage: { h: 1.75, hexa: 1, st: .55, sw: .42, lean: 0, drop: 0, sway: 0, arm: 'run', jit: .3, wt: .8, atk: ['stab'] },
    amoeba: { h: 1.75, st: .5, sw: .34, lean: 14, drop: .07, sway: .09, arm: 'heavy', jit: 0, wt: 1.5, sag: 1, atk: ['throw'] },
    staph: { h: 2.3, st: .72, sw: .36, lean: 24, drop: .08, sway: .08, arm: 'gorilla', jit: 0, wt: 1.6, atk: ['slam', 'swipeR'] },
    ministaph: { h: 1.55, st: .8, sw: .44, lean: 36, drop: .17, sway: .07, arm: 'run', jit: .3, wt: .8, atk: ['lunge', 'swipeL'] },
    prion: { h: 1.05, quad: 1, st: 1.0, sw: .5, lean: 0, drop: .42, sway: .02, arm: 'run', jit: 1.4, wt: .6, atk: ['pounce'] },
    hpylori: { h: 1.85, st: .85, sw: .42, lean: 12, drop: .05, sway: .07, arm: 'coil', jit: .2, wt: 1, twist: 1, atk: ['swipeR', 'swipeL'] },
    tb: { h: 2.15, st: .55, sw: .3, lean: 22, drop: .05, sway: .06, arm: 'heavy', jit: 0, wt: 1.8, cough: .7, atk: ['slam'] },
    candida: { h: 1.85, st: .62, sw: .34, lean: 16, drop: .04, sway: .06, arm: 'limp', jit: .15, wt: 1.2, atk: ['throw'] },
    strep: { h: 1.8, st: .85, sw: .42, lean: 14, drop: .05, sway: .05, arm: 'chain', jit: .2, wt: 1, atk: ['throw'] },
    boss: { h: 4.2, st: .7, sw: .36, lean: 22, drop: .08, sway: .07, arm: 'gorilla', jit: 0, wt: 2.2, atk: ['slam', 'swipeR'] }
  };
  /* 팔 방향: 위팔 x,y,z 아래팔 x,y,z (가슴 기준, x=바깥) */
  const ARM = { reach: [.35, -.75, .42, .1, -.1, .95], float: [.45, -.85, .1, .5, -.35, .6], guard: [.4, -.85, .2, -.25, .1, .9], run: [.35, -.85, -.1, .1, -.2, .9], heavy: [.38, -.95, .05, .1, -.9, .35], gorilla: [.5, -.8, .25, .05, -.85, .4], coil: [.5, -.7, -.2, .3, -.5, .7], limp: [.2, -.97, .1, .05, -.95, .25], chain: [.35, -.93, 0, .15, -.9, .3] };
  /* 공격 동작: [때(0~1), {통로:값}] · hit = 때리는 순간(0~1). R/L 은 팔 여섯 값 */
  const ACT = {
    swipeR: { hit: .46, k: [[0, {}], [.34, { bw: -34, bp: -8, hw: -14, pz: -.06, py: -.03, R: [.75, .5, -.5, .35, .75, .35], L: [.5, -.5, .6, .1, .1, .9], jw: .6, nk: -6 }], [.48, { bw: 30, bp: 20, hw: 16, pz: .14, py: -.05, R: [.15, -.25, 1, -.5, -.45, .75], L: [.6, -.6, -.3, .4, -.1, .7], jw: 1 }], [.62, { bw: 40, bp: 24, hw: 16, pz: .12, py: -.06, R: [-.35, -.75, .6, -.7, -.5, .4], L: [.6, -.6, -.3, .4, -.1, .7], jw: .6 }], [1, {}]] },
    swipeL: { hit: .46, k: [[0, {}], [.34, { bw: 34, bp: -8, hw: 14, pz: -.06, py: -.03, L: [.75, .5, -.5, .35, .75, .35], R: [.5, -.5, .6, .1, .1, .9], jw: .6, nk: -6 }], [.48, { bw: -30, bp: 20, hw: -16, pz: .14, py: -.05, L: [.15, -.25, 1, -.5, -.45, .75], R: [.6, -.6, -.3, .4, -.1, .7], jw: 1 }], [.62, { bw: -40, bp: 24, hw: -16, pz: .12, py: -.06, L: [-.35, -.75, .6, -.7, -.5, .4], R: [.6, -.6, -.3, .4, -.1, .7], jw: .6 }], [1, {}]] },
    lunge: { hit: .46, k: [[0, {}], [.32, { bp: -4, hp: 6, pz: -.14, py: -.14, nk: -20, R: [.7, -.3, -.5, .2, -.2, .9], L: [.7, -.3, -.5, .2, -.2, .9], jw: .3 }], [.47, { bp: 30, hp: 10, pz: .22, py: -.04, nk: -34, R: [.35, .1, 1, -.35, .05, .9], L: [.35, .1, 1, -.35, .05, .9], jw: 1.3 }], [.62, { bp: 34, hp: 8, pz: .2, py: -.06, nk: -10, R: [.2, -.35, .9, -.6, -.2, .6], L: [.2, -.35, .9, -.6, -.2, .6], jw: .2 }], [1, {}]] },
    slam: { hit: .52, k: [[0, {}], [.4, { bp: -32, hp: -6, pz: -.06, py: .03, nk: -4, R: [.35, .95, -.2, -.15, .9, -.35], L: [.35, .95, -.2, -.15, .9, -.35], jw: 1 }], [.53, { bp: 44, hp: 14, pz: .1, py: -.16, nk: -26, R: [.25, -.5, .9, -.05, -.9, .5], L: [.25, -.5, .9, -.05, -.9, .5], jw: .8 }], [.68, { bp: 46, hp: 14, pz: .1, py: -.17, nk: -24, R: [.3, -.6, .8, 0, -.95, .35], L: [.3, -.6, .8, 0, -.95, .35], jw: .4 }], [1, {}]] },
    throw: { hit: .5, k: [[0, {}], [.36, { bp: -18, bw: -40, hw: -12, pz: -.05, R: [.6, .45, -.65, .1, .9, -.3], L: [.3, .05, .95, .1, .15, 1], jw: .4, op: .5 }], [.51, { bp: 24, bw: 28, hw: 10, pz: .1, R: [.1, .15, 1, -.2, -.2, .95], L: [.6, -.5, -.4, .4, -.4, .3], jw: 1, op: 1 }], [.66, { bp: 32, bw: 36, hw: 10, pz: .08, R: [-.25, -.6, .75, -.5, -.6, .5], L: [.6, -.5, -.4, .4, -.4, .3], jw: .4, op: .3 }], [1, {}]] },
    burst: { hit: .55, k: [[0, {}], [.42, { bp: 24, hp: 6, py: -.08, nk: 22, R: [.3, -.5, .8, -.9, .1, .45], L: [.3, -.5, .8, -.9, .1, .45], op: -.35, jw: 0 }], [.56, { bp: -16, hp: -4, py: .03, nk: -22, R: [.95, .15, -.2, .85, .5, .1], L: [.95, .15, -.2, .85, .5, .1], op: 1.2, jw: 1.2 }], [.75, { bp: -10, py: 0, nk: -12, R: [.9, -.1, -.1, .8, .3, .2], L: [.9, -.1, -.1, .8, .3, .2], op: .9, jw: .7 }], [1, {}]] },
    roar: { hit: .4, k: [[0, {}], [.2, { bp: 22, nk: 16, py: -.06, R: [.5, -.8, .3, .1, -.5, .8], L: [.5, -.8, .3, .1, -.5, .8] }], [.4, { bp: -22, nk: -24, py: .02, R: [.85, -.25, .15, .5, .1, .6], L: [.85, -.25, .15, .5, .1, .6], jw: 1.4, op: .8, sh: 1 }], [.78, { bp: -20, nk: -20, py: .01, R: [.85, -.3, .15, .5, .05, .6], L: [.85, -.3, .15, .5, .05, .6], jw: 1.3, op: .8, sh: 1 }], [1, {}]] },
    cough: { hit: .3, k: [[0, {}], [.18, { bp: -8, nk: -8, R: [.3, -.5, .7, -.7, .6, .5] }], [.3, { bp: 26, nk: 18, py: -.05, jw: 1.2, R: [.3, -.5, .7, -.75, .6, .4] }], [.42, { bp: 10, nk: 4, jw: .3, R: [.3, -.5, .7, -.75, .6, .4] }], [.54, { bp: 30, nk: 20, py: -.06, jw: 1.2, R: [.3, -.5, .7, -.75, .6, .4] }], [1, {}]] },
    stagger: { hit: .2, k: [[0, {}], [.16, { pz: -.12, py: -.07, bp: -14, nk: 16, R: [.9, -.2, .1, .6, .1, .5], L: [.9, -.2, .1, .6, .1, .5], jw: .9 }], [.5, { pz: -.06, py: -.1, bp: 18, nk: 8, R: [.6, -.8, .2, .1, -.6, .7], L: [.6, -.8, .2, .1, -.6, .7], jw: .3 }], [1, {}]] },
    alert: { hit: .3, k: [[0, {}], [.2, { bp: -12, nk: -14, bw: 8, jw: .5, op: .4 }], [.55, { bp: -8, nk: -16, jw: 1.2, op: .7, R: [.6, -.7, .2, .3, -.2, .8], L: [.6, -.7, .2, .3, -.2, .8], sh: .5 }], [1, {}]] },
    stab: { hit: .46, k: [[0, {}], [.34, { py: .1, pz: -.12, hp: -22, op: .6, fr: 1 }], [.47, { py: -.08, pz: .2, hp: 16, op: 1, fr: -.4 }], [.6, { py: -.06, pz: .16, hp: 12, op: .4, fr: -.3 }], [1, {}]] },
    pounce: { hit: .46, k: [[0, {}], [.32, { py: -.08, pz: -.14, bp: -6, nk: 8, jw: .4 }], [.47, { py: .1, pz: .24, bp: -18, nk: -24, jw: 1.4 }], [.62, { py: 0, pz: .14, bp: 4, nk: 14, jw: .2 }], [1, {}]] }
  };
  const ALT = { bite: 0, slam: 0, throw: 0, burst: 0 };
  const CH = ['px', 'py', 'pz', 'hp', 'hw', 'hr', 'bp', 'bw', 'br', 'nk', 'nw', 'jw', 'op', 'sh', 'fr', 'cu'];
  // 관절마다 다른 빠르기[각속도, 감쇠]
  const SP = { px: [15, .6], py: [18, .5], pz: [16, .6], hp: [14, .6], hw: [13, .65], hr: [12, .5], bp: [14, .48], bw: [13, .5], br: [11, .45], nk: [15, .42], nw: [13, .5], jw: [20, .5], op: [13, .35], sh: [20, 1], fr: [18, .6], cu: [12, .7] };
  /* 머리카락·편모처럼 늦게 따라오는 사슬: [딱딱함, 감쇠, 중력, 흔들 크기, 흔들 빠르기] */
  const CHAIN = { def: [60, 5, 2.5, .05, 2], f: [26, 2.4, .6, .5, 9], t: [45, 4, 1.5, .22, 2.2], h: [34, 3.2, 6, .04, 1.6], c: [22, 2.6, 8, .06, 2.4] };

  const proto = {}, url = id => (window.BS_BASE || (/\/games\//.test(location.pathname) ? '' : '/games/')) + 'bio-strike/mon/' + id + '.glb';
  // 쓰러지거나 부를 때 함께 나오는 것도 미리 받음
  const WITH = { staph: ['ministaph'], boss: ['virus', 'phage', 'prion'] };
  function load(ids, prog) {
    let n = 0; ids = Array.isArray(ids) ? ids : [ids]; ids = [...new Set(ids.flatMap(i => [i, ...(WITH[i] || [])]))];
    return Promise.all(ids.map(async id => { if (!proto[id]) proto[id] = await parse(id, await GFX.load(url(id))); prog && prog(++n / ids.length); }));
  }
  async function parse(id, g) {
    g.scene.updateMatrixWorld(true); const ms = []; g.scene.traverse(o => { if (o.isSkinnedMesh) ms.push(o); }); ms.sort((a, b) => b.geometry.index.count - a.geometry.index.count); const sk = ms[0].skeleton, names = sk.bones.map(b => b.name), R = sk.bones.map(b => new V().setFromMatrixPosition(b.matrixWorld));
    // 점은 뼈대 기준 좌표. 압축(양자화) 행렬은 bindMatrix 로 넘김
    const par = sk.bones.map(b => names.indexOf(b.parent && b.parent.name)), geos = ms.map(m => m.geometry), binds = ms.map(m => { const i = names.indexOf(m.skeleton.bones[0].name); return new THREE.Matrix4().makeTranslation(R[i].x, R[i].y, R[i].z).multiply(m.skeleton.boneInverses[0]); }); for (let n = 1; n < ms.length; n++) { if (ms[n].skeleton === sk) continue; const same = ms[n].skeleton.bones.map(b => names.indexOf(b.name)), a = geos[n].attributes.skinIndex; for (let i = 0; i < a.count; i++) for (let k = 0; k < 4; k++) a.setComponent(i, k, same[a.getComponent(i, k)]); }
    if (Math.abs(sk.bones[1].matrixWorld.elements[0] - 1) + Math.abs(sk.bones[1].matrixWorld.elements[5] - 1) > .01) console.warn('감염체 뼈 기본 회전이 0 이 아님', id);
    const ord = []; const add = i => { ord.push(i); par.forEach((p, j) => { if (p === i) add(j); }); }; par.forEach((p, i) => { if (p < 0) add(i); }); return { id, names, par, R, geos, binds, mat: ms[0].material, ord };
  }
  // 죽을 때 바스러지고 나타날 때 모여드는 재질
  function material(p) {
    const m = p.mat.clone(); m.userData = {}; m.side = THREE.DoubleSide; const u = m.bsU = { uDis: { value: 0 } };
    GFX.patch(m, { key: 'germ', shader: s => { s.uniforms.uDis = u.uDis; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDis; float gH( vec2 p ) { p = fract( p * vec2( .1031, .103 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }\nfloat gN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( gH( i ), gH( i + vec2( 1, 0 ) ), f.x ), mix( gH( i + vec2( 0, 1 ) ), gH( i + 1. ), f.x ), f.y ); }').replace('#include <map_fragment>', '#include <map_fragment>\n if ( uDis > 0. ) { float n = gN( vMapUv * 70. ) * .6 + gN( vMapUv * 260. ) * .4, e = n - uDis * 1.05; if ( e < 0. ) discard; diffuseColor.rgb *= mix( .18, 1., smoothstep( 0., .14, e ) ); }'); } }); return m;
  }

  /* 겉모양 표본: 뼈(또는 함께 움직이는 두 뼈)마다 72방향 가장 바깥 점. 쓰러지거나 엎드릴 때 실제 겉이 바닥에 닿게 하는 데 씀. {b:[뼈×4], w:[무게×4], v:[뼈 기준 자리×4], k: 가장 큰 뼈} */
  function shell(p) {
    const g = p.geos[0], bm = p.binds[0], a = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, DR = [], best = {}, NB = p.names.length, v = new V(); for (let i = 0; i < 144; i++) { const y = 1 - (i + .5) / 72, q = Math.sqrt(1 - y * y), a = i * 2.39996; DR.push(v3(Math.cos(a) * q, y, Math.sin(a) * q)); }
    for (let i = 0; i < a.count; i++) { let k = 0; for (let n = 1; n < 4; n++) if (sw.getComponent(i, n) > sw.getComponent(i, k)) k = n; let k2 = -1; for (let n = 0; n < 4; n++) if (n !== k && sw.getComponent(i, n) > .2 && (k2 < 0 || sw.getComponent(i, n) > sw.getComponent(i, k2))) k2 = n; const b = si.getComponent(i, k) + NB * (k2 < 0 ? 0 : 1 + si.getComponent(i, k2)), L = best[b] || (best[b] = DR.map(() => [-1e9, 0])); v.fromBufferAttribute(a, i).applyMatrix4(bm); for (let n = 0; n < 144; n++) { const d = v.dot(DR[n]); if (d > L[n][0]) { L[n][0] = d; L[n][1] = i; } } }
    const out = []; Object.entries(best).forEach(([kk, L]) => { const k = kk % NB; for (const i of new Set(L.map(q => q[1]))) { v.fromBufferAttribute(a, i).applyMatrix4(bm); const o = { k, x: v.x, y: v.y, z: v.z, b: [], w: [], v: [] }; for (let n = 0; n < 4; n++) { const w = sw.getComponent(i, n), b = si.getComponent(i, n); if (w < .02) continue; o.b.push(b); o.w.push(w); o.v.push(v.clone().sub(p.R[b])); } const t = o.w.reduce((a, b) => a + b); o.w = o.w.map(q => q / t); out.push(o); } }); return out;
  }
  function make(type) {
    const p = proto[type]; if (!p) throw new Error('감염체 모델이 아직 없음: ' + type); const C = CFG[type], N = p.names.length, J = {}; p.names.forEach((n, i) => J[n] = i);
    const bones = p.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; return b; }), off = p.R.map((r, i) => p.par[i] < 0 ? r.clone() : r.clone().sub(p.R[p.par[i]])); p.par.forEach((q, i) => { if (q >= 0) bones[q].add(bones[i]); bones[i].position.copy(off[i]); });
    const root = new THREE.Group(), mat = material(p), skel = new THREE.Skeleton(bones, p.inv || (p.inv = p.R.map(r => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)))); p.par.forEach((q, i) => { if (q < 0) root.add(bones[i]); });
    const mesh = p.geos.map((g, i) => { const m = new THREE.SkinnedMesh(g, mat); m.bind(skel, p.binds[i]); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.visible = !i; m.userData.noBatch = true; root.add(m); return m; });
    const ymax = p.hmax || (p.hmax = (() => { const a = p.geos[0].attributes.position, t = new V(); let y = 0; for (let i = 0; i < a.count; i += 3) { t.fromBufferAttribute(a, i).applyMatrix4(p.binds[0]); y = Math.max(y, t.y); } return y; })()), sc = C.sc || (C.sc = C.hexa || C.quad ? 1 : C.h / ymax); root.scale.setScalar(sc);
    const W = bones.map(() => new Q()), P = p.R.map(r => r.clone()), par = p.par, rest = p.R, L = (a, b) => rest[J[a]].distanceTo(rest[J[b]]), dir0 = (a, b) => rest[J[b]].clone().sub(rest[J[a]]).normalize();
    const fk = j => { const q = par[j]; if (q < 0) return; P[j].copy(off[j]).applyQuaternion(W[q]).add(P[q]); };
    const G = { root, type, h: C.h, sc, C, T: rnd(0, 9), dead: 0, act: null, voice: 'mon_' + type, mesh, W, P, J }, x = {}, vx = {}, t = {}; for (const c of CH) x[c] = vx[c] = t[c] = 0; G.sp = { x, v: vx, t };
    const M = C.wt, k1 = 1 / sc;
    /* ---- 다리 준비 ---- */
    const legs = [], FWD = v3(0, 0, 1); const addLeg = (a, b, c, d, ph, front) => { const A = J[a], B = J[b], F = J[c], r = rest[F].clone(); legs.push({ A, B, F, T: d ? J[d] : -1, l1: L(a, b), l2: L(b, c), d1: dir0(a, b), d2: dir0(b, c), ph, r, front, side: r.x > 0 ? 1 : -1, x: 0, y: 0, z: 0, yaw: 0, fx: 0, fy: 0, fz: 0, fyaw: 0, sw: false, u: 0, lift: 0, pit: 0, ok: false, gy: 0, ty: 0 }); };
    if (C.hexa) { for (let i = 0; i < 6; i++) addLeg('A' + i, 'B' + i, 'C' + i, null, [0, .5, 0, .5, 0, .5][i]); } else { addLeg('ulL', 'llL', 'ftL', 'toL', 0); addLeg('ulR', 'llR', 'ftR', 'toR', .5); if (C.quad) { addLeg('uaL', 'faL', 'haL', null, .55, 1); addLeg('uaR', 'faR', 'haR', null, .05, 1); } }
    const legLen = C.hexa ? .75 : legs[0].l1 + legs[0].l2, hipY = rest[J.hip].y; G.leg = legLen * sc;
    // 네 발: 손을 어깨 아래 바닥에
    if (C.quad) for (const l of legs) if (l.front) { l.r.set(l.side * .21, .062, .2); } else l.r.z -= .1;
    const arms = C.hexa || J.uaL === undefined ? [] : ['L', 'R'].map(s => { const b = ARM[C.arm], ua = dir0('ua' + s, 'fa' + s), fa = dir0('fa' + s, 'ha' + s), fi = dir0('ha' + s, 'fi' + s), th = dir0('ha' + s, 'th' + s); return { s, g: s === 'L' ? 1 : -1, cl: J['cl' + s], a: J['ua' + s], b: J['fa' + s], c: J['ha' + s], f: J['fi' + s], f2: J['fj' + s], th: J['th' + s], ua, fa, n0: new V().crossVectors(ua, fa).normalize(), x: b.slice(), v: [0, 0, 0, 0, 0, 0], t: b.slice(), ax: new V().crossVectors(fi, th).cross(fi).normalize().multiplyScalar(1), fi, la: L('ua' + s, 'fa' + s), lb: L('fa' + s, 'ha' + s), n: new V().crossVectors(ua, fa).normalize() }; });
    for (const a of arms) { a.ax.crossVectors(a.fi, a1.crossVectors(a.fi, v3(0, 0, 1)).normalize()).normalize(); a.ax.crossVectors(a.fi, v3(-a.g, -.55, 0).normalize()).normalize(); }
    /* ---- 늘어진 것: 이름 x<사슬>_<번호>, 부채 f<번호>, 부푸는 것 p<번호> ---- */
    const chains = [], fans = [], puls = []; p.names.forEach((n, i) => { let m; if (m = /^x([a-z])(\w*)_(\d+)$/.exec(n)) { const q = par[i], ch = /^x/.test(p.names[q]) ? rest[i].clone().sub(rest[q]) : null, nx = p.par.findIndex((r, j) => r === i && /^x/.test(p.names[j])), d = nx >= 0 ? rest[nx].clone().sub(rest[i]) : ch || rest[i].clone().sub(rest[q]).setLength(.1); chains.push({ j: i, d, l: d.length() * sc, d0: d.clone().normalize(), k: CHAIN[m[1]] || CHAIN.def, i: +m[3], ph: m[2].charCodeAt(0) * 1.7 || 0, tip: new V(), old: new V(), ok: false }); } else if (/^f\d/.test(n)) { const d = rest[i].clone().sub(rest[par[i]]).normalize(); fans.push({ j: i, ax: new V().crossVectors(v3(0, 0, 1), d).normalize(), d, ph: i }); } else if (/^p\d/.test(n)) puls.push({ j: i, ph: i * 1.9 }); });
    const SH = p.shell || (p.shell = shell(p)); for (const q of chains) { q.rad = .012; q.len = q.l; q.sh = []; for (const o of SH) o.b.forEach((b, n) => { if (b !== q.j || o.w[n] < .3) return; const al = o.v[n].dot(q.d0); if (al * sc < .2 * q.l) return; q.len = Math.max(q.len, al * sc); q.sh.push([o.v[n], al * sc]); }); if (q.k === CHAIN.f) q.rad += .03; }
    chains.sort((a, b) => p.ord.indexOf(a.j) - p.ord.indexOf(b.j)); const special = new Set([...chains, ...fans, ...puls].map(c => c.j)), simple = p.ord.filter(j => !special.has(j) && !/^(hip|sp|neck|head|jaw|cl|ua|fa|ha|fi|fj|th|ul|ll|ft|to|[ABC]\d)/.test(p.names[j]));
    let ppx = NaN, ppz = 0, ppy = 0, vX = 0, vZ = 0, vY = 0, aX = 0, aZ = 0, ph = rnd(0, 1), air = 0, was = true, lastW = 0, turn = 0, coughT = rnd(2, 7), blinkW = 0, twitch = 0, twT = 0, land = 0; const ev = []; let hipC = 0, sa = 0;
    G.play = (n, d) => { const a = C.atk; if (n === 'bite' || !ACT[n]) { n = a[G.ai = ((G.ai || 0) + 1 + (Math.random() < .3 ? 1 : 0)) % a.length]; } else if (n === 'slam' && !a.includes('slam')) n = a[0]; else if (n === 'throw' && C.hexa) n = 'stab'; G.act = n; G.at = 0; G.ad = d || .8; return ACT[n].hit * G.ad; };
    G.hitTime = n => ACT[n] ? ACT[n].hit : .45;
    const loc = (dx, dz) => { const y = root.rotation.y, c = Math.cos(y), n = Math.sin(y); return [dx * c - dz * n, dx * n + dz * c]; };
    G.hit = (dx, dz, k, hy) => { const [lx, lz] = loc(dx, dz); k /= M; const up = hy == null ? .8 : cl(hy, 0, 1); vx.bp += lz * 190 * k * (up > .4 ? 1 : -.4); vx.br -= lx * 200 * k; vx.bw += (lx * 130 + rnd(-90, 90)) * k; vx.nk -= lz * 260 * k * up; vx.nw += rnd(-240, 240) * k; vx.pz += lz * 1.3 * k; vx.px += lx * 1.3 * k; vx.py -= .7 * k; vx.op += 5 * k; vx.jw += 7 * k; for (const a of arms) { a.v[0] += rnd(0, 7) * k; a.v[1] += rnd(-2, 8) * k; a.v[2] += lz * 8 * k; a.v[4] += rnd(-4, 8) * k; a.v[5] += lz * 5 * k; } if (k > .42 && !G.dead && (!G.act || G.act === 'cough')) G.play('stagger', .55 + .15 * M); };
    G.flash = v => { mat.emissive.setRGB(v * .2 + em0, v * .16 + em0, v * .11 + em0); }; const em0 = type === 'boss' ? 1 : 0; G.tint = (r, g, b) => mat.color.setRGB(r, g, b); G.glow = (r, g, b) => mat.emissive.setRGB(r, g, b); if (em0) mat.emissive.setRGB(1, 1, 1);
    // 0 자세함 · 1 중간 · 2 먼 거리. 모델에 없는 단계는 가장 가까운 것으로
    G.lod = f => { f = Math.min(+f || 0, mesh.length - 1); mesh.forEach((m, i) => { m.visible = i === f; }); };
    G.shadow = v => { for (const m of mesh) m.castShadow = v; };

    /* ================= 움직임 ================= */
    G.update = (dt, o) => {
      dt = Math.min(dt, .06); if (dt <= 0) return ev; G.T += dt; const T = G.T, r = root.position, yaw = root.rotation.y, c = Math.cos(yaw), n = Math.sin(yaw); ev.length = 0; if (G.dead) { doll(dt, o); return ev; }
      if (!(Math.abs(r.x - ppx) < 3 && Math.abs(r.z - ppz) < 3)) { ppx = r.x; ppz = r.z; ppy = r.y; for (const l of legs) l.ok = false; for (const q of chains) q.ok = false; }
      { const kv = Math.min(1, dt * 12), nx = (r.x - ppx) / dt, nz = (r.z - ppz) / dt, ox = vX, oz = vZ; vX += (nx - vX) * kv; vZ += (nz - vZ) * kv; vY += ((r.y - ppy) / dt - vY) * Math.min(1, dt * 16); aX += ((vX - ox) / dt - aX) * Math.min(1, dt * 8); aZ += ((vZ - oz) / dt - aZ) * Math.min(1, dt * 8); ppx = r.x; ppz = r.z; ppy = r.y; }
      const dy = wrap(yaw - lastW); lastW = yaw; turn += (cl(dy / dt, -8, 8) - turn) * Math.min(1, dt * 8);
      const gnd = o.ground !== false, v = Math.hypot(vX, vZ) * k1, vf = (vX * n + vZ * c) * k1, vs = (vX * c - vZ * n) * k1, af = cl((aX * n + aZ * c) * k1, -14, 14), as = cl((aX * c - aZ * n) * k1, -14, 14); air = mix(air, gnd ? 0 : 1, Math.min(1, dt * 11)); if (!was && gnd) { vx.py -= cl(-vY * .28, .5, 2.2); vx.bp += 60; land = 1; ev.push('land'); } was = gnd; if (land > 0) land -= dt * 3;
      const clm = o.climb ? 1 : 0, spin = o.spin || 0, gr = o.grow == null ? 1 : o.grow; mat.bsU.uDis.value = gr < .35 ? 1 - gr / .35 : 0;
      /* 걸음: 보폭은 속도에 맞춰 늘고, 땅에 있는 발은 세계 좌표에 고정 */
      const mv = sm((v - .12) / .5), run = sm((v - 1.9) / 2.2), SL = legLen * C.st * (.62 + .62 * cl(v / 3.4, 0, 1.35)) * (C.hexa ? .9 : 1), SW = cl(C.sw + run * .14 * (C.hexa ? 0 : 1), .2, .66), f0 = v / Math.max(.2, SL * 1.15); let need = false;
      for (const l of legs) if (l.ok && !l.sw) { const hx = r.x + (l.r.x * c + l.r.z * n) * sc, hz = r.z + (-l.r.x * n + l.r.z * c) * sc, e = Math.hypot(l.x - hx, l.z - hz); l.err = e / G.leg; if (e > G.leg * (v < .3 ? .2 : .55) || Math.abs(wrap(yaw - l.yaw)) > .6) need = true; }
      const walk = gnd && !clm && !spin && gr > .97, f = walk ? (v > .25 ? cl(f0, .55, 4.2) : need ? 1.5 : 0) : 0; if (f) ph = (ph + dt * f) % 1;
      const fl = o.floor; let pyMin = 0, sumL = 0, sw = 0, upd = 0;
      for (const l of legs) {
        const tx0 = l.r.x * (run > .2 && !C.hexa && !l.front ? 1 - run * .45 : 1), hx = (q, z) => (tx0 * c + (l.r.z + z) * n) * sc, hz = (q, z) => (-tx0 * n + (l.r.z + z) * c) * sc;
        if (!l.ok || !walk) { l.ok = true; l.x = r.x + hx(0, 0); l.z = r.z + hz(0, 0); l.y = l.gy = r.y; l.yaw = yaw; l.sw = false; l.pit = 0; l.lift = 0; l.w = mix(l.w == null ? 1 : l.w, walk ? 1 : 0, Math.min(1, dt * 9)); continue; }
        l.w = mix(l.w, 1, Math.min(1, dt * 7)); const q = ((ph + l.ph) % 1 + 1) % 1;
        if (q < SW && f) {
          if (!l.sw) { if (v < .25 && l.err < .05) { continue; } l.sw = true; l.fx = l.x; l.fy = l.y; l.fz = l.z; l.fyaw = l.yaw; l.gy = null; }
          const u = q / SW, rem = (1 - u) * SW / f, ahead = (1 - SW) / f * .5, lim = G.leg * .78; let px = vX * (rem + ahead), pz = vZ * (rem + ahead); const cap = Math.hypot(px - vX * rem, pz - vZ * rem); if (cap > lim) { px = vX * rem + (px - vX * rem) * lim / cap; pz = vZ * rem + (pz - vZ * rem) * lim / cap; }
          const gx = r.x + px + hx(0, 0), gz = r.z + pz + hz(0, 0); if (l.gy == null || (u > .6 && !l.g2)) { l.g2 = l.gy != null; const fy = fl ? fl(gx, gz, r.y) : r.y; l.gy = Math.abs(fy - r.y) < .5 ? fy : r.y; }
          const e = u * u * (3 - 2 * u), hi = (C.hexa ? .22 : .07 + .1 * run + .05 * Math.max(0, C.sag ? -.4 : 0)) * legLen * sc * (v < .25 ? .5 : 1); l.x = mix(l.fx, gx, e); l.z = mix(l.fz, gz, e); l.y = mix(l.fy, l.gy, e) + Math.sin(PI * Math.pow(u, .8)) * hi; l.yaw = l.fyaw + wrap(yaw + cl(turn * .1, -.3, .3) - l.fyaw) * e; l.u = u; l.pit = mix(38 + 24 * run, -16 * (1 - run * .8), sm(u * 1.15)) * (1 - .0) * mv; l.lift = Math.sin(PI * u);
          if (!C.hexa && !l.front) l.kick = Math.sin(PI * cl(u * 1.5, 0, 1)) * run * .26 * legLen * sc;
        } else {
          if (l.sw) { l.sw = false; l.g2 = false; l.lift = 0; l.kick = 0; l.y = l.gy == null ? r.y : l.gy; ev.push('step'); vx.py -= .12 * mv * M; }
          const s = (q - SW) / (1 - SW); l.pit = (f ? sm((s - .62) / .38) * (34 + 22 * run) - 14 * (1 - sm(s / .14)) * (1 - run * .8) : 0) * mv; l.u = -s;
        }
      }
      // 좌우 발의 앞뒤 차이 = 몸통 비틀림, 체중이 실린 쪽
      const lz = l => ((l.x - r.x) * n + (l.z - r.z) * c) * k1, A0 = legs[0], A1 = legs[1], str = C.hexa ? 0 : cl((lz(A0) - lz(A1)) / legLen, -1.3, 1.3), bear = C.hexa ? 0 : (A0.lift || 0) - (A1.lift || 0), cyc = Math.cos(ph * 2 * TAU + .5);
      for (const q of CH) t[q] = 0; const bre = Math.sin(T * (1.5 + run * 2) / Math.sqrt(M)), lim = C.lame || 0;
      t.py = -C.drop * legLen - .035 * mv * legLen - run * .03 * legLen + .008 * bre + cyc * (.014 + .03 * run) * legLen * mv; t.px = -bear * C.sway * legLen * mv + Math.sin(T * .7) * .008; t.pz = .0; t.hp = C.quad ? 0 : run * 9 + af * .55; t.hw = -str * 9; t.hr = bear * 4 * mv - as * .8;
      t.bp = C.lean + run * 8 + af * .7 + bre * 1.6; t.bw = str * 15 + Math.sin(T * .6) * 3 * (1 - mv) + cl(turn * 5, -14, 14); t.br = -as * .9 - bear * 5 * mv + Math.sin(T * .43 + 1) * 2; t.nk = -t.bp * .62 - t.hp * .8 - (o.look || 0) / D * .6 + bre; t.nw = cl((o.lookYaw || 0) / D, -60, 60) * .8 - t.bw * .6; t.jw = .18 + .12 * bre + run * .25; t.cu = .35 + .15 * Math.sin(T * 1.3); t.op = .12 * bre;
      if (C.twist) { t.bw += Math.sin(T * 2.6) * 12; t.px += Math.cos(T * 2.6) * .03; t.br += Math.cos(T * 2.6) * 6; }
      if (C.sag) { t.br += Math.sin(ph * TAU) * 7 * mv; t.py -= .03 * Math.abs(Math.sin(ph * TAU)) * mv; }
      // 근육 떨림: 가끔 확 꺾였다 돌아옴
      if (C.jit) { twT -= dt; if (twT <= 0) { twT = rnd(.25, 2.4) / C.jit; const k = C.jit * rnd(.4, 1); vx.nw += rnd(-260, 260) * k; vx.nk += rnd(-140, 140) * k; vx.br += rnd(-70, 70) * k; if (arms.length) { const a = arms[Math.random() * 2 | 0]; a.v[1] += rnd(-3, 5) * k; a.v[4] += rnd(-4, 7) * k; } } }
      if (C.cough) { coughT -= dt; if (coughT <= 0 && !G.act && gr >= 1 && !o.busy) { coughT = rnd(4, 9) / C.cough; G.play('cough', .95); ev.push('cough'); } }
      for (const a of arms) { const b = ARM[C.arm], g = a.g, sg = str * g, tt = a.t; for (let i = 0; i < 6; i++) tt[i] = b[i]; const amp = C.arm === 'reach' ? .35 : C.arm === 'float' ? .3 : 1; tt[2] -= sg * .55 * amp; tt[5] -= sg * .25 * amp; tt[4] += Math.abs(sg) * .3 * amp + run * .25 * amp; tt[1] += bre * .03; tt[4] += Math.sin(T * 1.4 + g) * .05; tt[0] += Math.sin(T * .9 + g * 2) * .04; if (C.arm === 'float') { tt[1] += .12 * Math.sin(T * 1.1 + g); tt[3] += .12 * Math.cos(T * 1.3 + g); } }
      if (air > .02) { const k = air; t.py += .02 * k; t.hp += (8 + cl(-vY, -6, 6) * 1.2) * k; for (const a of arms) { a.t[1] = mix(a.t[1], .35, k * .8); a.t[0] = mix(a.t[0], .7, k * .8); a.t[2] = mix(a.t[2], .5, k * .6); a.t[4] = mix(a.t[4], .3, k * .7); } }
      if (clm && o.vault != null) { const k = Math.sin(PI * cl(o.vault * 1.05, 0, 1)); t.hp = 11 * k; t.bp = C.lean * .5 + 13 * k; t.nk = -18 * k; t.py = -.07 * k; for (const a of arms) { const e = a.g > 0 ? 1 : .8; a.t[0] = .32; a.t[1] = mix(-.8, -.62, k); a.t[2] = mix(.2, .95 * e, k); a.t[3] = 0; a.t[4] = mix(-.2, -.75, k); a.t[5] = mix(.9, .7, k); } } else if (clm) { const q = T * 7; t.hp = 4; t.bp = 2; t.nk = -28; for (const a of arms) { const s = Math.sin(q + (a.g > 0 ? 0 : PI)); a.t[0] = .3; a.t[1] = .75 + .35 * s; a.t[2] = .6; a.t[3] = -.05; a.t[4] = .8 + .2 * s; a.t[5] = .55; } }
      if (spin) for (const a of arms) { a.t[0] = 1; a.t[1] = .05; a.t[2] = .1; a.t[3] = 1; a.t[4] = .15; a.t[5] = -.2; }
      if (o.tele) { const k = o.tele; t.py -= .09 * legLen * k; t.bp += 14 * k; t.nk -= 16 * k; t.pz -= .05 * k; t.sh += .5 * k; t.jw += .6 * k; t.op += .6 * k; for (const a of arms) { a.t[2] = mix(a.t[2], -.5, k * .7); a.t[0] = mix(a.t[0], .6, k * .7); } }
      if (o.stun) { t.sh += .2; }
      // 등장: 엎드린 자리에서 짚고 일어남
      G.low = gr < 1;
      let up = 1; if (gr < 1) { up = sm((gr - .25) / .75); const k = 1 - up, kn = Math.sin(cl((gr - .2) / .6, 0, 1) * PI); if (!C.hexa) { t.hp += 78 * k; t.py -= (hipY - .16) * Math.pow(k, .8); t.bp += -18 * k + 26 * kn; t.nk -= 30 * k; t.sh += .25 * kn; for (const a of arms) { a.t[0] = mix(a.t[0], .55, k); a.t[1] = mix(a.t[1], .1 - .6 * kn, k); a.t[2] = mix(a.t[2], .75, k); a.t[3] = mix(a.t[3], -.1, k); a.t[4] = mix(a.t[4], -.5, k); a.t[5] = mix(a.t[5], .8, k); } } else t.py -= .55 * k; if (!(G.T0 > 0)) { G.T0 = 1; for (const q of CH) { x[q] = t[q]; vx[q] = 0; } for (const a of arms) for (let i = 0; i < 6; i++) a.x[i] = a.t[i]; } }
      // 공격 동작 덧씌우기
      if (G.act) {
        G.at += dt; const A = ACT[G.act], u = G.at / G.ad; if (u >= 1) G.act = null; else {
          let i = 0; while (i < A.k.length - 2 && u > A.k[i + 1][0]) i++; const a = A.k[i], b = A.k[i + 1], s = (u - a[0]) / (b[0] - a[0]), fast = Math.abs(b[0] - A.hit) < .03, e = fast ? s * s * (2.2 - 1.2 * s) : sm(s), w = i === 0 ? e : i === A.k.length - 2 ? 1 - e : 1, K = a[1], B = b[1], leg = legLen;
          for (const q of CH) { const p0 = K[q] || 0, p1 = B[q] || 0; if (!p0 && !p1) continue; let z = mix(p0, p1, e); if (q[0] === 'p') z *= leg / .8; if (C.quad && (q === 'bp' || q === 'hp')) z *= .5; if (q === 'nk') t.nk = mix(t.nk, z + t.nk * .5, w); else if (q === 'bp' && z < 0) t.bp = mix(t.bp, z, Math.min(1, w)); else t[q] += z; }
          for (const m of arms) { const p0 = K[m.s], p1 = B[m.s]; if (!p0 && !p1) continue; for (let j = 0; j < 6; j++) { const z = p0 && p1 ? mix(p0[j], p1[j], e) : p0 ? p0[j] : p1[j]; m.t[j] = mix(m.t[j], z, p0 && p1 ? 1 : p0 ? 1 - e : e); } } if (B.R || B.L) t.cu += .25;
        }
      }
      if (x.sh > .02) { const k = x.sh; vx.bp += rnd(-60, 60) * k; vx.nk += rnd(-90, 90) * k; vx.nw += rnd(-90, 90) * k; for (const a of arms) a.v[4] += rnd(-2, 2) * k; }
      // 스프링
      { const q = 1 / Math.pow(M, .55), st = dt > .03 ? 2 : 1, h = dt / st; for (let s = 0; s < st; s++) { for (const q2 of CH) { const S = SP[q2], w = S[0] * q * (G.act ? 1.35 : 1), d = S[1]; vx[q2] = (vx[q2] + h * w * w * (t[q2] - x[q2])) / (1 + 2 * d * w * h + w * w * h * h); x[q2] += vx[q2] * h; } for (const a of arms) for (let i = 0; i < 6; i++) { const w = (i < 3 ? 17 : 14) * q * (G.act ? 1.5 : 1), d = i < 3 ? .62 : .48; a.v[i] = (a.v[i] + h * w * w * (a.t[i] - a.x[i])) / (1 + 2 * d * w * h + w * w * h * h); a.x[i] += a.v[i] * h; } } }
      x.nk = cl(x.nk, -62, 55); x.nw = cl(x.nw, -70, 70); x.bp = cl(x.bp, -40, 75);

      /* ---- 몸통 ---- */
      const hp = P[J.hip], wk = legs[0].w; hp.set(rest[J.hip].x + x.px, hipY + x.py, rest[J.hip].z + x.pz);
      if (C.quad) { const q = 90 * up; E(q + x.hp, x.hw, x.hr, W[J.hip]); hp.z -= .32 * up; } else E(x.hp, x.hw + (sa = spin ? sa + spin * dt : 0) / D, x.hr, W[J.hip]);
      // 다리가 닿도록 엉덩이를 내림
      let low = 0; if (!C.hexa && walk) for (const l of legs) { if (l.front) continue; a1.copy(off[l.A]).applyQuaternion(W[J.hip]).add(hp); const fx = l.x - r.x, fz = l.z - r.z, ty = (l.y - r.y) * k1 + rest[l.F].y, lx = (fx * c - fz * n) * k1, lzz = (fx * n + fz * c) * k1, d2 = (lx - a1.x) ** 2 + (lzz - a1.z) ** 2, R2 = (l.l1 + l.l2) * .992, mx = ty + Math.sqrt(Math.max(.01, R2 * R2 - d2)) + Math.sin(Math.max(0, l.pit) * D) * .1; low = Math.max(low, a1.y - mx); } hipC = mix(hipC, cl(low, -.0, legLen * .45), Math.min(1, dt * 26)); hp.y -= hipC;
      if (C.quad) { const nk = J.sp1; E(x.bp * .35 - 12, x.bw * .5, x.br * .5, qa); W[J.sp1].copy(W[J.hip]).multiply(qa); fk(J.sp1); W[J.sp2].copy(W[J.sp1]).multiply(E(x.bp * .25 + 14, x.bw * .5, x.br * .5, qa)); fk(J.sp2); W[J.neck].copy(W[J.sp2]).multiply(E(-34 - 18 * up + x.nk * .3, x.nw * .4, 0, qa)); fk(J.neck); W[J.head].copy(W[J.neck]).multiply(E(-30 - 14 * up + x.nk * .4, x.nw * .6, x.br * .6, qa)); fk(J.head); }
      else if (J.sp1 !== undefined) { W[J.sp1].copy(W[J.hip]).multiply(E(x.bp * .42, x.bw * .45, x.br * .5, qa)); fk(J.sp1); W[J.sp2].copy(W[J.sp1]).multiply(E(x.bp * .58 + bre * .8, x.bw * .55, x.br * .5, qa)); fk(J.sp2); if (J.neck !== undefined) { W[J.neck].copy(W[J.sp2]).multiply(E(x.nk * .4, x.nw * .4, -x.br * .3, qa)); fk(J.neck); W[J.head].copy(W[J.neck]).multiply(E(x.nk * .6, x.nw * .6, -x.br * .4 + x.nw * .12, qa)); fk(J.head); } }
      if (J.jaw !== undefined) { fk(J.jaw); W[J.jaw].copy(W[J.head]).multiply(E(cl(x.jw, -.1, 1.5) * 17, Math.sin(T * 3) * 1.5, 0, qa)); }

      /* ---- 팔 ---- */
      for (const a of arms) {
        fk(a.cl); const S = W[par[a.cl]]; if (C.quad) { W[a.cl].copy(S); fk(a.a); continue; } const rise = cl(a.x[1] + .3, 0, 1.2) * 22; W[a.cl].copy(S).multiply(E(0, -a.g * cl(a.x[2], -.6, 1) * 10, a.g * rise, qa)); fk(a.a);
        a1.set(a.x[0] * a.g, a.x[1], a.x[2]).normalize(); a2.set(a.x[3] * a.g, a.x[4], a.x[5]).normalize(); armPose(a, a1, a2, S);
      }
      /* ---- 다리 ---- */
      for (const l of legs) {
        fk(l.A); const fx = l.x - r.x, fz = l.z - r.z, w = l.w; a1.set((fx * c - fz * n) * k1, (l.y - r.y) * k1 + l.r.y, (fx * n + fz * c) * k1); let pit = l.pit;
        if (w < .999) { const s = l.side * (l.front ? -1 : 1), q = clm ? Math.sin(T * 7 + (l.ph ? PI : 0)) : 0; a2.set(l.r.x * 1.05, l.r.y + (clm && o.vault != null ? (l.ph ? .42 : .22) * legLen * Math.sin(PI * cl(o.vault * 1.3 - (l.ph ? 0 : .3), 0, 1)) : clm ? .16 + .16 * q : air * (.14 + (l.ph ? .1 : 0))), l.r.z + (clm && o.vault != null ? (l.ph ? .3 : .05) * legLen : clm ? .16 : air * (l.ph ? -.2 : .16)));
          // 넘기: 디딘 발은 땅에 두었다가 차례로 담 위로 넘겨 반대쪽 땅을 디딤
          if (clm && o.vault != null && o.vq && !C.quad) { const Q = o.vq, k = Q.k - (l.ph ? .16 : 0), up2 = sm((k - .06) / .24), dn = sm((k - .5) / .3), ov = (Q.yt + .05) * k1; a2.y = l.r.y + mix(mix(Q.y0 * k1, Math.max(ov, 0), up2), Q.y1 * k1, dn); a2.z = mix(mix(l.r.z + Q.z0 * k1, l.r.z + .22 * legLen, up2), l.r.z + Math.min(Q.z1 * k1, legLen * .6), dn); pit = (1 - dn) * (up2 > 0 && up2 < 1 ? 30 * Math.sin(PI * up2) : 0); } if (gr < .99 && !C.hexa) { const k = 1 - up; a2.y = mix(l.r.y, .1, k); a2.z = mix(l.r.z, l.front ? .5 : -legLen * .92, k) + (l.ph ? .25 : 0) * Math.sin(cl(gr, 0, 1) * PI) * legLen; pit = 70 * k; } if (spin) { a2.copy(l.r); a2.x *= .7; } const e = sm(1 - w); a1.lerp(a2, e); }
        if (G.act && C.hexa && (l.r.z > .2)) { a1.y += Math.max(0, x.fr) * .5; a1.z += Math.max(0, x.fr) * .15 - Math.min(0, x.fr) * .5; }
        // 발끝으로 밀 때 발목이 들림
        if (pit > 0 && !C.hexa && !l.front && l.T >= 0) { const q = pit * D, lt = rest[l.T].z - rest[l.F].z; a1.y += Math.sin(q) * lt * .95; a1.z += (1 - Math.cos(q)) * lt * .6 * mv; } if (l.kick) { a1.y += l.kick * k1; } if (l.front && pit > 0) a1.y += Math.sin(pit * .8 * D) * .19;
        if (C.hexa) a3.set(l.r.x, 1.6, l.r.z); else if (l.front) a3.set(l.side * .5, .15, -1); else a3.set(Math.sin(wrap(l.yaw - yaw)) * .6 + l.side * .12, .1, 1);
        solve(l, a1, a3, C.hexa ? null : pit, wrap(l.yaw - yaw) * w);
      }
      if (C.quad) for (const a of arms) { W[a.f].copy(W[a.c]); fk(a.f); W[a.f2].copy(W[a.c]); fk(a.f2); W[a.th].copy(W[a.c]); fk(a.th); }
      for (const j of simple) { W[j].copy(W[par[j]]); fk(j); }
      for (const q of fans) { fk(q.j); qa.setFromAxisAngle(q.ax, (cl(x.op, -.6, 1.5) * .34 + .035 * Math.sin(T * 2.1 + q.ph))); W[q.j].copy(W[par[q.j]]).multiply(qa); const s = 1 + cl(x.op, -.5, 1.4) * .16; bones[q.j].scale.setScalar(s); }
      for (const q of puls) { fk(q.j); W[q.j].copy(W[par[q.j]]); bones[q.j].scale.setScalar(1 + .035 * Math.sin(T * 1.9 + q.ph) + cl(x.op, -.5, 1.4) * .13); }
      if (G.low) { const y = lowY(); if (y < 0) shift(-y); }
      swing(dt, c, n); write(); return ev;
    };
    // 방향 d(몸통 S 기준)를 들어 올려 끝점 높이가 mn 아래로 가지 않게 함
    const raise = (d, S, len, y0, mn) => { d.applyQuaternion(S); const need = cl((mn - y0) / len, -1, .95); if (d.y < need) { const h = Math.hypot(d.x, d.z) || 1e-3, k = Math.sqrt(1 - need * need) / h; d.x *= k; d.z *= k; d.y = need; } qc.copy(S).invert(); d.applyQuaternion(qc); return true; };
    const skY = o => { let y = 0; for (let n = 0; n < o.b.length; n++) { const j = o.b[n]; y += o.w[n] * (a6.copy(o.v[n]).multiplyScalar(bones[j].scale.x).applyQuaternion(W[j]).y + P[j].y); } return y; };
    const lowY = () => { let y = 9; for (const o of SH) if (!special.has(o.k) || p.names[o.k][0] !== 'x') y = Math.min(y, skY(o)); return y; }, shift = d => { for (const q of P) q.y += d; };
    function armPose(a, ua, fa, S) {
      if (G.dead || G.low) { const s0 = P[a.a].y, t = .05 * (C.wt > 1.4 ? 1.3 : 1); raise(ua, S, a.la, s0, t); a4.copy(ua).applyQuaternion(S); raise(fa, S, a.lb, s0 + a4.y * a.la, t + .01); }
      // 팔꿈치가 뒤로 꺾이지 않게: 굽힘 면은 이전 면에 이어지게
      a4.crossVectors(ua, fa); const l = a4.length(); if (l > .08) { a4.divideScalar(l); if (a4.dot(a.n) < -.2 && l < .5) a4.copy(a.n); else a.n.lerp(a4, .5).normalize(); } a4.copy(a.n); a5.crossVectors(a4, ua); a6.crossVectors(a.n0, a.ua); aim(a.ua, a6, ua, a5, qa); W[a.a].copy(S).multiply(qa); fk(a.b); a5.crossVectors(a4, fa); a6.crossVectors(a.n0, a.fa); aim(a.fa, a6, fa, a5, qb); W[a.b].copy(S).multiply(qb); hand(a);
    }
    function hand(a) { fk(a.c); const cu = cl(x.cu, 0, 1.3); W[a.c].copy(W[a.b]).multiply(E(cl(-a.v[4] * 2.5, -30, 30), 0, a.g * cl(a.v[3] * 2, -20, 20), qa)); if (G.dead || G.low) { a5.copy(a.fi).applyQuaternion(W[a.c]); const need = cl((.035 - P[a.c].y) / .17, -1, .9); if (a5.y < need) { const h = Math.hypot(a5.x, a5.z) || 1e-3, k = Math.sqrt(1 - need * need) / h; W[a.c].premultiply(qb.setFromUnitVectors(a5, a6.set(a5.x * k, need, a5.z * k))); } } fk(a.f); qa.setFromAxisAngle(a.ax, cu * .9); W[a.f].copy(W[a.c]).multiply(qa); fk(a.f2); qa.setFromAxisAngle(a.ax, cu * 1.1); W[a.f2].copy(W[a.f]).multiply(qa); fk(a.th); qa.setFromAxisAngle(a.ax, cu * .35); W[a.th].copy(W[a.c]).multiply(qa); }
    // 두 마디 관절 풀이. tg=발목 자리, pole=무릎 쪽
    function solve(l, tg, pole, pit, fy) {
      a4.subVectors(tg, P[l.A]); let d = a4.length(); const mx = (l.l1 + l.l2) * .999; d = cl(d, Math.abs(l.l1 - l.l2) + .02, mx); a4.normalize(); const ca = cl((l.l1 * l.l1 + d * d - l.l2 * l.l2) / (2 * l.l1 * d), -1, 1), sn = Math.sqrt(1 - ca * ca); a5.copy(pole).addScaledVector(a4, -pole.dot(a4)).normalize(); if (!C.hexa && !l.front) { a6.set(1, 0, 0).applyQuaternion(W[J.hip]); a6.crossVectors(qv.copy(a4), a6); const m = a6.length(); if (m > .05) { a6.divideScalar(m); const e = a5.dot(a6), e0 = G.dead ? mix(-1, .35, sm((sn - .08) / .12)) : .35; if (e < e0) a5.addScaledVector(a6, e0 - e).normalize(); } } a6.copy(a4).multiplyScalar(ca).addScaledVector(a5, sn); const S = pole;
      aim(l.d1, C.hexa ? a1.copy(l.r).setY(1.6) : FWD, a6, a5, W[l.A]); fk(l.B); a6.copy(a4).multiplyScalar(d).add(P[l.A]).sub(P[l.B]); if (C.hexa) aim(l.d2, a1.copy(l.r).setY(1.6), a6, a5, W[l.B]); else aim(l.d2, FWD, a6, a5, W[l.B]); fk(l.F); if (pit == null) { W[l.F].copy(W[l.B]); return; }
      if (l.front) { E(-10 + Math.max(0, pit) * .8, fy / D, 0, W[l.F]); qa.setFromUnitVectors(a1.subVectors(rest[J[l.side > 0 ? 'fiL' : 'fiR']], rest[l.F]).normalize(), a2.set(l.side * .15, -.18, 1).normalize()); W[l.F].multiply(qa); return; }
      E(pit, fy / D + l.side * 3, 0, W[l.F]); if (l.T >= 0) { fk(l.T); E(Math.min(0, pit) * .2 + (pit > 0 ? pit * .12 : 0), fy / D + l.side * 3, 0, W[l.T]); }
    }
    // 늘어진 사슬: 끝점을 세계 좌표에서 물리로 끌고 온다
    function swing(dt, c, n) {
      const h = dt, r = root.position, T = G.T, lax = G.dead ? Math.exp(-G.dead * 2.5) : 1, hv = G.dead ? 7 * (1 - lax) : 0; for (const q of chains) {
        if (G.dead > 1 && q.k === CHAIN.f) q.rad = Math.max(.004, q.rad - h * .03); fk(q.j); const pa = W[par[q.j]], K = q.k; a1.copy(q.d0).applyQuaternion(pa); if (K[3]) { const s = T * K[4] + q.ph - q.i * .85, am = K[3] * (1 + Math.max(0, x.op) * .5) * (G.dead ? 0 : 1); a2.set(Math.sin(s), Math.cos(s * .83) * .7, Math.cos(s * .6) * .4).multiplyScalar(am); a1.add(a2).normalize(); }
        const X = (v, o) => o.set(r.x + (v.x * c + v.z * n) * sc, r.y + v.y * sc, r.z + (-v.x * n + v.z * c) * sc); X(P[q.j], a2); X(a1, a3).sub(r).multiplyScalar(q.l / sc).add(a2); if (!q.ok || q.tip.distanceToSquared(a3) > 9) { q.ok = true; q.tip.copy(a3); q.old.copy(a3); }
        const dm = Math.exp(-K[1] * h); a4.subVectors(q.tip, q.old).multiplyScalar(dm); const ml = q.l * .9; if (a4.length() > ml) a4.setLength(ml); q.old.copy(q.tip); q.tip.add(a4).addScaledVector(a5.subVectors(a3, q.tip), 1 - Math.exp((-K[0] * h * h * 3 - K[0] * h * .06) * (.02 + .98 * lax))); q.tip.y -= (K[2] + hv) * h * h; if (q.tip.y < r.y + q.rad) q.tip.y = r.y + q.rad; a5.subVectors(q.tip, a2).normalize(); { const need = cl((r.y + q.rad - a2.y) / q.len, -1, q.k === CHAIN.f || q.k === CHAIN.t ? .85 : .5); if (a5.y < need) { const h = Math.hypot(a5.x, a5.z) || 1e-3, k = Math.sqrt(1 - need * need) / h; a5.set(a5.x * k, need, a5.z * k); } } q.tip.copy(a2).addScaledVector(a5, q.l);
        const turn = () => { a6.set(a5.x * c - a5.z * n, a5.y, a5.x * n + a5.z * c); a1.copy(q.d0).applyQuaternion(pa); qa.setFromUnitVectors(a1, a6); W[q.j].copy(qa).multiply(pa); }; turn();
        // 휘거나 넓은 마디는 실제 겉모양으로 한 번 더 재서 바닥 위로 돌림
        if (a2.y - r.y < q.len + .15) for (let it = 0; it < (G.dead ? 6 : 3); it++) { let up = 0; for (const e of q.sh) { const y = (a1.copy(e[0]).applyQuaternion(W[q.j]).y + P[q.j].y) * sc; if (y < -.002) up = Math.max(up, -y / e[1]); } if (!up) break; a5.y = Math.min(.92, a5.y + up); const h2 = Math.hypot(a5.x, a5.z) || 1e-3, k = Math.sqrt(1 - a5.y * a5.y) / h2; a5.x *= k; a5.z *= k; q.tip.copy(a2).addScaledVector(a5, q.l); turn(); }
      }
    }
    function write() { for (let j = 0; j < N; j++) { const q = par[j], b = bones[j]; if (q < 0) { b.position.copy(P[j]); b.quaternion.copy(W[j]); } else b.quaternion.copy(W[q]).invert().multiply(W[j]); } }

    /* ================= 쓰러짐: 물리 인형 ================= */
    const PT = C.hexa ? null : ['ulL', 'ulR', 'uaL', 'uaR', null, 'llL', 'llR', 'ftL', 'ftR', 'faL', 'faR', 'haL', 'haR']; let RD = null; const LIMP = [[0, 5, 1], [1, 6, 1], [5, 7, 1], [6, 8, 1], [0, 7, 1], [1, 8, 1], [2, 11, 0], [3, 12, 0]];
    G.die = (dx, dz, big, kind) => {
      if (G.dead) return; G.dead = .0001; G.act = null; G.big = big; G.dk = kind || ['drop', 'back', 'twist', 'knees'][Math.random() * 4 | 0]; vx.jw += 8; const s = Math.hypot(vX, vZ); if (s > 2.6 && !kind) G.dk = 'trip';
      if (C.hexa) { const [lx, lz] = loc(dx, dz); G.fx = lx; G.fz = lz; return; }
      const yaw = root.rotation.y, c = Math.cos(yaw), n = Math.sin(yaw), r = root.position, wp = (v, o) => o.set(r.x + (v.x * c + v.z * n) * sc, r.y + v.y * sc, r.z + (-v.x * n + v.z * c) * sc);
      const hT = a1.copy(rest[J.head]).add(v3(0, .16, 0)).sub(rest[J.head]).applyQuaternion(W[J.head]).add(P[J.head]).clone(), p = PT.map((q, i) => { const w = new V(); wp(q ? P[J[q]] : hT, w); return { p: w, o: w.clone(), r: (i < 4 ? .1 : i === 4 ? .09 : .05) * sc, m: i < 4 ? 1 : .6 }; });
      const R0 = (i) => PT[i] ? rest[J[PT[i]]] : rest[J.head].clone().add(v3(0, .16, 0)), con = [], K = (a, b, k, mn) => con.push([a, b, R0(a).distanceTo(R0(b)) * sc * (mn || 1), k || 1, mn ? 1 : 0]); for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [4, 2], [4, 3], [0, 5], [1, 6], [5, 7], [6, 8], [2, 9], [3, 10], [9, 11], [10, 12]]) K(a, b); K(4, 0, .5, .86); K(4, 1, .5, .86); K(7, 2, .5, .5); K(8, 3, .5, .5); K(7, 0, .6, .42); K(8, 1, .6, .42); K(7, 8, .4, .3); K(5, 6, .5, .7); K(11, 2, .6, .4); K(12, 3, .6, .4); K(11, 0, .3, .35); K(12, 1, .3, .35);
      const bl = big ? .5 : 1, kick = { drop: .5, back: 3.4, twist: 1.7, knees: .3, trip: .6, blast: 4.6 }[G.dk] / Math.sqrt(M), h = 1 / 60, tw = Math.random() < .5 ? 1 : -1; p.forEach((q, i) => { const top = i === 4 ? 1.25 : i === 2 || i === 3 || i > 8 ? 1 : i < 2 ? .55 : .12, vv = a2.set(vX * bl + dx * kick * top, (G.dk === 'blast' ? 2.2 : G.dk === 'back' ? .9 : 0) * top, vZ * bl + dz * kick * top); if (G.dk === 'twist') { const s = (i === 2 || i === 9 || i === 11 ? 1 : i === 3 || i === 10 || i === 12 ? -1 : 0) * tw * 2.6; vv.x += n * s; vv.z += c * s; } if (G.dk === 'trip' && i > 4 && i < 9) vv.multiplyScalar(.2); q.o.copy(q.p).addScaledVector(vv, -h); });
      const ll = (legs[0].l1 + legs[0].l2) * sc; RD = G.rd = { p, con, acc: 0, t: 0, ll, hh: [0, 1].map(s => Math.min(ll, Math.max(.2 * ll, p[s].p.y - p[7 + s].p.y))), strut: { drop: [.25, .3], back: [.12, .12], twist: [.55, .08], knees: [.75, .75], trip: [.05, .1], blast: [0, 0] }[G.dk].map(s => s * (big ? 3 : Math.sqrt(M))), fl: [], still: 0, W0: null };
    };
    const near = (o, a, b) => { a1.copy(rest[b]).sub(rest[a]); return a2.set(o.x, o.y, o.z).sub(rest[a]).dot(a1) / a1.lengthSq() < .5; };
    const owner = o => { let j = o.k; while (!/^(hip|sp|neck|head|jaw|cl|ua|fa|ha|ul|ll|ft)/.test(p.names[j]) && par[j] >= 0) j = par[j]; const m = p.names[j], s = /R$/.test(m) ? 1 : /L$/.test(m) ? 0 : o.x < 0 ? 1 : 0, e = 'LR'[s]; if (/^(head|jaw)/.test(m)) return 4; if (/^ha/.test(m)) return 11 + s; if (/^ft/.test(m)) return 7 + s; if (/^fa/.test(m)) return near(o, j, J['ha' + e]) ? 9 + s : 11 + s; if (/^ua/.test(m)) return near(o, j, J['fa' + e]) ? 2 + s : 9 + s; if (/^ul/.test(m)) return near(o, j, J['ll' + e]) ? s : 5 + s; if (/^ll/.test(m)) return near(o, j, J['ft' + e]) ? 5 + s : 7 + s; return m === 'hip' ? s : m === 'sp1' ? (o.y < (rest[J.hip].y + rest[J.sp2].y) / 2 ? s : 2 + s) : 2 + s; };
    function settle(S) {
      const own = p.own || (p.own = SH.map(owner)), L = S.low || (S.low = new Float32Array(13)), r = root.position; for (const q of chains) fk(q.j); L.fill(9); SH.forEach((o, i) => { if (o.skip == null) o.skip = special.has(o.k) && !/^[fp]\d/.test(p.names[o.k]) && !(/_0$/.test(p.names[o.k]) && a1.set(o.x, o.y, o.z).distanceTo(rest[o.k]) * sc < .07); if (o.skip) return; const k = own[i], y = skY(o) * sc + r.y - (S.fl[k] == null ? r.y : S.fl[k]); if (y < L[k]) L[k] = y; });
      let mn = 9, ch = 0; for (let i = 0; i < 13; i++) { const y = L[i], q = S.p[i]; if (y > 8) continue; mn = Math.min(mn, y); const on = q.p.y - (S.fl[i] == null ? r.y : S.fl[i]) - q.r < .006; let d = 0; if (y < 0) d = -y * .3; else if (on && y > .003) d = -Math.min(y * .12, .01); const v = cl(q.r + d, .012, (i < 5 ? .5 : i < 7 ? .1 : .075) * C.h); ch = Math.max(ch, Math.abs(v - q.r)); q.r = v; }
      const want = cl(-mn, S.t > 1.6 ? -.3 : S.hitG ? -.03 : 0, .6); S.lift = mn + (S.lift || 0) < 0 ? want : mix(S.lift || 0, want, .25); shift(S.lift * k1); S.ch = Math.max(ch, Math.abs(want - S.lift) * .3);
    }
    function doll(dt, o) {
      G.dead += dt; const u = G.dead, life = G.big ? 7 : G.keep || 5.5, out = G.big ? 2.2 : 1.1; mat.bsU.uDis.value = cl((u - life + out) / out, 0, 1); root.visible = u < life; const yaw = root.rotation.y, c = Math.cos(yaw), n = Math.sin(yaw);
      if (C.hexa) { hexDie(u, c, n); let y = lowY(); for (const q of chains) if (!q.i) { fk(q.j); y = Math.min(y, P[q.j].y - .015); } shift(y < 0 ? -y : -y * sm((u - .3) / .5)); swing(dt, c, n); write(); return; } const S = RD; if (S.still > .7) return; S.acc = Math.min(S.acc + dt * (G.big ? .72 : 1), .1); const h = 1 / 60, g = 9.8 * h * h, p = S.p, r = root.position;
      while (S.acc >= h) {
        S.acc -= h; S.t += h; let mvm = 0; const fl = o.floor; if (fl && (S.ft = (S.ft || 0) - h) <= 0) { S.ft = .12; for (let i = 0; i < 13; i++) { const y = fl(p[i].p.x, p[i].p.z, Math.max(r.y, p[i].p.y)); S.fl[i] = y > p[i].p.y + .35 ? S.fl[i] == null ? r.y : S.fl[i] : y; } }
        for (let i = 0; i < 13; i++) { const q = p[i]; a1.subVectors(q.p, q.o).multiplyScalar(.988); q.o.copy(q.p); q.p.add(a1); q.p.y -= g; mvm = Math.max(mvm, a1.lengthSq()); }
        // 힘 빠진 다리·팔이 곧게 선 채로 버티지 않게 옆으로 넘어뜨림(다리는 발쪽, 팔은 기운 쪽)
        if (S.t > .6) { a2.addVectors(p[0].p, p[1].p).sub(p[2].p).sub(p[3].p).setY(0).normalize(); for (const [b, e, leg] of LIMP) { const B = p[b], q = p[e], up = q.p.y - B.p.y; if (up < .06 * C.h) continue; a1.subVectors(q.p, B.p).setY(0); const l = a1.length(); if (leg) a1.multiplyScalar(l > .01 ? .5 / l : 0).add(a2); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize(); const k = .0022 * C.h * cl(up / (.2 * C.h), 0, 1); q.p.x += a1.x * k; q.p.z += a1.z * k; q.p.y -= k * .6; } }
        for (let it = 0; it < 7; it++) {
          // 다리 힘이 풀리는 과정
          for (let s = 0; s < 2; s++) { const T0 = S.strut[s]; if (S.t < T0) { const k = 1 - S.t / T0, L0 = S.hh[s] * (.45 + .52 * Math.pow(k, .6)), a = p[s], b = p[7 + s]; if (a.p.y - b.p.y < L0) { const e = (L0 - (a.p.y - b.p.y)) * .2 * k; for (const q of [a, p[2 + s]]) { q.p.y += e; q.o.y += e; if (!it) q.o.y = mix(q.o.y, q.p.y, .35 * k); } } } }
          for (const q of S.con) { const a = p[q[0]], b = p[q[1]]; a1.subVectors(b.p, a.p); const d = a1.length() || 1e-4; if (q[4] && d >= q[2]) continue; const e = (d - q[2]) / d * q[3], wa = b.m / (a.m + b.m) * 1; const ia = 1 / a.m, ib = 1 / b.m, s = ia + ib; a.p.addScaledVector(a1, e * ia / s); b.p.addScaledVector(a1, -e * ib / s); }
          // 무릎은 앞으로, 팔꿈치는 뒤로만 굽음
          a2.subVectors(p[0].p, p[1].p); a3.addVectors(p[2].p, p[3].p).sub(p[0].p).sub(p[1].p); a4.crossVectors(a2, a3).normalize(); for (let s = 0; s < 2; s++) { a1.addVectors(p[s].p, p[7 + s].p).multiplyScalar(.5).sub(p[5 + s].p); let d = a1.dot(a4) - .03 * sc; if (d > 0) { p[5 + s].p.addScaledVector(a4, d * .4); p[7 + s].p.addScaledVector(a4, -d * .2); } a1.addVectors(p[2 + s].p, p[11 + s].p).multiplyScalar(.5).sub(p[9 + s].p); d = -a1.dot(a4) + .01 * sc; if (d > 0) { p[9 + s].p.addScaledVector(a4, -d * .35); p[11 + s].p.addScaledVector(a4, d * .2); } }
          for (let i = 0; i < 13; i++) { const q = p[i], y = (S.fl[i] == null ? r.y : S.fl[i]) + q.r; if (q.p.y < y) { if (it === 6) { const vy = q.p.y - q.o.y; if (i < 5 && vy < -.03 && !S.hitG) { S.hitG = 1; ev.push('fall'); } } q.p.y = y; q.o.x = mix(q.o.x, q.p.x, .32); q.o.z = mix(q.o.z, q.p.z, .32); q.o.y = mix(q.o.y, y, .85); } }
        }
        if (o.solid) for (const i of [0, 1, 4]) { const q = p[i]; if (o.solid(q.p.x, q.p.y, q.p.z)) { q.p.x = q.o.x; q.p.z = q.o.z; } }
        S.still = mvm < 2.5e-6 && S.t > .8 && (S.ch || 0) < .0012 || S.t > 4.2 ? S.still + h : 0;
      }
      // 점 → 뼈 회전
      const L = (w, out) => { const x1 = w.x - r.x, z1 = w.z - r.z; return out.set((x1 * c - z1 * n) * k1, (w.y - r.y) * k1, (x1 * n + z1 * c) * k1); }, X = S.X || (S.X = p.map(() => new V())); p.forEach((q, i) => L(q.p, X[i]));
      const tor = (i, j, k, l, out) => { a1.subVectors(X[i], X[j]); a2.addVectors(X[2], X[3]).sub(X[0]).sub(X[1]); a3.crossVectors(a1, a2); const r1 = rest[J[PT[i]]], r2 = rest[J[PT[j]]]; a4.subVectors(r1, r2); a5.addVectors(rest[J.uaL], rest[J.uaR]).sub(rest[J.ulL]).sub(rest[J.ulR]); a6.crossVectors(a4, a5); return aim(a5.clone(), a6.clone(), a2.clone(), a3.clone(), out); };
      tor(0, 1, 0, 0, qb); W[J.hip].copy(qb); tor(2, 3, 0, 0, qc); a1.addVectors(X[0], X[1]).multiplyScalar(.5); a2.addVectors(rest[J.ulL], rest[J.ulR]).multiplyScalar(.5).sub(rest[J.hip]).applyQuaternion(W[J.hip]); P[J.hip].subVectors(a1, a2); W[J.sp1].copy(qb).slerp(qc, .45); fk(J.sp1); W[J.sp2].copy(qb).slerp(qc, .95); fk(J.sp2); fk(J.neck);
      a1.subVectors(X[4], P[J.neck]); a2.copy(rest[J.head]).add(v3(0, .16, 0)).sub(rest[J.neck]); a3.copy(FWD).applyQuaternion(W[J.sp2]); aim(a2.clone(), FWD, a1.clone(), a3.clone(), qa); W[J.neck].copy(W[J.sp2]).slerp(qa, .6); fk(J.head); W[J.head].copy(qa); fk(J.jaw); x.jw += (.5 - x.jw) * Math.min(1, dt * 6); W[J.jaw].copy(W[J.head]).multiply(E(x.jw * 17, 0, 0, qb)); x.cu += (.75 - x.cu) * Math.min(1, dt * 4);
      for (const a of arms) { const s = a.g > 0 ? 0 : 1; fk(a.cl); W[a.cl].copy(W[J.sp2]); fk(a.a); qa.copy(W[J.sp2]).invert(); a1.subVectors(X[9 + s], P[a.a]).applyQuaternion(qa).normalize(); a2.subVectors(X[11 + s], X[9 + s]).applyQuaternion(qa).normalize(); for (let i = 0; i < 6; i++) a.v[i] *= .9; armPose(a, a1.clone(), a2.clone(), W[J.sp2]); }
      for (let s = 0; s < 2; s++) { const l = legs[s]; fk(l.A); a1.copy(X[7 + s]); a3.subVectors(X[5 + s], a2.addVectors(X[s], X[7 + s]).multiplyScalar(.5)).normalize().multiplyScalar(.6); a2.copy(FWD).applyQuaternion(W[J.hip]); a3.addScaledVector(a2, .5); solve(l, a1, a3, 0, 0); qa.copy(W[l.B]); const pr = cl(-a2.copy(FWD).applyQuaternion(qa).y, 0, 1); W[l.F].copy(qa).multiply(E(22 + 48 * pr, 0, 0, qb)); { /* 정강이가 서 있는 동안은 발바닥을 바닥에 붙임 */ const e = sm((a2.subVectors(P[l.B], P[l.F]).normalize().y - .2) / .45) * (1 - sm((P[l.F].y - rest[l.F].y - .1) / .25)); if (e > 0) { a2.copy(FWD).applyQuaternion(qa); W[l.F].slerp(qb.setFromAxisAngle(a3.set(0, 1, 0), Math.atan2(a2.x, a2.z)), e); } } if (l.T >= 0) { fk(l.T); W[l.T].copy(W[l.F]); } }
      for (const j of simple) { W[j].copy(W[par[j]]); fk(j); } for (const q of fans) { fk(q.j); W[q.j].copy(W[par[q.j]]); } for (const q of puls) { fk(q.j); W[q.j].copy(W[par[q.j]]); } settle(S); swing(dt, c, n); write();
    }
    // 여섯 다리: 거미처럼 다리를 오므리며 뒤집힘
    function hexDie(u, c, n) {
      const e = sm(u / .5), f = sm((u - .25) / .55), q = G.dk === 'back' || G.dk === 'twist' ? 1 : .35; if (!G.h0) { G.h0 = P[J.hip].clone(); G.q0 = W[J.hip].clone(); G.l0 = legs.map(l => P[l.F].clone()); } const hp = P[J.hip]; hp.lerpVectors(G.h0, a1.set(G.fx * .5 * q, .3, G.fz * .5 * q), f * f); E(G.fz * 102 * f, G.fx * 60 * f, -G.fx * 102 * f, qa); W[J.hip].copy(G.q0).slerp(qa, 1).multiply(qb.identity()); qc.copy(W[J.hip]);
      for (const b of ['sp1', 'sp2', 'neck', 'head', 'jaw']) if (J[b] !== undefined) { fk(J[b]); W[J[b]].copy(W[par[J[b]]]); }
      { const sy = P[J.sp2].y + a1.set(0, ymax - .3 - rest[J.sp2].y, 0).applyQuaternion(qc).y, up = .29 - sy; if (up > 0) { hp.y += up; for (const b of ['sp1', 'sp2']) P[J[b]].y += up; } }   // 머리 껍질이 바닥 위에 얹히게
      legs.forEach((l, i) => { fk(l.A); const cur = .42 + .07 * Math.sin(u * 23 + i * 2) * Math.exp(-u * 2.2); a1.set(l.r.x * cur, -.34 - .1 * (i % 2), l.r.z * cur).applyQuaternion(qc).add(hp); a1.lerp(G.l0[i], 1 - e); if (a1.y < .04) a1.y = .04; a3.set(l.r.x, .6, l.r.z).applyQuaternion(qc); solve(l, a1, a3, null, 0); }); for (const j of simple) { W[j].copy(W[par[j]]); fk(j); } for (const q2 of fans) { fk(q2.j); W[q2.j].copy(W[par[q2.j]]); } for (const q2 of puls) { fk(q2.j); W[q2.j].copy(W[par[q2.j]]); }
    }
    /* 맞는 자리(세계 좌표). h:1 은 급소 */
    const wv = (v, o) => { const c = Math.cos(root.rotation.y), n = Math.sin(root.rotation.y); return o.set(root.position.x + (v.x * c + v.z * n) * sc, root.position.y + v.y * sc, root.position.z + (-v.x * n + v.z * c) * sc); };
    const SB = C.hexa ? [['sp2', .24, 1, .08], ['hip', .24]] : type === 'boss' ? [['core', .2, 1], ['sp2', .36, 0, .1], ['head', .17, 0, .07], ['hip', .26], ['llL', .15], ['llR', .15], ['ulL', .17], ['ulR', .17], ['faL', .16], ['faR', .16]] : [['head', .145, 1, .07], ['sp2', .215, 0, .1], ['hip', .195, 0, .05], ['llL', .1], ['llR', .1], ['ulL', .12, 0, -.14], ['ulR', .12, 0, -.14], ['ftL', .09, 0, .06], ['ftR', .09, 0, .06], ['faL', .085], ['faR', .085]], fat = C.fat || ({ staph: 1.35, amoeba: 1.5, tb: 1.25, ministaph: 1.25, bacteria: 1.2, corona: 1.1 })[type] || 1; const sph = SB.filter(s => J[s[0]] !== undefined).map(s => ({ c: new V(), r: s[1] * sc * (s[2] ? (type === 'corona' ? 1.35 : 1.08) : fat), h: s[2] || 0, j: J[s[0]], o: v3(0, s[3] || 0, 0) }));
    G.spheres = () => { for (const s of sph) wv(a1.copy(s.o).applyQuaternion(W[s.j]).add(P[s.j]), s.c); return sph; };
    G.at3 = (n, out) => wv(P[J[n]], out); const wj = J.core !== undefined ? J.core : J.head !== undefined ? J.head : J.sp2; G.weakAt = out => out.copy(P[wj]); G.done = () => G.dead > (G.big ? 7 : G.keep || 5.5);
    G.dispose = () => { mat.dispose(); skel.dispose(); }; return G;
  }
  window.BSGerm = { load, make, CFG, ACT, has: id => !!CFG[id], ready: id => !!proto[id] };
  // 아직 사람·감염체를 함께 부르는 곳이 있어 나눠서 넘긴다
  if (window.BSRig && BSRig.load && !BSRig.load.germ) { const old = BSRig.load; BSRig.load = (ids, pr) => { const a = ids.filter(i => CFG[i]), b = ids.filter(i => !CFG[i]); return Promise.all([a.length ? load(a, pr) : 0, b.length ? old(b, pr) : 0]); }; BSRig.load.germ = 1; }
})();
