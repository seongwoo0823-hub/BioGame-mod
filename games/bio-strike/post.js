/* 바이오 스트라이크 후처리: 자동 노출 · 빛 번짐 · 바디캠(어안, 가장자리 번짐·색 어긋남, 비네트, 알갱이) · ACES
   POST.init(renderer) → POST.render(scene, cam, vmScene, vmCam, 총그리기) . low 는 화면에 바로 그리고 비네트만 얹음 */
const POST = (() => {
  'use strict';
  let R = null, main = null, mips = [], lumA = null, lumB = null, hdr = true, W = 0, H = 0, sm = -1, T0 = 0; const P = { hurt: 0, blur: [0, 0], supp: 0, on: true, expo: 1, flash: 0 };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
  const quad = new THREE.Mesh(geo); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); sc.matrixWorldAutoUpdate = false;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
  const mk = (u, f, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, fog: false }, o || {}));
  const v2 = () => ({ value: new THREE.Vector2() });
  const mDown = mk({ t: { value: null }, px: v2(), first: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
 vec3 s( vec2 o ) { vec3 c = min( texture2D( t, vUv + o * px ).rgb, vec3( 24. ) ); return first > .5 ? c / ( 1. + max( c.r, max( c.g, c.b ) ) * .25 ) : c; }
 void main() { vec3 c = s( vec2( 0. ) ) * .5 + ( s( vec2( -1., -1. ) ) + s( vec2( 1., -1. ) ) + s( vec2( -1., 1. ) ) + s( vec2( 1., 1. ) ) ) * .125; gl_FragColor = vec4( c, 1. ); }`);
  const mUp = mk({ t: { value: null }, px: v2(), k: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
 void main() { vec3 c = vec3( 0. ); c += texture2D( t, vUv + vec2( -1., 0. ) * px ).rgb + texture2D( t, vUv + vec2( 1., 0. ) * px ).rgb + texture2D( t, vUv + vec2( 0., 1. ) * px ).rgb + texture2D( t, vUv + vec2( 0., -1. ) * px ).rgb; c += 2. * ( texture2D( t, vUv + vec2( -.5, -.5 ) * px ).rgb + texture2D( t, vUv + vec2( .5, -.5 ) * px ).rgb + texture2D( t, vUv + vec2( -.5, .5 ) * px ).rgb + texture2D( t, vUv + vec2( .5, .5 ) * px ).rgb ); gl_FragColor = vec4( c / 12. * k, 1. ); }`, { blending: THREE.AdditiveBlending, transparent: true });
  const mLum = mk({ t: { value: null }, prev: { value: null }, a: { value: 1 }, j: { value: 0 } }, `uniform sampler2D t, prev; uniform float a, j; void main() { float s = 0., w = 0.; for ( int i = 0; i < 32; i ++ ) { float f = ( float( i ) + .5 ) / 32., r = sqrt( f ) * .46, g = float( i ) * 2.39996 + j; vec2 p = vec2( cos( g ), sin( g ) ) * r; float l = dot( min( texture2D( t, .5 + p ).rgb, vec3( 6. ) ), vec3( .2126, .7152, .0722 ) ), q = 1.25 - f; s += log( max( l, .004 ) ) * q; w += q; } gl_FragColor = vec4( mix( texture2D( prev, vec2( .5 ) ).r, s / w, a ), 0., 0., 1. ); }`);
  const mOut = mk({ t: { value: null }, b0: { value: null }, b1: { value: null }, e: { value: null }, asp: { value: 1 }, cam: { value: 1 }, hi: { value: 1 }, time: { value: 0 }, mb: v2(), base: { value: 1 }, hurt: { value: 0 }, flash: { value: 0 }, toneMappingExposure: { value: 1 }, supp: { value: 0 } }, `
 #include <tonemapping_pars_fragment>
 uniform sampler2D t, b0, b1, e; uniform float asp, cam, hi, time, base, hurt, flash, supp; uniform vec2 mb; varying vec2 vUv; varying float vE;
 float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
 vec2 warp( vec2 c, float k ) { float r = dot( c * vec2( asp, 1. ), c * vec2( asp, 1. ) ) / ( asp * asp + 1. ) * 4.; return .5 + c * ( 1. + k * r ) / ( 1. + k ) ; }
 void main() { vec2 c = vUv - .5; float r = length( c * vec2( asp, 1. ) ) / length( vec2( asp, 1. ) ) * 2., k = .085 * cam; vec2 u = warp( c, k ); vec3 col; float ca = ( .0035 * cam + supp * .004 ) * r * r;
  col.g = texture2D( t, u ).g; col.r = texture2D( t, .5 + ( u - .5 ) * ( 1. + ca ) ).r; col.b = texture2D( t, .5 + ( u - .5 ) * ( 1. - ca ) ).b;
  if ( hi > .5 ) { float mv = length( mb ); if ( mv > .0015 ) { vec3 s = col; for ( int i = 1; i < 6; i ++ ) s += texture2D( t, u + mb * ( float( i ) / 5. - .5 ) ).rgb; col = mix( col, s / 6., smoothstep( .1, .75, r ) * .9 ); }
   vec3 bl = texture2D( b0, u ).rgb; bl = bl / max( vec3( .2 ), 1. - max( bl.r, max( bl.g, bl.b ) ) * .22 ); col = mix( col, bl, ( smoothstep( .62, 1.05, r ) * .72 * cam + supp * .5 * smoothstep( .2, .9, r ) ) );
   vec3 b = texture2D( b1, u ).rgb; col = mix( col, b * .36, .022 ) + max( b * .36 - 1.1, 0. ) * .2; }
  col *= vE; float vg = 1. - smoothstep( .48, 1.22, r ) * mix( .34, .78, cam ); col *= vg * vg * .15 + vg * .85; col += col * ( h( gl_FragCoord.xy + fract( time ) * 311. ) - .5 ) * .09 * cam;
  col = mix( col, vec3( dot( col, vec3( .3, .6, .1 ) ) ) * vec3( 1., .62, .5 ), hurt * smoothstep( .3, 1., r ) * .75 ); col += flash;
  col = bsGrade( ACESFilmicToneMapping( col ) ); col = mix( col * 12.92, 1.055 * pow( max( col, 0. ), vec3( .41666 ) ) - .055, step( .0031308, col ) ); col += ( h( gl_FragCoord.xy ) - .5 ) / 255.; gl_FragColor = vec4( col, 1. ); }`);
  mOut.vertexShader = `uniform sampler2D e; uniform float base; varying vec2 vUv; varying float vE; void main(){ vUv = uv; float l = exp( texture2D( e, vec2( .5 ) ).r ); vE = base * clamp( pow( .4 / max( l, .01 ), .55 ), .5, 2.6 ); gl_Position = vec4( position.xy, 0., 1. ); }`;
  const mVig = mk({ asp: { value: 1 }, hurt: { value: 0 } }, 'uniform float asp, hurt; varying vec2 vUv; void main(){ float r = length( ( vUv - .5 ) * vec2( asp, 1. ) ) / length( vec2( asp, 1. ) ) * 2.; vec3 c = vec3( 1. - smoothstep( .5, 1.2, r ) * .42 ); c *= mix( vec3( 1. ), vec3( .8, .45, .38 ), hurt * smoothstep( .3, 1., r ) ); gl_FragColor = vec4( c, 1. ); }', { blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true });
  const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(sc, cam); };
  function init(r) { R = r; hdr = !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); }
  const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, Object.assign({ type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }, o || {}));
  function size() {
    const s = R.getDrawingBufferSize(new THREE.Vector2()), q = GFX.qi(), ms = q === 2 ? 4 : 2; if (main && s.x === W && s.y === H && sm === ms) return; free(); W = s.x; H = s.y; sm = ms; main = rt(W, H, { depthBuffer: true, samples: ms, resolveDepthBuffer: false });
    if (q === 2) for (let i = 0, w = W >> 1, h = H >> 1; i < 5 && w > 8 && h > 6; i++, w >>= 1, h >>= 1) mips.push(rt(w, h)); if (!lumA) { lumA = rt(1, 1); lumB = rt(1, 1); T0 = 0; }
  }
  function free() { if (main) main.dispose(); main = null; for (const m of mips) m.dispose(); mips = []; W = H = 0; }
  const lowExp = { v: 1 }, pr = {};
  function render(scene, c, vs, vc, vm, dt) {
    dt = dt || .016; const q = GFX.qi(), ac = R.autoClear; R.autoClear = false; const s = typeof SET !== 'undefined' ? SET : {}, body = P.on && s.bodycam !== false ? 1 : 0;
    // 낮은 화질의 노출: 서 있는 곳의 빛 탐침으로 어림잡음
    GFX.probe(c.getWorldPosition(new THREE.Vector3()), pr); const tg = Math.pow(1.25 / Math.max(.05, pr.l), .5); lowExp.v += (Math.min(2.6, Math.max(.75, tg)) - lowExp.v) * Math.min(1, dt * 1.6); const base = GFX.light.exp * P.expo;
    if (q === 0 || !hdr) {
      R.toneMapping = THREE.CustomToneMapping; R.toneMappingExposure = base * lowExp.v; R.setRenderTarget(null); R.clear(); R.render(scene, c); if (vm) { R.clearDepth(); R.render(vs, vc); } const z = R.getDrawingBufferSize(new THREE.Vector2()); mVig.uniforms.asp.value = z.x / z.y; mVig.uniforms.hurt.value = P.hurt; pass(mVig, null);
    } else {
      size(); R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(main); R.clear(); R.render(scene, c); if (vm) { R.clearDepth(); R.render(vs, vc); }
      let src = main.texture, sw = W, sh = H; for (let i = 0; i < mips.length; i++) { mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(1 / sw, 1 / sh); mDown.uniforms.first.value = i ? 0 : 1; pass(mDown, mips[i]); src = mips[i].texture; sw = mips[i].width; sh = mips[i].height; }
      const m3 = mips[Math.min(3, mips.length - 1)]; mLum.uniforms.t.value = mips.length ? m3.texture : main.texture; mLum.uniforms.prev.value = lumA.texture; mLum.uniforms.a.value = T0 < 3 ? 1 : 1 - Math.exp(-dt * 1.7); mLum.uniforms.j.value = T0 % 7; T0++; pass(mLum, lumB); const t = lumA; lumA = lumB; lumB = t;
      for (let i = mips.length - 1; i > 1; i--) { mUp.uniforms.t.value = mips[i].texture; mUp.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); mUp.uniforms.k.value = .85; pass(mUp, mips[i - 1]); }
      const u = mOut.uniforms; u.t.value = main.texture; u.b0.value = mips.length ? mips[0].texture : null; u.b1.value = mips.length > 1 ? mips[1].texture : null; u.e.value = lumA.texture; u.asp.value = W / H; u.cam.value = body; u.hi.value = mips.length ? 1 : 0; u.time.value = (u.time.value + dt) % 50; u.base.value = base; u.hurt.value = P.hurt; u.flash.value = P.flash; u.supp.value = P.supp; u.mb.value.set(P.blur[0], P.blur[1]); pass(mOut, null);
    }
    R.autoClear = ac;
  }
  return { init, render, free, P, snapExposure() { T0 = 0; lowExp.v = -1; GFX.probe({ x: 0, y: 1.5, z: 0 }, pr); lowExp.v = 1; }, get hdr() { return hdr; } };
})();
