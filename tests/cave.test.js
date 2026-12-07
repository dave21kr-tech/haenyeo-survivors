// 2챕터 폭포 동굴 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { atEntrance, caveStart, createCaveGrid, insideCave, torchRadius, wallPoint } from "../src/cave-rules.js";
import { isWalkable } from "../src/grid.js";
import { GAME } from "../src/config.js";

const CAVE = GAME.cave;

test("바닥은 남북으로 길쭉한 타원", () => {
  assert.ok(CAVE.halfD > CAVE.halfW * 1.5);
  assert.ok(insideCave(0, CAVE.halfD - 0.5, CAVE)); // 남쪽 끝
  assert.ok(insideCave(CAVE.halfW - 0.5, 0, CAVE)); // 동쪽 끝
  assert.ok(!insideCave(CAVE.halfW + 0.5, 0, CAVE));
  assert.ok(!insideCave(CAVE.halfW - 1, CAVE.halfD - 1, CAVE)); // 모서리는 벽 밖
  assert.ok(!insideCave(0, CAVE.halfD - 1, CAVE, 2)); // 좁혀 보면 밖
});

test("넓이는 1챕터 맵의 약 40%", () => {
  const cellArea = (g) => g.heights.filter((h) => h !== null).length * g.cell * g.cell;
  const cave = cellArea(createCaveGrid(CAVE));
  // 1챕터: 반지름 radius 동그라미에서 바닷물(waterZ+0.3)보다 북쪽을 뺀 땅 (jeju-map.js 의 createFlatGrid)
  const R = GAME.map.radius;
  const minZ = -GAME.map.shore + 0.3;
  let jeju = 0;
  for (let x = -R; x < R; x += 0.5) for (let z = -R; z < R; z += 0.5) if (Math.hypot(x + 0.25, z + 0.25) <= R && z + 0.25 >= minZ) jeju += 0.25;
  const ratio = cave / jeju;
  assert.ok(ratio > 0.37 && ratio < 0.43, `넓이 비율 ${ratio.toFixed(2)}`);
});

test("격자: 타원 안만 걸을 수 있다", () => {
  const g = createCaveGrid(CAVE);
  assert.ok(isWalkable(g, 0, 0));
  assert.ok(isWalkable(g, 0, CAVE.halfD - 0.6));
  assert.ok(!isWalkable(g, CAVE.halfW - 0.5, CAVE.halfD - 0.5));
  assert.ok(!isWalkable(g, 0, CAVE.halfD + 1));
});

test("횃불 둘레: 1분마다 넓어지고 7분이면 동굴 어디서든 끝까지 닿는다", () => {
  const T = CAVE.torch;
  assert.equal(torchRadius(0, T), T.radius.start);
  assert.equal(torchRadius(59.9, T), T.radius.start);
  assert.equal(torchRadius(60, T), T.radius.start + T.radius.perMinute);
  assert.ok(torchRadius(6 * 60, T) < T.radius.max);
  assert.equal(torchRadius(7 * 60, T), T.radius.max);
  assert.equal(torchRadius(60 * 30, T), T.radius.max); // 더 넓어지지 않는다
  // 동굴 한쪽 끝에서 반대쪽 끝까지 = 남북 지름. 7분 둘레가 그보다 넓어야 동굴 전체가 밝다
  assert.ok(T.radius.max > CAVE.halfD * 2 + 5);
});

test("벽 자리와 남쪽 입구", () => {
  const s = wallPoint(0, CAVE, 1);
  assert.ok(Math.abs(s.x) < 1e-9 && Math.abs(s.z - (CAVE.halfD + 1)) < 1e-9); // 각도 0 = 남쪽
  assert.ok(atEntrance(0, CAVE));
  assert.ok(atEntrance(Math.PI * 2 - 0.05, CAVE));
  assert.ok(!atEntrance(Math.PI, CAVE)); // 북쪽은 막혀 있다
  assert.ok(!atEntrance(Math.PI / 2, CAVE));
});

test("2챕터는 동굴 입구(남쪽 끝) 바로 안쪽에서 시작한다", () => {
  const p = caveStart(CAVE);
  assert.ok(isWalkable(createCaveGrid(CAVE), p.x, p.z));
  assert.ok(p.z > CAVE.halfD * 0.8, "남쪽 끝 가까이");
  assert.equal(p.x, 0);
});
