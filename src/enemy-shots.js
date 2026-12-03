// 적이 쏘는 탄: 원거리 몬스터의 침, 보스의 부채꼴·원형 탄막. 정한 방향으로 곧게 날아가서, 움직이면 피할 수 있다.
import * as THREE from "three";
import { GAME } from "./config.js";
import { angleTo } from "./logic.js";

const HIT_EXTRA = 0.2; // 해녀 몸 반지름에 더하는 맞는 범위

export function createEnemyShots(scene) {
  const geometry = new THREE.SphereGeometry(0.16, 8, 6);
  const materials = new Map(); // 색마다 재질 하나 (침은 연두, 보스 탄은 cfg.color)
  const materialOf = (color) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4, roughness: 0.4 }));
    return materials.get(color);
  };
  const list = []; // { mesh, x, z, dir, cfg, t }

  // from {x,y,z} 에서 dir 방향으로 한 발. cfg = { speed, damage, life, size?, color? }
  function fireDir(from, dir, cfg) {
    const mesh = new THREE.Mesh(geometry, materialOf(cfg.color ?? 0x8be04e));
    mesh.scale.setScalar(cfg.size ?? 1);
    mesh.position.set(from.x, from.y, from.z);
    scene.add(mesh);
    list.push({ mesh, x: from.x, z: from.z, dir, cfg, t: 0 });
  }

  // e: 쏘는 몬스터 (ranged 설정을 가진 적), target: 해녀 자리
  function fire(e, target) {
    fireDir({ x: e.x, y: e.y + e.height * 0.6, z: e.z }, angleTo(e, target), e.ranged);
  }

  function remove(s) {
    scene.remove(s.mesh);
    list.splice(list.indexOf(s), 1);
  }

  // 이번 프레임에 해녀가 맞은 피해를 돌려준다
  function update(dt, player) {
    let damage = 0;
    for (const s of [...list]) {
      s.t += dt;
      s.x += Math.sin(s.dir) * s.cfg.speed * dt;
      s.z += Math.cos(s.dir) * s.cfg.speed * dt;
      s.mesh.position.x = s.x;
      s.mesh.position.z = s.z;
      if (Math.hypot(s.x - player.x, s.z - player.z) < GAME.player.radius + HIT_EXTRA * (s.cfg.size ?? 1)) {
        damage += s.cfg.damage;
        remove(s);
      } else if (s.t > s.cfg.life) remove(s);
    }
    return damage;
  }

  // 보스가 쓰러지면 날아가던 탄도 지운다
  function clear() {
    for (const s of [...list]) remove(s);
  }

  return { fire, fireDir, update, clear };
}
