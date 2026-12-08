// 게임 규칙 테스트. 실행: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextCut, prevCut } from "../src/story.js";
import { burstDirections } from "../src/fireworks.js";
import { pauseView } from "../src/pause.js";
import {
  addXp,
  wanderPoint,
  poopStats,
  nextSortie,
  blinkIndex,
  urchinPhase,
  hareubangY,
  meteorY,
  crowdCenter,
  nextChainTarget,
  zigzagPoint,
  galchiCounts,
  regenHp,
  endingCamera,
  aimArc,
  arcPosition,
  angleTo,
  findNearest,
  formatTime,
  inCone,
  seededRandom,
  separate,
  spawnInterval,
  spawnPoint,
  stepToward,
  wrapAngle,
  xpToNext,
} from "../src/logic.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test("stepToward 는 정해진 만큼만 다가가고 지나치지 않는다", () => {
  assert.deepEqual(stepToward({ x: 0, z: 0 }, { x: 10, z: 0 }, 3), { x: 3, z: 0 });
  assert.deepEqual(stepToward({ x: 0, z: 0 }, { x: 1, z: 0 }, 3), { x: 1, z: 0 });
});

test("findNearest 는 가장 가까운 것을, 없으면 -1 을 준다", () => {
  const r = findNearest({ x: 0, z: 0 }, [{ x: 5, z: 0 }, { x: 0, z: 2 }, { x: -3, z: 0 }]);
  assert.equal(r.index, 1);
  assert.equal(r.dist, 2);
  assert.equal(findNearest({ x: 0, z: 0 }, []).index, -1);
});

test("angleTo 는 +z 쪽을 0 으로, +x 쪽을 π/2 로 본다", () => {
  near(angleTo({ x: 0, z: 0 }, { x: 0, z: 1 }), 0);
  near(angleTo({ x: 0, z: 0 }, { x: 1, z: 0 }), Math.PI / 2);
  near(wrapAngle(Math.PI * 2 + 0.1), 0.1);
});

test("inCone: 앞은 찔리고 뒤나 사거리 밖은 안 찔린다", () => {
  const o = { x: 0, z: 0 };
  assert.equal(inCone(o, 0, { x: 0, z: 1.5 }, 2, Math.PI / 3), true);
  assert.equal(inCone(o, 0, { x: 0, z: -1.5 }, 2, Math.PI / 3), false);
  assert.equal(inCone(o, 0, { x: 0, z: 2.5 }, 2, Math.PI / 3), false);
  assert.equal(inCone(o, 0, { x: 0, z: -0.3 }, 2, Math.PI / 3), true, "몸에 붙으면 뒤라도 찔린다");
});

test("spawnPoint 는 중심에서 정확히 반지름만큼 떨어진다", () => {
  const p = spawnPoint({ x: 2, z: 3 }, 10, () => 0.37);
  near(Math.hypot(p.x - 2, p.z - 3), 10);
});

test("spawnInterval 은 줄어들다가 최솟값에서 멈춘다", () => {
  const cfg = { startInterval: 1, minInterval: 0.2, rampPerSecond: 0.01 };
  near(spawnInterval(0, cfg), 1);
  near(spawnInterval(50, cfg), 0.5);
  near(spawnInterval(1000, cfg), 0.2);
});

test("addXp 는 넘친 경험치로 여러 레벨을 올린다", () => {
  assert.deepEqual(addXp({ level: 1, xp: 0 }, 1), { level: 1, xp: 1, gained: 0 });
  const need = xpToNext(1) + xpToNext(2);
  assert.deepEqual(addXp({ level: 1, xp: 0 }, need + 2), { level: 3, xp: 2, gained: 2 });
});

test("separate 는 겹친 둘을 최소 거리만큼 벌린다", () => {
  const items = [{ x: 0, z: 0 }, { x: 0.2, z: 0 }];
  separate(items, 1);
  near(items[1].x - items[0].x, 1);
  const same = separate([{ x: 1, z: 1 }, { x: 1, z: 1 }], 0.5);
  near(Math.hypot(same[1].x - same[0].x, same[1].z - same[0].z), 0.5);
});

