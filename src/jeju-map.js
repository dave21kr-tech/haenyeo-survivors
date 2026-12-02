// 제주 바닷가 들판 맵.
// 걸을 수 있는 곳은 "위(북쪽)가 바닷물에 잘린 동그라미"다. 남쪽은 풀밭, 북쪽은 검은 모래 해변이고,
// 둥근 쪽 둘레만 현무암 돌담이 두른다. 해변은 물가까지 걸어 들어갈 수 있다.
// 안쪽엔 막히는 것이 하나도 없다 — 좀비 수십 마리가 쫓아오는 게임이라 걸리면 재미가 깨진다.
// 북쪽에 바다를 둔 까닭: 카메라가 늘 북쪽(화면 위)을 보고 있어서, 남쪽 풍경은 화면에 안 나온다.
import * as THREE from "three";
import { GAME } from "./config.js";
import { createFlatGrid } from "./grid.js";
import { COLORS, flat, makeLighthouse, makeOreum, makeTangerineTrees, pieceFrom, scatter } from "./jeju-props.js";
import { seededRandom } from "./logic.js";

const polar = (r, a) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });

// 땅 위에 납작하게 까는 무늬 (높이를 조금씩 달리해 서로 깜빡이며 겹치지 않게)
function patch(radiusX, radiusZ, color, at, y, rot = 0) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 9), flat(color));
  m.rotation.set(-Math.PI / 2, 0, rot);
  m.scale.set(radiusX, radiusZ, 1);
  m.position.set(at.x, y, at.z);
  return m;
}

// 바닥에 눕힌 판 (x 폭, z 깊이, 가운데 z)
function strip(width, depth, centerZ, y, material) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, centerZ);
  return m;
}

