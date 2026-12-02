// 섬 위 "걸을 수 있는 땅" 격자. 칸마다 높이(땅이면 숫자, 물·나무·집이면 null)를 담는다.
// 왜 격자로: 매 프레임 좀비 수십 마리가 바닥 높이를 물어보는데, 그때마다 광선을 쏘면 느리다.
// 처음 한 번만 광선으로 재 두고, 그다음엔 표만 본다.

export function createGrid({ minX, minZ, cell, cols, rows }) {
  return { minX, minZ, cell, cols, rows, heights: new Array(cols * rows).fill(null) };
}

// 칸의 가운데 좌표
export function cellCenter(grid, col, row) {
  return { x: grid.minX + (col + 0.5) * grid.cell, z: grid.minZ + (row + 0.5) * grid.cell };
}

function indexAt(grid, x, z) {
  const col = Math.floor((x - grid.minX) / grid.cell);
  const row = Math.floor((z - grid.minZ) / grid.cell);
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return -1;
  return row * grid.cols + col;
}

// 그 자리의 땅 높이. 갈 수 없는 곳이면 null
export function heightAt(grid, x, z) {
  const i = indexAt(grid, x, z);
  return i < 0 ? null : grid.heights[i];
}

export function isWalkable(grid, x, z) {
  return heightAt(grid, x, z) !== null;
}

// from 에서 to 로 가려다 막히면, x 만 또는 z 만 움직여 벽을 타고 미끄러진다.
// 둘 다 막히면 제자리. (좀비가 나무에 걸려 멈추지 않게)
export function slideMove(grid, from, to) {
  if (isWalkable(grid, to.x, to.z)) return { x: to.x, z: to.z };
  if (isWalkable(grid, to.x, from.z)) return { x: to.x, z: from.z };
  if (isWalkable(grid, from.x, to.z)) return { x: from.x, z: to.z };
  return { x: from.x, z: from.z };
}

// center 에서 minR~maxR 떨어진 걸을 수 있는 아무 곳. tries 번 안에 못 찾으면 null
export function randomWalkableNear(grid, center, minR, maxR, rand = Math.random, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const a = rand() * Math.PI * 2;
    const r = minR + rand() * (maxR - minR);
    const x = center.x + Math.sin(a) * r;
    const z = center.z + Math.cos(a) * r;
    if (isWalkable(grid, x, z)) return { x, z };
  }
  return null;
}

// 걸을 수 있는 칸 중 가운데에 가장 가까운 곳 (해녀 시작 자리)
export function nearestWalkable(grid, x, z) {
  let best = null;
  let bestD = Infinity;
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      if (grid.heights[row * grid.cols + col] === null) continue;
      const c = cellCenter(grid, col, row);
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
  }
  return best;
}

// 물·나무·집에서 가장 멀리 떨어진 땅 칸의 가운데 (해녀 시작 자리 — 사방이 트인 곳)
// 막힌 칸 전부에서 동시에 한 칸씩 퍼져 나가며(너비 우선 탐색) 거리를 잰다.
export function mostOpenCell(grid) {
  const { cols, rows, heights } = grid;
  const dist = new Array(cols * rows).fill(-1);
  const queue = [];
  for (let i = 0; i < heights.length; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const edge = row === 0 || col === 0 || row === rows - 1 || col === cols - 1;
    if (heights[i] === null || edge) {
      dist[i] = 0;
      queue.push(i);
    }
  }
  let best = -1;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const row = Math.floor(i / cols);
    const col = i % cols;
    if (best < 0 || dist[i] > dist[best]) best = i;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = col + dc;
      const r = row + dr;
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const j = r * cols + c;
      if (dist[j] >= 0) continue;
      dist[j] = dist[i] + 1;
      queue.push(j);
    }
  }
  if (best < 0 || heights[best] === null) return null;
  return cellCenter(grid, best % cols, Math.floor(best / cols));
}

// 반지름 radius 인 둥근 평지 격자 (높이 0). 원 밖은 갈 수 없다.
// minZ 를 주면 그보다 북쪽(-z)도 갈 수 없다 — 바닷물 선에서 위가 잘린 원 모양.
// 안쪽엔 막히는 것이 하나도 없어서 좀비가 걸릴 곳이 없다.
export function createFlatGrid(radius, cell, minZ = -Infinity) {
  const cols = Math.ceil((radius * 2) / cell);
  const grid = createGrid({ minX: -radius, minZ: -radius, cell, cols, rows: cols });
  for (let row = 0; row < cols; row++) {
    for (let col = 0; col < cols; col++) {
      const c = cellCenter(grid, col, row);
      if (Math.hypot(c.x, c.z) <= radius && c.z >= minZ) grid.heights[row * cols + col] = 0;
    }
  }
  return grid;
}
