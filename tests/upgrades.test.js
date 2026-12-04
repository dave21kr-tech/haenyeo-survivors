// 레벨업 선택지 테스트. 실행: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cameraZoom, circleAngles, fanAngles, minimapView, nearestN, toMinimap } from "../src/logic.js";
import { ALL_CHOICES, applyChoice, drawChoices, isFinalPick, isMaxed, isRiding, MOVE_MAX, newBuild, WEAPONS } from "../src/upgrades.js";
import { seededRandom } from "../src/logic.js";

const STEP = { power: 0.2, moveSpeed: [0.1, 0.1, 0.5], size: 0.2, maxHp: 20, attackSpeed: 0.15, cat: 1.5 };

test("첫 레벨업(무기 없음)은 무기만 서로 다른 3개, 오래 뽑으면 네 무기가 다 나온다", () => {
  const rand = seededRandom(3);
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    const picks = drawChoices(newBuild(100), rand);
    assert.equal(new Set(picks).size, 3);
    picks.forEach((p) => (assert.ok(WEAPONS.includes(p)), seen.add(p)));
  }
  assert.deepEqual([...seen].sort(), [...WEAPONS].sort());
});

test("무기가 생긴 뒤에는 13개 중 서로 다른 3개를 고른다", () => {
  const build = applyChoice(newBuild(100), "octopus", STEP);
  const rand = seededRandom(7);
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const picks = drawChoices(build, rand);
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks).size, 3);
    picks.forEach((p) => seen.add(p));
  }
  assert.deepEqual([...seen].sort(), [...ALL_CHOICES].sort()); // 오래 뽑으면 13개가 다 나온다
});

test("무기는 겹쳐 가질 수 있다", () => {
  let b = newBuild(100);
  b = applyChoice(b, "carrot", STEP);
  b = applyChoice(b, "carrot", STEP);
  assert.equal(b.weapons.carrot, 2);
  assert.equal(b.weapons.tangerine, 0);
});

test("최고 레벨: 마지막 한 번이 최종 강화, 그 뒤로는 그 무기가 선택지에 안 나온다", () => {
  let b = newBuild(100);
  for (let i = 0; i < 4; i++) b = applyChoice(b, "carrot", STEP, 5);
  assert.equal(isFinalPick(b, "carrot", 5), true);
  assert.equal(isFinalPick(b, "tangerine", 5), false);
  assert.equal(isFinalPick(b, "power", 5), false);
  b = applyChoice(b, "carrot", STEP, 5);
  assert.equal(isMaxed(b, "carrot", 5), true);
  assert.equal(applyChoice(b, "carrot", STEP, 5).weapons.carrot, 5, "최고 레벨을 넘지 않는다");
  const rand = seededRandom(3);
  for (let i = 0; i < 100; i++) assert.ok(!drawChoices(b, rand, 3, 5).includes("carrot"));
});

test("능력 선택은 정해진 만큼 오르고 원래 빌드는 그대로", () => {
  const b = newBuild(100);
  const up = applyChoice(applyChoice(b, "maxHp", STEP), "attackSpeed", STEP);
  assert.equal(up.maxHp, 120);
  assert.equal(up.attackSpeed, 1.15);
  assert.equal(b.maxHp, 100);
  assert.throws(() => applyChoice(b, "없는것", STEP));
});

test("nearestN 은 사거리 안에서 가까운 순으로 n 개", () => {
  const list = [{ x: 5, z: 0 }, { x: 1, z: 0 }, { x: 20, z: 0 }, { x: 3, z: 0 }];
  assert.deepEqual(nearestN({ x: 0, z: 0 }, list, 2, 10), [list[1], list[3]]);
  assert.equal(nearestN({ x: 0, z: 0 }, list, 9, 10).length, 3);
});

test("circleAngles 는 한 바퀴를 고르게 나눈다", () => {
  const a = circleAngles(4, 1);
  assert.deepEqual(a.map((x) => +(x - 1).toFixed(6)), [0, +(Math.PI / 2).toFixed(6), +Math.PI.toFixed(6), +((Math.PI * 3) / 2).toFixed(6)]);
});

