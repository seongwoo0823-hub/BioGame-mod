// 바닥·벽 재질 10종. 높이 h(무늬 한 장 너비 = 1 기준)와 색 c(sRGB 값)를 함께 만든다
void asphalt(float2 uv, out float h, out float3 c) {
  float4 a = vo(uv * 58 + .25 * fb(uv, 40, 2, .5, 77), 58, 1, 1), b = vo(uv * 110, 110, 2, 1); float lo = fb(uv, 7, 3, .5, 20), g = fb(uv, 190, 2, .6, 30), m = fb(uv, 26, 3, .6, 24);
  float big = smoothstep(.03, .24, a.y) * smoothstep(.25, .55, a.z + .12 * m), sm = smoothstep(.02, .28, b.y);
  float st = lerp(.325 + .15 * b.w * sm, .385 + .17 * a.w, big); c = st + g * .028 + m * .010 + lo * .006; c = lerp(c, c * float3(1.05, 1, .94), a.z * big) * lerp(1, 1.16 - .5 * a.x, big) + .018 * fb(uv, 250, 1, .5, 88);
  h = .0019 * big * (1 - a.x * a.x) + .0008 * sm * (.5 + b.z) + g * .0002;
}
void concrete(float2 uv, out float h, out float3 c) {
  float f = fb(uv, 5, 6, .62, 1), g = fb(uv, 128, 2, .7, 9), m = fb(uv + .03 * f, 12, 4, .6, 14); float4 p = vo(uv * 30, 30, 4, 1), q = vo(uv * 64, 64, 5, 1);
  float pr = (1 - smoothstep(.06, .06 + .16 * p.w, p.x)) * step(.72, p.z), ps = (1 - smoothstep(.05, .22, q.x)) * step(.75, q.z);
  float hole = max(pr, ps * .7); c = float3(.565, .56, .545) + f * .012 + m * .022 + g * .022 - hole * .16; h = f * .0015 + m * .0012 + g * .0006 - hole * .005;
}
void grass(float2 uv, out float h, out float3 c) {
  float lo = fb(uv, 6, 3, .5, 3); h = 0; c = float3(.15, .21, .08) + .03 * fb(uv, 60, 2, .5, 2); float top = -1;
  for (int L = 0; L < 8; L++) { int N = 20 + L * 2; float2 p = uv * N; int2 b = int2(floor(p)); int2 o;
    for (o.y = -2; o.y <= 2; o.y++) for (o.x = -2; o.x <= 2; o.x++) { int2 k = b + o; float3 r = hp(k, N, 50 + L), r2 = hp(k, N, 80 + L);
      float a = r.z * 6.2831853; float2 d = float2(cos(a), sin(a)), v = p - k - r.xy; float len = .75 + r2.x * .75, t = dot(v, d) / len; if (t < 0 || t > 1) continue;
      float side = dot(v, float2(-d.y, d.x)) - (r2.y - .5) * .22 * t * t; float wd = .125 * (1 - t * t * t) + .006; float e = side / wd; if (abs(e) > 1) continue;
      float z = L * .10 + .5 * t * (1.2 - .5 * t) + r2.z * .12; if (z < top) continue; top = z;
      float3 g = lerp(float3(.31, .46, .15), float3(.53, .67, .27), r2.z); g = lerp(g, float3(.68, .68, .38), step(.94, r.x) * .5);
      c = g * (.56 + .24 * L / 7. + .26 * t) * (1 - .16 * e + .10 * (abs(e) < .16)); h = z * .007 - abs(e) * .0010; } }
  c *= 1 + .025 * lo;
}
void dirt(float2 uv, out float h, out float3 c) {
  float f = fb(uv, 7, 5, .6, 1), m = fb(uv + .02 * f, 22, 4, .6, 11), g = fb(uv, 150, 2, .7, 21); float4 a = vo(uv * 20 + .2 * m, 20, 3, .75), b = vo(uv * 46 + .2 * m, 46, 4, .9);
  float ra = .13 + .15 * a.w * a.w, rb = .14 + .20 * b.w, pa = smoothstep(ra, ra * .72, a.x) * step(.55, a.z), pb = smoothstep(rb, rb * .7, b.x) * step(.5, b.z);
  c = float3(.535, .415, .30) + float3(1, .95, .85) * (m * .042 + g * .034) + f * .008; float sh = smoothstep(ra * 1.5, ra, a.x) * step(.55, a.z); c *= 1 - .18 * sh * (1 - pa);
  c = lerp(c, lerp(float3(.47, .40, .32), float3(.61, .52, .42), b.w) + g * .03, pb * .8); c = lerp(c, lerp(float3(.47, .41, .34), float3(.61, .54, .46), a.w) + g * .03 + m * .03, pa * .9);
  h = f * .0012 + m * .0026 + g * .0004 + pb * .0026 * sqrt(saturate(1 - b.x * b.x / (rb * rb))) + pa * .006 * sqrt(saturate(1 - a.x * a.x / (ra * ra)));
}
float facet(float2 w, int n, int s) { float2 p = w * n; int2 b = int2(floor(p)); float2 f = p - floor(p); float r = -9; int2 o;   // 기울어진 면들이 부딪혀 생기는 각진 덩어리
  for (o.y = -1; o.y <= 1; o.y++) for (o.x = -1; o.x <= 1; o.x++) { float3 q = hp(b + o, n, s), t = hp(b + o, n, s + 3); float2 v = o + .15 + .7 * q.xy - f; r = max(r, .55 * q.z - dot(v, v) * .55 + dot(v, t.xy - .5) * 1.1 - abs(dot(v, normalize(t.yz - .5))) * .35); } return r; }
