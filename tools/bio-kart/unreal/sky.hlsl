// 여섯 면(90도) 사진을 정거원통으로 펴고 색을 맞춤. 좌표는 언리얼(x 동, y 남, z 위), 그림 가운데가 -y(북 = 웹의 -Z)
float3 dirOf(float2 uv) { float t = (uv.x - .5) * 6.2831853, e = (.5 - uv.y) * 3.14159265; return float3(sin(t) * cos(e), -cos(t) * cos(e), sin(e)); }
float3 sm(Texture2D T, SamplerState S, float2 st) { float m = .5 / FACE; return min(T.SampleLevel(S, clamp(float2(.5 + .5 * st.x, .5 - .5 * st.y), m, 1 - m), 0).rgb, 60); }
float3 hdr(TP, float3 d) { float3 a = abs(d); if (a.x >= a.y && a.x >= a.z) return d.x > 0 ? sm(F0, F0Sampler, float2(d.y, d.z) / a.x) : sm(F1, F1Sampler, float2(-d.y, d.z) / a.x);
  if (a.y >= a.z) return d.y > 0 ? sm(F2, F2Sampler, float2(-d.x, d.z) / a.y) : sm(F3, F3Sampler, float2(d.x, d.z) / a.y); return d.z > 0 ? sm(F4, F4Sampler, float2(d.y, -d.x) / a.z) : sm(F5, F5Sampler, float2(d.y, d.x) / a.z); }
float lum(float3 c) { return dot(c, float3(.2126, .7152, .0722)); }
float3 tone(float3 c) { c *= EXPO * GAIN; float l = lum(c); c = max(0, lerp(l, c, SAT)); float3 t = 1 - exp(-c); float lt = 1 - exp(-l * 1.0); float3 k = c * (lt / max(l, 1e-4)); c = lerp(t, min(k, 1), HUE); c = saturate(c); c = c < .0031308 ? c * 12.92 : 1.055 * pow(c, 1 / 2.4) - .055; c = pow(c, GAM); return saturate(lerp(c, c * c * (3 - 2 * c), CON)); }
// 지평선 안개색: 낮은 높이의 하늘을 방위로 넓게 평균
float3 haze(TP, float az, float wide) { float3 r = 0; float w = 0; for (int i = 0; i < 64; i++) { float t = (i + .5) / 64 * 6.2831853, a = abs(az - t); a = fmod(a, 6.2831853); a = min(a, 6.2831853 - a); float k = exp(-a * a / (wide * wide)); for (int j = 0; j < 3; j++) { float e = (2 + j * 2.) * .01745; r += k * min(hdr(TA, float3(sin(t) * cos(e), -cos(t) * cos(e), sin(e))), 4.0 / EXPO); w += k; } } return r / w; }
float3 stars(float3 d, float n, float cut, float s) { float3 a = abs(d), p = d / max(a.x, max(a.y, a.z)); float3 q = p * n; int3 i = int3(floor(q)); float3 o = 0; int3 k; for (k.z = -1; k.z <= 1; k.z++) for (k.y = -1; k.y <= 1; k.y++) for (k.x = -1; k.x <= 1; k.x++) { float3 r = h3(i + k + int(s * 97)); if (r.z < cut) continue; float3 c = normalize((float3(i + k) + .2 + .6 * h3(i + k + 500)) / n); float ang = acos(min(dot(c, d), .9999999)); if (abs(max(abs((i + k + .5) / n).x, max(abs((i + k + .5) / n).y, abs((i + k + .5) / n).z)) - 1) > .6 / n) continue;
  float b = pow((r.z - cut) / (1 - cut), 14); float rad = .0017 + .0018 * b; o += (.10 + 2.4 * b) * exp(-ang * ang / (rad * rad)) * lerp(float3(1, .80, .62), float3(.68, .82, 1), r.x); } return o; }