test("arcPosition 은 앞으로 날아가며 올라갔다 떨어진다", () => {
  const opt = { speed: 10, up: 4, gravity: 10 };
  const start = { x: 0, y: 1, z: 0 };
  assert.deepEqual(arcPosition(start, 0, 0, opt), start);
  const p = arcPosition(start, 0, 0.4, opt);
  near(p.x, 0);
  near(p.z, 4);
  near(p.y, 1 + 1.6 - 0.8);
  near(arcPosition(start, Math.PI / 2, 1, opt).x, 10);
});

test("aimArc 로 던지면 도착 시간에 정확히 목표 자리·높이에 닿는다", () => {
  const start = { x: 1, y: 2, z: 1 };
  const target = { x: 7, y: 1.5, z: 9 };
  const opt = { speed: 10, gravity: 9 };
  const arc = aimArc(start, target, opt.speed, opt.gravity);
  const p = arcPosition(start, arc.dir, arc.time, { ...opt, up: arc.up });
  near(p.x, 7);
  near(p.z, 9);
  near(p.y, 1.5);
});

test("seededRandom 은 씨앗이 같으면 같은 수열, 값은 0~1", () => {
  const a = seededRandom(7);
  const b = seededRandom(7);
  const xs = Array.from({ length: 50 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 50 }, () => b()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.notEqual(seededRandom(8)(), seededRandom(7)());
});

test("formatTime 은 분:초 두 자리", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(125.9), "02:05");
});

import { distToSegment, pickPattern } from "../src/logic.js";

test("distToSegment: 선분 옆·끝 너머·위", () => {
  const a = { x: 0, z: 0 }, b = { x: 10, z: 0 };
  assert.equal(distToSegment({ x: 5, z: 2 }, a, b), 2);
  assert.equal(distToSegment({ x: 13, z: 4 }, a, b), 5);
  assert.equal(distToSegment({ x: 3, z: 0 }, a, b), 0);
  assert.equal(distToSegment({ x: 3, z: 4 }, a, a), 5);
});

test("pickPattern: 같은 패턴이 이어지지 않는다", () => {
  for (let i = 0; i < 50; i++) assert.notEqual(pickPattern(["a", "b", "c"], "b", Math.random), "b");
  assert.equal(pickPattern(["only"], "only"), "only");
});

import { pinchZoom, wheelZoom } from "../src/logic.js";

test("pinchZoom: 벌리면 좁게, 오므리면 넓게, 범위 안에서", () => {
  const cfg = { min: 0.7, max: 2 };
  assert.equal(pinchZoom(1, 100, 200, cfg), 0.7);
  assert.equal(pinchZoom(1, 200, 100, cfg), 2);
  assert.equal(pinchZoom(1, 100, 125, cfg), 0.8);
  assert.equal(pinchZoom(1.2, 0, 100, cfg), 1.2);
});

test("wheelZoom: 아래로 굴리면 넓게, 위로 굴리면 좁게, 범위 안에서", () => {
  const cfg = { min: 0.7, max: 2, step: 0.1 };
  assert.ok(Math.abs(wheelZoom(1, 100, cfg) - 1.1) < 1e-9);
  assert.ok(Math.abs(wheelZoom(1.1, -100, cfg) - 1) < 1e-9);
  assert.equal(wheelZoom(1.95, 100, cfg), 2);
  assert.equal(wheelZoom(0.72, -100, cfg), 0.7);
  assert.equal(wheelZoom(1.3, 0, cfg), 1.3);
});

import { canSpeak } from "../src/speech.js";

test("canSpeak: 중요한 말은 바로, 나머지는 말풍선이 사라지고 gap 이 지나야", () => {
  assert.equal(canSpeak(true, 1, 5, 0.5, 3), true);
  assert.equal(canSpeak(false, 1, 5, 0.5, 3), false, "아직 떠 있다");
  assert.equal(canSpeak(false, 6, 5, 4, 3), false, "간격이 짧다");
  assert.equal(canSpeak(false, 8, 5, 4, 3), true);
  assert.equal(canSpeak(false, 0, 0, -Infinity, 3), true, "처음");
});

