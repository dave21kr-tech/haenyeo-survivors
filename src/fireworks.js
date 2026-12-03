// 엔딩 폭죽: 땅에서 불씨가 솟아올라 하늘에서 터지고, 불꽃 조각이 중력에 떨어지며 사라진다.
// 숫자는 config.js 의 GAME.ending.fireworks.
import * as THREE from "three";

// 공 모양으로 고르게 흩어지는 방향 count 개 (순수 함수 — 테스트용으로 내보낸다)
// 황금각으로 돌려 가며 위아래로 나누면 한쪽에 몰리지 않는다
export function burstDirections(count) {
  const out = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    out.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r });
  }
  return out;
}

// 불꽃 조각 모양: 가운데가 하얗게 빛나고 가장자리로 갈수록 투명한 동그라미 (점은 그냥 두면 네모로 그려진다)
function sparkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const g = canvas.getContext("2d");
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.9)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

export function createFireworks(scene, cfg) {
  const spark = sparkTexture();
  const shells = []; // 솟아오르는 불씨 { mesh, from, to, t }
  const bursts = []; // 터진 불꽃 { points, vel, t }
  const dirs = burstDirections(cfg.count);
  const shellGeometry = new THREE.SphereGeometry(0.08, 6, 4);
  let timer = 0;

  function launch(center) {
    const color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
    const from = { x: center.x + (Math.random() - 0.5) * cfg.spread * 2, y: center.y, z: center.z - cfg.behind - Math.random() * cfg.spread };
    const height = cfg.height[0] + Math.random() * (cfg.height[1] - cfg.height[0]);
    const mesh = new THREE.Mesh(shellGeometry, new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(from.x, from.y, from.z);
    scene.add(mesh);
    shells.push({ mesh, color, from, to: { x: from.x, y: center.y + height, z: from.z }, t: 0 });
  }

  function explode(at, color) {
    const positions = new Float32Array(dirs.length * 3);
    for (let i = 0; i < dirs.length; i++) positions.set([at.x, at.y, at.z], i * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    // 낮 하늘이 밝아서 더하기 섞기(Additive)를 쓰면 하늘에 묻혀 안 보인다 → 보통 섞기로 색을 그대로
    const material = new THREE.PointsMaterial({ color, map: spark, size: cfg.size, transparent: true, depthWrite: false, fog: false });
    const points = new THREE.Points(geometry, material);
    scene.add(points);
    const speed = cfg.speed * (0.8 + Math.random() * 0.4);
    // 조각마다 빠르기를 조금씩 달리해야 동그란 껍질만 남지 않고 속이 찬다
    const vel = dirs.map((d) => {
      const k = speed * (0.6 + Math.random() * 0.4);
      return { x: d.x * k, y: d.y * k, z: d.z * k };
    });
    bursts.push({ points, vel, t: 0 });
  }

  const dispose = (obj) => {
    scene.remove(obj);
    obj.geometry.dispose?.();
    obj.material.dispose();
  };

  // center: 폭죽을 쏘아 올릴 자리 (해녀 둘레)
  function update(dt, center) {
    timer -= dt;
    if (timer <= 0) {
      timer = cfg.every * (0.6 + Math.random() * 0.8);
      launch(center);
    }
    for (const s of [...shells]) {
      s.t += dt;
      const k = Math.min(1, s.t / cfg.rise);
      const ease = 1 - (1 - k) * (1 - k); // 위로 갈수록 느려진다
      s.mesh.position.set(s.from.x, s.from.y + (s.to.y - s.from.y) * ease, s.from.z);
      if (k >= 1) {
        explode(s.mesh.position, s.color);
        scene.remove(s.mesh); // 불씨 모양(shellGeometry)은 다 같이 쓰므로 재질만 버린다
        s.mesh.material.dispose();
        shells.splice(shells.indexOf(s), 1);
      }
    }
    for (const b of [...bursts]) {
      b.t += dt;
      const pos = b.points.geometry.attributes.position;
      b.vel.forEach((v, i) => {
        v.y -= cfg.gravity * dt;
        v.x *= 1 - dt * 0.8; // 공기 저항: 퍼지다가 느려진다
        v.z *= 1 - dt * 0.8;
        pos.setXYZ(i, pos.getX(i) + v.x * dt, pos.getY(i) + v.y * dt, pos.getZ(i) + v.z * dt);
      });
      pos.needsUpdate = true;
      b.points.material.opacity = Math.max(0, 1 - b.t / cfg.life);
      if (b.t >= cfg.life) {
        dispose(b.points);
        bursts.splice(bursts.indexOf(b), 1);
      }
    }
  }

  return { update, launch };
}
