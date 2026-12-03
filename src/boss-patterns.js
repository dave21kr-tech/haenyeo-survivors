// 보스 패턴: 쉬다가(every 초) 자기 패턴 중 하나를 쓴다. 위험한 패턴은 바닥에 붉은 경고를 먼저 보여 준다.
//  - charge : 붉은 경고선 → 그 선을 따라 빠르게 돌진
//  - crack  : 해녀 둘레에 경고 원(해저 균열) → 잠시 뒤 터진다
//  - fan    : 해녀 쪽으로 부채꼴 탄막 여러 번
//  - ring   : 사방으로 원형 탄막
//  - summon : 둘레에 부하(근접·원거리)를 부른다
// 어떤 보스가 어떤 패턴을 쓰는지는 config.js 의 GAME.bosses[i].patterns, 숫자는 GAME.bossPatterns.
import * as THREE from "three";
import { GAME } from "./config.js";
import { heightAt, slideMove } from "./grid.js";
import { angleTo, circleAngles, fanAngles, pickPattern } from "./logic.js";

const DECAL_LIFT = 0.06; // 바닥과 겹쳐 깜빡이지 않게 살짝 띄운다
const BOOM_TIME = 0.35;

// 바닥 경고 재질. 땅이 울퉁불퉁해 묻히지 않도록 깊이 검사 없이 위에 그린다
const decalMaterial = (color, opacity) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: false, side: THREE.DoubleSide });