test("nextCut: 한 컷씩 넘기고 마지막 다음이면 끝", () => {
  assert.deepEqual(nextCut(0, 4), { index: 1, done: false });
  assert.deepEqual(nextCut(2, 4), { index: 3, done: false });
  assert.deepEqual(nextCut(3, 4), { index: 3, done: true });
});

test("prevCut: 한 컷씩 되돌아가고 첫 컷에서는 멈춤", () => {
  assert.equal(prevCut(3), 2);
  assert.equal(prevCut(1), 0);
  assert.equal(prevCut(0), 0);
});

test("endingCamera: 처음엔 해녀 바로 앞, 좌우로 orbit 안에서만 돈다", () => {
  const cfg = { back: 3, height: 1.5, orbit: 0.5, orbitSpeed: 1 };
  assert.deepEqual(endingCamera(0, cfg), { x: 0, y: 1.5, z: 3 });
  for (let t = 0; t < 10; t += 0.37) {
    const o = endingCamera(t, cfg);
    assert.ok(Math.abs(Math.hypot(o.x, o.z) - 3) < 1e-9); // 거리는 늘 back
    assert.ok(Math.abs(Math.atan2(o.x, o.z)) <= 0.5 + 1e-9);
  }
});

test("burstDirections: 길이 1인 방향들이 위아래·사방으로 고르게", () => {
  const dirs = burstDirections(80);
  assert.equal(dirs.length, 80);
  for (const d of dirs) assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-9);
  const avg = dirs.reduce((s, d) => ({ x: s.x + d.x / 80, y: s.y + d.y / 80, z: s.z + d.z / 80 }), { x: 0, y: 0, z: 0 });
  assert.ok(Math.hypot(avg.x, avg.y, avg.z) < 0.05); // 한쪽으로 몰리지 않았다
});

test("pauseView: 상태·무기·능력 줄을 만든다", () => {
  const labels = {
    tangerine: { icon: "🍊", name: "미깡", final: { name: "파치 미깡" } },
    octopus: { icon: "🐙", name: "물꾸럭" },
    carrot: { icon: "🥕", name: "홍당무" },
    pig: { icon: "🐖", name: "흑돼지" },
    urchin: { icon: "✴️", name: "구살" },
    hareubang: { icon: "🗿", name: "돌하르방" },
    galchi: { icon: "🐟", name: "갈치" },
    power: { icon: "💪", name: "파워" },
    attackSpeed: { icon: "⚡", name: "공속" },
    moveSpeed: { icon: "👟", name: "이속", final: { icon: "🐎", name: "제주마" } },
    size: { icon: "🔍", name: "크기" },
  };
  const text = { hp: "체력", level: "레벨", stage: "스테이지", boss: "보스까지", bossFight: "싸우는 중!", time: "시간", kills: "처치", score: "점수", none: "없음" };
  const build = { weapons: { tangerine: 5, octopus: 2, carrot: 0, pig: 1, urchin: 0, hareubang: 0, galchi: 0 }, power: 1.2, attackSpeed: 1, moveSpeed: 1.1, size: 1 };
  const s = { hp: 42.3, maxHp: 120, level: 7, xp: 3, xpNext: 20, stage: 2, stageCount: 5, time: 75, kills: 30, score: 1500, countdown: 45, boss: null, build };
  const v = pauseView(s, labels, text, 5);
  assert.deepEqual(v.rows[0], ["체력", "43 / 120"]);
  assert.deepEqual(v.rows[3], ["보스까지", "00:45"]);
  assert.deepEqual(v.weapons, [["🍊 파치 미깡", "Lv.5 / 5"], ["🐙 물꾸럭", "Lv.2 / 5"], ["🥕 홍당무", "없음"], ["🐖 흑돼지", "Lv.1 / 5"], ["✴️ 구살", "없음"], ["🗿 돌하르방", "없음"], ["🐟 갈치", "없음"]]);
  assert.deepEqual(v.stats[0], ["💪 파워", "+20%"]);
  assert.equal(pauseView({ ...s, boss: {} }, labels, text, 5).rows[3][1], "싸우는 중!");
  assert.deepEqual(v.stats[2], ["👟 이속", "+10%"]);
  // 이동 속도를 끝까지 올리면 제주마로 보인다
  const riding = pauseView({ ...s, build: { ...build, moveSpeed: 1.5, moveLevel: 3 } }, labels, text, 5);
  assert.deepEqual(riding.stats[2], ["🐎 제주마", "+50%"]);
});

