// 해안가 불턱 세 곳: 둥근 현무암 돌담(입구는 한쪽) · 가운데 모닥불 · "불턱" 이름표.
// 모닥불 곁에 군고구마(감저)가 주기적으로 구워지고, 먹으면 체력이 회복된다.
// 담·입구 규칙은 bulteok-rules.js, 숫자는 config.js 의 GAME.bulteok.
import * as THREE from "three";
import { BRAND } from "./brand.js";
import { carveHut } from "./bulteok-rules.js";
import { COLORS, flat, scatter } from "./jeju-props.js";
import { seededRandom } from "./logic.js";

// 글씨를 그린 판 (늘 카메라를 본다)
function makeLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const g = canvas.getContext("2d");
  g.fillStyle = "rgba(31, 52, 64, 0.78)";
  g.beginPath();
  g.roundRect(8, 12, 240, 72, 20);
  g.fill();
  g.fillStyle = "#ffd27a";
  g.font = "bold 46px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 50, 224); // 영어처럼 긴 이름은 판 너비에 맞게 줄인다
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
  sprite.scale.set(2.4, 0.9, 1);
  return sprite;
}

// 모닥불: 엇갈린 장작 둘 + 흔들리는 불꽃 셋
function makeFire() {
  const g = new THREE.Group();
  const wood = flat(COLORS.trunk);
  for (const r of [0.6, -0.6]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), wood);
    log.rotation.set(Math.PI / 2, r, 0);
    log.position.y = 0.08;
    g.add(log);
  }
  const flames = [
    [0xff6a1a, 0.22, 0.6, 0],
    [0xffb31a, 0.15, 0.45, 0.12],
    [0xffe27a, 0.08, 0.3, -0.1],
  ].map(([color, r, h, dx]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), new THREE.MeshBasicMaterial({ color }));
    m.position.set(dx, 0.12 + h / 2, 0);
    m.userData.h = h;
    g.add(m);
    return m;
  });
  return { object: g, flames };
}

// 군고구마 (회복 아이템)
const potatoGeometry = new THREE.SphereGeometry(0.2, 8, 6).scale(1.6, 0.8, 0.8);
const potatoMaterial = new THREE.MeshStandardMaterial({ color: 0x8a3f4f, emissive: 0x5a1a10, roughness: 0.6, flatShading: true });

export function createBulteoks(scene, grid, cfg) {
  const rand = seededRandom(77);
  const huts = cfg.spots.map((s) => ({ ...s }));
  const stones = [];
  for (const hut of huts) {
    carveHut(grid, hut, cfg);
    // 두 줄로 쌓은 돌담. 입구 쪽 gap 만큼은 비운다
    for (const [y, s] of [[0.28, 0.42], [0.7, 0.36], [1.05, 0.3]]) {
      const n = Math.round((Math.PI * 2 * cfg.radius) / 0.55);
      for (let i = 0; i < n; i++) {
        const a = hut.door + cfg.gap / 2 + ((Math.PI * 2 - cfg.gap) * (i + 0.5)) / n;
        stones.push({
          x: hut.x + Math.sin(a) * (cfg.radius + (rand() - 0.5) * 0.12),
          z: hut.z + Math.cos(a) * (cfg.radius + (rand() - 0.5) * 0.12),
          y, s: s * (0.85 + rand() * 0.3), sy: s * 0.8, ry: rand() * 6,
        });
      }
    }
    const fire = makeFire();
    fire.object.position.set(hut.x, 0, hut.z);
    scene.add(fire.object);
    const label = makeLabel(BRAND.bulteok);
    label.position.set(hut.x, 2.6, hut.z);
    scene.add(label);
    // 고구마는 모닥불에서 입구 쪽으로 조금 — 먹으려면 안까지 들어와야 한다
    const at = { x: hut.x + Math.sin(hut.door) * cfg.heal.offset, z: hut.z + Math.cos(hut.door) * cfg.heal.offset };
    const potato = new THREE.Mesh(potatoGeometry, potatoMaterial);
    potato.visible = false;
    scene.add(potato);
    Object.assign(hut, { flames: fire.flames, potato, at, ready: false, timer: cfg.heal.first });
  }
  scene.add(scatter(new THREE.DodecahedronGeometry(1, 0), flat(COLORS.basalt), stones));

  // 매 프레임: 불꽃 흔들기, 고구마 굽기, 먹기. canEat = 체력이 덜 찼을 때만 먹는다.
  // 이번 프레임에 먹은 수를 돌려준다
  function update(dt, time, player, canEat) {
    let eaten = 0;
    for (const hut of huts) {
      hut.flames.forEach((f, i) => {
        const k = 1 + Math.sin(time * 9 + i * 2 + hut.x) * 0.15;
        f.scale.set(1, k, 1);
        f.position.y = 0.12 + (f.userData.h * k) / 2;
      });
      if (!hut.ready) {
        hut.timer -= dt;
        if (hut.timer <= 0) hut.ready = true;
      }
      hut.potato.visible = hut.ready;
      if (!hut.ready) continue;
      hut.potato.position.set(hut.at.x, 0.35 + Math.sin(time * 3) * 0.08, hut.at.z);
      hut.potato.rotation.y = time * 1.5;
      if (canEat && Math.hypot(player.x - hut.at.x, player.z - hut.at.z) < cfg.heal.pickup) {
        hut.ready = false;
        hut.timer = cfg.heal.every;
        eaten++;
      }
    }
    return eaten;
  }

  return { huts, update };
}
