// 2챕터 폭포 동굴 맵 (엔딩 만화 속 동굴을 본떴다).
// 남북으로 길쭉한 바닥을 이끼 낀 현무암 벽이 빙 두르고, 남쪽(화면 아래) 입구 너머에서 따뜻한 빛이 약하게 든다.
// 바닥엔 붉은 동백꽃과 꽃잎. 안쪽엔 막히는 것이 없다 — 바위는 벽 쪽(걸을 수 없는 곳)에만 둔다.
// 동굴은 어둡고 해녀 둘레만 횃불처럼 밝다. 그 둘레가 1분마다 넓어진다 (createCaveSky 의 setTorch, cave-rules.js 의 torchRadius).
// 숫자는 config.js 의 GAME.cave, 모델은 public/models/ch2 (assets.js 의 CAVE_FILES).
import * as THREE from "three";
import { GAME } from "./config.js";
import { atEntrance, createCaveGrid, insideCave, wallPoint } from "./cave-rules.js";
import { flat, pieceFrom, scatter } from "./jeju-props.js";
import { seededRandom } from "./logic.js";

// 동굴 하늘(?) — 배경·안개·조명. 카메라 맞추기(main.js 의 fitCamera)가 안개를 읽으므로 맵보다 먼저 부른다.
// 돌려주는 setTorch(r): 해녀 둘레 r 까지 밝힌다, follow(x, y, z): 횃불 빛이 해녀를 따라간다
export function createCaveSky(scene) {
  const { torch: cfg } = GAME.cave;
  const dark = new THREE.Color(0x07070a);
  const lit = new THREE.Color(0x3a2c1c); // 횃불이 동굴을 다 덮으면 배경도 따뜻한 어둠으로
  scene.background = dark.clone();
  scene.fog = new THREE.Fog(dark.clone(), 22, 60);
  // 횃불 밖도 아주 깜깜하지는 않게 — 노르스름한 빛이 은은하게
  scene.add(new THREE.HemisphereLight(0xffdc9a, 0x5a4228, 0.2));
  // 해녀 횃불 (주황보다 조금 노랗게). decay 0 = 거리에 따라 어두워지지 않고 distance 끝에서 부드럽게 사라진다
  // → distance 를 넓히면 밝은 둘레가 그만큼 넓어진다
  const torch = new THREE.PointLight(0xffd27a, cfg.intensity, cfg.radius.start, 0);
  // 빛이 머리 위에서 떨어지지 않고 동굴 입구(남쪽, +z) 쪽에서 비스듬히 들어오게: 해녀보다 입구 쪽 낮은 자리에 둔다
  const fromDoor = { back: 3, up: 1.3 };
  // 입구에서 동굴 안쪽(북쪽)으로 낮게 비치는 빛. 둘레가 넓어질수록 세진다 → 벽·적의 입구 쪽 면이 밝고 반대쪽엔 그늘
  const doorBeam = new THREE.DirectionalLight(0xffd27a, 0);
  doorBeam.position.set(0, 5, GAME.cave.halfD + 20);
  scene.add(torch, doorBeam, doorBeam.target); // target 은 원점(동굴 가운데)
  const follow = (x, y, z) => torch.position.set(x, y + fromDoor.up, z + fromDoor.back);
  function setTorch(r) {
    torch.distance = r;
    const k = (r - cfg.radius.start) / (cfg.radius.max - cfg.radius.start); // 0 처음 → 1 동굴 전체
    doorBeam.intensity = 0.15 + k * 0.9;
    scene.background.copy(dark).lerp(lit, k);
    scene.fog.color.copy(scene.background);
  }
  setTorch(cfg.radius.start);
  return { setTorch, follow };
}

