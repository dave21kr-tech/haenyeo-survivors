// 레벨업으로 얻는 무기 일곱(귤·문어·당근·흑돼지·성게·돌하르방·갈치)을 한데 돌린다. 기본 공격 소라 던지기는 main.js 에 그대로 있다.
// 무기가 최고 레벨(GAME.weaponMaxLevel)이 되면 config 의 evolved 값으로 공격 방식이 바뀐다.
// 매 프레임 update(dt, ctx) 가 이번에 맞은 적 [{ enemy, damage, dir }] 를 돌려준다.
import { GAME } from "../config.js";
import { angleTo, circleAngles, fanAngles, nearestN } from "../logic.js";
import { createBullets } from "./bullets.js";
import { makeCarrot, makeTangerine } from "./models.js";
import { createOctopusWeapon } from "./octopus.js";
import { createPigWeapon } from "./pig.js";
import { createUrchinWeapon } from "./urchin.js";
import { createHareubangWeapon } from "./hareubang.js";
import { createGalchiWeapon } from "./galchi.js";
import { weaponConfig } from "./weapon-config.js";

const CHEST = 0.85; // 날아가는 높이 (좀비 가슴께)

// models: { fruits, veges, origami, hareubang } — 불러온 GLB
export function createWeapons(scene, models) {
  const tangerine = makeTangerine(models.fruits, 1);
  const carrot = makeCarrot(models.veges, 1);
  const bullets = createBullets(scene);
  const octopus = createOctopusWeapon(scene);
  const pig = createPigWeapon(scene, models.origami);
  const urchin = createUrchinWeapon(scene, bullets); // 가시는 bullets 로 날린다
  const hareubang = createHareubangWeapon(scene, models.hareubang); // 맵의 돌하르방과 같은 모델
  const galchi = createGalchiWeapon(scene);
  const timers = { tangerine: 0.2, carrot: 0.4 };

  const shape = (template, size) => {
    const o = template.clone();
    o.scale.setScalar(size);
    return o;
  };

  // 귤: 가까운 적부터 하나씩. 귤이 적보다 많으면 앞의 적을 다시 노린다.
  // 최고 레벨(파치 미깡)에는 volley 개씩 아주 빠르게
  function throwTangerines({ pos, y, enemies, build }) {
    const cfg = weaponConfig("tangerine", build);
    const count = cfg.evolved ? cfg.volley : build.weapons.tangerine;
    const targets = nearestN(pos, enemies, count, cfg.range);
    if (targets.length === 0) return false;
    for (let i = 0; i < count; i++) {
      bullets.fire({
        object: shape(tangerine, cfg.size * build.size),
        from: { x: pos.x, y: y + CHEST, z: pos.z },
        dir: angleTo(pos, targets[i % targets.length]),
        speed: cfg.speed,
        range: cfg.range * 1.3,
        damage: cfg.damage * build.power,
        radius: cfg.radius * build.size,
        spin: 12,
      });
    }
    return true;
  }

  // 당근: 바라보는 쪽으로 부채꼴, 꿰뚫기. 최고 레벨(구좌 햇 홍당무)에는 사방으로
  function throwCarrots({ pos, y, facing, build }) {
    const cfg = weaponConfig("carrot", build);
    const dirs = cfg.evolved ? circleAngles(cfg.count, facing) : fanAngles(build.weapons.carrot, facing, cfg.spread);
    for (const dir of dirs) {
      bullets.fire({
        object: shape(carrot, cfg.size * build.size),
        from: { x: pos.x, y: y + CHEST, z: pos.z },
        dir,
        speed: cfg.speed,
        range: cfg.range,
        damage: cfg.damage * build.power,
        radius: cfg.radius * build.size,
        pierce: true,
      });
    }
    return true;
  }

  const shooters = { tangerine: throwTangerines, carrot: throwCarrots };

  // ctx: { pos, y, facing, enemies(살아 있는 적), build, blockShots(at, radius): 적 탄 막기 }
  function update(dt, ctx) {
    for (const [id, shoot] of Object.entries(shooters)) {
      if (ctx.build.weapons[id] <= 0) continue;
      timers[id] -= dt;
      if (timers[id] > 0) continue;
      // 쏠 적이 없으면 간격을 다시 채우지 않고 기다렸다가 적이 보이자마자 쏜다
      if (shoot(ctx)) timers[id] = weaponConfig(id, ctx.build).interval / ctx.build.attackSpeed;
      else timers[id] = 0;
    }
    urchin.update(dt, ctx);
    return [...bullets.update(dt, ctx.enemies), ...octopus.update(dt, ctx), ...pig.update(dt, ctx), ...hareubang.update(dt, ctx), ...galchi.update(dt, ctx)];
  }

  return { bullets, update };
}
