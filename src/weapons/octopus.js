// 문어 무기: 일정 간격으로 문어가 나타나 해녀 둘레를 한 바퀴 휘두르며, 문어에 닿은 적을 모두 친다.
// 문어가 여럿이면 둘레에 고르게 나눠 서서 함께 돈다. 한 번 휘두를 때 같은 적은 한 번만 맞는다.
// 최고 레벨(파란고리문어)에는 쉬지 않고 계속 돌고, 같은 적은 rehit 초마다 다시 맞는다.
// 문어에 닿은 적의 탄(원거리 몬스터의 침, 보스 탄막)은 막아 없앤다 (방패 역할).
import { makeOctopus } from "./models.js";
import { weaponConfig } from "./weapon-config.js";

export function createOctopusWeapon(scene) {
  const octopi = []; // { object, tentacles }
  let timer = 0.3;
  let swingT = -1; // 휘두르는 중이면 0 ~ swing 초, 아니면 -1
  let startAngle = 0;
  let hitSet = new Set();
  let spin = 0; // 회오리 모드에서 지금 돌아간 각도
  let clock = 0;
  const lastHit = new Map(); // 회오리 모드: 적 → 마지막으로 맞은 시각

  // 가진 수만큼 문어 모양을 맞춘다 (모양은 한 번 만들어 두고 쓸 때만 보인다)
  function ensure(count, size) {
    while (octopi.length < count) {
      const o = makeOctopus(size);
      o.object.visible = false;
      scene.add(o.object);
      octopi.push(o);
    }
  }

  // 문어 하나를 angle 자리에 놓고, 닿은 적을 canHit 이 허락하면 hits 에 넣는다
  function place(o, angle, scale, ctx, cfg, canHit, hits) {
    const { pos, y, enemies, build } = ctx;
    const reach = cfg.reach * build.size;
    const at = { x: pos.x + Math.sin(angle) * reach, z: pos.z + Math.cos(angle) * reach };
    o.object.visible = true;
    o.object.position.set(at.x, y + 0.35, at.z);
    o.object.rotation.set(0, angle + Math.PI / 2, 0.35); // 도는 쪽을 보며 몸을 기울인다
    o.object.scale.setScalar(scale);
    o.tentacles.forEach((t, n) => (t.rotation.x = -0.9 - Math.sin(clock * 30 + n) * 0.35));
    const hitR = cfg.hit * build.size;
    ctx.blockShots?.(at, hitR); // 문어에 닿은 적 탄(침·탄막)은 막아 없앤다
    for (const e of enemies) {
      if (Math.hypot(e.x - at.x, e.z - at.z) > e.radius + hitR || !canHit(e)) continue;
      hits.push({ enemy: e, damage: cfg.damage * build.power, dir: Math.atan2(e.x - pos.x, e.z - pos.z) });
    }
  }

  // 회오리: 문어 count 마리가 lap 초에 한 바퀴씩 계속 돈다
  function whirl(dt, ctx, cfg, hits) {
    spin += (dt / cfg.lap) * Math.PI * 2 * ctx.build.attackSpeed;
    const canHit = (e) => {
      if (clock - (lastHit.get(e) ?? -Infinity) < cfg.rehit) return false;
      lastHit.set(e, clock);
      return true;
    };
    octopi.forEach((o, i) => {
      if (i >= cfg.count) return void (o.object.visible = false);
      place(o, spin + (i / cfg.count) * Math.PI * 2, cfg.size * ctx.build.size, ctx, cfg, canHit, hits);
    });
    // 쓰러져 목록에서 빠진 적은 기억에서 지운다 (계속 쌓이지 않게)
    if (lastHit.size > 200) for (const e of lastHit.keys()) if (!ctx.enemies.includes(e)) lastHit.delete(e);
  }

  // 휘두르기: interval 마다 한 바퀴
  function swing(dt, ctx, cfg, count, hits) {
    if (swingT < 0) {
      timer -= dt;
      if (timer > 0) return;
      timer += cfg.interval / ctx.build.attackSpeed;
      swingT = 0;
      startAngle = ctx.facing;
      hitSet = new Set();
    }
    swingT += dt;
    const k = Math.min(1, swingT / cfg.swing);
    // 튀어나왔다 들어가는 크기 (처음·끝 15% 동안 커지고 작아진다)
    const pop = Math.max(0.05, Math.min(1, k / 0.15, (1 - k) / 0.15));
    const canHit = (e) => !hitSet.has(e) && hitSet.add(e);
    octopi.forEach((o, i) => {
      if (i >= count || k >= 1) return void (o.object.visible = false);
      place(o, startAngle + k * Math.PI * 2 + (i / count) * Math.PI * 2, cfg.size * ctx.build.size * pop, ctx, cfg, canHit, hits);
    });
    if (k >= 1) swingT = -1;
  }

  // ctx: { pos, y, facing, enemies, build }
  function update(dt, ctx) {
    const hits = [];
    const count = ctx.build.weapons.octopus;
    if (count <= 0) return hits;
    clock += dt;
    const cfg = weaponConfig("octopus", ctx.build);
    ensure(cfg.evolved ? cfg.count : count, cfg.size);
    // 최고 레벨(파란고리문어)에는 몸이 파랗게 변한다. 바뀔 때 한 번만 칠한다
    if (cfg.color !== undefined) for (const o of octopi) if (o.skin.color.getHex() !== cfg.color) o.skin.color.setHex(cfg.color);
    if (cfg.evolved) whirl(dt, ctx, cfg, hits);
    else swing(dt, ctx, cfg, count, hits);
    return hits;
  }

  return { update };
}
