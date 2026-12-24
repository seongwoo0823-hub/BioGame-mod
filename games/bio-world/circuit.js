// 바이오 월드 · 4단계 신경 회로
// 신호원: 감각 스위치(켜짐), 압력 감지판(눌림) → 바로 옆 신경 섬유선에 세기 8
// 신경 섬유선: 이웃 섬유선으로 1씩 약해지며 전달 (옆·한 칸 위아래 대각선)
// 시냅스 블록: 뒤쪽 입력 → 지연(1~4틱) 뒤 앞쪽으로 세기 8 (한 방향만)
// 받는 장치: 신경 램프, 세포막 문, 근육 블록(밀기), 가시 발사기(신호가 켜질 때 한 번 쏘기)
import {BLOCKS, isLiquid} from './blocks.js';

const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const opposite = f => f ^ 1;
const WIRE = id => id === 37 || id === 38;
const SOURCE = id => id === 40 || id === 42;
const NOPUSH = new Set([5, 10, 11, 24, 25, 26, 34, 36, 43, 44, 45, 46, 47, 52, 62, 63, 64]);

// api: {world, tiles, tkey, occupied(x,y,z), setBlock(x,y,z,id), fire(x,y,z,f), sfx(name), pushEntities(cells, dir)}
export function makeCircuit(api) {
  const W = () => api.world;
  let acc = 0;
  const parse = k => k.split(',').map(Number);
  const get = (x, y, z) => W().get(x, y, z);
  const face = (x, y, z) => { const f = W().faceOf(x, y, z); return f < 0 ? 0 : f; };
  function tick(dt) {
    acc += dt; if (acc < .1) return; acc = 0;
    const world = W(), devs = world.devs, pow = new Map(), synOut = new Set(), list = [];
    for (const k of devs) { const [x, y, z] = parse(k); if (!world.chunk(x, z)) continue; if (api.mine && !api.mine(x, z)) continue; const id = get(x, y, z); if (id === 63) continue; if (!BLOCKS[id] || !(id >= 37 && id <= 52)) { if (world.chunk(x, z)) devs.delete(k); continue; } list.push([k, x, y, z, id]); }
    // 압력 감지판
    for (const d of list) { const [, x, y, z, id] = d; if (id === 41 || id === 42) { const on = api.occupied(x, y, z); if (on !== (id === 42)) { api.setBlock(x, y, z, on ? 42 : 41); d[4] = on ? 42 : 41; api.sfx('click'); } } }
    // 시냅스 출력 칸
    for (const [, x, y, z, id] of list) if (id === 44) { const [dx, dy, dz] = DIRS[face(x, y, z)]; synOut.add((x + dx) + ',' + (y + dy) + ',' + (z + dz)); }
    // 신호 퍼뜨리기
    const q = [];
    const seed = (k, v) => { if ((pow.get(k) || 0) < v) { pow.set(k, v); q.push(k); } };
    for (const [, x, y, z, id] of list) {
      if (SOURCE(id)) for (const [dx, dy, dz] of DIRS) { if (WIRE(get(x + dx, y + dy, z + dz))) seed((x + dx) + ',' + (y + dy) + ',' + (z + dz), 8); }
      if (WIRE(id) && synOut.has(x + ',' + y + ',' + z)) seed(x + ',' + y + ',' + z, 8);
    }
    let guard = 0;
    while (q.length && guard++ < 5000) {
      const k = q.shift(), v = pow.get(k); if (v <= 1) continue; const [x, y, z] = parse(k);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) {
        const nx = x + dx, ny = y + dy, nz = z + dz; if (!WIRE(get(nx, ny, nz))) continue;
        if (dy === 1 && BLOCKS[get(x, y + 1, z)]?.kind === 'solid') continue; // 위가 막히면 못 올라가요
        if (dy === -1 && BLOCKS[get(nx, y, nz)]?.kind === 'solid') continue;
        seed(nx + ',' + ny + ',' + nz, v - 1);
      }
      for (const dy of [1, -1]) if (WIRE(get(x, y + dy, z))) seed(x + ',' + (y + dy) + ',' + z, v - 1);
    }
    const srcAt = (x, y, z) => SOURCE(get(x, y, z));
    const poweredCell = (x, y, z) => { // 이 칸이 신호를 받는지
      if (synOut.has(x + ',' + y + ',' + z)) return true;
      for (const [dx, dy, dz] of DIRS) { const nx = x + dx, ny = y + dy, nz = z + dz, k = nx + ',' + ny + ',' + nz; if ((pow.get(k) || 0) > 0 || srcAt(nx, ny, nz)) return true; }
      return false;
    };
    for (const [k, x, y, z, id] of list) {
      if (WIRE(id)) { const on = (pow.get(k) || 0) > 0; if (on !== (id === 38)) api.setBlock(x, y, z, on ? 38 : 37); continue; }
      const t = api.tiles[k] || (api.tiles[k] = {});
      if (id === 43 || id === 44) {
        const f = face(x, y, z), [dx, dy, dz] = DIRS[opposite(f)], bx = x + dx, by = y + dy, bz = z + dz, bk = bx + ',' + by + ',' + bz;
        const input = (pow.get(bk) || 0) > 0 || srcAt(bx, by, bz) || synOut.has(x + ',' + y + ',' + z);
        const want = input, on = id === 44;
        if (want !== on) { t.cnt = (t.cnt || 0) + 1; if (t.cnt >= (t.delay || 1)) { t.cnt = 0; api.setBlock(x, y, z, want ? 44 : 43); } } else t.cnt = 0;
        continue;
      }
      const p = poweredCell(x, y, z);
      if (id === 48 || id === 49) { if (p !== (id === 49)) api.setBlock(x, y, z, p ? 49 : 48); }
      else if (id === 50 || id === 51) {
        const other = get(x, y + 1, z) === 50 || get(x, y + 1, z) === 51 ? [x, y + 1, z] : get(x, y - 1, z) === 50 || get(x, y - 1, z) === 51 ? [x, y - 1, z] : null;
        const pp = p || (other && poweredCell(...other));
        if (pp && !t.pw) { t.pw = 1; setDoor(x, y, z, true); }
        else if (!pp && t.pw) { t.pw = 0; setDoor(x, y, z, false); }
      }
      else if (id === 45 || id === 46) { if (p && id === 45) extend(x, y, z); else if (!p && id === 46) retract(x, y, z); }
      else if (id === 52) { if (p && !t.on) api.fire(x, y, z, face(x, y, z)); t.on = p ? 1 : 0; }
    }
  }
  function setDoor(x, y, z, open) {
    const id = open ? 51 : 50; let any = false;
    for (const yy of [y - 1, y, y + 1]) { const c = get(x, yy, z); if ((c === 50 || c === 51) && c !== id) { api.setBlock(x, yy, z, id); any = true; } }
    if (any) api.sfx('door');
  }
  function toggleDoor(x, y, z) { setDoor(x, y, z, get(x, y, z) === 50); }
  function extend(x, y, z) {
    const f = face(x, y, z), [dx, dy, dz] = DIRS[f], cells = [];
    let cx = x + dx, cy = y + dy, cz = z + dz;
    for (let n = 0; n <= 12; n++) {
      const id = get(cx, cy, cz), b = BLOCKS[id];
      if (!id || isLiquid(id) || b.kind === 'plant' || b.kind === 'flat') break;
      if (NOPUSH.has(id) || b.h === Infinity || n === 12) return false;
      cells.push([cx, cy, cz, id]); cx += dx; cy += dy; cz += dz;
    }
    if (cy < 1 || cy > 126) return false;
    const end = get(cx, cy, cz); if (end && (BLOCKS[end].kind === 'plant' || BLOCKS[end].kind === 'flat')) api.setBlock(cx, cy, cz, 0);
    for (let i = cells.length - 1; i >= 0; i--) { const [px, py, pz, id] = cells[i]; api.setBlock(px + dx, py + dy, pz + dz, id); }
    api.setBlock(x + dx, y + dy, z + dz, 47); api.tiles[(x + dx) + ',' + (y + dy) + ',' + (z + dz)] = {type: 'arm', of: x + ',' + y + ',' + z};
    api.setBlock(x, y, z, 46); api.sfx('muscle');
    api.pushEntities([[x + dx, y + dy, z + dz], ...cells.map(([px, py, pz]) => [px + dx, py + dy, pz + dz])], [dx, dy, dz]);
    return true;
  }
  function retract(x, y, z) {
    const f = face(x, y, z), [dx, dy, dz] = DIRS[f], ax = x + dx, ay = y + dy, az = z + dz;
    if (get(ax, ay, az) === 47) { api.setBlock(ax, ay, az, 0); delete api.tiles[ax + ',' + ay + ',' + az]; }
    api.setBlock(x, y, z, 45); api.sfx('muscle');
  }
  return {tick, toggleDoor, extend, retract, DIRS};
}
