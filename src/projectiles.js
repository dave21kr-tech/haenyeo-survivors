// 해녀가 던지는 소라. 겨냥한 적의 가슴 높이에 닿도록 포물선으로 날아가고, 처음 맞은 적에게 피해를 준다.
import * as THREE from "three";
import { GAME } from "./config.js";
import { heightAt } from "./grid.js";
import { aimArc, arcPosition } from "./logic.js";

const MAX_LIFE = 2.5; // 아무것도 못 맞히고 바다로 날아가도 이 시간이 지나면 지운다

export function createProjectiles(scene, grid) {
  // 뾰족한 원뿔 = 소라 껍데기
  const geometry = new THREE.ConeGeometry(0.1, 0.25, 6);
  const material = new THREE.MeshStandardMaterial({ color: 0xe9cfa4, roughness: 0.6, flatShading: true });
  const list = []; // { mesh, start, dir, up, t }

  // target 이 있으면 그 자리로, 없으면 dir 방향으로 적당히 멀리
  function launch(start, dir, target) {
    const { speed, gravity, range } = GAME.throw;
    const aim = target ?? { x: start.x + Math.sin(dir) * range * 0.6, y: start.y - 0.5, z: start.z + Math.cos(dir) * range * 0.6 };
    const arc = aimArc(start, aim, speed, gravity);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(start.x, start.y, start.z);
    scene.add(mesh);
    list.push({ mesh, start, dir: arc.dir, up: arc.up, t: 0 });
  }

  function removeAt(p) {
    scene.remove(p.mesh);
    list.splice(list.indexOf(p), 1);
  }

  // enemies 중 맞은 것을 [{ enemy, dir }] 로 돌려준다
  function update(dt, enemies) {
    const hits = [];
    for (const p of [...list]) {
      p.t += dt;
      const pos = arcPosition(p.start, p.dir, p.t, { speed: GAME.throw.speed, up: p.up, gravity: GAME.throw.gravity });
      const ground = heightAt(grid, pos.x, pos.z);
      const target = enemies.find(
        (e) => Math.hypot(e.x - pos.x, e.z - pos.z) < e.radius + 0.2 && pos.y > e.y && pos.y < e.y + e.height,
      );
      if (target) {
        hits.push({ enemy: target, dir: p.dir });
        removeAt(p);
        continue;
      }
      if ((ground !== null && pos.y <= ground) || p.t > MAX_LIFE) {
        removeAt(p);
        continue;
      }
      p.mesh.position.set(pos.x, pos.y, pos.z);
      p.mesh.rotation.set(p.t * 14, p.dir, 0); // 데굴데굴 돌며 날아간다
    }
    return hits;
  }

  return { list, launch, update };
}
