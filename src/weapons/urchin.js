// 성게 무기: 해녀가 성게를 포물선으로 던지면 바닥에 박히고, fuse 초 뒤 펑 터지며 가시를 사방으로 쏜다.
// 레벨 수만큼 한 번에 던진다 (가까운 적 자리부터). 가시는 bullets.js 의 곧게 나는 투사체로 날린다.
// 최고 레벨(왕구살)에는 더 많이 던지고, 가시가 두 배로 늘며 적을 꿰뚫는다.
import { aimArc, arcPosition, circleAngles, nearestN, urchinPhase } from "../logic.js";
import { makePop, makeSpike, makeUrchin } from "./models.js";
import { weaponConfig } from "./weapon-config.js";

const HAND = 1.1; // 던지는 손 높이
const SPIKE_Y = 0.45; // 가시가 나는 높이 (좀비 다리~허리)
const POP_TIME = 0.3; // 펑 고리가 퍼지는 시간(초)
const POP_SIZE = 1.6; // 펑 고리가 다 퍼졌을 때 반지름(m)

export function createUrchinWeapon(scene, bullets) {
  const list = []; // { object, start, end, dir, up, flight, age }
  const pops = []; // { mesh, age }
  let timer = 0.6;
  let urchin = null; // 성게 모양 틀 (한 번 만들어 복제해 쓴다)
  let spike = null;

  function throwAt(ctx, cfg, target) {
    const start = { x: ctx.pos.x, y: ctx.y + HAND, z: ctx.pos.z };
    const end = { x: target.x, y: target.y ?? ctx.y, z: target.z };
    const arc = aimArc(start, end, cfg.throwSpeed, cfg.gravity);
    const object = urchin.clone();
    object.scale.setScalar(cfg.size * ctx.build.size);
    object.position.set(start.x, start.y, start.z);
    scene.add(object);
    list.push({ object, start, end, dir: arc.dir, up: arc.up, flight: arc.time, age: 0 });
  }

  // 펑: 바닥 자리에서 가시 spikes 개를 고르게 (돌려 놓은 각도는 매번 무작위)
  function burst(u, ctx, cfg) {
    const mesh = makePop();
    mesh.position.set(u.end.x, u.end.y + 0.06, u.end.z);
    scene.add(mesh);
    pops.push({ mesh, age: 0 });
    for (const dir of circleAngles(cfg.spikes, Math.random() * Math.PI * 2)) {
      const object = spike.clone();
      object.scale.setScalar(ctx.build.size);
      bullets.fire({
        object,
        from: { x: u.end.x, y: u.end.y + SPIKE_Y, z: u.end.z },
        dir,
        speed: cfg.spikeSpeed,
        range: cfg.spikeRange,
        damage: cfg.damage * ctx.build.power,
        radius: cfg.radius * ctx.build.size,
        pierce: cfg.pierce ?? false,
      });
    }
  }

  // ctx: { pos, y, facing, enemies, build }. 맞힌 것은 가시(bullets)가 돌려주므로 여기서는 [] 만
  function update(dt, ctx) {
    const level = ctx.build.weapons.urchin;
    if (level <= 0) return [];
    urchin ??= makeUrchin(1);
    spike ??= makeSpike(1);
    const cfg = weaponConfig("urchin", ctx.build);
    timer -= dt;
    if (timer <= 0) {
      const targets = nearestN(ctx.pos, ctx.enemies, cfg.evolved ? cfg.count : level, cfg.range);
      // 던질 적이 없으면 기다렸다가 보이자마자 던진다
      if (targets.length > 0) {
        targets.forEach((t) => throwAt(ctx, cfg, t));
        timer = cfg.interval / ctx.build.attackSpeed;
      } else timer = 0;
    }
    for (const u of [...list]) {
      u.age += dt;
      const phase = urchinPhase(u.age, u.flight, cfg.fuse);
      if (phase === "fly") {
        const p = arcPosition(u.start, u.dir, u.age, { speed: cfg.throwSpeed, up: u.up, gravity: cfg.gravity });
        u.object.position.set(p.x, p.y, p.z);
        u.object.rotation.x += dt * 10; // 데굴데굴 돌며 날아간다
      } else if (phase === "stuck") {
        // 바닥에 반쯤 박힌 채, 터질 때가 가까울수록 빠르게 부푼다 (곧 터진다는 신호)
        u.object.position.set(u.end.x, u.end.y + 0.05, u.end.z);
        const left = u.flight + cfg.fuse - u.age;
        const beat = 1 + 0.15 * Math.abs(Math.sin(u.age * (8 + 20 / Math.max(left, 0.15))));
        u.object.scale.setScalar(cfg.size * ctx.build.size * beat);
      } else {
        burst(u, ctx, cfg);
        scene.remove(u.object);
        list.splice(list.indexOf(u), 1);
      }
    }
    // 펑 고리: 빠르게 퍼지며 사라진다
    for (const p of [...pops]) {
      p.age += dt;
      const k = Math.min(1, p.age / POP_TIME);
      p.mesh.scale.setScalar(POP_SIZE * ctx.build.size * (0.3 + 0.7 * k));
      p.mesh.material.opacity = 0.9 * (1 - k);
      if (k < 1) continue;
      scene.remove(p.mesh);
      pops.splice(pops.indexOf(p), 1);
    }
    return [];
  }

  return { update };
}
