// 무기 모양. 귤·당근은 내려받은 에셋에서 떼어 쓰고, 문어는 코드로 만든다
// (에셋에 있던 문어는 다른 게임 캐릭터라 쓰지 않는다 — docs/architecture.md).
// 모두 가운데가 원점이고, 날아가는 쪽이 +z 인 틀(Group)로 돌려준다.
import * as THREE from "three";
import { flat, pieceFrom } from "../jeju-props.js";

// 흑돼지 색: 분홍 몸(Pink)·코(Pink2)를 검은색에 가까운 회색으로. 눈(Black)은 그대로
const PIG_COLORS = { Pink: 0x3a3a3d, Pink2: 0x56565b };
// 종이접기 돼지의 코가 바라보는 쪽을 +z 로 돌리는 각도 (이 모델은 처음부터 +z 를 본다)
const PIG_YAW = 0;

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

// 흑돼지: 종이접기 동물 묶음의 분홍 돼지(Cube 조각)를 검게 칠한다. 바닥 가운데가 원점, 코가 +z
export function makePig(origami, height) {
  const piece = pieceFrom(origami, "Cube", height);
  piece.traverse((m) => {
    if (!m.isMesh) return;
    const color = PIG_COLORS[m.material.name];
    // 재질은 원본과 나눠 쓰므로 복제해서 칠한다
    if (color === undefined) return;
    m.material = m.material.clone();
    m.material.map = null; // 분홍 무늬 그림이 있으면 지워야 색이 그대로 보인다
    m.material.color.setHex(color);
  });
  const frame = new THREE.Group();
  frame.name = "pig"; // #debug 에서 찾아보기 쉽게
  piece.rotation.y = PIG_YAW;
  frame.add(piece);
  return frame;
}

// 똥 장판: 바닥에 납작한 갈색 원(반지름 1, 크기는 쓰는 쪽에서) + 가운데 똥 무더기.
// 사라질 때 흐려지도록 장판마다 재질을 따로 쓴다 (patch.material.opacity)
export function makePoop() {
  const g = new THREE.Group();
  const patch = new THREE.Mesh(
    new THREE.CircleGeometry(1, 20),
    new THREE.MeshBasicMaterial({ color: 0x6b4a2a, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.y = 0.03; // 땅과 겹쳐 깜빡이지 않게 살짝 띄운다
  g.add(patch);
  const brown = flat(0x5a3a1e);
  // 아래부터 점점 작아지는 세 덩이 = 똥 모양
  [0.2, 0.15, 0.09].forEach((r, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), brown);
    m.scale.y = 0.7;
    m.position.y = 0.08 + i * 0.13;
    g.add(m);
  });
  return { object: g, patch };
}

// 스포트라이트: 위에서 비추는 빛 + 낮에도 보이게 반투명 빛기둥(원뿔). 꼭대기가 원점, 아래로 height
// 클럽 조명 둘: 돼지 왼쪽 위·오른쪽 위에서 돼지 발밑(원점)을 비춘다. 바닥에 닿는 빛의 반지름 = radius.
// 숫자는 돼지 크기 1 기준이라, 쓰는 쪽에서 틀 전체를 돼지 크기만큼 키운다.
// show(i): i 번 조명만 켠다 (번갈아 깜빡이게)
export function makeClubLights({ height, side, radius, colors, intensity }) {
  const g = new THREE.Group();
  const down = new THREE.Vector3(0, -1, 0);
  const lamps = colors.map((color, i) => {
    const top = new THREE.Vector3(i === 0 ? -side : side, height, 0);
    const length = top.length();
    // 거리에 따라 어두워지지 않게(decay 0) — 틀을 키워도 밝기가 같다
    const light = new THREE.SpotLight(color, intensity, 0, Math.atan(radius / length), 0.3, 0);
    light.position.copy(top);
    g.add(light, light.target); // target 은 틀의 원점 = 돼지 발밑
    // 낮에도 보이게 반투명 빛기둥: 꼭대기가 조명, 바닥 반지름이 radius 인 원뿔
    const geo = new THREE.ConeGeometry(radius, length, 24, 1, true);
    geo.translate(0, -length / 2, 0);
    const beam = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), // 더하기 섞기는 밝은 낮에 하얗게 바래서 보통 섞기
    );
    beam.position.copy(top);
    beam.quaternion.setFromUnitVectors(down, top.clone().negate().normalize());
    g.add(beam);
    return { light, beam };
  });
  const show = (on) => lamps.forEach(({ light, beam }, i) => (light.visible = beam.visible = i === on));
  show(0);
  return { object: g, show };
}

const URCHIN_COLOR = 0x3d2050; // 보라성게 (짙은 보라)

