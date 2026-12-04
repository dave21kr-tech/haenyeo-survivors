// 돌하르방 무기: 가까운 적 자리에서 돌하르방이 땅밑에서 솟아오르며 둘레(radius)의 적을 모두 친다.
// 레벨 수만큼 한 번에 솟는다 (가까운 적 자리부터). 잠깐 서 있다가 다시 땅으로 들어간다.
// 최고 레벨(돌하르방 메테오)에는 커다란 돌하르방 하나가 적이 가장 몰린 곳으로 불꼬리를 달고 하늘에서 떨어지고,
// 땅에 닿는 순간 충격파 고리가 퍼지며 고리가 지나가는 적을 친다. 떨어질 자리에는 그림자가 미리 진다.
import { crowdCenter, hareubangY, meteorY, nearestN } from "../logic.js";
import { makeFlame, makeHareubang, makePop, makeShadowDisc } from "./models.js";
import { weaponConfig } from "./weapon-config.js";

const DUST = 0xc9b48f; // 흙먼지 고리
const WAVE = 0xfff0c8; // 충격파 고리
const DUST_TIME = 0.35;

export function createHareubangWeapon(scene, gltf) {
  const list = []; // { object, flame, shadow, x, z, y, age, meteor, struck, waveSet }
  const rings = []; // { mesh, age, time, size, opacity }
  let timer = 0.8;
  const templates = new Map(); // 키 → 돌하르방 모양 (한 번 만들어 복제해 쓴다)

  const shape = (height) => {
    if (!templates.has(height)) templates.set(height, makeHareubang(gltf, height));
    return templates.get(height).clone();
  };

  function ring(x, y, z, color, inner, size, time) {
    const mesh = makePop(color, inner);
    mesh.position.set(x, y + 0.07, z);
    scene.add(mesh);
    rings.push({ mesh, age: 0, time, size });
  }

  // 둘레 radius 안의 적을 치고 바깥으로 밀어낸다. skip 에 든 적은 건너뛴다(충격파는 한 번씩만)
  function strike(s, ctx, damage, radius, hits, skip) {
    for (const e of ctx.enemies) {
      if (skip?.has(e)) continue;
      if (Math.hypot(e.x - s.x, e.z - s.z) > radius + e.radius) continue;
      skip?.add(e);
      hits.push({ enemy: e, damage: damage * ctx.build.power, dir: Math.atan2(e.x - s.x, e.z - s.z) });
    }
  }

  function summon(ctx, cfg, target) {
    const y = target.y ?? ctx.y;
    const object = shape(cfg.height);
    object.scale.setScalar(ctx.build.size);
    object.rotation.y = Math.random() * 0.8 - 0.4; // 대체로 화면 쪽(+z)을 보되 조금씩 다르게
    scene.add(object);
    const s = { object, x: target.x, z: target.z, y, age: 0, meteor: cfg.evolved, struck: false, waveSet: new Set() };
    if (cfg.evolved) {
      s.flame = makeFlame();
      s.flame.scale.set(cfg.height * 0.9, cfg.height * 1.6, cfg.height * 0.9);
      s.flame.position.y = cfg.height * 0.75; // 머리 위로 불꼬리
      object.add(s.flame);
      s.shadow = makeShadowDisc();
      s.shadow.position.set(s.x, y + 0.05, s.z);
      scene.add(s.shadow);
    } else ring(s.x, y, s.z, DUST, 0.35, cfg.radius * ctx.build.size, DUST_TIME); // 땅이 갈라지며 흙먼지
    object.position.set(s.x, y + (cfg.evolved ? cfg.drop : -cfg.height), s.z);
    list.push(s);
  }

  // 솟아오르기: 반쯤 올라왔을 때 한 번 친다
  function updateRise(s, ctx, cfg, hits) {
    if (!s.struck && s.age >= cfg.rise * 0.5) {
      s.struck = true;
      strike(s, ctx, cfg.damage, cfg.radius * ctx.build.size, hits);
    }
    return hareubangY(s.age, cfg);
  }

  // 메테오: 떨어지는 동안 그림자가 짙어지고, 닿으면 충격파가 wave 초 동안 radius 까지 퍼진다
  function updateMeteor(s, ctx, cfg, hits) {
    const radius = cfg.radius * ctx.build.size;
    if (s.age < cfg.fall) {
      const k = s.age / cfg.fall;
      s.shadow.material.opacity = 0.5 * k;
      s.shadow.scale.setScalar(cfg.height * 0.35 * ctx.build.size * (0.4 + 0.6 * k));
      s.object.rotation.y += 0.15; // 빙글 돌며 떨어진다
      return meteorY(s.age, cfg.fall, cfg.drop);
    }
    const after = s.age - cfg.fall;
    if (!s.struck) {
      s.struck = true;
      s.flame.visible = false;
      scene.remove(s.shadow);
      ring(s.x, s.y, s.z, WAVE, 0.82, radius, cfg.wave);
      ring(s.x, s.y, s.z, DUST, 0.3, radius * 0.45, DUST_TIME);
    }
    if (after <= cfg.wave) strike(s, ctx, cfg.damage, radius * Math.min(1, after / cfg.wave), hits, s.waveSet);
    return hareubangY(after, { ...cfg, rise: 0 });
  }

  // ctx: { pos, y, facing, enemies, build }. 맞힌 적 [{ enemy, damage, dir }] 를 돌려준다
  function update(dt, ctx) {
    const hits = [];
    const level = ctx.build.weapons.hareubang;
    if (level <= 0) return hits;
    const cfg = weaponConfig("hareubang", ctx.build);
    timer -= dt;
    if (timer <= 0) {
      // 메테오는 적이 몰린 곳 한가운데로, 솟아오르기는 가까운 적 자리부터
      const crowd = cfg.evolved ? crowdCenter(ctx.pos, ctx.enemies, cfg.range, cfg.radius * ctx.build.size * 0.5) : null;
      const targets = cfg.evolved ? (crowd ? [crowd] : []) : nearestN(ctx.pos, ctx.enemies, level, cfg.range);
      // 칠 적이 없으면 기다렸다가 보이자마자
      if (targets.length > 0) {
        targets.forEach((t) => summon(ctx, cfg, t));
        timer = cfg.interval / ctx.build.attackSpeed;
      } else timer = 0;
    }
    for (const s of [...list]) {
      s.age += dt;
      const dy = s.meteor ? updateMeteor(s, ctx, cfg, hits) : updateRise(s, ctx, cfg, hits);
      if (dy === null) {
        scene.remove(s.object);
        if (s.shadow) scene.remove(s.shadow);
        list.splice(list.indexOf(s), 1);
        continue;
      }
      s.object.position.y = s.y + dy * ctx.build.size;
    }
    // 고리: 퍼지며 흐려진다
    for (const r of [...rings]) {
      r.age += dt;
      const k = Math.min(1, r.age / r.time);
      r.mesh.scale.setScalar(r.size * (0.15 + 0.85 * k));
      r.mesh.material.opacity = 0.9 * (1 - k * k);
      if (k < 1) continue;
      scene.remove(r.mesh);
      rings.splice(rings.indexOf(r), 1);
    }
    return hits;
  }

  return { update };
}