test("wanderPoint: 흑돼지가 뛰어갈 곳은 해녀 둘레 roam 의 0.35~1 안", () => {
  const rand = seededRandom(11);
  for (let i = 0; i < 200; i++) {
    const p = wanderPoint({ x: 5, z: -3 }, 4, rand);
    const d = Math.hypot(p.x - 5, p.z + 3);
    assert.ok(d >= 4 * 0.35 - 1e-9 && d <= 4 + 1e-9);
  }
});

test("poopStats: 레벨마다 더 아프고 더 자주, 최고 레벨은 evolved.poop", () => {
  const pig = { poop: { every: 2, damage: 6, radius: 1 }, perLevel: { damage: 3, every: -0.3 }, evolved: { poop: { every: 0.9, damage: 16 } } };
  assert.deepEqual(poopStats(pig, 1, 5), { every: 2, damage: 6, radius: 1 });
  const lv3 = poopStats(pig, 3, 5);
  assert.equal(lv3.damage, 12);
  assert.ok(Math.abs(lv3.every - 1.4) < 1e-9);
  assert.deepEqual(poopStats(pig, 5, 5), { every: 0.9, damage: 16, radius: 1 });
});

test("nextSortie: 다음 방향은 지난번과 60도 이상 다르다", () => {
  const rand = seededRandom(5);
  let a = 0;
  for (let i = 0; i < 200; i++) {
    const b = nextSortie(a, rand);
    assert.ok(Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) >= Math.PI / 3 - 1e-9);
    a = b;
  }
});

test("blinkIndex: 조명이 every 초마다 번갈아 켜진다", () => {
  assert.deepEqual([0, 0.3, 0.36, 0.7, 1.06].map((t) => blinkIndex(t, 0.35, 2)), [0, 0, 1, 0, 1]);
});

test("urchinPhase: 날아가다 바닥에 박히고 fuse 초 뒤 터진다", () => {
  assert.deepEqual([0, 0.59, 0.6, 2.09, 2.1, 3].map((t) => urchinPhase(t, 0.6, 1.5)), ["fly", "fly", "stuck", "stuck", "boom", "boom"]);
});

test("hareubangY: 땅속에서 솟아 서 있다가 들어가고, 끝나면 null", () => {
  const cfg = { rise: 0.2, stay: 0.5, sink: 0.4, height: 2 };
  assert.equal(hareubangY(0, cfg), -2);
  assert.ok(hareubangY(0.1, cfg) > -1); // 처음이 빠르다: 시간 절반에 절반보다 많이 올라왔다
  assert.equal(hareubangY(0.3, cfg), 0);
  assert.ok(Math.abs(hareubangY(0.9, cfg) + 1) < 1e-9); // 들어가는 중간
  assert.equal(hareubangY(1.2, cfg), null);
  assert.equal(hareubangY(0, { ...cfg, rise: 0 }), 0); // 메테오는 떨어진 뒤 바로 서 있다
});

test("meteorY: 높은 데서 점점 빠르게 떨어져 땅(0)에 닿는다", () => {
  assert.equal(meteorY(0, 1, 10), 10);
  assert.ok(meteorY(0.5, 1, 10) > 5); // 처음엔 느리게
  assert.equal(meteorY(1, 1, 10), 0);
  assert.equal(meteorY(2, 1, 10), 0);
});

test("crowdCenter: 가까운 한 마리보다 멀어도 몰려 있는 무리 한가운데를 고른다", () => {
  const from = { x: 0, z: 0 };
  const lone = { x: 1, z: 0, y: 0 };
  const pack = [{ x: 6, z: 0 }, { x: 7, z: 0 }, { x: 6.5, z: 1 }].map((p) => ({ ...p, y: 0 }));
  const c = crowdCenter(from, [lone, ...pack], 10, 2);
  assert.ok(Math.abs(c.x - 6.5) < 1e-9 && Math.abs(c.z - 1 / 3) < 1e-9);
  assert.equal(crowdCenter(from, [{ x: 20, z: 0 }], 10, 2), null); // 너무 멀면 없음
  assert.deepEqual(crowdCenter(from, [lone, { x: 5, z: 5, y: 0 }], 10, 2), { x: 1, z: 0, y: 0 }); // 같으면 가까운 쪽
});