// models: { hareubang, palm, nature } — 불러온 GLB
export function createJejuMap(scene, models) {
  const R = GAME.map.radius;
  const waterZ = -GAME.map.shore; // 바닷물 선 (이보다 북쪽은 바다)
  const grassZ = waterZ + GAME.map.beach; // 해변이 끝나고 풀밭이 시작하는 선
  const rand = seededRandom(GAME.map.seed);
  const pick = (min, max) => min + rand() * (max - min);
  const landmarks = [];
  const put = (obj, x, z, y = 0, ry = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    scene.add(obj);
    return obj;
  };

  // ── 바다 · 물거품 · 검은 모래 해변 · 바깥 땅 ─────────────────
  scene.add(strip(400, 200, waterZ - 100, -0.05, flat(0x3fa9c9, { roughness: 0.4 })));
  scene.add(strip(400, 0.7, waterZ + 0.25, 0.005, flat(0xdff2f0))); // 물가에 밀려온 하얀 물거품
  scene.add(strip(400, GAME.map.beach, waterZ + GAME.map.beach / 2, -0.01, flat(0x3b3936))); // 제주의 검은 모래
  scene.add(strip(400, 400, grassZ + 200, -0.02, flat(0x4f7d3a)));

  // ── 놀이터 풀밭: 꼭짓점을 조금씩 흔든 격자 판에 조각마다 초록을 달리해 로우폴리 느낌 ──
  const fieldW = R * 2 + 3;
  const fieldD = R + 1.5 - grassZ;
  const indexed = new THREE.PlaneGeometry(fieldW, fieldD, 36, 24);
  const pos = indexed.attributes.position;
  const jitter = 0.7;
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = [pos.getX(i), pos.getY(i)];
    const inside = Math.abs(x) < fieldW / 2 - 0.01 && Math.abs(y) < fieldD / 2 - 0.01;
    const northEdge = y > fieldD / 2 - 0.01; // 해변과 맞닿는 쪽은 들쭉날쭉하게
    if (inside) pos.setXY(i, x + pick(-jitter, jitter), y + pick(-jitter, jitter));
    else if (northEdge) pos.setY(i, y + pick(-0.8, 0.6));
  }
  const fieldGeo = indexed.toNonIndexed();
  const colors = [];
  const c = new THREE.Color();
  for (let i = 0; i < fieldGeo.attributes.position.count; i += 3) {
    c.setHSL(0.26 + rand() * 0.04, 0.5, 0.33 + rand() * 0.06);
    for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b);
  }
  fieldGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const field = new THREE.Mesh(fieldGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  field.rotation.x = -Math.PI / 2;
  field.position.z = (R + 1.5 + grassZ) / 2;
  scene.add(field);

  // 풀밭 안 아무 곳 (해변에서 margin 만큼 떨어진)
  const fieldSpot = (margin) => {
    for (;;) {
      const p = polar(pick(0, R - margin), pick(0, Math.PI * 2));
      if (p.z > grassZ + margin) return p;
    }
  };
  // 유채꽃밭(노랑), 검은 흙 밭, 보리밭(연두) — 바닥 무늬일 뿐 걸리지 않는다
  const flowers = [];
  for (let i = 0; i < 6; i++) {
    const at = fieldSpot(7);
    const [rx, rz] = [pick(3, 6), pick(2.5, 5)];
    scene.add(patch(rx, rz, 0xf2cf2a, at, 0.02, pick(0, 3)));
    for (let k = 0; k < 40; k++) {
      const a = pick(0, Math.PI * 2);
      const r = Math.sqrt(rand());
      flowers.push({ x: at.x + Math.sin(a) * r * rx * 0.9, y: 0.08, z: at.z + Math.cos(a) * r * rz * 0.9, s: pick(0.7, 1.2), ry: pick(0, 6) });
    }
  }
  scene.add(scatter(new THREE.IcosahedronGeometry(0.12, 0), flat(0xffe14a), flowers));
  for (let i = 0; i < 4; i++) scene.add(patch(pick(3, 5), pick(2, 4), 0x4a3a2c, fieldSpot(6), 0.015, pick(0, 3)));
  for (let i = 0; i < 5; i++) scene.add(patch(pick(3, 6), pick(3, 5), 0x7fae45, fieldSpot(6), 0.01, pick(0, 3)));

  // ── 돌담: 동그라미의 둥근 쪽만, 해변 위로는 물가 바로 앞까지 ──────────
  const stones = [];
  for (const [ring, y] of [[R + 0.7, 0.25], [R + 0.7, 0.62]]) {
    const n = Math.round((Math.PI * 2 * ring) / 0.62);
    for (let i = 0; i < n; i++) {
      const p = polar(ring + pick(-0.12, 0.12), (i / n) * Math.PI * 2 + (y > 0.5 ? 0.02 : 0));
      if (p.z < waterZ + 0.6) continue; // 바닷물 쪽은 열어 둔다
      stones.push({ ...p, y, s: pick(0.33, 0.45), sy: pick(0.28, 0.38), ry: pick(0, 6) });
    }
  }
  scene.add(scatter(new THREE.DodecahedronGeometry(1, 0), flat(COLORS.basalt), stones));

  // ── 해안: 야자나무 · 바다 위 바위 · 방파제 등대 ──────────────
  // 야자나무는 돌담 밖 해변에만 심는다 (놀이터 안에 두면 좀비가 걸린다)
  let palms = 0;
  while (palms < 14) {
    const x = (rand() < 0.5 ? -1 : 1) * pick(18, 48);
    const z = pick(waterZ + 0.8, grassZ + 2.5);
    if (Math.hypot(x, z) < R + 2.2) continue;
    put(pieceFrom(models.palm, null, pick(5, 7)), x, z, 0, pick(0, Math.PI * 2));
    palms++;
  }
  const seaRocks = ["Stone01", "Stone02", "Stone03", "Stone04", "Stone05", "Stone06"];
  for (let i = 0; i < 10; i++) {
    const rock = pieceFrom(models.nature, seaRocks[i % seaRocks.length]);
    rock.scale.setScalar(pick(0.5, 1.1));
    put(rock, pick(-40, 40), pick(waterZ - 16, waterZ - 2.5), -0.45, pick(0, 6));
  }
  const pier = pieceFrom(models.nature, "Stone01");
  pier.scale.set(1.3, 1, 1.3);
  put(pier, R * 0.4, waterZ - 11, -0.5);
  put(makeLighthouse(), R * 0.4, waterZ - 11, 1.1);
  landmarks.push({ kind: "lighthouse", x: R * 0.4, z: waterZ - 11 });

  // ── 돌담 밖 풍경: 덤불 · 귤밭 · 오름 · 돌하르방 ─────────────
  const bushes = ["bush01", "bush02", "bush03"];
  for (let i = 0; i < 36; i++) {
    const p = polar(R + pick(1.8, 2.8), pick(0, Math.PI * 2));
    if (p.z < grassZ + 1) continue;
    const b = pieceFrom(models.nature, bushes[i % bushes.length]);
    b.scale.setScalar(pick(0.45, 0.7));
    put(b, p.x, p.z, 0, pick(0, 6));
  }
  const trees = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 46; i++) {
      const p = polar(R + 4.5 + row * 3.2, Math.PI * 1.35 + (i / 45) * Math.PI * 1.3 + row * 0.03);
      if (p.z > grassZ + 2) trees.push({ ...p, ry: pick(0, 6) });
    }
  }
  scene.add(makeTangerineTrees(trees, rand));
  for (const [a, r, rad, h] of [[1.3, R + 24, 14, 9], [1.9, R + 22, 10, 6], [4.4, R + 26, 18, 12], [4.95, R + 22, 11, 7]]) {
    const o = makeOreum(rad, h);
    Object.assign(o.position, { ...polar(r, a), y: -0.1 });
    scene.add(o);
  }
  // 돌하르방: 남·동·서, 그리고 해변으로 들어가는 양쪽 어귀에 하나씩. 놀이터 쪽을 바라본다
  const corner = Math.acos(grassZ / R);
  for (const a of [0.3, Math.PI / 2 + 0.2, (Math.PI * 3) / 2 - 0.2, corner - 0.08, Math.PI * 2 - corner + 0.08]) {
    const p = polar(R + 2.3, a);
    put(pieceFrom(models.hareubang, null, 2.2), p.x, p.z, 0, a + Math.PI);
    landmarks.push({ kind: "hareubang", ...p });
  }

  return { grid: createFlatGrid(R, GAME.map.cell, waterZ + 0.3), landmarks, radius: R, waterZ, grassZ };
}
