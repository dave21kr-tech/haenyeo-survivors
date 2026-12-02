// 좀비가 떨어뜨리는 경험치 조개. 가까이 가면 해녀 쪽으로 끌려와 먹힌다.
// (해녀가 던지는 "소라"와 헷갈리지 않게, 경험치는 납작한 "조개"로 부른다)
import * as THREE from "three";
import { GAME } from "./config.js";
import { distance, stepToward } from "./logic.js";

export function createClams(scene) {
  // 납작한 반구 = 조개 껍데기. 풀밭에서도 잘 보이게 하늘색으로 살짝 빛나게
  const geometry = new THREE.SphereGeometry(0.15, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1, 0.55, 1.15);
  const material = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x1d6f8a, roughness: 0.4, flatShading: true });
  const list = [];

  // (x, z) 둘레에 count 개를 흩어 놓는다
  function drop(x, z, count = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = count > 1 ? 0.3 + Math.random() * 1.2 : 0;
      const c = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, pulled: false, mesh: new THREE.Mesh(geometry, material) };
      scene.add(c.mesh);
      list.push(c);
    }
  }

  // 이번 프레임에 먹은 조개 수를 돌려준다
  function update(dt, time, player) {
    let eaten = 0;
    for (const c of [...list]) {
      if (distance(c, player) < GAME.clam.magnet) c.pulled = true; // 한 번 끌리기 시작하면 끝까지 따라온다
      if (c.pulled) Object.assign(c, stepToward(c, player, GAME.clam.pullSpeed * dt));
      if (distance(c, player) < GAME.clam.pickup) {
        scene.remove(c.mesh);
        list.splice(list.indexOf(c), 1);
        eaten++;
        continue;
      }
      c.mesh.position.set(c.x, 0.08 + Math.abs(Math.sin(time * 3 + c.x)) * 0.1, c.z);
      c.mesh.rotation.y = time * 2;
    }
    return eaten;
  }

  return { list, drop, update };
}
