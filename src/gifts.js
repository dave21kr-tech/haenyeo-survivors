// 원혼이 해녀 앞에 멈추며 놓고 가는 선물: 아이 → 지슬(회복), 어른 → 금빛 구슬(버프 하나).
// 해녀가 가까이 가면 먹는다. 오래 두면 깜빡이다 사라진다. 먹은 뒤의 효과는 main.js, 숫자는 GAME.chapter2.ghosts.gifts
import * as THREE from "three";
import { makePotato } from "./ghost-kit.js";

// 금빛 구슬: 빛나는 알맹이 + 둘레의 옅은 빛무리 (동굴 조명에 물들지 않게 MeshBasic)
const orbGeometry = new THREE.SphereGeometry(0.18, 16, 12);
const orbMaterial = new THREE.MeshBasicMaterial({ color: 0xffd27a });
const haloGeometry = new THREE.SphereGeometry(0.34, 16, 12);
const haloMaterial = new THREE.MeshBasicMaterial({ color: 0xffb84a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });

function makeOrb() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(orbGeometry, orbMaterial), new THREE.Mesh(haloGeometry, haloMaterial));
  return g;
}

// heightAt(x, z): 그 자리 땅 높이
export function createGifts(scene, cfg, heightAt) {
  const list = [];

  // kind: "heal"(지슬) 또는 "orb"(금빛 구슬). buff 는 구슬일 때 고른 버프 (ghost-rules.js 의 pickBuff)
  function drop(kind, x, z, buff = null) {
    const object = kind === "heal" ? makePotato(0.32) : makeOrb();
    scene.add(object);
    const g = { kind, buff, x, z, object, t: 0, spin: Math.random() * 6 };
    list.push(g);
    return g;
  }

  function remove(g) {
    scene.remove(g.object);
    list.splice(list.indexOf(g), 1);
  }

  // 이번 프레임에 먹은 선물 목록을 돌려준다
  function update(dt, player) {
    const eaten = [];
    for (const g of [...list]) {
      g.t += dt;
      if (Math.hypot(g.x - player.x, g.z - player.z) < cfg.pickup) {
        eaten.push(g);
        remove(g);
        continue;
      }
      if (g.t >= cfg.life) {
        remove(g);
        continue;
      }
      // 둥실 떠서 돈다. 사라지기 3초 전부터 깜빡여 알려 준다
      const ground = heightAt(g.x, g.z) ?? 0;
      g.object.position.set(g.x, ground + 0.35 + Math.sin(g.t * 3 + g.spin) * 0.08, g.z);
      g.object.rotation.y = g.t * 1.5 + g.spin;
      g.object.visible = cfg.life - g.t > 3 || Math.floor(g.t * 6) % 2 === 0;
    }
    return eaten;
  }

  return { list, drop, update };
}