// shots: enemy-shots.js, summon(kind, at): 부하 하나 부르기 (main.js)
export function createBossPatterns(scene, grid, shots, summon) {
  const P = GAME.bossPatterns;
  let boss = null;
  let rest = 0; // 다음 패턴까지 남은 초
  let last = null;
  let act = null; // 쓰는 중인 패턴 { name, t, ... }
  const decals = [];
  const booms = [];

  const groundY = (x, z) => (heightAt(grid, x, z) ?? 0) + DECAL_LIFT;

  function addDecal(geometry, color, opacity, at, dir = 0) {
    const mesh = new THREE.Mesh(geometry, decalMaterial(color, opacity));
    mesh.position.set(at.x, groundY(at.x, at.z), at.z);
    mesh.rotation.y = dir;
    mesh.renderOrder = 5;
    scene.add(mesh);
    decals.push(mesh);
    return mesh;
  }

  // 바닥에 눕힌 직사각형. 시작점이 원점이고 +z 로 length 만큼 뻗는다 (scale.z 로 차오르게)
  const lineGeometry = (width, length) => new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2).translate(0, 0, length / 2);
  const circleGeometry = (r) => new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2);

  function clearDecals() {
    for (const m of decals) {
      scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    decals.length = 0;
  }

  function boom(at, r) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(r * 0.6, r, 32).rotateX(-Math.PI / 2), decalMaterial(0xffa040, 0.9));
    mesh.position.set(at.x, groundY(at.x, at.z), at.z);
    mesh.renderOrder = 6;
    scene.add(mesh);
    booms.push({ mesh, t: 0 });
  }

  function finish() {
    clearDecals();
    if (boss) {
      boss.hold = false;
      boss.face = null;
    }
    act = null;
    rest = P.every;
  }

  // 보스가 바뀌거나 쓰러지면 하던 패턴과 날아가던 탄을 치운다
  function reset() {
    finish();
    shots.clear();
    rest = P.firstDelay;
  }

  const chest = () => ({ x: boss.x, y: boss.y + 1.0, z: boss.z });

  const START = {
    charge(player) {
      const c = P.charge;
      const dir = angleTo(boss, player);
      const from = { x: boss.x, z: boss.z };
      const to = { x: from.x + Math.sin(dir) * c.length, z: from.z + Math.cos(dir) * c.length };
      const width = Math.max(c.width, boss.radius * 2);
      addDecal(lineGeometry(width, c.length), 0xff2a2a, 0.25, from, dir);
      const fill = addDecal(lineGeometry(width, c.length), 0xff2a2a, 0.35, from, dir);
      fill.scale.z = 0.001;
      boss.face = dir;
      return { dir, from, to, width, fill, moved: 0, hit: false };
    },
    crack(player) {
      const c = P.crack;
      const spots = [{ x: player.x, z: player.z }];
      for (let i = 1; i < c.count; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = c.spread * (0.4 + Math.random() * 0.6);
        spots.push({ x: player.x + Math.sin(a) * d, z: player.z + Math.cos(a) * d });
      }
      const fills = spots.map((s) => {
        addDecal(circleGeometry(c.radius), 0xff2a2a, 0.25, s);
        const fill = addDecal(circleGeometry(c.radius), 0xff2a2a, 0.4, s);
        fill.scale.setScalar(0.001);
        return fill;
      });
      return { spots, fills };
    },
    fan() {
      return { fired: 0 };
    },
    ring() {
      return { fired: 0 };
    },
    summon() {
      addDecal(circleGeometry(P.summon.radius), 0x9b4dff, 0.3, boss);
      return {};
    },
  };

  // 각 패턴의 한 프레임. 해녀가 받은 피해를 돌려주고, 끝나면 finish()
  const STEP = {
    charge(dt, player) {
      const c = P.charge;
      if (act.t < c.warn) {
        act.fill.scale.z = Math.max(0.001, act.t / c.warn); // 경고선이 끝까지 차오르면 돌진
        return 0;
      }
      const step = c.speed * dt;
      const next = slideMove(grid, boss, { x: boss.x + Math.sin(act.dir) * step, z: boss.z + Math.cos(act.dir) * step });
      const moved = Math.hypot(next.x - boss.x, next.z - boss.z);
      Object.assign(boss, next);
      act.moved += moved;
      let dmg = 0;
      if (!act.hit && Math.hypot(boss.x - player.x, boss.z - player.z) <= boss.radius + GAME.player.radius + 0.2) {
        act.hit = true; // 한 번 돌진에 한 번만
        dmg = c.damage;
      }
      if (act.moved >= c.length || moved < step * 0.3) finish(); // 다 갔거나 물·나무에 막혔다
      return dmg;
    },
    crack(dt, player) {
      const c = P.crack;
      if (act.t < c.warn) {
        for (const f of act.fills) f.scale.setScalar(Math.max(0.001, act.t / c.warn));
        return 0;
      }
      // 여러 원이 겹쳐도 한 번만 맞는다
      const hit = act.spots.some((s) => Math.hypot(player.x - s.x, player.z - s.z) <= c.radius + GAME.player.radius);
      act.spots.forEach((s) => boom(s, c.radius));
      finish();
      return hit ? c.damage : 0;
    },
    fan(dt, player) {
      const c = P.fan;
      while (act.fired < c.volleys && act.t >= act.fired * c.gap) {
        fanAngles(c.count, angleTo(boss, player), c.spread).forEach((a) => shots.fireDir(chest(), a, c));
        act.fired++;
      }
      if (act.t >= c.volleys * c.gap) finish();
      return 0;
    },
    ring() {
      const c = P.ring;
      while (act.fired < c.waves && act.t >= act.fired * c.gap) {
        // 물결마다 반 칸씩 엇갈려 빈틈 자리가 바뀐다
        const offset = (act.fired % 2) * (Math.PI / c.count);
        circleAngles(c.count, offset).forEach((a) => shots.fireDir(chest(), a, c));
        act.fired++;
      }
      if (act.t >= c.waves * c.gap) finish();
      return 0;
    },
    summon() {
      const c = P.summon;
      if (act.t < c.cast) return 0;
      for (let i = 0; i < c.count; i++) summon(c.kinds[i % c.kinds.length], boss);
      finish();
      return 0;
    },
  };

  function updateBooms(dt) {
    for (const b of [...booms]) {
      b.t += dt;
      const k = b.t / BOOM_TIME;
      b.mesh.scale.setScalar(1 + k * 0.4);
      b.mesh.material.opacity = 0.9 * (1 - k);
      if (k >= 1) {
        scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        booms.splice(booms.indexOf(b), 1);
      }
    }
  }

  // b: 지금 보스(없으면 null), player: 해녀 자리. 이번 프레임에 해녀가 받은 피해를 돌려준다
  function update(dt, b, player) {
    updateBooms(dt);
    if (b !== boss || (b && b.dying > 0)) {
      reset();
      boss = b && b.dying === 0 ? b : null;
    }
    if (!boss) return 0;
    if (!act) {
      rest -= dt;
      if (rest > 0) return 0;
      const name = pickPattern(GAME.bosses[boss.index].patterns, last);
      last = name;
      boss.hold = true; // 패턴을 쓰는 동안은 걸어오지 않는다
      act = { name, t: 0, ...START[name](player) };
      return 0;
    }
    act.t += dt;
    return STEP[act.name](dt, player);
  }

  return { update, current: () => act?.name ?? null }; // current: 지금 쓰는 패턴 (#debug 에서 확인용)
}
