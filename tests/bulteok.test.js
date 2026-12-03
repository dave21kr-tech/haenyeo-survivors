// 불턱 규칙 테스트. 실행: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { carveHut, insideHut, isWall, steerTarget } from "../src/bulteok-rules.js";
import { createFlatGrid, isWalkable } from "../src/grid.js";

const CFG = { radius: 2.4, wall: 0.5, gap: 1.2, around: 1.5, passBy: 1.9 };
const HUT = { x: 0, z: 0, door: 0 }; // 입구가 +z 쪽

test("돌담은 둘레에만, 입구 쪽은 뚫려 있다", () => {
  assert.equal(isWall(HUT, { x: 0, z: -2.4 }, CFG), true, "입구 반대편");
  assert.equal(isWall(HUT, { x: 2.4, z: 0 }, CFG), true, "옆");
  assert.equal(isWall(HUT, { x: 0, z: 2.4 }, CFG), false, "입구");
  assert.equal(isWall(HUT, { x: 0, z: 0 }, CFG), false, "가운데");
  assert.equal(insideHut(HUT, { x: 0.5, z: 0.5 }, CFG), true);
  assert.equal(insideHut(HUT, { x: 4, z: 0 }, CFG), false);
});

test("carveHut 은 격자에서 돌담 칸만 막는다", () => {
  const grid = createFlatGrid(10, 0.5);
  carveHut(grid, HUT, CFG);
  assert.equal(isWalkable(grid, 0, -2.4), false);
  assert.equal(isWalkable(grid, 0, 2.4), true, "입구로는 지나간다");
  assert.equal(isWalkable(grid, 0, 0), true, "안은 걸을 수 있다");
});

test("steerTarget: 해녀가 안에 있으면 바깥 적은 입구를 거쳐 온다", () => {
  const player = { x: 0, z: 0 };
  assert.deepEqual(steerTarget({ x: 0.5, z: 5 }, player, [HUT], CFG), { x: 0, z: 3.9 }, "입구 앞쪽에서는 입구 앞으로");
  assert.equal(steerTarget({ x: 0, z: 2.8 }, player, [HUT], CFG), player, "입구 바로 앞이면 해녀에게");
  const behind = steerTarget({ x: 0.3, z: -5 }, player, [HUT], CFG);
  assert.ok(Math.abs(behind.x - 3.9) < 1e-9 && Math.abs(behind.z) < 1e-9, "뒤편에서는 옆으로 돌아간다");
  assert.equal(steerTarget({ x: 9, z: 9 }, { x: 8, z: 8 }, [HUT], CFG).x, 8, "둘 다 밖이면 해녀에게 곧장");
});