float n3_(float3 p) { int3 i = int3(floor(p)); float3 f = p - floor(p); f = f * f * (3 - 2 * f); float r = 0; for (int k = 0; k < 8; k++) { int3 o = int3(k & 1, (k >> 1) & 1, k >> 2); float3 w = lerp(1 - f, f, float3(o)); r += h3(i + o).x * w.x * w.y * w.z; } return r; }
float f3_(float3 p) { return .5 * n3_(p) + .3 * n3_(p * 2.1) + .2 * n3_(p * 4.3); }
float4 sky(TP, float2 uv) {
  const int S = 3; float3 acc = 0; for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) { float2 p = uv + (float2(i, j) + .5 - S * .5) / (S * float2(2048, 1024)); float3 d = dirOf(p); acc += hdr(TA, d); }
  acc /= S * S; float3 d = dirOf(uv); float el = (.5 - uv.y) * 180, az = (uv.x - .5) * 6.2831853; float3 hz = haze(TA, az, HZW), gm = lerp(hz, haze(TA, 0, 99), smoothstep(2, -35, el)) * HZC;
  float3 wm = WARM * exp(-max(el, 0) / 11) * (.55 + .45 * dot(d, normalize(SUN))) / EXPO; float3 c = lerp(gm, acc + wm * saturate(1.3 - lum(acc) * EXPO), smoothstep(HZ0, HZ1, el));
#if STARS
  float3 st = stars(d, 40, .955, 1) + .5 * stars(d, 95, .972, 2); c += st * STARI / EXPO * smoothstep(3, 22, el) * smoothstep(3.3, 4.5, acc.b / max(acc.r, 1e-6));
  { float3 m = normalize(SUN), mx = normalize(cross(m, float3(0, 0, 1))), my = cross(mx, m); float2 q = float2(dot(d, mx), dot(d, my)) / .026; float r = length(q); if (dot(d, m) > 0 && r < 1.2) { float mar = f3_(float3(q * 1.7 + 9, 4)); c = lerp(c, float3(1.0, .97, .88) * (1.05 - .55 * smoothstep(.45, .66, mar)) * 1.9 / EXPO, smoothstep(1.06, .96, r)); } }
#endif
  float3 sun = normalize(SUN); float g = saturate(dot(sun, d)); c += GLOW * (pow(g, 900) * 1.2 + pow(g, 90) * .22 + pow(g, 9) * .07) / EXPO * smoothstep(-6, 6, el);
  return float4(tone(c), 1);
}
float4 space(float2 uv) {
  float3 acc = 0; const int S = 2; for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) { float3 d = dirOf(uv + (float2(i, j) - .5) / (S * float2(2048, 1024)));
    float3 q = d * 2.1 + 40; float3 w = float3(f3(q + 3, 5), f3(q + 11, 5), f3(q + 23, 5)) - .5; float3 r = d * 2.6 + w * 1.7 + 60; float a = f3(r, 7), b = f3(r * 1.3 + 31, 6), e = f3(r * 2.4 + 71, 6);
    float3 ax = normalize(float3(.42, .50, .70)); float bd = dot(d, ax) + .20 * w.x; float band = exp(-bd * bd * 8), core = exp(-bd * bd * 45); float neb = smoothstep(.36, .80, a) * (.18 + band), dust = smoothstep(.46, .66, e) * band;
    float3 c = float3(.005, .008, .024) + float3(.022, .026, .060) * band + float3(.10, .085, .11) * core * smoothstep(.3, .7, b); c += neb * lerp(float3(.30, .07, .30), float3(.06, .19, .46), smoothstep(.36, .62, b)) * 1.15; c += pow(neb, 4) * float3(.9, .55, .5) * .5; c *= 1 - .80 * dust;
    float mw = band * (1 - .8 * dust); c += stars(d, 40, .95, 1) * 1.1 + stars(d, 95, .962, 2) * .6 + stars(d, 190, lerp(.992, .95, mw), 3) * .30;
    float el = asin(d.z) * 57.3; float3 hz = float3(.040, .034, .125); c = lerp(hz, c, smoothstep(-3, 17, el)); acc += c; }
  return float4(tone(acc / (S * S)), 1);
}
