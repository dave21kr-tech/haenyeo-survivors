// 2챕터 진행 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { carryOver, chapter2Stage, dragonsBar, elitesDue, newWeaponChoices, readCarry } from "../src/chapter2.js";
import { stageEnemySpeed, stageSpawnInterval, stageZombieHp } from "../src/stage.js";
import { newBuild, WEAPONS } from "../src/upgrades.js";
import { GAME } from "../src/config.js";
import { BRAND } from "../src/brand.js";
import { containRect } from "../src/story.js";

const seq = (...xs) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

test("이어받기: 빌드·레벨·기록을 그대로 가져간다", () => {
  const build = { ...newBuild(100), power: 1.3, weapons: { ...newBuild(100).weapons, tangerine: 3, pig: 2 } };
  const state = { build, level: 9, xp: 4, time: 612.5, kills: 340, bossKills: 5, hp: 12, pos: { x: 1, z: 2 } };
  const back = readCarry(JSON.stringify(carryOver(state)), 100);
  assert.deepEqual(back, { build, level: 9, xp: 4, time: 612.5, kills: 340, bossKills: 5 });
});

test("이어받기: 없거나 망가졌으면 null, 빠진 칸은 기본값으로", () => {
  assert.equal(readCarry(null, 100), null);
  assert.equal(readCarry("{망가짐", 100), null);
  assert.equal(readCarry('{"level":3}', 100), null);
  const back = readCarry('{"build":{"weapons":{"carrot":2}},"level":"x"}', 100);
  assert.equal(back.build.weapons.carrot, 2);
  assert.equal(back.build.weapons.tangerine, 0);
  assert.equal(back.build.power, 1);
  assert.equal(back.level, 1);
});

test("새 무기 카드: 아직 없는 무기만 3장", () => {
  const build = newBuild(100);
  build.weapons.tangerine = 5;
  build.weapons.octopus = 2;
  build.weapons.pig = 1;
  const picks = newWeaponChoices(build, seq(0.1, 0.7, 0.4));
  assert.equal(picks.length, 3);
  assert.equal(new Set(picks).size, 3);
  for (const id of picks) assert.ok(WEAPONS.includes(id) && build.weapons[id] === 0, id);
});

test("2챕터는 무기를 4개까지", () => {
  assert.equal(GAME.chapter2.maxWeapons, GAME.maxWeapons + 1);
});

test("난이도: 1챕터 마지막보다 세게 시작해서 시간이 갈수록 강해진다", () => {
  const c = GAME.chapter2;
  assert.ok(chapter2Stage(0, c) > GAME.stage.count);
  assert.ok(chapter2Stage(6 * 60, c) > chapter2Stage(0, c));
  const s0 = chapter2Stage(0, c);
  const s6 = chapter2Stage(6 * 60, c);
  // 5스테이지 끝 무렵보다 좀비가 단단하고, 시간이 지나면 더 단단해진다
  assert.ok(stageZombieHp(s0, 0, GAME.zombie, GAME.stage) > stageZombieHp(5, 0, GAME.zombie, GAME.stage));
  assert.ok(stageZombieHp(s6, 360, GAME.zombie, GAME.stage) > stageZombieHp(s0, 0, GAME.zombie, GAME.stage));
  // 더 자주 나오고, 빠르기는 5스테이지 이상
  assert.ok(stageSpawnInterval(s6, 360, false, GAME.spawn, GAME.stage) <= stageSpawnInterval(s0, 0, false, GAME.spawn, GAME.stage));
  assert.ok(stageEnemySpeed(s0, GAME.stage) >= stageEnemySpeed(5, GAME.stage));
  assert.ok(Number.isInteger(chapter2Stage(95.5, c)));
});

test("보스급 몬스터: 1분마다 2마리씩, 보스를 돌아가며, 용이 나오기 전까지", () => {
  const c = GAME.chapter2;
  assert.deepEqual(elitesDue(0, 59.9, c), []);
  assert.deepEqual(elitesDue(59.99, 60.01, c), [0, 0]); // 1분: 미스터 불 둘
  assert.deepEqual(elitesDue(119.99, 120.01, c), [1, 1]); // 2분: 좀비 대장 둘
  assert.deepEqual(elitesDue(299.99, 300.01, c), [0, 0]); // 5분: 다시 처음부터
  // 프레임마다 나눠 세어도 같고, 7분(용) 전까지 6번 = 12마리
  let all = [];
  for (let t = 0; t < 600; t += 1 / 30) all = all.concat(elitesDue(t, t + 1 / 30, c));
  assert.deepEqual(all, [0, 0, 1, 1, 2, 2, 3, 3, 0, 0, 1, 1]);
});

test("한라산 용 체력 막대: 남은 용 수와 체력 합", () => {
  const d = (hp) => ({ hp, maxHp: 5000 });
  assert.deepEqual(dragonsBar([d(5000), d(5000), d(5000), d(5000), d(5000)]), { left: 5, hp: 25000, maxHp: 25000 });
  assert.deepEqual(dragonsBar([d(0), d(-30), d(1200), d(5000), d(0)]), { left: 2, hp: 6200, maxHp: 25000 });
  assert.equal(dragonsBar([d(0), d(0), d(0), d(0), d(0)]).left, 0);
  assert.equal(GAME.chapter2.dragons.count, 5);
});

test("2챕터 만화: 말풍선 목록이 컷 수와 맞고, 자리는 그림 안", () => {
  for (const story of [BRAND.chapter2.story, BRAND.chapter2.ending]) {
    assert.equal(story.bubbles.length, story.cuts.length);
    for (const b of story.bubbles.flat()) {
      assert.ok(b.text && b.x >= 0 && b.x <= 100 && b.y >= 0 && b.y <= 100, b.text);
      assert.ok(["left", "right"].includes(b.tail));
    }
  }
});

test("말풍선 판: 그림이 줄어 보이는 자리 (object-fit: contain)", () => {
  // 넓은 상자에 16:9 그림 → 좌우가 남는다
  assert.deepEqual(containRect(1000, 360, 1280, 720), { left: 180, top: 0, width: 640, height: 360 });
  // 높은 상자 → 위아래가 남는다
  assert.deepEqual(containRect(640, 600, 1280, 720), { left: 0, top: 120, width: 640, height: 360 });
});
