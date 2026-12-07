// 2챕터 원혼 등장 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { BUFFS, ghostInterval, ghostKind, ghostTick, healBy, pickBuff, poweredBuild } from "../src/ghost-rules.js";
import { GAME } from "../src/config.js";

const G = GAME.chapter2.ghosts;
const AT = GAME.chapter2.dragonAt;

test("간격: 2분 전엔 없고, 40초에서 시작해 점점 짧아지다가 용부터는 2초", () => {
  assert.equal(ghostInterval(119.9, G, AT), null);
  assert.equal(ghostInterval(120, G, AT), 40);
  assert.ok(ghostInterval(270, G, AT) < 40 && ghostInterval(270, G, AT) > 2);
  assert.ok(ghostInterval(300, G, AT) < ghostInterval(200, G, AT));
  assert.equal(ghostInterval(AT, G, AT), 2);
  assert.equal(ghostInterval(AT + 100, G, AT), 2);
});

test("프레임마다 세면: 2분에 첫 원혼, 잦아지고, 용 뒤엔 2초에 하나", () => {
  const times = [];
  let timer = 0;
  const dt = 1 / 30;
  for (let t = 0; t < AT + 60; t += dt) {
    const r = ghostTick(timer, t, dt, G, AT);
    timer = r.timer;
    for (let i = 0; i < r.spawn; i++) times.push(t);
  }
  assert.ok(Math.abs(times[0] - 120) < 0.05, `첫 원혼 ${times[0]}`);
  assert.ok(times[1] - times[0] > 30, "두 번째는 40초 가까이 뒤");
  const before = times.filter((t) => t < AT);
  const gaps = before.slice(1).map((t, i) => t - before[i]);
  assert.ok(gaps.at(-1) < gaps[0] / 3, "용 직전엔 훨씬 잦다");
  const after = times.filter((t) => t >= AT + 1 && t < AT + 59);
  assert.ok(after.length >= 27 && after.length <= 30, `용 뒤 58초에 ${after.length}마리`);
});

test("아이·어른 나누기", () => {
  assert.equal(ghostKind(() => 0.1, G), "child");
  assert.equal(ghostKind(() => 0.9, G), "adult");
});

test("원혼 몸: 고른 뼈에 절반 넘게 붙은 삼각형만 지운다 (머리·다리)", async () => {
  const { withoutBones } = await import("../src/ghost-kit.js");
  // 꼭짓점 0~2: 머리(뼈 5), 3: 목(뼈 4 0.6 + 뼈 5 0.4), 4: 몸(뼈 1)
  const skinIndex = [5, 0, 0, 0, 5, 0, 0, 0, 5, 4, 0, 0, 4, 5, 0, 0, 1, 0, 0, 0];
  const skinWeight = [1, 0, 0, 0, 1, 0, 0, 0, 0.7, 0.3, 0, 0, 0.6, 0.4, 0, 0, 1, 0, 0, 0];
  const index = [0, 1, 2, 1, 2, 3, 2, 3, 4];
  const { keep, removed } = withoutBones(index, skinIndex, skinWeight, new Set([5]));
  // 뼈 4·5 를 함께 지우면 목도 빠진다
  assert.deepEqual(withoutBones(index, skinIndex, skinWeight, new Set([4, 5])).removed, [0, 1, 2, 1, 2, 3]);
  assert.deepEqual(removed, [0, 1, 2]);
  assert.deepEqual(keep, [1, 2, 3, 2, 3, 4]);
});

test("금빛 구슬 버프는 셋 중 하나 — 고르게 나온다", () => {
  assert.equal(pickBuff(() => 0), "shield");
  assert.equal(pickBuff(() => 0.5), "power");
  assert.equal(pickBuff(() => 0.999), "stun");
  assert.equal(pickBuff(() => 1), "stun"); // 끝값도 넘치지 않게
  assert.deepEqual(BUFFS, ["shield", "power", "stun"]);
});

test("지슬은 최대 체력의 절반을 채우고 최대를 넘지 않는다", () => {
  assert.equal(healBy(20, 100, G.gifts.heal), 70);
  assert.equal(healBy(80, 100, G.gifts.heal), 100);
  assert.equal(healBy(100, 120, 0.5), 120);
});

test("파워 버프는 켜져 있을 때만 power 를 올리고 원래 빌드는 그대로", () => {
  const build = { power: 1.2, maxHp: 100 };
  const on = poweredBuild(build, true, G.gifts.power.mul);
  assert.ok(Math.abs(on.power - 1.8) < 1e-9);
  assert.equal(on.maxHp, 100);
  assert.equal(build.power, 1.2);
  assert.equal(poweredBuild(build, false, 1.5), build);
});
