// 부엉이 무리 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { flockFormation, flocksDue } from "../src/owl-flock.js";

const CFG = { starts: [0, 1, 2, 1, 1], every: [0, 0, 0, 30, 20], startGap: 6, lines: 3, perLine: 8, gap: 1.1, lineGap: 1.4, from: 22 };
// 스테이지 처음 t 초 동안 무리가 몇 번 오나 (프레임마다 나눠 세어도 같은지 함께 본다)
const countUntil = (stage, t, dt = 1 / 60) => {
  let n = 0;
  for (let s = 0; s < t; s += dt) n += flocksDue(stage, s, s + dt, CFG);
  return n;
};

test("1스테이지는 없고, 2스테이지 시작에 1번, 3스테이지 시작에 2번", () => {
  assert.equal(countUntil(1, 120), 0);
  assert.equal(countUntil(2, 120), 1);
  assert.equal(countUntil(3, 120), 2);
  assert.equal(flocksDue(2, 0, 0.016, CFG), 1); // 스테이지 첫 프레임에 바로
  assert.equal(flocksDue(3, 5.99, 6.01, CFG), 1); // 둘째 무리는 6초 뒤
});

test("4스테이지는 시작에 1번 + 30초마다, 5스테이지는 시작에 1번 + 20초마다", () => {
  assert.equal(countUntil(4, 119), 4); // 0 · 30 · 60 · 90
  assert.equal(countUntil(5, 119), 6); // 0 · 20 · 40 · 60 · 80 · 100
  assert.equal(flocksDue(5, 19.99, 20.01, CFG), 1);
  assert.equal(flocksDue(9, 0, 0.01, CFG), 1); // 표보다 높은 스테이지는 마지막 칸
});

test("대형: 3줄 × 8마리, 모두 같은 방향으로 해녀 옆을 지나간다", () => {
  const f = flockFormation({ x: 5, z: -3 }, Math.PI / 2, 0, CFG); // +x 쪽으로
  assert.equal(f.birds.length, 24);
  assert.ok(Math.abs(f.dir.x - 1) < 1e-9 && Math.abs(f.dir.z) < 1e-9);
  // 모두 해녀 뒤쪽(-x)에서 출발하고, 줄은 z 로 1.4 씩 떨어져 있다
  assert.ok(f.birds.every((b) => b.x < 5 - 20));
  const zs = [...new Set(f.birds.map((b) => b.z.toFixed(3)))].map(Number).sort((a, b) => a - b);
  assert.deepEqual(zs, [-4.4, -3, -1.6]);
  // 맨 뒤 부엉이도 해녀를 지나쳐 사라질 만큼 날아간다
  const lastBack = Math.max(...f.birds.map((b) => 5 - b.x));
  assert.ok(f.travel > lastBack + 10);
});