// 성게: 동그란 몸 + 사방으로 뻗은 가시. 가시는 공 위에 고르게 (피보나치 나선으로 자리 잡기)
export function makeUrchin(size) {
  const g = new THREE.Group();
  g.name = "urchin"; // #debug 에서 찾아보기 쉽게
  const skin = flat(URCHIN_COLOR);
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), skin));
  const geo = new THREE.ConeGeometry(0.05, 0.45, 4);
  geo.translate(0, 0.45 / 2 + 0.28, 0); // 뿌리가 몸 겉에 오게
  const up = new THREE.Vector3(0, 1, 0);
  const count = 30;
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996; // 황금각
    const m = new THREE.Mesh(geo, skin);
    m.quaternion.setFromUnitVectors(up, new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    g.add(m);
  }
  g.scale.setScalar(size);
  return g;
}

// 성게 가시 투사체: 가늘고 긴 원뿔, 뾰족한 끝이 +z(날아가는 쪽)
export function makeSpike(length) {
  const geo = new THREE.ConeGeometry(0.06, 0.6, 5);
  geo.rotateX(Math.PI / 2); // 원뿔 끝(+y)을 +z 로
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, flat(URCHIN_COLOR, { emissive: 0x3d1050 })));
  g.scale.setScalar(length);
  return g;
}

// 바닥에 퍼지는 고리 (성게 펑!, 돌하르방 흙먼지·충격파). 반지름 1, 쓰는 쪽에서 키우며 흐리게 한다
// inner = 안쪽 구멍 크기 (0~1, 작을수록 두툼한 고리)
export function makePop(color = 0xf2d6ff, inner = 0.6) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(inner, 1, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// 돌하르방: 맵에 서 있는 것과 같은 모델. 바닥 가운데가 원점, 키 height, 얼굴이 +z
export function makeHareubang(gltf, height) {
  const piece = pieceFrom(gltf, null, height);
  const frame = new THREE.Group();
  frame.name = "hareubang-weapon"; // #debug 에서 찾아보기 쉽게
  frame.add(piece);
  return frame;
}

// 메테오 꼬리불: 아래가 넓고 위로 뾰족한 주황 불길 (떨어지는 돌하르방 위에 붙인다). 키 1 기준
export function makeFlame() {
  const geo = new THREE.ConeGeometry(0.45, 1, 12, 1, true);
  geo.translate(0, 0.5, 0);
  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
}

// 떨어질 자리 표시: 바닥의 검은 그림자 원 (반지름 1)
export function makeShadowDisc() {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 28),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// 은빛 갈치: 길고 납작한 칼 모양 몸 (꼬리로 갈수록 가늘어져 실처럼). 머리(뾰족한 주둥이)가 +z.
// 위에서 내려다보는 카메라에서도 몸이 보이게 눕힌 뒤 살짝 비스듬히 기울인다
export function makeGalchi(length) {
  const L = length;
  const s = new THREE.Shape(); // x = 몸 길이 방향(+x 가 머리), y = 몸 폭
  // 폭은 진짜 갈치보다 넓게 (위에서 내려다봐도 몸이 잘 보이게)
  s.moveTo(0.5 * L, 0);
  s.lineTo(0.38 * L, 0.11 * L);
  s.lineTo(0.1 * L, 0.1 * L);
  s.lineTo(-0.3 * L, 0.055 * L);
  s.lineTo(-0.5 * L, 0.006 * L);
  s.lineTo(-0.5 * L, -0.006 * L);
  s.lineTo(-0.3 * L, -0.04 * L);
  s.lineTo(0.1 * L, -0.075 * L);
  s.lineTo(0.4 * L, -0.055 * L);
  s.closePath();
  const thick = 0.025 * L;
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  geo.translate(0, 0, -thick / 2);
  geo.rotateX(-Math.PI / 2); // 눕히기: 폭이 바닥과 나란히
  geo.rotateY(-Math.PI / 2); // 머리를 +z 로
  // 은빛: 환경 반사 그림이 없어서 금속성을 낮추고 살짝 스스로 빛나게 해 반짝여 보이게 한다
  const silver = new THREE.MeshStandardMaterial({ color: 0xe9f0f7, metalness: 0.35, roughness: 0.3, emissive: 0x5a6a7a, flatShading: true });
  const body = new THREE.Mesh(geo, silver);
  const tilt = new THREE.Group();
  tilt.rotation.z = 0.5; // 비스듬히 기울여 옆에서도 보이게
  tilt.add(body);
  const black = flat(0x111111);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025 * L, 6, 4), black);
    eye.position.set(side * 0.04 * L, thick * 0.6, 0.41 * L);
    tilt.add(eye);
  }
  const g = new THREE.Group();
  g.name = "galchi"; // #debug 에서 찾아보기 쉽게
  g.add(tilt);
  return g;
}

// 번개 자국: 갈치가 지나간 두 점을 잇는 가늘고 밝은 막대. 길이 1(+z), 쓰는 쪽에서 늘이고 흐리게 한다
export function makeStreak(color = 0xbfeaff) {
  const geo = new THREE.BoxGeometry(0.07, 0.07, 1);
  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
}
