// 흑돼지 무기: 흑돼지 한 마리가 해녀 둘레를 이리저리 뛰어다니며 똥을 싼다.
// 똥 장판에 들어간 적은 느려지고 tick 초마다 피해를 입는다 (밀려나지는 않는다). 레벨이 오르면 더 자주·더 아프게.
// 최고 레벨(흑도새기)에는 몸집이 커지고 분홍·하늘색 클럽 조명을 번갈아 받으며 뱅글뱅글 돈다.
// 해녀에게서 멀리 달려 나갔다 돌아오기를 여러 방향으로 되풀이하고, 몸에 닿은 적도 친다.
import { GAME } from "../config.js";
import { blinkIndex, distance, nextSortie, poopStats, stepToward, wanderPoint } from "../logic.js";
import { makeClubLights, makePig, makePoop } from "./models.js";
import { weaponConfig } from "./weapon-config.js";

const FADE = 1; // 장판이 사라지기 전 흐려지는 시간(초)

export function createPigWeapon(scene, origami) {
  const base = GAME.weapons.pig;
  let pig = null; // { object, x, z, goal, facing, out, sortie }
  let spot = null;
  const poops = []; // { object, patch, x, z, r, age, life }
  let poopTimer = 1;
  let clock = 0;
  const lastTick = new Map(); // 똥: 적 → 마지막으로 피해를 입은 시각 (장판이 겹쳐도 한 번만)
  const lastBump = new Map(); // 몸통 박치기(최고 레벨): 적 → 마지막으로 맞은 시각

  function ensure(pos, cfg) {
    if (pig) return;
    const object = makePig(origami, cfg.height);
    scene.add(object);
    pig = { object, x: pos.x, z: pos.z, goal: null, facing: 0, out: true, sortie: 0 };
  }

  // 이리저리: 해녀 둘레의 무작위 지점으로 뛰어가고, 닿거나 해녀가 멀어지면 새 지점을 고른다
  function wander(dt, ctx, cfg) {
    const roam = cfg.roam * ctx.build.size;
    if (!pig.goal || distance(pig, pig.goal) < 0.1 || distance(pig.goal, ctx.pos) > roam * 1.3) pig.goal = wanderPoint(ctx.pos, roam);
    return stepToward(pig, pig.goal, cfg.speed * ctx.build.attackSpeed * dt);
  }

  // 나갔다 돌아오기: sortie 방향으로 far 까지 달려 나갔다가 해녀 near 안까지 돌아오면 다른 방향으로 또 나간다
  function sortie(dt, ctx, cfg) {
    const { pos } = ctx;
    const far = cfg.far * ctx.build.size;
    const goal = pig.out ? { x: pos.x + Math.sin(pig.sortie) * far, z: pos.z + Math.cos(pig.sortie) * far } : pos;
    const next = stepToward(pig, goal, cfg.speed * ctx.build.attackSpeed * dt);
    if (pig.out && distance(next, goal) < 0.15) pig.out = false;
    else if (!pig.out && distance(next, pos) < cfg.near) {
      pig.out = true;
      pig.sortie = nextSortie(pig.sortie);
    }
    return next;
  }

  function drop(ctx, stats) {
    if (poops.length >= stats.max) scene.remove(poops.shift().object);
    const p = makePoop();
    const r = stats.radius * ctx.build.size;
    p.patch.scale.setScalar(r);
    p.object.position.set(pig.x, ctx.y, pig.z);
    scene.add(p.object);
    poops.push({ ...p, x: pig.x, z: pig.z, r, age: 0, life: stats.life });
  }

  // 장판 위의 적: 느리게 + tick 초마다 피해
  function poopHits(dt, ctx, stats, hits) {
    for (let i = poops.length - 1; i >= 0; i--) {
      const p = poops[i];
      p.age += dt;
      p.patch.material.opacity = 0.55 * Math.min(1, (p.life - p.age) / FADE);
      if (p.age < p.life) continue;
      scene.remove(p.object);
      poops.splice(i, 1);
    }
    for (const e of ctx.enemies) {
      if (!poops.some((p) => Math.hypot(e.x - p.x, e.z - p.z) < p.r + e.radius * 0.5)) continue;
      e.slowT = 0.2; // 장판을 벗어나도 잠깐은 느리다
      e.slowMul = stats.slow;
      if (clock - (lastTick.get(e) ?? -Infinity) < stats.tick) continue;
      lastTick.set(e, clock);
      hits.push({ enemy: e, damage: stats.damage * ctx.build.power, dir: 0, push: false });
    }
  }

  // 최고 레벨: 돌면서 몸에 닿은 적을 친다 (돼지에게서 바깥쪽으로 밀려난다)
  function bump(ctx, cfg, hits) {
    const hitR = cfg.hit * ctx.build.size;
    for (const e of ctx.enemies) {
      if (Math.hypot(e.x - pig.x, e.z - pig.z) > e.radius + hitR) continue;
      if (clock - (lastBump.get(e) ?? -Infinity) < cfg.rehit) continue;
      lastBump.set(e, clock);
      hits.push({ enemy: e, damage: cfg.damage * ctx.build.power, dir: Math.atan2(e.x - pig.x, e.z - pig.z) });
    }
  }

  // 클럽 조명: 돼지를 따라다니며 왼쪽·오른쪽 조명이 blink 초마다 번갈아 켜진다. 돼지 크기(scale)만큼 키운다
  function updateSpot(cfg, ctx, scale) {
    if (!cfg.evolved) return;
    if (!spot) {
      spot = makeClubLights(cfg.spotlight);
      scene.add(spot.object);
    }
    spot.object.position.set(pig.x, ctx.y, pig.z);
    spot.object.scale.setScalar(scale);
    spot.show(blinkIndex(clock, cfg.spotlight.blink, cfg.spotlight.colors.length));
  }

  // ctx: { pos, y, facing, enemies, build }
  function update(dt, ctx) {
    const hits = [];
    const level = ctx.build.weapons.pig;
    if (level <= 0) return hits;
    clock += dt;
    const cfg = weaponConfig("pig", ctx.build);
    const stats = poopStats(base, level, GAME.weaponMaxLevel);
    ensure(ctx.pos, cfg);

    const next = cfg.evolved ? sortie(dt, ctx, cfg) : wander(dt, ctx, cfg);
    if (next.x !== pig.x || next.z !== pig.z) pig.facing = Math.atan2(next.x - pig.x, next.z - pig.z);
    Object.assign(pig, next);
    const scale = (cfg.evolved ? cfg.scale : 1) * ctx.build.size;
    const hop = Math.abs(Math.sin(clock * 14)) * 0.12 * scale; // 통통 뛰는 걸음
    pig.object.position.set(pig.x, ctx.y + hop, pig.z);
    pig.object.rotation.set(0, cfg.evolved ? clock * cfg.spin : pig.facing, 0); // 최고 레벨은 뱅글뱅글
    pig.object.scale.setScalar(scale);
    updateSpot(cfg, ctx, scale);

    poopTimer -= dt * ctx.build.attackSpeed;
    if (poopTimer <= 0) {
      poopTimer = stats.every;
      drop(ctx, stats);
    }
    poopHits(dt, ctx, stats, hits);
    if (cfg.evolved) bump(ctx, cfg, hits);
    // 쓰러져 목록에서 빠진 적은 기억에서 지운다 (계속 쌓이지 않게)
    for (const memo of [lastTick, lastBump]) {
      if (memo.size > 200) for (const e of memo.keys()) if (!ctx.enemies.includes(e)) memo.delete(e);
    }
    return hits;
  }

  return { update };
}
