// 2챕터 원혼: 해녀 둘레에 희미하게 나타나 다가오다 멈추고(이때 선물을 놓는다), 다시 멀어지며 사라진다.
// 몸은 사람 팩의 여자 셋(쪽머리)·남자아이 (ghost-kit.js), 재질만 엔딩 그림처럼 바꾼다 — 속이 비치는 푸른 몸 + 가장자리만 금빛.
// 적이 아니라서 무기에 맞지 않고, 닿아도 피해가 없다. 나오는 때는 ghost-rules.js.
import * as THREE from "three";
import { GAME } from "./config.js";
import { heightAt, randomWalkableNear } from "./grid.js";

// 깊이만 적는 재질 (색은 그리지 않는다). 원혼마다 먼저 이것으로 그려 맨 앞 겉면의 깊이를 적어 두면,
// 이어서 실루엣을 그릴 때 그 겉면만 한 번 칠해진다 — 손·머리카락처럼 면이 겹겹이 많은 곳이 진해지지 않게.
// 투명 차례(transparent)에 그려야 원혼 뒤의 바닥·벽(불투명)을 가리지 않는다
const DEPTH_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });

// 실루엣 재질: 속은 옅게 비치고, 화면에서 비스듬한 가장자리일수록 금빛으로. 발치로 내려갈수록 흐려진다
// (height: 원혼 키 — 아래쪽 lowFade 만큼에서 흐려진다)
function ghostMaterial(cfg, height) {
  // 바탕색은 검정 — 동굴의 주황 조명에 물들지 않고, 스스로 내는 빛(emissive)으로만 푸르게 보인다
  const m = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: cfg.color,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: cfg.opacity,
    depthWrite: false,
  });
  m.userData.fade = { value: 0 };
  m.userData.baseY = { value: 0 }; // 원혼 발바닥 높이 (update 가 매 프레임 맞춘다)
  m.onBeforeCompile = (shader) => {
    shader.uniforms.rimColor = { value: new THREE.Color(cfg.rim) };
    shader.uniforms.fade = m.userData.fade;
    shader.uniforms.baseY = m.userData.baseY;
    shader.uniforms.lowFade = { value: height * cfg.lowFade };
    shader.uniforms.rimAlpha = { value: cfg.rimAlpha };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vGhostY;")
      .replace("#include <skinning_vertex>", "#include <skinning_vertex>\nvGhostY = (modelMatrix * vec4(transformed, 1.0)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 rimColor;\nuniform float fade, baseY, lowFade, rimAlpha;\nvarying float vGhostY;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, rimColor * 2.2, rim);
        diffuseColor.a = mix(diffuseColor.a, rimAlpha, rim) * fade * smoothstep(0.0, lowFade, vGhostY - baseY);`,
      );
  };
  m.customProgramCacheKey = () => "ghost"; // 원혼마다 재질은 따로지만 셰이더는 하나로
  return m;
}

// kit: 원혼 몸 틀 (ghost-kit.js). onStop(g): 원혼이 해녀 앞에 멈췄을 때 (선물 놓기)
export function createGhosts(scene, grid, kit, onStop = () => {}) {
  const cfg = GAME.chapter2.ghosts;
  const list = [];

  // 몬스터처럼 해녀(center) 둘레 appear 거리의 아무 자리에 나타나, 해녀 둘레 stopAt 안에 들어올 때까지 따라온다
  function spawn(kind, center) {
    const at = randomWalkableNear(grid, center, cfg.appear.min, cfg.appear.max, Math.random, 60);
    if (!at) return null;

    const body = kit.make(kind);
    body.mixer.update(0); // 첫 프레임부터 자세를 잡은 채로 (안 하면 한 프레임 원래 자세가 보인다)
    const material = ghostMaterial(cfg, cfg.height[kind]);
    const meshes = [];
    body.object.traverse((o) => o.isMesh && !o.userData.keep && meshes.push(o)); // 지슬처럼 제 색을 지킬 것은 그대로
    for (const o of meshes) {
      o.material = material;
      o.renderOrder = 2; // 깊이를 먼저(1) 적은 뒤 실루엣(2)
      const depth = o.clone(false); // 같은 뼈대를 쓰는 쌍둥이 — 똑같이 움직인다
      depth.material = DEPTH_ONLY;
      depth.renderOrder = 1;
      o.parent.add(depth);
    }
    const holder = new THREE.Group();
    holder.add(body.object);
    scene.add(holder);
    const g = { kind, holder, mixer: body.mixer, material, x: at.x, z: at.z, phase: "in", t: 0, bob: Math.random() * 6, away: 0 };
    list.push(g);
    return g;
  }

  function remove(g) {
    scene.remove(g.holder);
    g.material.dispose();
    list.splice(list.indexOf(g), 1);
  }

  function update(dt, player) {
    for (const g of [...list]) {
      g.t += dt;
      let fade = 1;
      if (g.phase === "in") {
        // 나타나며 해녀에게 다가온다 (해녀가 움직이면 따라간다)
        const dx = player.x - g.x;
        const dz = player.z - g.z;
        const d = Math.hypot(dx, dz);
        const step = Math.min(cfg.speed * dt, Math.max(0, d - cfg.stopAt));
        if (d > 0) {
          g.x += (dx / d) * step;
          g.z += (dz / d) * step;
        }
        fade = Math.min(1, g.t / cfg.fade);
        if (d - step <= cfg.stopAt + 0.01 && g.t >= cfg.fade) {
          g.phase = "stay";
          g.holder.traverse((o) => o.userData.keep && (o.visible = false)); // 들고 온 지슬은 내려놓는다 (선물로 바뀐다)
          g.away = Math.atan2(-dx, -dz); // 물러날 쪽: 해녀 반대편
          g.t = 0;
          onStop(g);
        }
      } else if (g.phase === "stay") {
        if (g.t >= cfg.linger) {
          g.phase = "out";
          g.t = 0;
        }
      } else {
        // 왔던 쪽으로 천천히 물러나며 흐려진다
        g.x += Math.sin(g.away) * cfg.speed * 0.4 * dt;
        g.z += Math.cos(g.away) * cfg.speed * 0.4 * dt;
        fade = 1 - g.t / cfg.fade;
        if (fade <= 0) {
          remove(g);
          continue;
        }
      }
      g.material.userData.fade.value = fade;
      const ground = heightAt(grid, g.x, g.z) ?? 0;
      g.holder.position.set(g.x, ground + 0.12 + Math.sin((g.bob += dt * 2.2)) * 0.06, g.z); // 땅에서 살짝 떠 있다
      g.material.userData.baseY.value = g.holder.position.y;
      // 다가올 때와 멈춰 있을 때는 해녀를 보고, 물러날 때는 등을 돌린다
      g.holder.rotation.y = g.phase === "out" ? g.away : Math.atan2(player.x - g.x, player.z - g.z);
      if (g.phase !== "stay") g.mixer.update(dt);
    }
  }

  return { list, spawn, update };
}
