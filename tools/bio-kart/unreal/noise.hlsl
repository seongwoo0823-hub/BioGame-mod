// 공용 잡음. 2D 는 모두 per 칸마다 되풀이되므로 타일 네 변이 정확히 이어진다
uint3 pcg(uint3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
float3 h3(int3 i) { return float3(pcg(uint3(i + 100000)) & 0xffffffu) / 16777215.0; }
int2 wr(int2 i, int2 per) { return ((i % per) + per) % per; }
float3 hp(int2 i, int2 per, int s) { return h3(int3(wr(i, per), s * 37 + 5)); }
float2 q2(float2 f) { return f * f * f * (f * (f * 6 - 15) + 10); }
float vn(float2 p, int2 per, int s) { int2 i = int2(floor(p)); float2 f = q2(p - floor(p)); return lerp(lerp(hp(i, per, s).x, hp(i + int2(1, 0), per, s).x, f.x), lerp(hp(i + int2(0, 1), per, s).x, hp(i + int2(1, 1), per, s).x, f.x), f.y); }
float gd(int2 i, float2 d, int2 per, int s) { float a = hp(i, per, s).x * 6.2831853; return dot(float2(cos(a), sin(a)), d); }
float gn(float2 p, int2 per, int s) { int2 i = int2(floor(p)); float2 g = p - floor(p), f = q2(g); return 1.4 * lerp(lerp(gd(i, g, per, s), gd(i + int2(1, 0), g - float2(1, 0), per, s), f.x), lerp(gd(i + int2(0, 1), g - float2(0, 1), per, s), gd(i + int2(1, 1), g - 1, per, s), f.x), f.y); }
// uv 0~1, per = 첫 옥타브 칸 수. 결과는 대략 -1~1
float fb(float2 uv, int2 per, int oct, float gain, int s) { float a = 1, r = 0, w = 0; for (int k = 0; k < oct; k++) { r += a * gn(uv * per, per, s + k); w += a * a; a *= gain; per *= 2; } return r / sqrt(w); }
float ridge(float2 uv, int2 per, int oct, float gain, int s) { float a = 1, r = 0, w = 0; for (int k = 0; k < oct; k++) { r += a * (1 - abs(gn(uv * per, per, s + k)) * 1.6); w += a; a *= gain; per *= 2; } return r / w; }
// 보로노이: x 가장 가까운 거리, y 경계까지 거리, zw 칸 번호 난수
float4 vo(float2 p, int2 per, int s, float jit) {
  int2 b = int2(floor(p)); float2 f = p - floor(p), mr = 0; float m = 9; int2 mi = 0; int2 o;
  for (o.y = -1; o.y <= 1; o.y++) for (o.x = -1; o.x <= 1; o.x++) { float2 r = o + .5 + (hp(b + o, per, s).xy - .5) * jit - f; float d = dot(r, r); if (d < m) { m = d; mr = r; mi = o; } }
  float e = 9; for (o.y = -2; o.y <= 2; o.y++) for (o.x = -2; o.x <= 2; o.x++) { int2 k = mi + o; float2 r = k + .5 + (hp(b + k, per, s).xy - .5) * jit - f; if (dot(mr - r, mr - r) > 1e-5) e = min(e, dot(.5 * (mr + r), normalize(r - mr))); }
  return float4(sqrt(m), e, hp(b + mi, per, s + 91).xy);
}
