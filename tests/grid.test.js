// 땅 격자와 동작 옮기기 테스트. 실행: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createFlatGrid, createGrid, heightAt, isWalkable, mostOpenCell, nearestWalkable, randomWalkableNear, slideMove } from "../src/grid.js";
import { boneKey, retargetTrackNames } from "../src/retarget.js";

// 4×4 칸(한 칸 1m), 가운데 2×2 만 땅이고 그중 (2,1) 칸은 나무
function smallIsland() {
  const g = createGrid({ minX: 0, minZ: 0, cell: 1, cols: 4, rows: 4 });
  for (const [c, r] of [[1, 1], [1, 2], [2, 2]]) g.heights[r * 4 + c] = 5;
  return g;
}

test("heightAt 은 땅이면 높이, 물·밖이면 null", () => {
  const g = smallIsland();
  assert.equal(heightAt(g, 1.5, 1.5), 5);
  assert.equal(heightAt(g, 0.5, 0.5), null);
  assert.equal(heightAt(g, -3, 1), null);
  assert.equal(isWalkable(g, 2.5, 1.5), false, "나무 칸");
});

test("slideMove 는 막히면 한쪽 축으로만 미끄러진다", () => {
  const g = smallIsland();
  assert.deepEqual(slideMove(g, { x: 1.5, z: 1.5 }, { x: 1.8, z: 1.8 }), { x: 1.8, z: 1.8 });
  // 오른쪽(나무 칸)으로 대각선 → x 는 막히고 z 로만 움직임
  assert.deepEqual(slideMove(g, { x: 1.5, z: 1.5 }, { x: 2.5, z: 1.8 }), { x: 1.5, z: 1.8 });
  // 사방이 막히면 제자리
  assert.deepEqual(slideMove(g, { x: 1.5, z: 1.5 }, { x: 0.5, z: 0.5 }), { x: 1.5, z: 1.5 });
});

test("randomWalkableNear 는 땅만 고르고, 없으면 null", () => {
  const g = smallIsland();
  let i = 0;
  const seq = [0.1, 0.2, 0.6, 0.0, 0.3, 0.9, 0.5, 0.5];
  const p = randomWalkableNear(g, { x: 1.5, z: 1.5 }, 0, 1.2, () => seq[i++ % seq.length]);
  assert.ok(p && isWalkable(g, p.x, p.z));
  assert.equal(randomWalkableNear(g, { x: 1.5, z: 1.5 }, 50, 60, Math.random, 10), null);
});

test("nearestWalkable 은 가장 가까운 땅 칸의 가운데", () => {
  assert.deepEqual(nearestWalkable(smallIsland(), 0, 0), { x: 1.5, z: 1.5 });
});

test("mostOpenCell 은 막힌 곳에서 가장 먼 땅", () => {
  // 7×7 이 모두 땅이고 가장자리만 물 → 한가운데 (3,3)
  const g = createGrid({ minX: 0, minZ: 0, cell: 1, cols: 7, rows: 7 });
  for (let r = 1; r < 6; r++) for (let c = 1; c < 6; c++) g.heights[r * 7 + c] = 1;
  assert.deepEqual(mostOpenCell(g), { x: 3.5, z: 3.5 });
  // 가운데에 나무를 두면 그 옆 어딘가로 (나무 칸은 아님)
  g.heights[3 * 7 + 3] = null;
  const p = mostOpenCell(g);
  assert.ok(isWalkable(g, p.x, p.z));
  assert.equal(mostOpenCell(createGrid({ minX: 0, minZ: 0, cell: 1, cols: 3, rows: 3 })), null);
});

test("createFlatGrid 는 원 안은 높이 0 평지, 원 밖은 막힘", () => {
  const g = createFlatGrid(10, 0.5);
  assert.equal(heightAt(g, 0, 0), 0);
  assert.equal(heightAt(g, 9.5, 0), 0);
  assert.equal(isWalkable(g, 9, 9), false, "모서리는 원 밖");
  assert.equal(isWalkable(g, 0, 10.5), false);
});

test("createFlatGrid 에 minZ 를 주면 그 북쪽(-z)이 잘린다", () => {
  const g = createFlatGrid(10, 0.5, -6);
  assert.equal(isWalkable(g, 0, -5.8), true, "물가 바로 앞");
  assert.equal(isWalkable(g, 0, -6.3), false, "바다");
  assert.equal(isWalkable(g, 0, 9.5), true, "남쪽은 원 그대로");
});

test("boneKey 는 좀비 번호와 뒷번호를 뗀다", () => {
  assert.equal(boneKey("bip_L_Foot007_0304"), "bip_L_Foot");
  assert.equal(boneKey("bip_L_Foot_033"), "bip_L_Foot");
  assert.equal(boneKey("bip_L_Finger01_016"), "bip_L_Finger01");
  assert.equal(boneKey("bip_L_Finger01007_0310"), "bip_L_Finger01");
});

test("retargetTrackNames 는 회전 트랙만, 짝 있는 뼈만 옮긴다", () => {
  const tracks = [
    { name: "bip_Pelvis007_0290.position" },
    { name: "bip_Pelvis007_0290.quaternion" },
    { name: "bip_Tail007_0999.quaternion" },
  ];
  const out = retargetTrackNames(tracks, ["bip_Pelvis_03", "bip_Head_07"]);
  assert.deepEqual(out.map((o) => o.name), ["bip_Pelvis_03.quaternion"]);
  assert.equal(out[0].track, tracks[1]);
});