// 꽃 모델(세 송이가 한 덩어리)에서 붉은 꽃(동백) 삼각형만 떼어 한 송이 모양을 만든다.
// 붉은 꽃은 모델 안에서 x < 4.5, y < -1.5 쪽에 있다 (Sketchfab 원본 좌표, 높이는 z)
function camelliaGeometry(gltf) {
  const mesh = gltf.scene.getObjectByProperty("isMesh", true);
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const pos = src.attributes.position;
  const uv = src.attributes.uv;
  const keep = { position: [], uv: [] };
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    if (cx > 4.5 || cy > -1.5) continue;
    for (let k = i; k < i + 3; k++) {
      keep.position.push(pos.getX(k), pos.getY(k), pos.getZ(k));
      if (uv) keep.uv.push(uv.getX(k), uv.getY(k));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(keep.position, 3));
  if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(keep.uv, 2));
  g.rotateX(-Math.PI / 2); // 원본은 z 가 위 → three.js 는 y 가 위
  g.computeBoundingBox();
  const box = g.boundingBox;
  const c = box.getCenter(new THREE.Vector3());
  g.translate(-c.x, -box.min.y, -c.z);
  const size = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  g.scale(0.5 / size, 0.5 / size, 0.5 / size); // 지름 0.5m
  g.computeVertexNormals();
  return { geometry: g, material: mesh.material };
}

