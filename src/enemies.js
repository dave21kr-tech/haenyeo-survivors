// 적 무리(좀비 + 몬스터 + 보스): 생기기 · 해녀 쫓아가기 · 맞으면 번쩍 · 쓰러지기.
import * as THREE from "three";
import { GAME } from "./config.js";
import { heightAt, isWalkable, randomWalkableNear, slideMove } from "./grid.js";
import { angleTo, separate, stepToward } from "./logic.js";

const DYING_TIME = 0.6;
const FLASH_TIME = 0.12;

// bossKits: 스테이지 순서대로 보스 틀 다섯 (boss-kit.js), monsterKits: { id: 틀 } (GAME.monsters)
// noSpawn(p): 적이 생겨나면 안 되는 자리인가 (불턱 안)
export function createEnemies(scene, grid, zombieKit, bossKits, monsterKits, noSpawn = () => false) {
  const list = [];

  function add(kind, body, at, stats) {
    const holder = new THREE.Group(); // 방향·위치는 바깥 틀로, 모양 보정은 안쪽에 둔다
    holder.add(body.object);
    body.object.rotation.y = stats.yaw;
    scene.add(holder);
    const e = { kind, ...body, holder, x: at.x, z: at.z, y: heightAt(grid, at.x, at.z) ?? 0, flash: 0, dying: 0, ...stats };
    e.maxHp = e.hp;
    list.push(e);
    return e;
  }

  // 해녀 둘레 화면 밖 땅 위에 좀비 하나. hp 는 스테이지 규칙(stage.js)이 정한다
  // 새로 나오는 좀비·몬스터의 이동 속도 배율. 스테이지가 오르면 main.js 가 바꾼다 (stage.js 의 stageEnemySpeed)
  let speedScale = 1;
  const setSpeedScale = (k) => (speedScale = k);
  // 모든 적 기절 (원혼의 금빛 구슬): 남은 초. 그동안 걷지도 쏘지도 때리지도 않고 동작도 멈춘다
  let stunLeft = 0;
  const stunAll = (sec) => (stunLeft = Math.max(stunLeft, sec));
  const stunned = () => stunLeft > 0;

  // 보스가 아닌 적 수 (좀비·몬스터를 합쳐 GAME.zombie.max 까지)
  // (부엉이 무리는 잠깐 지나가는 떼라 세지 않는다 — 무리 때문에 좀비가 안 나오면 안 되니까)
  const crowd = () => list.filter((e) => e.kind !== "boss" && !e.fly).length;

  // around = { min, max }: center 둘레 이 거리 안에 (보스가 부하를 부를 때). 없으면 화면 밖
  const spawnPlace = (center, around) => {
    for (let i = 0; i < 5; i++) {
      const at = randomWalkableNear(grid, center, around?.min ?? GAME.spawn.minRadius, around?.max ?? GAME.spawn.maxRadius);
      if (at && !noSpawn(at)) return at;
    }
    return null;
  };

  function spawnZombie(center, hp, around) {
    if (crowd() >= GAME.zombie.max) return null;
    const at = spawnPlace(center, around);
    if (!at) return null;
    const z = GAME.zombie;
    return add("zombie", zombieKit.make(), at, {
      hp,
      speed: (z.speed + Math.random() * z.speedJitter) * speedScale,
      radius: z.radius,
      height: z.height,
      touchDamage: z.touchDamage,
      yaw: z.yaw,
    });
  }

  // 몬스터 하나. zombieHp = 지금 좀비 체력 (몬스터는 그 hpMul 배)
  function spawnMonster(center, id, zombieHp, around) {
    if (crowd() >= GAME.zombie.max) return null;
    const at = spawnPlace(center, around);
    if (!at) return null;
    const m = GAME.monsters.find((x) => x.id === id);
    return add(id, monsterKits[id].make(), at, {
      hp: Math.round(zombieHp * m.hpMul),
      speed: m.speed * speedScale,
      radius: m.radius,
      height: m.height,
      touchDamage: m.touchDamage,
      yaw: 0, // 방향 보정은 boss-kit.js 안에서 한다
      ranged: m.ranged,
      steady: !!m.steady, // 넉백에 밀리지 않는다 (골렘·고릴라)
      shootTimer: m.ranged ? m.ranged.every * Math.random() : 0,
    });
  }

  // 부엉이 무리의 한 마리 (owl-flock.js 의 대형). 해녀를 쫓지 않고 dir 쪽으로 곧장 travel 만큼 날다가 사라진다.
  // 물·나무 위도 날아가므로 칸 검사를 하지 않는다. 수 제한(GAME.zombie.max)도 받지 않는다
  function spawnFlyer(kit, at, dir, travel, hp, f) {
    const e = add("owl", kit.make(), at, {
      hp,
      speed: f.speed,
      radius: GAME.monsters.find((m) => m.id === "owl")?.radius ?? 0.22,
      height: 0.6,
      touchDamage: f.touchDamage,
      yaw: 0,
      steady: true, // 떼 모양이 흐트러지지 않게 밀리지 않는다
    });
    e.fly = { dir, left: travel, lift: f.lift };
    e.face = Math.atan2(dir.x, dir.z);
    return e;
  }

  // index 번째(0부터) 보스
  function spawnBoss(center, index) {
    const at = randomWalkableNear(grid, center, GAME.spawn.minRadius, GAME.spawn.maxRadius, Math.random, 200);
    if (!at) return null;
    const b = GAME.bosses[index];
    return add("boss", bossKits[index].make(), at, {
      hp: b.hp,
      speed: b.speed,
      radius: b.radius,
      height: b.height,
      touchDamage: b.touchDamage,
      yaw: 0, // 보스 방향 보정은 boss-kit.js 안에서 한다
      index,
    });
  }

  // 2챕터 "보스급 몬스터": index 번째 보스 모양·능력 그대로 (체력은 hpMul 배), 하지만 일반 몬스터로 다룬다 —
  // kind 가 "boss" 가 아니라서 체력 막대·보스 패턴·레벨업 상이 없다 (main.js). 수 제한은 받지 않는다
  function spawnElite(center, index, hpMul = 1) {
    const at = randomWalkableNear(grid, center, GAME.spawn.minRadius, GAME.spawn.maxRadius, Math.random, 200);
    if (!at) return null;
    const b = GAME.bosses[index];
    return add("elite", bossKits[index].make(), at, {
      hp: Math.round(b.hp * hpMul),
      speed: b.speed,
      radius: b.radius,
      height: b.height,
      touchDamage: b.touchDamage,
      yaw: 0,
      steady: true, // 보스처럼 맞아도 밀리지 않는다
      index,
    });
  }

  function remove(e) {
    scene.remove(e.holder);
    for (const m of e.materials) m.dispose();
    list.splice(list.indexOf(e), 1);
  }

  const alive = () => list.filter((e) => e.dying === 0);

  // 피해를 주고 조금 밀어낸다(push 가 false 면 밀지 않는다 — 똥 장판). 쓰러졌으면 true
  function hit(e, damage, dir, push = true) {
    if (e.dying > 0) return false;
    e.hp -= damage;
    e.flash = FLASH_TIME;
    // 보스와 steady 몬스터(골렘·고릴라)는 맞아도 밀리지 않는다
    if (push && e.kind !== "boss" && !e.steady) {
      const back = GAME.throw.knockback;
      Object.assign(e, slideMove(grid, e, { x: e.x + Math.sin(dir) * back, z: e.z + Math.cos(dir) * back }));
    }
    if (e.hp <= 0) {
      e.dying = DYING_TIME;
      return true;
    }
    return false;
  }

  // shoot(e): 원거리 몬스터가 침을 뱉을 때 부른다 (enemy-shots.js)
  // steer(e): 해녀 대신 향할 자리 (불턱 입구를 거쳐 오게). 없으면 해녀에게 곧장
  function update(dt, player, shoot, steer) {
    const frozen = stunLeft > 0;
    stunLeft = Math.max(0, stunLeft - dt);
    // 부엉이 무리: 곧장 날아가고, 다 지나가면 조용히 사라진다 (조개 없음)
    for (const e of frozen ? [] : alive().filter((x) => x.fly)) {
      const step = e.speed * dt;
      e.x += e.fly.dir.x * step;
      e.z += e.fly.dir.z * step;
      e.fly.left -= step;
      if (e.fly.left <= 0) remove(e);
    }
    const walkers = alive().filter((e) => !e.fly);
    const before = walkers.map((e) => ({ x: e.x, z: e.z }));
    for (const e of walkers) {
      if (e.hold || frozen) continue; // 기절했거나, 보스가 패턴을 쓰는 동안은 boss-patterns.js 가 움직인다
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      if (e.ranged) {
        // 원거리 몬스터는 keep 거리에서 멈춰 쏜다. 너무 붙으면 붙어서 때린다(다른 적과 같다)
        e.shootTimer -= dt;
        if (d <= e.ranged.range && e.shootTimer <= 0) {
          e.shootTimer = e.ranged.every;
          shoot?.(e);
        }
        if (d <= e.ranged.keep) continue;
      }
      // 똥 장판을 밟으면 slowT 초 동안 slowMul 배로 느려진다 (weapons/pig.js 가 정한다)
      const slow = e.slowT > 0 ? e.slowMul : 1;
      if (e.slowT > 0) e.slowT -= dt;
      Object.assign(e, slideMove(grid, e, stepToward(e, steer ? steer(e) : player, e.speed * slow * dt)));
    }
    // 서로 겹치지 않게 밀되, 밀려서 물·나무 칸에 들어가면 원래 자리로
    separate(walkers, GAME.zombie.radius * 2);
    walkers.forEach((e, i) => {
      if (!isWalkable(grid, e.x, e.z)) Object.assign(e, before[i]);
      // 해녀 몸을 뚫고 들어오지 않게
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      const min = e.radius + GAME.player.radius;
      if (d < min && d > 0) {
        const pushed = { x: player.x + ((e.x - player.x) / d) * min, z: player.z + ((e.z - player.z) / d) * min };
        if (isWalkable(grid, pushed.x, pushed.z)) Object.assign(e, pushed);
      }
    });

    for (const e of [...list]) {
      e.y = heightAt(grid, e.x, e.z) ?? e.y;
      if (e.fly) e.y = Math.max(e.y, 0) + e.fly.lift; // 맵 밖·물 위에서도 같은 높이로 난다
      e.holder.position.set(e.x, e.y, e.z);
      if (e.dying > 0) {
        // 뒤로 넘어가며 땅으로 꺼진다
        e.dying -= dt;
        const k = Math.max(0, e.dying / DYING_TIME);
        e.holder.rotation.x = -(1 - k) * 1.4;
        e.holder.position.y = e.y - (1 - k) * 0.4;
        if (e.dying <= 0) remove(e);
        continue;
      }
      e.holder.rotation.y = e.face ?? angleTo(e, player); // face: 돌진하는 쪽을 보게 (boss-patterns.js)
      if (!frozen) e.mixer.update(dt);
      e.flash = Math.max(0, e.flash - dt);
      for (const m of e.materials) m.emissive?.setScalar(e.flash > 0 ? 0.7 : 0);
    }
  }

  // 해녀에게 붙어 있는 적들이 이번 프레임에 주는 피해
  function touchDamage(player, dt) {
    let dmg = 0;
    if (stunLeft > 0) return 0;
    for (const e of alive()) {
      if (Math.hypot(e.x - player.x, e.z - player.z) <= e.radius + GAME.player.radius + 0.1) dmg += e.touchDamage * dt;
    }
    return dmg;
  }

  return { list, alive, spawnZombie, spawnMonster, spawnFlyer, spawnBoss, spawnElite, setSpeedScale, stunAll, stunned, hit, update, touchDamage };
}
