// 제주 풍경 소품. 등대·귤나무·오름은 기본 도형으로 직접 만들고,
// 돌하르방·야자나무·바위·덤불은 내려받은 모델에서 떼어 쓴다(pieceFrom).
import * as THREE from "three";

export const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true, ...extra });

export const COLORS = {
  basalt: 0x45423f, // 현무암 (구멍 숭숭 검은 돌)
  basaltDark: 0x34312f,
  leaf: 0x2f6b34,
  tangerine: 0xf39a1e,
  trunk: 0x6b4a2f,
};

// 같은 모양을 여러 자리에 한 번에 그린다 (수백 개라도 그리기 명령은 한 번)
// places: [{ x, y, z, s, sy, ry }]
export function scatter(geometry, material, places) {
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  places.forEach(({ x, y = 0, z, s = 1, sy = s, ry = 0 }, i) => {
    m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(s, sy, s));
    mesh.setMatrixAt(i, m);
  });
  return mesh;
}

// 내려받은 모델(또는 그 안의 이름 붙은 조각 하나)을 복제해, 바닥 가운데가 원점이 되게 놓는다.
// height 를 주면 그 키로 맞춘다.
export function pieceFrom(gltf, name, height) {
  const src = name ? gltf.scene.getObjectByName(name) : gltf.scene;
  if (!src) throw new Error(`모델에서 ${name} 조각을 찾지 못했어요`);
  src.updateWorldMatrix(true, false);
  const inner = src.clone();
  // 조각이 원래 장면에서 받던 크기·회전은 살리고, 위치만 원점으로
  src.matrixWorld.decompose(new THREE.Vector3(), inner.quaternion, inner.scale);
  inner.position.set(0, 0, 0);
  const holder = new THREE.Group();
  holder.add(inner);
  const box = new THREE.Box3().setFromObject(holder);
  const center = box.getCenter(new THREE.Vector3());
  inner.position.set(-center.x, -box.min.y, -center.z);
  if (height) holder.scale.setScalar(height / (box.max.y - box.min.y));
  const piece = new THREE.Group();
  piece.add(holder);
  return piece;
}

// 빨강·하양 줄무늬 등대 (키 약 8m)
export function makeLighthouse() {
  const g = new THREE.Group();
  const red = flat(0xd9483b);
  const white = flat(0xf4f1ea);
  for (let i = 0; i < 5; i++) {
    const r0 = 1.3 - i * 0.14;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.14, r0, 1.3, 10), i % 2 ? white : red);
    m.position.y = 0.65 + i * 1.3;
    g.add(m);
  }
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.8, 8), flat(0xffe27a, { emissive: 0x996600 }));
  lamp.position.y = 7;
  g.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.7, 8), red);
  roof.position.y = 7.75;
  g.add(roof);
  return g;
}

// 귤나무 여러 그루: 줄기·잎·귤을 각각 한 번씩만 그린다
export function makeTangerineTrees(spots, rand) {
  const g = new THREE.Group();
  g.add(scatter(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 5), flat(COLORS.trunk), spots.map((p) => ({ ...p, y: 0.4 }))));
  g.add(scatter(new THREE.IcosahedronGeometry(1, 0), flat(COLORS.leaf), spots.map((p) => ({ ...p, y: 1.35, s: 1, sy: 0.85, ry: rand() * 6 }))));
  const fruits = [];
  for (const p of spots) {
    for (let i = 0; i < 6; i++) {
      const a = rand() * Math.PI * 2;
      const h = 1.1 + rand() * 0.6;
      fruits.push({ x: p.x + Math.sin(a) * 0.88, y: h, z: p.z + Math.cos(a) * 0.88 });
    }
  }
  g.add(scatter(new THREE.SphereGeometry(0.13, 6, 4), flat(COLORS.tangerine), fruits));
  return g;
}

// 오름(작은 화산 언덕): 위가 살짝 패인 둥근 언덕
export function makeOreum(radius, height, color = 0x6f9a4f) {
  const profile = [
    [radius, 0],
    [radius * 0.75, height * 0.45],
    [radius * 0.45, height * 0.85],
    [radius * 0.28, height],
    [radius * 0.2, height * 0.9],
    [0, height * 0.82],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.Mesh(new THREE.LatheGeometry(profile, 14), flat(color));
}
