// 무기 모양. 귤·당근은 내려받은 에셋에서 떼어 쓰고, 문어는 코드로 만든다
// (에셋에 있던 문어는 다른 게임 캐릭터라 쓰지 않는다 — docs/architecture.md).
// 모두 가운데가 원점이고, 날아가는 쪽이 +z 인 틀(Group)로 돌려준다.
import * as THREE from "three";
import { flat, pieceFrom } from "../jeju-props.js";

// 조각의 모든 꼭짓점(틀 기준 좌표)
function pointsOf(object) {
  object.updateWorldMatrix(true, true);
  const inv = object.matrixWorld.clone().invert();
  const points = [];
  object.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    const toLocal = inv.clone().multiply(m.matrixWorld);
    for (let i = 0; i < pos.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(toLocal));
  });
  return points;
}

// 가운데를 원점으로 옮기고 크기를 size(가장 긴 변)로 맞춘다
function centered(piece, size) {
  const box = new THREE.Box3().setFromObject(piece);
  const dims = box.getSize(new THREE.Vector3());
  const inner = new THREE.Group();
  inner.add(piece);
  piece.position.sub(box.getCenter(new THREE.Vector3()));
  inner.scale.setScalar(size / Math.max(dims.x, dims.y, dims.z));
  const frame = new THREE.Group();
  frame.add(inner);
  return frame;
}

export function makeTangerine(fruits, size) {
  return centered(pieceFrom(fruits, "Orange"), size);
}

// 당근은 가장 긴 축의 두 끝 중 가는 쪽(뾰족한 끝)이 +z(날아가는 쪽)를 보게 돌린다.
// 왜 계산하나: 모델이 어느 쪽으로 누워 있는지 파일마다 달라서, 숫자로 정하면 거꾸로 날 수 있다.
export function makeCarrot(veges, length) {
  const frame = centered(pieceFrom(veges, "pSphere2"), length);
  const pts = pointsOf(frame);
  const box = new THREE.Box3().setFromPoints(pts);
  const dims = box.getSize(new THREE.Vector3());
  const axis = ["x", "y", "z"].reduce((a, b) => (dims[b] > dims[a] ? b : a));
  const width = (lo) => {
    const end = pts.filter((p) => (lo ? p[axis] < box.min[axis] + dims[axis] * 0.15 : p[axis] > box.max[axis] - dims[axis] * 0.15));
    const others = ["x", "y", "z"].filter((k) => k !== axis);
    return Math.max(...end.map((p) => Math.hypot(p[others[0]], p[others[1]])));
  };
  const tip = new THREE.Vector3();
  tip[axis] = width(false) < width(true) ? 1 : -1;
  const turned = new THREE.Group();
  turned.add(frame);
  frame.quaternion.setFromUnitVectors(tip, new THREE.Vector3(0, 0, 1));
  // 꽁지에 초록 잎 세 가닥 (에셋 조각에는 잎이 없다)
  const leaf = flat(0x4caf50);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(length * 0.06, length * 0.35, 4), leaf);
    m.rotation.x = -Math.PI / 2;
    m.rotation.y = (i - 1) * 0.5;
    m.position.set((i - 1) * length * 0.06, 0, -length * 0.62);
    turned.add(m);
  }
  return turned;
}

// 귀여운 돌문어: 동그란 머리 + 눈 + 여덟 다리. 다리는 tentacles 로 돌려줘 흔들 수 있게
export function makeOctopus(size) {
  const g = new THREE.Group();
  const skin = flat(0xe0605a);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), skin);
  head.scale.set(1, 1.15, 0.95);
  head.position.y = 0.62;
  g.add(head);
  const white = flat(0xffffff);
  const black = flat(0x222222);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), white);
    eye.position.set(s * 0.16, 0.55, 0.36);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), black);
    pupil.position.set(s * 0.16, 0.54, 0.45);
    g.add(eye, pupil);
  }
  const tentacles = [];
  const legGeo = new THREE.CylinderGeometry(0.04, 0.11, 0.6, 5);
  legGeo.translate(0, -0.3, 0); // 뿌리를 원점에 두어 뿌리를 축으로 흔든다
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.sin(a) * 0.25, 0.35, Math.cos(a) * 0.25);
    pivot.rotation.y = a;
    const leg = new THREE.Mesh(legGeo, skin);
    leg.rotation.x = -0.9; // 바깥(+z)으로 벌린다
    pivot.add(leg);
    g.add(pivot);
    tentacles.push(leg);
  }
  g.scale.setScalar(size);
  return { object: g, tentacles, skin }; // skin: 최고 레벨에서 색을 바꾸려고 (파란고리문어)
}