// models: { caveRocks, flowers } — 불러온 GLB
export function createCaveMap(scene, models) {
  const cave = GAME.cave;
  const rand = seededRandom(cave.seed);
  const pick = (min, max) => min + rand() * (max - min);
  const put = (obj, x, z, y = 0, ry = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    scene.add(obj);
    return obj;
  };
  // 바닥 안 아무 곳 (벽에서 margin 만큼 떨어진)
  const floorSpot = (margin) => {
    for (;;) {
      const p = { x: pick(-cave.halfW, cave.halfW), z: pick(-cave.halfD, cave.halfD) };
      if (insideCave(p.x, p.z, cave, margin)) return p;
    }
  };

  // ── 바닥: 꼭짓점을 흔든 판에 조각마다 흙·돌 색을 달리. 입구 쪽은 빛을 받아 밝은 모래빛 ──
  const W = cave.halfW * 2 + 10;
  const D = cave.halfD * 2 + 16;
  const plane = new THREE.PlaneGeometry(W, D, 30, 60);
  const p = plane.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    if (Math.abs(x) < W / 2 - 0.01 && Math.abs(y) < D / 2 - 0.01) p.setXY(i, x + pick(-0.5, 0.5), y + pick(-0.5, 0.5));
  }
  const floorGeo = plane.toNonIndexed();
  const fp = floorGeo.attributes.position;
  const colors = [];
  const col = new THREE.Color();
  for (let i = 0; i < fp.count; i += 3) {
    const z = -(fp.getY(i) + fp.getY(i + 1) + fp.getY(i + 2)) / 3; // 판을 눕히면 y → -z
    const toDoor = THREE.MathUtils.clamp((z - cave.halfD * 0.35) / (cave.halfD * 0.75), 0, 1); // 입구에 가까울수록 1
    // 검은 현무암: 거의 무채색의 짙은 회색. 입구 쪽만 빛을 받은 흙이 조금 섞여 살짝 밝고 따뜻하다
    col.setHSL(0.07 + rand() * 0.02, 0.05 + toDoor * 0.08, 0.08 + rand() * 0.04 + toDoor * 0.07);
    for (let k = 0; k < 3; k++) colors.push(col.r, col.g, col.b);
  }
  floorGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 3; // 입구 쪽 통로까지 덮게 남쪽으로 조금
  scene.add(floor);

  // 이끼 (바닥 무늬일 뿐 걸리지 않는다)
  for (let i = 0; i < cave.moss; i++) {
    const at = floorSpot(2);
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 8), flat(rand() < 0.5 ? 0x2c3d22 : 0x354a27));
    m.rotation.set(-Math.PI / 2, 0, pick(0, 3));
    m.scale.set(pick(0.6, 1.6), pick(0.5, 1.2), 1);
    m.position.set(at.x, 0.01 + i * 0.0005, at.z);
    scene.add(m);
  }

  // ── 현무암 벽: 절벽·기둥 조각을 둘레에 빙 두른다. 남쪽은 카메라를 가리지 않게 낮게, 북쪽(안쪽)은 높게 ──
  const cliffs = ["Cliff_01", "Cliff_02", "Cliff_03", "Cliff_04", "Cliff_05", "Cliff_Rock_01", "Cliff_Rock_02", "Cliff_Rock_03",
    "Cliff_Rock_04", "Cliff_Rock_05", "Cliff_Rock_06", "Cliff_Rock_07", "Cliff_Rock_08", "Cliff_Rock_09"];
  const heightAtAngle = (a) => {
    const c = Math.cos(a); // 1 = 남쪽, -1 = 북쪽
    const h = cave.wall;
    return c > 0 ? h.side + (h.south - h.side) * c : h.side + (h.north - h.side) * -c;
  };
  // 타원 둘레를 따라 조각 너비만큼씩 걸어가며 세운다
  for (const [out, grow, step] of [[1.2, 1, 2.2], [4.2, 1.5, 3.4]]) {
    let a = 0;
    while (a < Math.PI * 2) {
      const ds = Math.hypot(cave.halfW * Math.cos(a), cave.halfD * Math.sin(a)); // 각도 1 당 둘레 길이
      a += step / ds;
      if (atEntrance(a, cave)) continue;
      if (out > 2 && Math.cos(a) > 0.2) continue; // 바깥 줄은 남쪽에 두지 않는다 (카메라가 그쪽에 있다)
      const at = wallPoint(a, cave, out + pick(-0.4, 0.4));
      const piece = pieceFrom(models.caveRocks, cliffs[Math.floor(rand() * cliffs.length)], heightAtAngle(a) * grow * pick(0.75, 1.15));
      put(piece, at.x, at.z, -0.2, pick(0, Math.PI * 2));
    }
  }
  // 벽 밑 바위 (걸을 수 없는 벽 쪽에 반쯤 걸치게)
  const rocks = ["Rock_01", "Rock_02", "Rock_03", "Rock_04"];
  for (let i = 0; i < 26; i++) {
    const a = pick(0, Math.PI * 2);
    if (atEntrance(a, cave)) continue;
    const at = wallPoint(a, cave, pick(0.3, 0.9));
    put(pieceFrom(models.caveRocks, rocks[i % rocks.length], pick(0.5, 1.2)), at.x, at.z, -0.1, pick(0, 6));
  }

  // ── 남쪽 입구: 낮은 바위로 짧은 통로를 만들고, 그 너머에 밝은 바깥(빛)을 둔다 ──
  const doorHalf = Math.sin(cave.entrance / 2) * cave.halfW + 1;
  for (let z = cave.halfD; z < cave.halfD + 8; z += 2) {
    for (const side of [-1, 1]) {
      const piece = pieceFrom(models.caveRocks, cliffs[5 + Math.floor(rand() * 9)], cave.wall.south * pick(0.9, 1.3));
      put(piece, side * (doorHalf + pick(0.5, 1.5)), z, -0.2, pick(0, 6));
    }
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(doorHalf * 2 + 6, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c9, fog: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.03, cave.halfD + 9);
  scene.add(glow);
  const doorLight = new THREE.PointLight(0xffd59a, 90, 30, 1.6);
  doorLight.position.set(0, 3, cave.halfD + 3);
  scene.add(doorLight);

  // ── 동백꽃 · 꽃잎 (엔딩 만화처럼 바닥에 붉게 흩어져 있다) ──
  const camellia = camelliaGeometry(models.flowers);
  const flowers = [];
  // 벽 둘레를 따라 불규칙하게: 각도도, 벽에서 떨어진 거리도 제멋대로 (입구 쪽은 비운다)
  while (flowers.length < cave.camellias) {
    const a = pick(0, Math.PI * 2);
    if (atEntrance(a, cave)) continue;
    flowers.push({ ...wallPoint(a, cave, pick(-1.8, -0.2)), y: 0.02, s: pick(0.6, 1.3), ry: pick(0, 6) });
  }
  scene.add(scatter(camellia.geometry, camellia.material, flowers));
  const petal = new THREE.CircleGeometry(0.09, 5).rotateX(-Math.PI / 2).scale(1, 1, 1.8);
  const petals = [];
  for (let i = 0; i < cave.petals; i++) petals.push({ ...floorSpot(0.5), y: 0.02 + rand() * 0.01, s: pick(0.7, 1.3), ry: pick(0, 6) });
  scene.add(scatter(petal, flat(0xc8222c, { side: THREE.DoubleSide }), petals));

  // radius = 미니맵이 맞추는 크기 (남북 반지름)
  return { grid: createCaveGrid(cave), landmarks: [], radius: cave.halfD, cave };
}
