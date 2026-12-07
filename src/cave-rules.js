// 2챕터 폭포 동굴의 규칙 (순수 함수 — 화면 없이 테스트한다). 숫자는 config.js 의 GAME.cave.
// 바닥은 남북으로 길쭉한 타원. 남쪽(화면 아래) 끝에 입구가 있고, 북쪽 안쪽은 깊고 어둡다.
import { cellCenter, createGrid } from "./grid.js";

// (x, z) 가 걸을 수 있는 동굴 바닥 안인가. margin 만큼 안쪽으로 좁혀 볼 수 있다
export function insideCave(x, z, cave, margin = 0) {
  const a = cave.halfW - margin;
  const b = cave.halfD - margin;
  return a > 0 && b > 0 && (x / a) ** 2 + (z / b) ** 2 <= 1;
}

// 동굴 바닥 격자 (grid.js 와 같은 모양 — 적·해녀가 그대로 쓴다)
export function createCaveGrid(cave) {
  const cols = Math.ceil((cave.halfW * 2) / cave.cell);
  const rows = Math.ceil((cave.halfD * 2) / cave.cell);
  const grid = createGrid({ minX: -cave.halfW, minZ: -cave.halfD, cell: cave.cell, cols, rows });
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const c = cellCenter(grid, col, row);
      if (insideCave(c.x, c.z, cave)) grid.heights[row * cols + col] = 0;
    }
  }
  return grid;
}

// 들어와서 t 초가 지났을 때 해녀 횃불이 밝히는 둘레의 반지름. 1분이 지날 때마다 한 칸씩 넓어진다
export function torchRadius(t, torch) {
  const { start, perMinute, max } = torch.radius;
  return Math.min(max, start + Math.floor(Math.max(0, t) / 60) * perMinute);
}

// 2챕터 시작 자리: 남쪽 입구 바로 안쪽 (벽에서 startIn 만큼 들어온 곳)
export function caveStart(cave) {
  return { x: 0, z: cave.halfD - cave.startIn };
}

// 타원 둘레 각도 a(0 = 남쪽 입구, 시계 반대)의 벽 자리. out 만큼 바깥으로
export function wallPoint(a, cave, out = 0) {
  return { x: Math.sin(a) * (cave.halfW + out), z: Math.cos(a) * (cave.halfD + out) };
}

// 입구(남쪽) 쪽인가: 각도 a 가 남쪽에서 입구 너비의 절반 안쪽이면 벽을 세우지 않는다
export function atEntrance(a, cave) {
  const d = Math.atan2(Math.sin(a), Math.cos(a)); // -π~π 로
  return Math.abs(d) < cave.entrance / 2;
}
