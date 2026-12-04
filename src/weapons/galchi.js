// 갈치 무기: 은빛 갈치가 가장 가까운 적을 베고, 근처(jump m 안)의 다른 적에게 곧장 도약해
// 차례로 벤다 (체인 라이트닝처럼). 한 번 던질 때 같은 적은 한 번만. 튕길 때마다 좌우로 휘어(지그재그)
// 날아가고, 지나간 길에는 번개 자국이 잠깐 남는다. 레벨이 오르면 더 많이 튕기고 더 많이 던진다.
import { galchiCounts, nearestN, nextChainTarget, zigzagPoint } from "../logic.js";
import { makeGalchi, makeStreak } from "./models.js";
import { weaponConfig } from "./weapon-config.js";

const CHEST = 0.8; // 베는 높이 (좀비 가슴께)
const STREAK_TIME = 0.25; // 번개 자국이 사라지는 시간(초)
const FADE = 0.2; // 다 튕긴 갈치가 작아지며 사라지는 시간(초)

export function createGalchiWeapon(scene) {
  const fish = []; // { object, from, target, t, dur, hitSet, hops, side, fade }
  const streaks = []; // { mesh, age }
  let timer = 0.5;
  let template = null;

  function streak(a, b) {
    const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (len < 0.05) return;
    const mesh = makeStreak();
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    mesh.scale.set(1, 1, len);
    mesh.lookAt(b.x, b.y, b.z);
    scene.add(mesh);
    streaks.push({ mesh, age: 0 });
  }

  // 다음 적에게 도약을 시작한다 (from 에서 target 까지 speed 로)
  function hop(f, from, target, cfg) {
    f.from = from;
    f.target = target;
    f.t = 0;
    f.dur = Math.max(0.06, Math.hypot(target.x - from.x, target.z - from.z) / cfg.speed);
    f.side = -f.side; // 튕길 때마다 반대쪽으로 휘어 지그재그
  }

  function launch(ctx, cfg, target) {
    template ??= makeGalchi(1);
    const object = template.clone();
    object.scale.setScalar(cfg.size * ctx.build.size);
    scene.add(object);
    const from = { x: ctx.pos.x, y: ctx.y + CHEST, z: ctx.pos.z };
    object.position.set(from.x, from.y, from.z);
    const f = { object, hitSet: new Set(), hops: 0, side: 1, fade: -1 };
    hop(f, from, target, cfg);
    fish.push(f);
  }

  function step(f, dt, ctx, cfg, chain, hits) {
    // 다 튕겼으면 작아지며 사라진다
    if (f.fade >= 0) {
      f.fade += dt;
      f.object.scale.setScalar(cfg.size * ctx.build.size * Math.max(0, 1 - f.fade / FADE));
      return f.fade < FADE;
    }
    // 노리던 적이 먼저 쓰러졌으면 지금 자리에서 가까운 다른 적으로 바꾼다
    if (f.target.dying > 0 || !ctx.enemies.includes(f.target)) {
      const next = nextChainTarget(f.object.position, ctx.enemies, f.hitSet, cfg.jump * ctx.build.size);
      if (!next) {
        f.fade = 0;
        return true;
      }
      const at = f.object.position;
      hop(f, { x: at.x, y: at.y, z: at.z }, next, cfg);
    }
    f.t += dt / f.dur;
    const to = { x: f.target.x, y: (f.target.y ?? ctx.y) + CHEST, z: f.target.z };
    const k = Math.min(1, f.t);
    const p = zigzagPoint(f.from, to, k, cfg.zig, f.side);
    const y = f.from.y + (to.y - f.from.y) * k + Math.sin(Math.PI * k) * cfg.hop;
    const before = f.object.position.clone();
    f.object.position.set(p.x, y, p.z);
    // 가는 쪽을 본다: 지금 자리에서 방금 움직인 만큼 더 간 곳을 바라보게
    const ahead = f.object.position.clone().multiplyScalar(2).sub(before);
    if (before.distanceToSquared(f.object.position) > 1e-6) f.object.lookAt(ahead);
    if (k < 1) return true;
    // 베기!
    f.hitSet.add(f.target);
    f.hops++;
    hits.push({ enemy: f.target, damage: cfg.damage * ctx.build.power, dir: Math.atan2(to.x - f.from.x, to.z - f.from.z) });
    streak(f.from, to);
    const next = f.hops < chain ? nextChainTarget(to, ctx.enemies, f.hitSet, cfg.jump * ctx.build.size) : null;
    if (next) hop(f, to, next, cfg);
    else f.fade = 0;
    return true;
  }

  // ctx: { pos, y, facing, enemies, build }. 벤 적 [{ enemy, damage, dir }] 를 돌려준다
  function update(dt, ctx) {
    const hits = [];
    const level = ctx.build.weapons.galchi;
    if (level <= 0) return hits;
    const cfg = weaponConfig("galchi", ctx.build);
    const { chain, count } = galchiCounts(cfg, level);
    timer -= dt;
    if (timer <= 0) {
      const targets = nearestN(ctx.pos, ctx.enemies, count, cfg.range);
      // 벨 적이 없으면 기다렸다가 보이자마자
      if (targets.length > 0) {
        targets.forEach((t) => launch(ctx, cfg, t));
        timer = cfg.interval / ctx.build.attackSpeed;
      } else timer = 0;
    }
    for (const f of [...fish]) {
      if (step(f, dt, ctx, cfg, chain, hits)) continue;
      scene.remove(f.object);
      fish.splice(fish.indexOf(f), 1);
    }
    for (const s of [...streaks]) {
      s.age += dt;
      s.mesh.material.opacity = 0.9 * Math.max(0, 1 - s.age / STREAK_TIME);
      if (s.age < STREAK_TIME) continue;
      scene.remove(s.mesh);
      streaks.splice(streaks.indexOf(s), 1);
    }
    return hits;
  }

  return { update };
}
