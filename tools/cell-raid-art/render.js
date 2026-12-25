// 조형 정의(defs*.js) → 프레임 그림. 사용: node render.js <묶음 번호> <묶음 수> [id,id…]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/cr-art'; fs.mkdirSync(OUT, { recursive: true });
const DEFS = require('./defs.js'), SS = 3, K = 2;
const lib = fs.readFileSync(path.join(__dirname, 'lib.glsl'), 'utf8');
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// 상태별 자세: 숨쉬기 · 걷기 · 공격(입 벌림) · 피격(눈 질끈) · 스킬(빛남)
const FR = [];
for (let i = 0; i < 4; i++) { const s = Math.sin(i / 4 * 6.283); FR.push({ st: 'idle', Ph: i / 4, Sx: 1 - .03 * s, Sz: 1 + .05 * s, Op: .22 }); }
for (let i = 0; i < 6; i++) { const c = Math.cos(i / 6 * 12.566); FR.push({ st: 'walk', Ph: i / 6, Wk: 1, Sx: 1 + .05 * c, Sz: 1 - .08 * c, Lean: .06, Op: .3 }); }
[[1.1, .88, -.05, .5], [1.18, .8, -.09, .8], [.88, 1.17, .15, 1], [1.03, .98, .03, .5]].forEach((a, i) => FR.push({ st: 'attack', Ph: i / 4, Sx: a[0], Sz: a[1], Lean: a[2], Op: a[3] }));
[[1.18, .8, -.15], [.93, 1.09, -.05]].forEach((a, i) => FR.push({ st: 'hit', Ph: i / 2, Sx: a[0], Sz: a[1], Lean: a[2], Op: .75, Bl: 1 }));
[[1, 1], [1.08, .92], [.92, 1.12], [1.06, .95]].forEach((a, i) => FR.push({ st: 'skill', Ph: i / 4, Sx: a[0], Sz: a[1], Op: .9, Gl: 1 }));
(async () => {
  const [, , a = 0, n = 1, ids] = process.argv, want = ids && ids.split(',');
  const list = DEFS.filter((d, i) => want ? want.includes(d.id) : true).filter((d, i) => i % n == a);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('console', m => { if (!/Driver/.test(m.text())) console.log(m.text().slice(0, 600)); }); await p.goto('about:blank');
  await p.evaluate(() => { const c = window.cv = document.createElement('canvas'), g = window.g = c.getContext('webgl2', { preserveDrawingBuffer: true }); window.sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.log('ERR ' + g.getShaderInfoLog(x)); return x; }; });
  for (const d of list) {
    const t = Date.now(), W = d.w * K * SS, H = d.h * K * SS, frames = [];
    const base = d.static ? [{ st: 'still', Ph: 0, Op: .3 }] : (d.only ? FR.filter(f => d.only.includes(f.st)) : FR);
    for (const v of d.vars || [{}]) for (const f of base) frames.push(Object.assign({}, f, v));
    const src = lib.replace('//@BODY', `void body(vec3 p){${d.body}}\nvoid paint(vec3 p,vec3 n,int m,float nn,inout vec3 c,inout vec3 em,inout float ks,inout float gl){${d.paint || ''}}`);
    const u = { C1: hex(d.pal[0]), C2: hex(d.pal[1]), C3: hex(d.pal[2]), C4: hex(d.pal[3]), GLOW: hex(d.glow || '#8fffe0') };
    const url = await p.evaluate(async ([src, W, H, frames, u, V, CY, El, name, YW]) => {
      const PC = Math.max(1, Math.floor(8000 / H)), CL = Math.ceil(frames.length / PC), RWS = Math.min(PC, frames.length); cv.width = W * CL; cv.height = H * RWS; const P = g.createProgram();
      g.attachShader(P, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}')); g.attachShader(P, sh(g.FRAGMENT_SHADER, src)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { console.log('LINK ' + name); return null; } g.useProgram(P);
      const U = k => g.getUniformLocation(P, k); for (const k in u) g.uniform3fv(U(k), u[k]); g.uniform2f(U('R'), W, H); g.clearColor(0, 0, 0, 0); g.disable(g.SCISSOR_TEST); g.clear(16384); g.enable(g.SCISSOR_TEST);
      for (let i = 0; i < frames.length; i++) { const f = Object.assign({ Ph: 0, Wk: 0, Op: 0, Bl: 0, Gl: 0, Sx: 1, Sz: 1, Lean: 0, Var: 0, Yaw: YW }, f0(frames[i])); for (const k in f) if (typeof f[k] === 'number') g.uniform1f(U(k), f[k]); g.uniform1f(U('V'), V); g.uniform1f(U('CY'), CY); g.uniform1f(U('El'), El);
        const y = (RWS - 1 - i % PC) * H, x = Math.floor(i / PC) * W; g.uniform2f(U('OFF'), x, y); g.viewport(x, y, W, H); g.scissor(x, y, W, H); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); await new Promise(r => setTimeout(r)); }
      function f0(f) { return f; }
      g.deleteProgram(P); return cv.toDataURL('image/png');
    }, [src, W, H, frames, u, d.h / 2 / d.px, d.cy == null ? .62 : d.cy, d.el || .52, d.id, d.yaw == null ? .38 : d.yaw]);
    if (!url) continue; fs.writeFileSync(`${OUT}/${d.id}.png`, Buffer.from(url.split(',')[1], 'base64'));
    fs.writeFileSync(`${OUT}/${d.id}.json`, JSON.stringify({ id: d.id, n: frames.length, w: d.w, h: d.h, K, SS, colors: d.colors || 30, st: frames.map(f => f.st + (f.v || '')), line: d.line }));
    console.log(d.id, Date.now() - t);
  }
  await b.close();
})();
