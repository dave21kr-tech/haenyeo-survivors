// 해녀 할머니 캐릭터를 기본 도형으로 조립해 GLB 파일로 내보내는 스크립트.
// 왜 코드로 만드나: 블렌더 없이도 누구나 다시 만들고 고칠 수 있게 하려고.
// 실행: node tools/make-haenyeo.mjs  →  public/models/haenyeo.glb, tools/preview.html
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFileSync } from "node:fs";
import { makeClips } from "./haenyeo-animations.mjs";

// Node 에는 브라우저의 FileReader 가 없어서, 내보내기 도구가 쓰는 부분만 흉내 낸다.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:${blob.type};base64,` + Buffer.from(buf).toString("base64");
      this.onloadend?.();
    });
  }
};

// ── 색 (로우폴리라 각진 그림자가 보이도록 flatShading) ─────────────────
const mat = (name, color, extra = {}) =>
  new THREE.MeshStandardMaterial({ name, color, roughness: 0.8, flatShading: true, ...extra });
const M = {
  suit: mat("고무옷", 0x24262b, { roughness: 0.55 }),
  orange: mat("주황어깨", 0xf08a2c),
  skin: mat("피부", 0xf2c39b),
  cheek: mat("볼터치", 0xf08f8f),
  line: mat("눈입", 0x3a2a22),
  mask: mat("수경테", 0xe2566b),
  glass: mat("수경유리", 0x9fd8ec, { roughness: 0.15, metalness: 0.1 }),
  taewak: mat("테왁", 0xf7a26b),
  net: mat("그물", 0x2f9a6a),
  // 망사리는 속이 비치는 그물이라 반투명으로
  netBag: mat("망사리", 0x2f9a6a, { transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  rope: mat("밧줄", 0xf1ece0),
  belt: mat("연철", 0x5b5e66, { metalness: 0.4 }),
};

// 도형을 만들고 위치·회전·크기를 한 번에 정하는 도우미
function part(name, geo, material, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  m.position.set(...p);
  m.rotation.set(...r); // 네 번째 값으로 회전 순서를 바꿀 수 있다
  m.scale.set(...s);
  return m;
}
const sphere = (rad, w = 10, h = 7) => new THREE.SphereGeometry(rad, w, h);
const capsule = (rad, len) => new THREE.CapsuleGeometry(rad, len, 3, 8);
const arc = (rad, tube, angle) => new THREE.TorusGeometry(rad, tube, 4, 8, angle);

const root = new THREE.Group();
root.name = "Haenyeo";

// ── 몸통: 두 등신 귀여운 비율 (머리가 크고 몸이 짧다) ────────────────
const body = new THREE.Group();
body.name = "Body";
root.add(body);
body.add(part("Torso", capsule(0.2, 0.22), M.suit, { p: [0, 0.6, 0], s: [1.1, 1, 0.95] }));
// 첫 사진처럼 가슴·어깨를 덮는 주황 판
body.add(
  part("OrangeVest", new THREE.CylinderGeometry(0.205, 0.225, 0.17, 10, 1, true), M.orange, {
    p: [0, 0.72, 0],
    s: [1.1, 1, 0.96],
  }),
);
body.add(part("OrangeShoulders", sphere(0.205, 10, 4), M.orange, { p: [0, 0.79, 0], s: [1.1, 0.45, 0.96] }));
// 허리의 연철(납 벨트)
body.add(part("Belt", new THREE.TorusGeometry(0.215, 0.025, 4, 12), M.belt, { p: [0, 0.48, 0], r: [Math.PI / 2, 0, 0], s: [1.08, 0.95, 1] }));
for (const x of [-0.12, 0.12]) {
  body.add(part("BeltWeight", new THREE.BoxGeometry(0.07, 0.06, 0.04), M.belt, { p: [x, 0.48, 0.2] }));
}

// ── 머리: 고무 두건 + 얼굴 ────────────────────────────────────────
const head = new THREE.Group();
head.name = "Head";
head.position.set(0, 1.0, 0);
body.add(head); // 몸이 기울면 머리도 따라가도록 몸 안에 단다
head.add(part("Neck", new THREE.CylinderGeometry(0.11, 0.14, 0.12, 8), M.suit, { p: [0, -0.21, 0] }));
head.add(part("Hood", sphere(0.27, 12, 9), M.suit, { s: [1, 1.03, 0.97] }));
head.add(part("Face", sphere(0.2, 12, 8), M.skin, { p: [0, -0.03, 0.17], s: [0.95, 0.95, 0.65] }));
// 얼굴을 둥글게 감싸는 두건 테두리 — 두건과 얼굴의 경계를 깔끔하게 가린다
head.add(part("HoodRim", new THREE.TorusGeometry(0.19, 0.04, 5, 14), M.suit, { p: [0, -0.03, 0.19], s: [1, 1.05, 1] }));
head.add(part("Nose", sphere(0.028, 6, 4), M.skin, { p: [0, -0.04, 0.3] }));
// 웃느라 감긴 눈 (∩ 모양) — 할머니의 눈웃음
for (const x of [-0.075, 0.075]) {
  head.add(part("Eye", arc(0.032, 0.009, Math.PI), M.line, { p: [x, 0.0, 0.288], r: [-0.25, 0, 0] }));
  head.add(part("Cheek", sphere(0.04, 6, 4), M.cheek, { p: [x * 1.45, -0.075, 0.27], s: [1, 0.7, 0.4] }));
  // 눈가 주름 한 줄
  head.add(part("Wrinkle", arc(0.02, 0.005, Math.PI / 2), M.line, { p: [x * 1.75, 0.0, 0.258], r: [0, x > 0 ? 0.6 : -0.6, x > 0 ? -Math.PI / 4 : (Math.PI * 3) / 4] }));
}
head.add(part("Mouth", arc(0.04, 0.009, Math.PI), M.line, { p: [0, -0.095, 0.285], r: [-0.3, 0, Math.PI] }));

// 이마 위로 올려 쓴 수경
const goggles = new THREE.Group();
goggles.name = "Goggles";
goggles.position.set(0, 0.17, 0.215);
goggles.rotation.x = -0.65;
head.add(goggles);
for (const x of [-0.075, 0.075]) {
  goggles.add(part("GoggleRim", new THREE.TorusGeometry(0.06, 0.017, 4, 10), M.mask, { p: [x, 0, 0], s: [1, 0.8, 1] }));
  goggles.add(part("GoggleGlass", new THREE.CircleGeometry(0.058, 10), M.glass, { p: [x, 0, 0.004], s: [1, 0.8, 1] }));
}
goggles.add(part("GoggleBridge", new THREE.BoxGeometry(0.04, 0.025, 0.025), M.mask));
head.add(part("GoggleStrap", new THREE.TorusGeometry(0.262, 0.013, 3, 14), M.mask, { p: [0, 0.07, -0.01], r: [Math.PI / 2 + 0.45, 0, 0] }));

// ── 팔: 어깨에 관절(Group)을 두어 게임에서 흔들 수 있게 ────────────────
function makeArm(side) {
  const arm = new THREE.Group();
  arm.name = side < 0 ? "ArmR" : "ArmL";
  arm.position.set(0.25 * side, 0.78, 0);
  arm.rotation.z = 0.22 * side; // 살짝 벌린 자세
  arm.add(part("UpperArm", capsule(0.065, 0.2), M.suit, { p: [0, -0.15, 0] }));
  arm.add(part("Glove", sphere(0.07, 8, 6), M.suit, { p: [0, -0.32, 0.01], s: [1, 1.05, 0.9] }));
  body.add(arm);
  return arm;
}
makeArm(-1);
makeArm(1);


// ── 다리 ─────────────────────────────────────────────────────────
function makeLeg(side) {
  const leg = new THREE.Group();
  leg.name = side < 0 ? "LegR" : "LegL";
  leg.position.set(0.095 * side, 0.42, 0);
  leg.add(part("Thigh", capsule(0.085, 0.16), M.suit, { p: [0, -0.15, 0] }));
  leg.add(part("Boot", sphere(0.1, 8, 6), M.suit, { p: [0, -0.34, 0.04], s: [0.9, 0.7, 1.35] }));
  root.add(leg);
}
makeLeg(-1);
makeLeg(1);

// ── 테왁(부표) + 망사리(그물 자루): 왼쪽 옆구리에 멘다 ──────────────────
const gear = new THREE.Group();
gear.name = "Taewak";
gear.position.set(0.36, 0.58, -0.02);
gear.rotation.z = -0.12;
root.add(gear);
gear.add(part("Float", sphere(0.2, 12, 9), M.taewak, { s: [1, 0.85, 1] }));
// 두 번째 사진처럼 테왁을 감싼 초록 그물 줄 — 가로 띠와 세로 띠
gear.add(part("NetBand", new THREE.TorusGeometry(0.201, 0.008, 3, 14), M.net, { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.85] }));
for (const ry of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
  gear.add(part("NetRib", new THREE.TorusGeometry(0.2, 0.007, 3, 14), M.net, { r: [0, ry, 0], s: [1, 0.86, 1] }));
}
gear.add(part("RopeRing", new THREE.TorusGeometry(0.06, 0.012, 4, 8), M.rope, { p: [0, 0.18, 0], r: [Math.PI / 2, 0, 0] }));
// 망사리: 테왁 아래로 늘어진 그물 자루 (돌림 단면으로 주머니 모양)
const bagShape = [
  [0.02, -0.5],
  [0.07, -0.46],
  [0.11, -0.36],
  [0.12, -0.24],
  [0.1, -0.15],
].map(([x, y]) => new THREE.Vector2(x, y));
gear.add(part("Mangsari", new THREE.LatheGeometry(bagShape, 9), M.netBag, { p: [0.04, 0, 0.1] }));
gear.add(part("MangsariRim", new THREE.TorusGeometry(0.1, 0.012, 4, 10), M.rope, { p: [0.04, -0.15, 0.1], r: [Math.PI / 2, 0, 0] }));
// 오른쪽 어깨에서 왼쪽 허리로 내려오는 멜빵
body.add(part("Strap", new THREE.TorusGeometry(0.25, 0.016, 3, 18), M.rope, { p: [0, 0.63, 0], r: [Math.PI / 2, 0, 0.6, "ZYX"], s: [1.05, 0.88, 1] }));

// 원점이 발바닥에 오도록 맞춘다 (게임에서 바닥에 바로 세우려고)
root.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(root);
root.position.y -= box.min.y;

// ── 폴리곤 수 세기 ───────────────────────────────────────────────
let tris = 0;
root.traverse((o) => {
  if (o.isMesh) {
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  }
});
const size = box.getSize(new THREE.Vector3());
console.log(`삼각형 ${tris}개, 키 ${size.y.toFixed(2)}m, 폭 ${size.x.toFixed(2)}m`);

// ── 내보내기 ─────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.add(root);
const animations = makeClips(root);
console.log(`동작: ${animations.map((c) => c.name).join(", ")}`);
const glb = await new GLTFExporter().parseAsync(scene, { binary: true, animations });
const out = new URL("../public/models/haenyeo.glb", import.meta.url);
writeFileSync(out, Buffer.from(glb));
console.log(`저장: ${out.pathname} (${(glb.byteLength / 1024).toFixed(1)} KB)`);

// 확인용 미리보기 페이지 (node tools/serve.mjs 로 열기)
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>해녀 모델 미리보기</title>
<style>html,body{margin:0;height:100%;background:#cfe9f2;font-family:sans-serif}#info{position:fixed;left:12px;top:10px;color:#234}#btns{position:fixed;left:12px;bottom:14px;display:flex;gap:8px}button{font-size:15px;padding:8px 14px;border:0;border-radius:10px;background:#fff;color:#234;cursor:pointer}button.on{background:#f08a2c;color:#fff}</style></head>
<body><div id="info">해녀 할머니 · 삼각형 ${tris}개 · 마우스로 돌려보기</div><div id="btns"></div>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight); document.body.appendChild(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color(0xcfe9f2);
const c = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.01, 50); c.position.set(1.1, 1.0, 2.6);
const o = new OrbitControls(c, r.domElement); o.target.set(0, 0.62, 0); o.update();
s.add(new THREE.HemisphereLight(0xffffff, 0x88a0a8, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(2, 4, 3); s.add(d);
const g = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshStandardMaterial({ color: 0xd9c9a3 })); g.rotation.x = -Math.PI / 2; s.add(g);
// 동작 이름 → 버튼. 찌르기·맞기는 한 번만 하고 다시 서 있기로 돌아간다
const ONCE = ["Throw", "Hit"];
const LABEL = { Idle: "서 있기", Walk: "걷기", Throw: "소라 던지기", Hit: "맞기" };
let mixer, current;
new GLTFLoader().load("/public/models/haenyeo.glb", (gltf) => {
  s.add(gltf.scene); window.model = gltf.scene;
  mixer = new THREE.AnimationMixer(gltf.scene);
  const actions = Object.fromEntries(gltf.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
  window.actions = actions;
  const play = (name) => {
    const next = actions[name];
    if (ONCE.includes(name)) { next.setLoop(THREE.LoopOnce); next.clampWhenFinished = false; }
    next.reset().play();
    if (current && current !== next) current.crossFadeTo(next, 0.12, false);
    current = next;
    document.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.name === name));
  };
  window.play = play;
  mixer.addEventListener("finished", (e) => { if (e.action === current) play("Idle"); });
  for (const name of Object.keys(actions)) {
    const b = document.createElement("button"); b.textContent = LABEL[name] ?? name; b.dataset.name = name;
    b.onclick = () => play(name); document.getElementById("btns").appendChild(b);
  }
  play("Idle");
});
const clock = new THREE.Clock();
r.setAnimationLoop(() => { mixer?.update(clock.getDelta()); r.render(s, c); });
addEventListener("resize", () => { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight); });
</script></body></html>`;
writeFileSync(new URL("./preview.html", import.meta.url), html);