void rock(float2 uv, out float h, out float3 c) {
  float2 w = uv + .030 * float2(fb(uv, 5, 5, .55, 1), fb(uv, 5, 5, .55, 9)); float A = facet(w, 5, 2), B = facet(w, 11, 7), C = facet(w, 25, 11);
  float r = ridge(w, 9, 5, .6, 30), f = fb(w, 8, 5, .62, 40), g = fb(uv, 120, 3, .65, 50), y = fb(float2(w.x + w.y, w.y - w.x), int2(4, 4), 3, .5, 61); float4 q = vo(w * 5, 5, 15, 1);
  float cr = (1 - smoothstep(.0, .035, q.y)) * smoothstep(-.1, .5, fb(uv, 6, 2, .5, 66)); h = .036 * A + .024 * B + .009 * C + .007 * r + .0035 * f + .0007 * g - .006 * cr;
  float hh = A * 1.0 + B * .55 + C * .22; float A2 = ridge(w + .02 * C, 18, 4, .7, 35); float4 sp = vo(uv * 90, 90, 21, 1); float v = .475 + .05 * A + .10 * B + .13 * C + .03 * f + .075 * g + .07 * (r - .6) + .05 * (A2 - .6) - .15 * cr + .05 * (sp.z - .5) - .07 * step(.9, sp.w) * smoothstep(.45, .2, sp.x);
  c = v * lerp(float3(1.035, 1, .955), float3(.985, 1, 1.015), saturate(.5 + .7 * y)); c += float3(.018, .020, .0) * smoothstep(.2, 1, fb(uv, 16, 4, .6, 80));
}
void sand(float2 uv, out float h, out float3 c) {
  float2 w = float2(fb(uv, 4, 3, .45, 1), fb(uv, 4, 3, .45, 5)); float ph = (uv.y * 11 + uv.x * 2 + w.x * .42) * 6.2831853, s = sin(ph + .55 * sin(ph)); float am = .55 + .45 * saturate(.6 + w.y);
  float g = fb(uv, 180, 2, .8, 11), m = fb(uv, 24, 3, .6, 15); float3 k = hp(int2(floor(uv * 512)), 512, 3);
  h = .0042 * s * am + .0006 * g + .0007 * m; c = float3(.70, .585, .42) + .022 * s * am + .03 * g + .012 * m; c += step(.965, k.x) * .13 * float3(1, .97, .9) - step(.975, k.y) * .17;
}
void snow(float2 uv, out float h, out float3 c) {
  float f = fb(uv, 5, 5, .5, 1), m = fb(uv, 30, 3, .6, 8), g = fb(uv, 150, 2, .8, 12), l = fb(uv + .004, 7, 5, .5, 1); float4 k = vo(uv * 150, 150, 3, 1);
  h = .0065 * f + .0016 * m + .0004 * g; c = float3(.60, .622, .65) + .010 * f + .016 * m + .018 * g + smoothstep(.30, .08, k.x) * step(.965, k.z) * (.10 + .25 * k.w);
}
float frac_(float2 uv, int n, int s, float wd) { float2 p = uv * n; int2 b = int2(floor(p)); float r = 0; int2 o;   // 얼음 속 길고 곧은 금
  for (o.y = -2; o.y <= 2; o.y++) for (o.x = -2; o.x <= 2; o.x++) { float3 q = hp(b + o, n, s), t = hp(b + o, n, s + 3); float a = q.z * 6.2831853; float2 d = float2(cos(a), sin(a)), v = p - (b + o) - q.xy; float L = .9 + 1.0 * t.x, k = dot(v, d) / L; if (k < 0 || k > 1) continue;
    float e = abs(dot(v, float2(-d.y, d.x)) + (t.y - .5) * .5 * k * k) / n; r = max(r, (exp(-e / wd) + .16 * exp(-e / (wd * 9))) * sqrt(1 - k) * smoothstep(0, .05, k) * (.35 + .65 * t.z)); } return r; }
