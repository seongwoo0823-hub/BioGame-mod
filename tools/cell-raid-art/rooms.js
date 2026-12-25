// 구역 바닥 그림: node rooms.js <구역들 1,2,…> [변형 수]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), OUT = process.env.OUT || '/tmp/cr-art';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('console', m => { if (!/Driver/.test(m.text())) console.log(m.text().slice(0, 500)); }); await p.goto('about:blank');
  const src = fs.readFileSync(path.join(__dirname, 'room.glsl'), 'utf8');
  for (const z of process.argv[2].split(',')) for (let v = +(process.argv[4] || 0); v < +(process.argv[3] || 3); v++) {
    const t = Date.now(), u = await p.evaluate(async ([src, z, v]) => {
      const W = 1216, H = 704, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('webgl2', { preserveDrawingBuffer: true }), P = g.createProgram(), sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.log('ERR ' + g.getShaderInfoLog(x)); g.attachShader(P, x); };
      sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}'); sh(g.FRAGMENT_SHADER, src); g.linkProgram(P); g.useProgram(P);
      g.uniform2f(g.getUniformLocation(P, 'R'), W, H); g.uniform1f(g.getUniformLocation(P, 'Z'), z); g.uniform1f(g.getUniformLocation(P, 'Seed'), z * 3 + v + 1); g.enable(g.SCISSOR_TEST);
      for (let y = 0; y < H; y += 64) { g.scissor(0, y, W, 64); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); await new Promise(r => setTimeout(r)); } return c.toDataURL('image/png');
    }, [src, +z, v]);
    fs.writeFileSync(`${OUT}/room${z}_${v}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(z, v, Date.now() - t);
  }
  await b.close();
})();
