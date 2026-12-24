/* 바이오 칼바람 영웅 모델 불러오기 (three r128 전역 THREE)
   BioHero.load(id) → 원본,  BioHero.make(원본) → { root, tick(초) }
   파일: heroes/<id>.bin (뼈대·메시·대기 동작), heroes/<id>.jpg (구운 칠 텍스처) */
(function () {
  'use strict';
  const cache = {};
  let base = (document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '') + 'heroes/';

  function parse(buf) {
    const dv = new DataView(buf), n = dv.getUint32(4, true);
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
    const at = 8 + n, S = (meta.hi - meta.lo) / 65535;
    const pick = (T, off, len) => new T(buf.slice(at + off, at + off + len * T.BYTES_PER_ELEMENT));
    const geos = meta.mesh.map(m => {
      const g = new THREE.BufferGeometry(), q = pick(Uint16Array, m.p, m.nv * 3), p = new Float32Array(q.length);
      for (let i = 0; i < q.length; i++) p[i] = (q[i] * S + meta.lo) * 0.1;
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(pick(Int8Array, m.n, m.nv * 4), 4, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(pick(Uint8Array, m.j, m.nv * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(pick(Uint8Array, m.w, m.nv * 4), 4, true));
      if (m.uv !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(pick(Uint16Array, m.uv, m.nv * 2), 2, true));
      if (m.c !== undefined) g.setAttribute('color', new THREE.BufferAttribute(pick(Uint8Array, m.c, m.nv * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(pick(m.nv < 65536 ? Uint16Array : Uint32Array, m.t, m.nt * 3), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, meta.top * 0.05, 0), meta.top * 0.12);
      return g;
    });
    const stride = meta.joints.length * 4 + 3;
    return { meta, geos, anim: pick(Float32Array, meta.anim, meta.frames * stride), stride };
  }

  function load(id) {
    if (cache[id]) return cache[id];
    const tex = new Promise((ok, no) => new THREE.TextureLoader().load(base + id + '.jpg', t => {
      t.anisotropy = 4; ok(t);
    }, undefined, no));
    cache[id] = Promise.all([fetch(base + id + '.bin').then(r => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }), tex]).then(([b, t]) => {
      const p = parse(b);
      p.mats = p.meta.mesh.map(m => m.uv !== undefined
        ? new THREE.MeshLambertMaterial({ map: t, skinning: true, side: THREE.DoubleSide })
        : new THREE.MeshBasicMaterial({ vertexColors: true, skinning: true, transparent: !!m.gel, opacity: m.gel ? 0.5 : 1, depthWrite: !m.gel }));
      return p;
    });
    cache[id].catch(() => { delete cache[id]; });
    return cache[id];
  }

  function make(p) {
    const { meta, anim, stride } = p, J = meta.joints.length, root = new THREE.Group();
    const bones = meta.rest.map((r, i) => {
      const b = new THREE.Bone(), q = meta.parent[i], o = q < 0 ? [0, 0, 0] : meta.rest[q];
      b.name = meta.joints[i]; b.position.set((r[0] - o[0]) * 0.1, (r[1] - o[1]) * 0.1, (r[2] - o[2]) * 0.1); return b;
    });
    bones.forEach((b, i) => (meta.parent[i] < 0 ? root : bones[meta.parent[i]]).add(b));
    root.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(bones);
    p.geos.forEach((g, i) => {
      const m = new THREE.SkinnedMesh(g, p.mats[i]);
      m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = meta.mesh[i].gel ? 2 : 0; root.add(m);
    });
    const a = new THREE.Quaternion(), b = new THREE.Quaternion(), N = meta.frames;
    function tick(t) {
      const f = ((t * meta.speed * 0.5) % 1 + 1) % 1 * N, i = Math.floor(f) % N, k = (i + 1) % N, u = f - Math.floor(f), A = i * stride, B = k * stride;
      for (let j = 0; j < J; j++) {
        a.fromArray(anim, A + j * 4); b.fromArray(anim, B + j * 4); a.slerp(b, u); bones[j].quaternion.copy(a);
      }
      const P = J * 4, h = bones[0].position;
      h.set(anim[A + P] * (1 - u) + anim[B + P] * u, anim[A + P + 1] * (1 - u) + anim[B + P + 1] * u, anim[A + P + 2] * (1 - u) + anim[B + P + 2] * u).multiplyScalar(0.1);
    }
    tick(0);
    return { root, bones, tick, height: meta.top * 0.1 };
  }

  // 이번 판에 안 나오는 영웅은 그래픽 메모리에서 내림 (휴대폰에서 여러 판 해도 쌓이지 않게)
  function free(id) { const p = cache[id]; if (!p) return; delete cache[id]; p.then(o => { const seen = new Set(), go = (v, d) => { if (!v || typeof v !== 'object' || seen.has(v) || d > 3) return; seen.add(v); if (typeof v.dispose === 'function') { if (v.map) v.map.dispose(); v.dispose(); return; } Object.values(v).forEach(k => go(k, d + 1)); }; go(o, 0); }, () => {}); }
  window.BioHero = { load, make, free, setBase(v) { base = v; } };
})();