void ice(float2 uv, out float h, out float3 c) {
  float2 w = uv + .005 * float2(fb(uv, 14, 4, .6, 1), fb(uv, 14, 4, .6, 6)), w2 = uv + .04 * float2(fb(uv, 5, 4, .5, 2), fb(uv, 5, 4, .5, 5)); float A = frac_(w, 4, 2, .0016), B = frac_(w, 9, 9, .0011);
  float wi = fb(w2, 7, 6, .68, 20), f = fb(w2, 6, 4, .55, 40), g = fb(uv, 140, 2, .7, 50), sc = smoothstep(.5, 1.3, fb(float2(uv.x + uv.y * 2, uv.y), int2(90, 4), 2, .6, 90)) + smoothstep(.6, 1.4, fb(float2(uv.x - uv.y, uv.y), int2(110, 5), 2, .6, 95));
  float4 q = vo(uv * 44, 44, 9, 1); float bu = smoothstep(.14, .07, q.x) * step(.90, q.z), fr = smoothstep(.1, 1.3, fb(w2, 9, 5, .7, 60));
  c = lerp(float3(.47, .60, .68), float3(.60, .71, .77), saturate(.5 + .10 * f + .20 * wi)); c = lerp(c, float3(.72, .79, .825), fr * .38); c += float3(.20, .165, .14) * saturate(A * .8 + B * .5) + bu * .06 + sc * .03 + g * .012;
  h = .0011 * f + .0004 * wi + .0002 * g + .0005 * fr - .0015 * saturate(A) - .0008 * B - .0003 * sc;
}
void brick(float2 uv, out float h, out float3 c) {
  float2 w = uv + .0016 * float2(fb(uv, 36, 3, .6, 1), fb(uv, 36, 3, .6, 4)); float2 p = w * float2(4, 10); float row = floor(p.y); p.x += .5 * fmod(abs(row), 2); int2 id = int2(floor(p)); float2 f = p - floor(p);
  float2 e = min(f, 1 - f) * float2(.25, .1); float3 r = hp(id, int2(4, 10), 7), r2 = hp(id, int2(4, 10), 8); float cor = .004; float2 dd = max(cor + .0055 - e, 0); float d = cor - length(dd);
  float n = fb(uv, 28, 4, .65, 10), g = fb(uv, 130, 3, .7, 20), chip = smoothstep(.55, 1.1, fb(uv, 20, 4, .6, 31)); float body = smoothstep(0, .0032, d - chip * .0025);
  float4 pv = vo(uv * 60, 60, 9, 1); float pit = smoothstep(.24, .08, pv.x) * step(.72, pv.z);
  float3 bc = lerp(float3(.60, .33, .25), float3(.70, .42, .315), r.x); bc = lerp(bc, float3(.53, .33, .285), step(.85, r.y) * .5); bc *= 1 + .07 * n + .07 * g - .22 * pit; float3 mc = float3(.60, .575, .53) + .03 * n + .045 * g;
  c = lerp(mc * lerp(.74, 1, smoothstep(.0, .006, -d + .002)), bc, body); h = body * (.011 + .002 * (r2.x - .5) - .0025 * pit + .0012 * n) + .0007 * g + (1 - body) * .001 * n;
}
void wood(float2 uv, out float h, out float3 c) {
  float py = uv.y * 6 + .5; int row = int(floor(py)); float fy = py - row; row = wr(int2(row, 0), 6).x; float3 R = hp(int2(0, row), int2(1, 6), 23); float px = uv.x + frac(row * .382 + .11); float fx = px - floor(px); int s = 100 + 7 * wr(int2(row, 0), 6).x;
  float2 e = float2(min(fx, 1 - fx), min(fy, 1 - fy) / 6); float gap = smoothstep(.0007, .0034, min(e.x, e.y));
  float wv = fb(uv, int2(2, 9), 2, .5, s), w2 = fb(uv, int2(3, 24), 2, .5, s + 3); float cat = fy - .5 + .10 * wv; float ring = (abs(cat) * 9 + cat * 5 * (R.z - .5) + wv * .9 + w2 * .22 + R.z * 9); ring = ring - floor(ring); float l = smoothstep(.15, .85, ring) * smoothstep(1, .88, ring);
  float fib = fb(uv, int2(4, 120), 3, .7, s + 5), fi2 = fb(uv, int2(12, 230), 2, .7, s + 9), po = smoothstep(.75, 1.5, fb(uv, int2(18, 200), 2, .6, s + 12)), lo = fb(uv, int2(4, 12), 3, .5, s + 15);
  c = lerp(float3(.635, .465, .30), float3(.685, .515, .345), R.y); c *= 1 - .13 * l + .055 * fib + .05 * fi2 + .03 * lo - .15 * po; c *= lerp(.36, 1, gap);
  h = gap * .005 - .0005 * l + .0004 * fib + .0003 * fi2 + .0008 * R.x - .0006 * po;
}
// uv 한 점의 색(mode 0) 또는 노멀(mode 1, +Y 위)
float4 tile(float2 uv, int size, float amp, float mode, float3 gain) {
  const int S = 4; float3 acc = 0; float e = .75 / size, sp = mode < .5 ? 1 : 1.5;
  for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) { float2 p = uv + (float2(i, j) + .5 - S * .5) * sp / (S * size); float h; float3 c;
    if (mode < .5) { MAT(p, h, c); c = saturate(c * gain); acc += c * c; }
    else { float a, b, d, f; MAT(p + float2(e, 0), a, c); MAT(p - float2(e, 0), b, c); MAT(p + float2(0, e), d, c); MAT(p - float2(0, e), f, c); acc += normalize(float3(-(a - b) * size / 1.5 * amp, (d - f) * size / 1.5 * amp, 1)); } }
  acc /= S * S; return float4(mode < .5 ? sqrt(acc) : normalize(acc) * .5 + .5, 1);
}
// 나뭇잎 사이로 드는 얼룩 그늘(밝은 곳 1)과 차고용 촬영실 조명
float shade(float2 uv) { float2 w = uv + .03 * float2(fb(uv, 6, 3, .5, 1), fb(uv, 6, 3, .5, 4)); float r = 0; for (int i = 0; i < 9; i++) { float2 p = w + (float2(i % 3, i / 3) - 1) * .008; float a = fb(p, 5, 3, .55, 11), b = vo(p * 13, 13, 7, 1).x, e = vo(p * 24, 24, 8, 1).x; r += smoothstep(-.10, .34, a + .55 * (.45 - b) + .35 * (.45 - e)); } return .30 + .70 * r / 9; }
float box(float3 d, float3 n, float3 u, float2 s, float k) { float t = dot(d, n); if (t <= 0) return 0; float3 v = cross(n, u); float2 q = abs(float2(dot(d, v), dot(d, u)) / t) - s; return smoothstep(k, -k, max(q.x, q.y)); }
float3 studio(float2 uv) { float t = (uv.x - .5) * 6.2831853, e = (.5 - uv.y) * 3.14159265; float3 d = float3(sin(t) * cos(e), sin(e), -cos(t) * cos(e)); float3 c = lerp(float3(.16, .17, .19), float3(.36, .39, .44), smoothstep(-.5, .9, d.y)); c = lerp(c, float3(.11, .11, .12), smoothstep(.05, -.5, d.y));
  c += box(d, float3(0, 1, 0), float3(0, 0, 1), float2(.45, 1.1), .05) * float3(.80, .78, .74); c += box(d, normalize(float3(.85, .42, -.3)), normalize(cross(float3(.85, .42, -.3), cross(float3(0, 1, 0), float3(.85, .42, -.3)))), float2(.5, .30), .05) * float3(.66, .61, .53); c += box(d, normalize(float3(-.9, .25, .35)), float3(0, 1, 0), float2(.18, .55), .05) * float3(.42, .50, .62); return saturate(c); }
