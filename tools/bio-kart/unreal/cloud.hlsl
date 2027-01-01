// 구름 밀도(1/m). P: 카메라 기준 위치(km), 층 바닥 LO ~ 꼭대기 HI (km)
float n3(float3 p) { int3 i = int3(floor(p)); float3 f = p - floor(p); f = f * f * f * (f * (f * 6 - 15) + 10); float4 a, b;
  a = float4(h3(i).x, h3(i + int3(1, 0, 0)).x, h3(i + int3(0, 1, 0)).x, h3(i + int3(1, 1, 0)).x); i.z++; b = float4(h3(i).x, h3(i + int3(1, 0, 0)).x, h3(i + int3(0, 1, 0)).x, h3(i + int3(1, 1, 0)).x);
  a = lerp(a, b, f.z); a.xy = lerp(a.xz, a.yw, f.x); return lerp(a.x, a.y, f.y); }
float w3(float3 p) { int3 i = int3(floor(p)); float3 f = p - floor(p); float m = 9; int3 o; for (o.z = -1; o.z <= 1; o.z++) for (o.y = -1; o.y <= 1; o.y++) for (o.x = -1; o.x <= 1; o.x++) { float3 r = o + h3(i + o) - f; m = min(m, dot(r, r)); } return saturate(1 - sqrt(m)); }
float f3(float3 p, int n) { float a = .5, r = 0, w = 0; for (int k = 0; k < n; k++) { r += a * n3(p); w += a; p = p * 2.03 + 17.3; a *= .5; } return r / w; }
float density(float3 p) {
  float alt = p.z + dot(p.xy, p.xy) / 12720., h = (alt - LO) / (HI - LO); if (h <= 0 || h >= 1) return 0;
  float2 q = p.xy + SEED; float dist = length(p.xy);
#if STORM
  float2 cw = float2(n3(float3(q * .5, 2)), n3(float3(q * .5, 8))) - .5; float2 r = q + cw * 1.6; float b = f3(float3(r * .34, 1.7), 4), m = .6 * w3(float3(r * .55, h * .5)) + .4 * w3(float3(r * 1.3, h));
  float base = .42 - .62 * (m - .35) - .5 * (b - .5); float d = smoothstep(base, base + .22, h) * smoothstep(1, .8, h); if (d <= 0) return 0; float er = .5 * w3(float3(q, alt) * 3.1) + .3 * w3(float3(q, alt) * 7.) + .2 * n3(float3(q, alt) * 11.);
  d = saturate(d - .55 * (1 - er) * (1 - d)); return d * DENS * (.12 + 1.9 * smoothstep(.36, .68, b));
#else
  float2 cw = float2(n3(float3(q * .7, 2)), n3(float3(q * .7, 8))) - .5; float cov = f3(float3((q + cw * .7) * FREQ, 3.7), 4); cov -= CLEAR * exp(-dot(p.xy - SUNP, p.xy - SUNP) / (CLR * CLR)); cov -= NEAR * exp(-dist * dist / NR2); cov = saturate((cov - COV) / WID); if (cov <= 0) return 0;
  float top = .16 + .84 * cov * (.55 + .9 * n3(float3(q * .33, 5.5))); float prof = smoothstep(0, .035, h) * (1 - smoothstep(top * .25, top, h)); if (prof <= 0) return 0;
  float3 s = float3(q, alt); float bil = .50 * w3(s * 1.25) + .28 * w3(s * 2.7 + 5.) + .22 * n3(s * 1.7);
  float d = prof * (.30 + .85 * sqrt(cov)) * (.30 + 1.25 * bil) - .34; if (d <= 0) return 0;
  float3 cu = float3(n3(s * 5 + 9.), n3(s * 5 + 31.), n3(s * 5 + 57.)) - .5; s += cu * .09 + float3(0, 0, -.1) * n3(s * 2.2);
  float er = .48 * w3(s * 5.2) + .30 * w3(s * 11.) + .22 * w3(s * 24.); d -= ERO * (1 - er) * (1 - saturate(d * 2.2)); return saturate(d * 4.) * DENS * lerp(.5, 1, saturate(h * 3));
#endif
}