test("nextChainTarget: jump 안의 아직 안 벤 적 중 가장 가까운 것", () => {
  const a = { x: 1, z: 0 }, b = { x: 2, z: 0 }, c = { x: 10, z: 0 }, dead = { x: 0.5, z: 0, dying: 0.3 };
  const at = { x: 0, z: 0 };
  assert.equal(nextChainTarget(at, [c, b, a, dead], new Set(), 4), a);
  assert.equal(nextChainTarget(at, [c, b, a], new Set([a]), 4), b);
  assert.equal(nextChainTarget(at, [c, b, a], new Set([a, b]), 4), null); // c 는 너무 멀다
});

test("zigzagPoint: 처음·끝은 두 점, 가운데는 옆으로 휘고 side 로 방향이 바뀐다", () => {
  const a = { x: 0, z: 0 }, b = { x: 0, z: 4 };
  assert.deepEqual(zigzagPoint(a, b, 0, 1, 1), { x: 0, z: 0 });
  const end = zigzagPoint(a, b, 1, 1, 1);
  assert.ok(Math.abs(end.x) < 1e-9 && Math.abs(end.z - 4) < 1e-9);
  const right = zigzagPoint(a, b, 0.5, 1, 1), left = zigzagPoint(a, b, 0.5, 1, -1);
  assert.ok(Math.abs(Math.abs(right.x) - 1) < 1e-9 && Math.abs(right.x + left.x) < 1e-9);
});

test("galchiCounts: 레벨마다 연쇄 3→4→5→5(둘), 최고 레벨은 evolved", () => {
  const base = { chains: [3, 4, 5, 5], counts: [1, 1, 1, 2], evolved: false };
  assert.deepEqual([1, 2, 3, 4].map((l) => galchiCounts(base, l)), [
    { chain: 3, count: 1 }, { chain: 4, count: 1 }, { chain: 5, count: 1 }, { chain: 5, count: 2 },
  ]);
  assert.deepEqual(galchiCounts({ ...base, evolved: true, chain: 8, count: 3 }, 5), { chain: 8, count: 3 });
});

test("regenHp: 초당 rate 만큼 차오르고 최대 체력을 넘지 않는다", () => {
  assert.equal(regenHp(50, 100, 1.5, 2), 53);
  assert.equal(regenHp(99.5, 100, 1.5, 1), 100);
});

test("pauseView: 길고양이를 가졌으면 능력 줄에 회복량이 나온다", () => {
  const labels = {
    tangerine: { icon: "a", name: "a" }, octopus: { icon: "b", name: "b" }, carrot: { icon: "c", name: "c" },
    pig: { icon: "d", name: "d" }, urchin: { icon: "e", name: "e" }, hareubang: { icon: "f", name: "f" }, galchi: { icon: "g", name: "g" },
    power: { icon: "p", name: "p" }, attackSpeed: { icon: "s", name: "s" }, moveSpeed: { icon: "m", name: "m" }, size: { icon: "z", name: "z" },
    cat: { icon: "🐈", name: "길고양이", stat: (r) => `초당 체력 +${r}` },
  };
  const weapons = { tangerine: 0, octopus: 0, carrot: 0, pig: 0, urchin: 0, hareubang: 0, galchi: 0 };
  const s = { hp: 1, maxHp: 1, level: 1, xp: 0, xpNext: 1, stage: 1, stageCount: 5, time: 0, kills: 0, score: 0, countdown: 0, boss: null,
    build: { weapons, power: 1, attackSpeed: 1, moveSpeed: 1, size: 1, cat: 1.5 } };
  const v = pauseView(s, labels, { none: "-" }, 5);
  assert.deepEqual(v.stats.at(-1), ["🐈 길고양이", "초당 체력 +1.5"]);
});
