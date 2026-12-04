// 스테이지·점수 규칙 테스트. 실행: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { afterBossDefeated, bossCountdown, buildSummary, enemyPool, pickEnemy, scoreOf, stageEnemySpeed, stageSpawnInterval, stageZombieHp } from "../src/stage.js";
import { applyChoice, newBuild } from "../src/upgrades.js";

const ZOMBIE = { hp: 30, hpPerMinute: 20 };
const STAGE = { zombieHpPerStage: 0.3, spawnFasterPerStage: 0.08, spawnSlowerWithBoss: 1.6, lateRush: { spawn: [0, 0, 0.1, 0.2, 0.3], speed: [0, 0, 0.08, 0.16, 0.25] } };
const SPAWN = { startInterval: 1.2, minInterval: 0.35, rampPerSecond: 0.005 };
const STEP = { power: 0.2, moveSpeed: [0.1, 0.1, 0.5], size: 0.2, maxHp: 20, attackSpeed: 0.15, cat: 1.5 };

test("좀비 체력은 스테이지마다 조금씩 오른다", () => {
  assert.equal(stageZombieHp(1, 0, ZOMBIE, STAGE), 30);
  assert.equal(stageZombieHp(2, 0, ZOMBIE, STAGE), 39);
  assert.equal(stageZombieHp(5, 0, ZOMBIE, STAGE), 66);
  assert.ok(stageZombieHp(1, 60, ZOMBIE, STAGE) > stageZombieHp(1, 0, ZOMBIE, STAGE));
});

test("생성 간격: 스테이지가 오르면 짧아지고, 보스가 있으면 길어지고, 최솟값 아래로는 안 간다", () => {
  const s1 = stageSpawnInterval(1, 0, false, SPAWN, STAGE);
  const s3 = stageSpawnInterval(3, 0, false, SPAWN, STAGE);
  assert.ok(s3 < s1);
  assert.ok(Math.abs(stageSpawnInterval(1, 0, true, SPAWN, STAGE) - s1 * 1.6) < 1e-9);
  assert.equal(stageSpawnInterval(2, 9999, false, SPAWN, STAGE), SPAWN.minInterval);
});

test("3스테이지부터 5스테이지까지 리젠이 점점 잦아지고 이동 속도도 점점 빨라진다", () => {
  const late = (stage) => stageSpawnInterval(stage, 9999, false, SPAWN, STAGE); // 최소 간격에 닿은 뒤
  assert.ok(Math.abs(late(3) - SPAWN.minInterval * 0.9) < 1e-9);
  assert.ok(late(4) < late(3) && late(5) < late(4));
  assert.ok(Math.abs(late(5) - SPAWN.minInterval * 0.7) < 1e-9);
  assert.equal(stageEnemySpeed(1, STAGE), 1);
  assert.equal(stageEnemySpeed(2, STAGE), 1);
  assert.equal(stageEnemySpeed(3, STAGE), 1.08);
  assert.ok(stageEnemySpeed(4, STAGE) > stageEnemySpeed(3, STAGE));
  assert.equal(stageEnemySpeed(5, STAGE), 1.25);
  assert.equal(stageEnemySpeed(9, STAGE), 1.25); // 표보다 높으면 마지막 칸
});

test("보스까지 남은 시간은 0 아래로 내려가지 않는다", () => {
  assert.equal(bossCountdown(30, 120), 90);
  assert.equal(bossCountdown(150, 120), 0);
});

test("보스를 잡으면 다음 스테이지, 마지막 보스면 승리", () => {
  assert.deepEqual(afterBossDefeated(1, 5), { stage: 2, won: false });
  assert.deepEqual(afterBossDefeated(5, 5), { stage: 5, won: true });
});

test("점수 = 버틴 초 + 좀비 처치 + 보스 처치", () => {
  const cfg = { perSecond: 10, perKill: 10, perBoss: 1000 };
  assert.equal(scoreOf({ time: 61.9, kills: 0, bossKills: 0 }, cfg), 610);
  assert.equal(scoreOf({ time: 0, kills: 12, bossKills: 2 }, cfg), 100 + 2000);
});

test("빌드 요약은 가진 무기와 오른 능력만 보여 준다", () => {
  const labels = new Proxy({}, { get: (_, id) => ({ icon: "*", name: id }) });
  let b = newBuild(100);
  b = applyChoice(b, "tangerine", STEP);
  b = applyChoice(b, "tangerine", STEP);
  b = applyChoice(b, "power", STEP);
  assert.deepEqual(buildSummary(b, labels, 100), ["* tangerine Lv.2", "* power +20%"]);
  b = applyChoice(b, "maxHp", STEP);
  assert.equal(buildSummary(b, labels, 100).at(-1), "* maxHp 120");
  const named = { ...{ tangerine: { icon: "🍊", name: "귤", final: { name: "귤 폭풍" } } } };
  assert.equal(buildSummary({ ...newBuild(100), weapons: { tangerine: 5 } }, named, 100, 5)[0], "🍊 귤 폭풍 Lv.5");
});

const MONSTERS = [
  { id: "owl", from: 2, weight: 3 },
  { id: "golem", from: 3, weight: 2 },
  { id: "spitter", from: 4, weight: 2 },
  { id: "gorilla", from: 5, weight: 1 },
];

test("몬스터는 자기 스테이지부터 나오고 그 뒤로도 계속 나온다", () => {
  const ids = (stage) => enemyPool(stage, MONSTERS, 10).map((p) => p.id);
  assert.deepEqual(ids(1), ["zombie"]);
  assert.deepEqual(ids(2), ["zombie", "owl"]);
  assert.deepEqual(ids(3), ["zombie", "owl", "golem"]);
  assert.deepEqual(ids(4), ["zombie", "owl", "golem", "spitter"]);
  assert.deepEqual(ids(5), ["zombie", "owl", "golem", "spitter", "gorilla"]);
});

test("pickEnemy 는 비율대로 뽑는다", () => {
  const pool = [{ id: "a", weight: 3 }, { id: "b", weight: 1 }];
  assert.equal(pickEnemy(pool, () => 0), "a");
  assert.equal(pickEnemy(pool, () => 0.74), "a");
  assert.equal(pickEnemy(pool, () => 0.76), "b");
  assert.equal(pickEnemy(pool, () => 0.999), "b");
});
