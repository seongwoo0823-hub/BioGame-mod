// 속도 비교: 같은 화면을 원래 모습(bake=0)과 구운 것(bake=1)으로 번갈아 그려 잼
export async function run({ q = 'low', views, ratio = 1.25 }) {
  const raf = w => new Promise(r => w.requestAnimationFrame(r)), F = {}, out = {};
  for (const b of ['0', '1']) { const f = F[b] = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:1280px;height:720px;border:0;z-index:99`; f.src = `/maps/hanseo/index.html?q=${q}&t=day&fix=1&bake=${b}`; document.body.append(f); for (let i = 0; i < 150 && !(f.contentWindow.H && (b === '0' || f.contentWindow.H.baked)); i++) await new Promise(r => setTimeout(r, 200)); }
  for (const k in views) { const S = { 0: [], 1: [] }, R = {}; for (const b in F) { const w = F[b].contentWindow, H = w.H; H.view(...views[k]); for (let i = 0; i < 5; i++) await raf(w); H.R.setPixelRatio(ratio); H.R.setSize(1280, 720); const r = H.R, gl = r.getContext(), px = new Uint8Array(4); r.info.autoReset = false; r.info.reset(); r.render(H.scene, H.cam); out[`${k}_${b}`] = { calls: r.info.render.calls, tris: r.info.render.triangles }; r.info.autoReset = true; R[b] = () => { const s = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); s(); const t = performance.now(); for (let i = 0; i < 20; i++) r.render(H.scene, H.cam); s(); return (performance.now() - t) / 20; }; }
    for (let j = 0; j < 15; j++) for (const b of j % 2 ? ['1', '0'] : ['0', '1']) S[b].push(R[b]()); for (const b in F) out[`${k}_${b}`].ms = +S[b].sort((x, y) => x - y)[7].toFixed(3); }
  for (const b in F) F[b].remove(); return out;
}
