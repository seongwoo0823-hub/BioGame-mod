// 카트 28대의 좌석·핸들·부스터(배기구 끝) 위치와 파츠 자리. 모델 좌표: 앞쪽 -Z, 바퀴 바닥 y=0
// 좌석 → 핸들 간격은 모든 카트가 같음 (앞 0.42, 위 0.30). 오토바이(k15 k16)는 앞 0.60, 위 0.30
//   Seat_Cushion = 방석 윗면 가운데 · Steering_Wheel = 핸들 가운데(반지름 0.155, 뒤로 0.5rad 누움)
const car = (...tips) => ({ Seat_Cushion: [0, 0.4, 0.24], Steering_Wheel: [0, 0.7, -0.18], Booster_L_Glow: [tips[0], tips[1], tips[2] + 0.03], ...(tips[0] ? { Booster_R_Glow: [-tips[0], tips[1], tips[2] + 0.03] } : {}) });
const bike = (...tips) => ({ Seat_Cushion: [0, 0.62, 0.24], Steering_Wheel: [0, 0.92, -0.36], Booster_L_Glow: tips, Booster_R_Glow: [-tips[0], tips[1], tips[2]] });
export const KMETA = {
  k01: car(0.3, 0.3, 1.24), k02: car(0.5, 0.27, 1.24), k03: car(0.2, 0.3, 1.24), k04: car(0.13, 0.3, 1.24), k05: car(0.3, 0.27, 1.24),
  k06: car(0, 0.42, 1.26), k07: car(0.46, 0.66, 1.14), k08: car(0.16, 0.3, 1.24), k09: car(0.24, 0.5, 1.2), k10: car(0.42, 0.28, 1.22),
  k11: car(0.3, 0.26, 1.24), k12: car(0.24, 0.3, 1.22), k13: car(0.44, 0.28, 1.2), k14: car(0.11, 0.42, 1.24), k15: bike(0.2, 0.42, 1.08),
  k16: bike(0.18, 0.56, 1.1), k17: car(0.46, 0.24, 1.2), k18: car(0.5, 0.36, 1.2), k19: car(0.36, 0.44, 1.24), k20: car(0.28, 0.28, 1.22),
  k21: car(0.28, 0.32, 1.24), k22: car(0.34, 0.36, 1.22), k23: car(0.22, 0.3, 1.22), k24: car(0.3, 0.28, 1.2), k25: car(0.24, 0.26, 1.24),
  k26: car(0.3, 0.34, 1.24), k27: car(0.36, 0.28, 1.2), k28: car(0.24, 0.3, 1.22),
};
// 파츠 자리 (기본값 + 카트별 다른 점)
//   engine 엔진 바닥 가운데와 크기 · pet 펫이 앉는 받침 · hook 풍선 끈을 묶는 고리 · rider.js 는 쓰지 않아도 됨
const BASE = { engine: [0, 0.34, 0.8], es: 1, pet: [0.55, 0.43, 0.04], hook: [-0.62, 0.52, 1.06] };
const OWN = {
  k15: { engine: [0, 0.3, 0.06], es: 0.8, pet: [0, 0.74, 0.74], hook: [-0.1, 0.72, 0.98] }, k16: { engine: [0, 0.3, 0.06], es: 0.8, pet: [0, 0.74, 0.74], hook: [-0.1, 0.72, 0.98] },
};
export function mountsOf(id) { const m = KMETA[id] || KMETA.k01, t = m.Booster_L_Glow; return { ...BASE, ...OWN[id], seat: m.Seat_Cushion, wheel: m.Steering_Wheel, tips: t[0] ? [t, m.Booster_R_Glow] : [t] }; }
export const setMount = (id, o) => { OWN[id] = { ...OWN[id], ...o }; };