test("미니맵: 가운데는 한가운데, 북쪽(-z)은 위, 가장자리는 여백 안", () => {
  const view = minimapView(160, 40, 4);
  assert.deepEqual(toMinimap({ x: 0, z: 0 }, view), { x: 80, y: 80 });
  assert.equal(toMinimap({ x: 0, z: -40 }, view).y, 4);
  assert.equal(toMinimap({ x: 40, z: 0 }, view).x, 156);
});

test("fanAngles 는 가운데를 중심으로 고르게 벌린다", () => {
  assert.deepEqual(fanAngles(1, 0.5, 0.2), [0.5]);
  const three = fanAngles(3, 0, 0.2);
  assert.ok(Math.abs(three[0] + 0.2) < 1e-9 && three[1] === 0 && Math.abs(three[2] - 0.2) < 1e-9);
});

test("cameraZoom: 가로 화면은 그대로, 세로 화면은 물리되 max 를 넘지 않는다", () => {
  assert.equal(cameraZoom(16 / 9, 1.6), 1);
  assert.equal(cameraZoom(0.8, 1.6), 1.25);
  assert.equal(cameraZoom(0.45, 1.6), 1.6);
});

test("무기를 3종류 가지면 새 무기는 선택지에 안 나오고, 가진 무기는 계속 나온다", () => {
  let b = newBuild(100);
  for (const id of ["tangerine", "octopus", "carrot"]) b = applyChoice(b, id, STEP);
  const rand = seededRandom(9);
  const seen = new Set();
  for (let i = 0; i < 300; i++) drawChoices(b, rand, 3, 5, 3).forEach((p) => seen.add(p));
  assert.ok(!seen.has("pig") && !seen.has("urchin") && !seen.has("hareubang") && !seen.has("galchi"));
  assert.ok(seen.has("tangerine") && seen.has("octopus") && seen.has("carrot"));
  // 2종류만 가졌으면 새 무기도 나온다
  const two = applyChoice(applyChoice(newBuild(100), "tangerine", STEP), "octopus", STEP);
  const seen2 = new Set();
  for (let i = 0; i < 300; i++) drawChoices(two, rand, 3, 5, 3).forEach((p) => seen2.add(p));
  assert.ok(seen2.has("pig") && seen2.has("carrot"));
});

test("길고양이: 고르면 초당 회복량이 생기고, 그 뒤로는 선택지에 안 나온다", () => {
  let b = applyChoice(newBuild(100), "tangerine", STEP);
  assert.equal(b.cat, 0);
  const rand = seededRandom(4);
  const seen = new Set();
  for (let i = 0; i < 300; i++) drawChoices(b, rand, 3, 5, 3).forEach((p) => seen.add(p));
  assert.ok(seen.has("cat"));
  b = applyChoice(b, "cat", STEP);
  assert.equal(b.cat, 1.5);
  assert.equal(isFinalPick(newBuild(), "cat", 5), true); // 한 번뿐인 패시브라 카드가 빛난다
  assert.equal(isFinalPick(b, "cat", 5), false);
  for (let i = 0; i < 300; i++) assert.ok(!drawChoices(b, rand, 3, 5, 3).includes("cat"));
});

test("이동 속도: 10% → 10% → 50% 로 세 번만 오르고, 마지막에는 제주마를 탄다", () => {
  let b = { ...newBuild(100), weapons: { ...newBuild(100).weapons, tangerine: 1 } };
  assert.equal(STEP.moveSpeed.length, MOVE_MAX); // 단계 수와 오르는 양 개수가 맞아야 한다
  assert.equal(isFinalPick(b, "moveSpeed", 5), false);
  b = applyChoice(b, "moveSpeed", STEP);
  b = applyChoice(b, "moveSpeed", STEP);
  assert.ok(Math.abs(b.moveSpeed - 1.2) < 1e-9);
  assert.equal(isRiding(b), false);
  assert.equal(isFinalPick(b, "moveSpeed", 5), true); // 다음이 마지막이라 카드가 빛난다
  b = applyChoice(b, "moveSpeed", STEP);
  assert.ok(Math.abs(b.moveSpeed - 1.7) < 1e-9);
  assert.equal(isRiding(b), true);
  assert.equal(isMaxed(b, "moveSpeed", 5), true);
  assert.equal(applyChoice(b, "moveSpeed", STEP), b); // 더 골라도 그대로
  for (let i = 0; i < 50; i++) assert.ok(!drawChoices(b, Math.random, 3, 5).includes("moveSpeed"));
});
