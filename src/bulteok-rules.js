// 불턱 규칙 (순수 함수). 불턱 = 해녀들이 모닥불을 피워 몸을 녹이는, 돌담을 둥글게 두른 자리.
// 입구가 한쪽에만 있어서, 안에 들어가면 회복은 되지만 좀비가 그 입구로 몰려와 갇힐 수 있다.
// hut = { x, z, door } — door 는 입구가 난 방향(각도, +z 가 0). cfg = config.js 의 GAME.bulteok
import { wrapAngle } from "./logic.js";

const dirOf = (a) => ({ x: Math.sin(a), z: Math.cos(a) });

// 돌담 안쪽인가 (담 두께 안쪽까지)
export function insideHut(hut, p, cfg) {
  return Math.hypot(p.x - hut.x, p.z - hut.z) < cfg.radius - cfg.wall / 2;
}

// 이 자리가 돌담인가: 둘레 띠 안이면서 입구 쪽(door ± gap/2)이 아닌 곳
export function isWall(hut, p, cfg) {
  const d = Math.hypot(p.x - hut.x, p.z - hut.z);
  if (Math.abs(d - cfg.radius) > cfg.wall / 2) return false;
  const a = Math.atan2(p.x - hut.x, p.z - hut.z);
  return Math.abs(wrapAngle(a - hut.door)) > cfg.gap / 2;
}

// 걷기 격자에서 돌담 칸을 막는다 (grid.js 의 격자를 직접 고친다)
export function carveHut(grid, hut, cfg) {
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const p = { x: grid.minX + (col + 0.5) * grid.cell, z: grid.minZ + (row + 0.5) * grid.cell };
      if (isWall(hut, p, cfg)) grid.heights[row * grid.cols + col] = null;
    }
  }
}

// 불턱 입구 바깥 한 점 (안에서 out 만큼 밖으로)
export const doorPoint = (hut, cfg, out) => {
  const d = dirOf(hut.door);
  return { x: hut.x + d.x * (cfg.radius + out), z: hut.z + d.z * (cfg.radius + out) };
};

// 적이 해녀에게 가려고 향할 자리. 길찾기 없이 걸어오는 적이 돌담에 막혀 멈추지 않게,
// 해녀와 적 중 하나만 불턱 안에 있으면 입구를 거쳐 가게 한다.
//  - 입구 바로 앞이면 → 해녀에게 (입구를 지나간다)
//  - 바깥에서 입구 반대편이면 → 담을 돌아 옆으로 (담에 붙어 멈추지 않게)
//  - 그 밖에는 → 입구 앞
export function steerTarget(e, player, huts, cfg) {
  for (const hut of huts) {
    const eIn = insideHut(hut, e, cfg);
    const pIn = insideHut(hut, player, cfg);
    if (eIn === pIn) continue;
    const gate = doorPoint(hut, cfg, 0);
    if (Math.hypot(e.x - gate.x, e.z - gate.z) < cfg.passBy) return player;
    if (eIn) return doorPoint(hut, cfg, -0.6); // 안에서 나갈 때: 입구 안쪽으로
    const a = Math.atan2(e.x - hut.x, e.z - hut.z);
    const off = wrapAngle(a - hut.door);
    if (Math.abs(off) > Math.PI / 2) {
      // 입구 반대편: 입구 쪽으로 90° 돌아간 옆자리로
      const side = hut.door + Math.sign(off || 1) * (Math.PI / 2);
      const d = dirOf(side);
      return { x: hut.x + d.x * (cfg.radius + cfg.around), z: hut.z + d.z * (cfg.radius + cfg.around) };
    }
    return doorPoint(hut, cfg, cfg.around);
  }
  return player;
}
