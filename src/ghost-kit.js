// 2챕터 원혼의 몸 틀. 사람 팩(low_poly_people_free_sample_pack.glb)에서 여자 둘·할머니·남자아이를 떼어 낸다.
// 어른 여자 셋은 원래 머리를 지우고 쪽머리 마네킹 머리(hair.glb)를 머리 뼈에 붙인다 — 엔딩 그림의 한복 여인들처럼.
// 어른 여자는 다리를 지우고 투명한 한복 치마를 허리(골반 뼈)에 입힌다 — 실루엣이 한복처럼 아래로 퍼지게.
// 팩의 동작(Take 001)은 사람마다 제자리에 선 동작인데, 턱 괴기·허리에 손 같은 자세가 섞여 있어
// 모두 할머니의 차분히 선 동작을 옮겨 받는다 (retarget.js). 원혼은 걷지 않고 미끄러지듯 떠서 다가온다 (ghosts.js).
import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { retargetTrackNames } from "./retarget.js";
import { normalize } from "./zombie-kit.js";

// 팩 안의 뼈대(rig) 이름 → 원혼 종류. bun: 원래 머리 대신 쪽머리 마네킹 머리 + 다리 대신 한복 치마
// pose: 두 손목을 가져갈 자리 [왼손, 오른손] (키 1m 기준, 사람은 +z 를 본다 — 왼쪽이 +x)
const HANDS_TOGETHER = [[0.025, 0.6, 0.12], [-0.025, 0.6, 0.12]]; // 배 앞에 두 손을 모은다
const HANDS_UP = [[0.07, 0.98, 0.03], [-0.07, 0.98, 0.03]]; // 머리 위로 두 손을 올린다 (지슬을 들고)
const PEOPLE = [
  { rig: "rig_CharRoot", kind: "adult", bun: true, pose: HANDS_TOGETHER }, // 평상복 여자 (금발 단발)
  { rig: "rig_CharRoot001", kind: "adult", bun: true, pose: HANDS_TOGETHER }, // 평상복 여자 (호박색 머리)
  { rig: "rig_CharRoot005", kind: "adult", bun: true, pose: HANDS_TOGETHER }, // 할머니
  { rig: "rig_CharRoot006", kind: "child", bun: false, pose: HANDS_UP, potato: true }, // 남자아이 — 지슬을 머리 위로
];

// 마네킹 머리(hair.glb)의 정수리 가운데 자리와 머리 너비 (파일 그대로의 단위 m) — 미리보기에서 재어 맞췄다
const HAIR_TOP = new THREE.Vector3(0.0455, 0.377, 0.116);
const HAIR_FIT = 0.95 / 0.164; // 할머니 머리 너비 0.164m 에 0.95배가 꼭 맞았다 → 머리 너비 1m 당 배율

const namesIn = (obj) => {
  const s = new Set();
  obj.traverse((o) => s.add(o.name));
  return s;
};

const STAND_RIG = "rig_CharRoot005"; // 할머니 — 두 팔을 내리고 차분히 선 동작
const STRAIGHT_RIG = "rig_CharRoot002"; // 수염 난 남자 — 허리를 곧게 펴고 선 동작 (아이 몸에 입힌다)
// 치마 속에 숨길 뼈: 다리 + 골반 + 가장 아래 허리 (투명한 치마 너머로 몸통이 비치지 않게). 가슴(Spine1)은 남긴다
const UNDER_SKIRT = /Thigh|Calf|Foot|Toe|Pelvis|Spine(\d{3})?_\d+$/;

// 치마 옆모습 [반지름, 높이] (키 1.6m 기준, 위에서 아래로). 가슴 아래에서 묶어 발목까지 종처럼 퍼진다
const SKIRT = [[0.14, 1.12], [0.17, 1.0], [0.22, 0.75], [0.26, 0.45], [0.3, 0.15], [0.32, 0.03]];

// bones(뼈 번호 Set)에 절반 넘게 붙어 움직이는 꼭짓점만으로 된 삼각형을 뺀다 (순수 함수 — 테스트용).
// index: 삼각형 꼭짓점 번호들, skinIndex·skinWeight: 꼭짓점마다 뼈 4개와 그 무게 (길이 4×꼭짓점 수)
// allow(v): 이 꼭짓점을 지워도 되는가 (치마 위로 나온 가슴은 남기려고)
export function withoutBones(index, skinIndex, skinWeight, bones, allow = () => true) {
  const onBones = (v) => {
    let w = 0;
    for (let k = 0; k < 4; k++) if (bones.has(skinIndex[v * 4 + k])) w += skinWeight[v * 4 + k];
    return w > 0.5 && allow(v);
  };
  const keep = [];
  const removed = [];
  for (let t = 0; t < index.length; t += 3) {
    const tri = [index[t], index[t + 1], index[t + 2]];
    (tri.every(onBones) ? removed : keep).push(...tri);
  }
  return { keep, removed };
}

// 몸(SkinnedMesh)에서 test(뼈 이름)에 맞는 뼈에 붙은 부분을 지우고, 지운 자리(월드 상자)를 돌려준다
// below: 이 높이보다 아래 꼭짓점만 지운다
function removePart(body, test, below = Infinity) {
  const g = body.geometry.clone(); // 팩 원본은 그대로 두고 이 틀만 바꾼다
  const bones = new Set();
  body.skeleton.bones.forEach((b, i) => test(b.name) && bones.add(i));
  const p = new THREE.Vector3();
  const low = (v) => body.localToWorld(body.getVertexPosition(v, p)).y < below;
  const { keep, removed } = withoutBones(g.index.array, g.attributes.skinIndex.array, g.attributes.skinWeight.array, bones, low);
  const box = new THREE.Box3();
  for (const v of removed) box.expandByPoint(body.localToWorld(body.getVertexPosition(v, p)));
  g.setIndex(keep);
  body.geometry = g;
  return box;
}

// 한복 치마: SKIRT 옆모습을 돌려 만든 종 모양. 몸 앞뒤가 좌우보다 얇아 앞뒤로 조금 납작하게
function makeSkirt(height) {
  const k = height / 1.6;
  const geo = new THREE.LatheGeometry(SKIRT.map(([r, y]) => new THREE.Vector2(r * k, y * k)), 24);
  geo.scale(1, 1, 0.8);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
}

// 지슬(감자): 울퉁불퉁한 갈색 덩이. 원혼 재질로 바꾸지 않고 제 색 그대로 둔다 (keep)
export function makePotato(size) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    // 자리마다 조금씩 다르게 부풀린다 (같은 자리의 꼭짓점은 같은 값 — 면이 갈라지지 않게, 매번 같은 모양)
    const bump = 1 + 0.12 * Math.sin(pos.getX(i) * 7 + pos.getY(i) * 5 + pos.getZ(i) * 3);
    pos.setXYZ(i, pos.getX(i) * bump, pos.getY(i) * bump, pos.getZ(i) * bump);
  }
  geo.scale(size * 0.6, size * 0.42, size * 0.45);
  geo.computeVertexNormals();
  const potato = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.9, flatShading: true }));
  potato.userData.keep = true;
  return potato;
}

// 팔 하나(위팔·아래팔)를 돌려 손목(hand)을 target(월드 자리)에 가져간다 — 관절을 하나씩 과녁 쪽으로 돌리기를 되풀이 (CCD)
function reach([upper, fore, hand], target) {
  const e = new THREE.Vector3();
  const j = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const wq = new THREE.Quaternion();
  const pq = new THREE.Quaternion();
  for (let it = 0; it < 20; it++) {
    for (const joint of [fore, upper]) {
      joint.getWorldPosition(j);
      const a = hand.getWorldPosition(e).sub(j).normalize();
      const b = target.clone().sub(j).normalize();
      q.setFromUnitVectors(a, b);
      joint.getWorldQuaternion(wq);
      joint.parent.getWorldQuaternion(pq);
      joint.quaternion.copy(pq.invert().multiply(q.multiply(wq)));
      joint.updateMatrixWorld(true);
    }
  }
}

// 선 동작(clip)을 한 번 입힌 뒤 두 팔을 pose 자리로 옮기고, 그 팔 자세를 고정한 새 동작을 돌려준다.
// whilePosed(왼손 뼈, 오른손 뼈): 자세를 잡은 동안 할 일 (손에 지슬 쥐여 주기)
// upright: 허리를 돌려 머리가 골반 바로 위에 오게 곧게 세운다 (빌려 온 동작에 몸이 기울어지는 아이)
// headRest: { bone, quaternion } — 머리 뼈를 이 방향(월드)으로 고정한다 (마네킹 머리를 붙일 때의 곧은 고개)
function posedClip(template, clip, pose, height, whilePosed = () => {}, upright = false, headRest = null) {
  const mixer = new THREE.AnimationMixer(template);
  mixer.clipAction(clip).play();
  mixer.update(0);
  template.updateMatrixWorld(true);
  const bone = (re) => {
    let found;
    template.traverse((o) => o.isBone && !found && re.test(o.name) && (found = o));
    return found;
  };
  const fixed = [];
  if (upright) {
    const spine = bone(/_Spine(\d{3})?_\d+$/);
    const s = spine.getWorldPosition(new THREE.Vector3());
    const up = bone(/_Head(\d{3})?_\d+$/).getWorldPosition(new THREE.Vector3()).sub(s).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
    const wq = spine.getWorldQuaternion(new THREE.Quaternion());
    spine.quaternion.copy(spine.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q.multiply(wq)));
    // 원래 팔을 옆으로 뻗은 모습으로 가운데를 잡아 몸이 옆으로 비켜 있다 — 골반이 한가운데 오게 옮긴다
    const pelvis = bone(/_Pelvis(\d{3})?_\d+$/);
    template.updateMatrixWorld(true);
    const p = pelvis.getWorldPosition(new THREE.Vector3());
    template.children[0].position.x -= p.x;
    template.children[0].position.z -= p.z;
    template.updateMatrixWorld(true);
    fixed.push(spine);
  }
  if (headRest) {
    // 할머니 동작은 고개를 숙이고 갸웃해서, 그대로 두면 마네킹 머리가 비뚤어 보인다
    const { bone: head, quaternion } = headRest;
    head.quaternion.copy(head.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(quaternion));
    template.updateMatrixWorld(true);
    fixed.push(head);
  }
  ["L", "R"].forEach((side, i) => {
    const arm = [bone(new RegExp(`_${side}_UpperArm`)), bone(new RegExp(`_${side}_Forearm`)), bone(new RegExp(`_${side}_Hand(\\d{3})?_\\d+$`))];
    reach(arm, new THREE.Vector3(...pose[i]).multiplyScalar(height));
    fixed.push(arm[0], arm[1]);
  });
  whilePosed(bone(/_L_Hand(\d{3})?_\d+$/), bone(/_R_Hand(\d{3})?_\d+$/));
  // 멈추면 믹서가 뼈를 처음 자세로 되돌리므로, 멈추기 전에 옮긴 팔 자세를 적어 둔다
  const names = new Set(fixed.map((b) => `${b.name}.quaternion`));
  const tracks = clip.tracks.filter((t) => !names.has(t.name));
  for (const b of fixed) tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, [0], b.quaternion.toArray()));
  mixer.stopAllAction();
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

// people, hair: GLTF. heights: { adult, child } 키(m)
export function createGhostKit(people, hair, heights) {
  people.scene.updateMatrixWorld(true);
  const clip = people.animations[0];
  const standNames = namesIn(people.scene.getObjectByName(STAND_RIG));
  const stand = clip.tracks.filter((t) => standNames.has(t.name.slice(0, t.name.lastIndexOf("."))));
  const straightNames = namesIn(people.scene.getObjectByName(STRAIGHT_RIG));
  const straight = clip.tracks.filter((t) => straightNames.has(t.name.slice(0, t.name.lastIndexOf("."))));

  const variants = PEOPLE.map(({ rig: rigName, kind, bun, pose, potato }) => {
    const rig = people.scene.getObjectByName(rigName);
    // 원래 부모의 크기(0.01배)·회전을 이어받아 떼어 내고, 사람이 +z 쪽을 보게 돌린다 (원혼이 해녀를 보도록 ghosts.js 가 돌린다)
    const inherit = new THREE.Group();
    rig.parent.matrixWorld.decompose(inherit.position, inherit.quaternion, inherit.scale);
    const copy = cloneSkinned(rig);
    inherit.add(copy);
    const face = new THREE.Vector3(0, -1, 0).applyQuaternion(rig.getWorldQuaternion(new THREE.Quaternion())); // 팩 뼈대는 -y 가 앞
    const turn = new THREE.Group();
    turn.add(inherit);
    turn.rotation.y = -Math.atan2(face.x, face.z);
    const template = normalize(turn, heights[kind]);
    template.updateMatrixWorld(true);

    const meshes = [];
    copy.traverse((o) => o.isSkinnedMesh && meshes.push(o));
    let headRest = null;
    if (bun) {
      // 가장 큰 조각이 몸, 나머지(머리카락·안경)는 숨긴다
      const body = meshes.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
      for (const m of meshes) if (m !== body) m.visible = false;
      const isHead = (n) => /Head\d*_/.test(n) && !/Nub/.test(n);
      const box = removePart(body, isHead);
      const bone = body.skeleton.bones.find((b) => isHead(b.name));
      const k = HAIR_FIT * (box.max.x - box.min.x);
      const head = hair.scene.clone();
      head.scale.setScalar(k);
      const top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.015 * k, (box.min.z + box.max.z) / 2);
      head.position.copy(top).sub(HAIR_TOP.clone().multiplyScalar(k));
      template.add(head);
      head.updateMatrixWorld(true);
      bone.attach(head); // 머리 뼈에 붙여 둔다 (고개 방향은 아래 posedClip 이 곧게 고정한다)
      headRest = { bone, quaternion: bone.getWorldQuaternion(new THREE.Quaternion()) };

      // 치마 속 몸(다리·골반·아랫배)을 지우고 치마를 입힌다.
      // 골반 뼈에 붙이면 사람마다 골반 기울기가 달라 치마가 비스듬해져서, 몸 틀에 곧게 세운다
      const skirtTop = (SKIRT[0][1] / 1.6) * heights[kind];
      removePart(body, (n) => UNDER_SKIRT.test(n), skirtTop - 0.02);
      template.add(makeSkirt(heights[kind]));
    }

    // 어른: 할머니의 선 동작을 이 사람 뼈 이름으로 옮긴다 (회전만 — 키가 달라도 몸이 뜨지 않게).
    // 아이: 할머니 동작은 등이 굽어 보이고, 아이 제 동작(과 기본 자세)은 몸을 한쪽으로 기울여 가리키는 자세라
    //   비뚤어져 보인다. 그래서 곧게 선 남자의 동작을 입힌다 (팔은 아래에서 새로 잡는다)
    const tracks = retargetTrackNames(kind === "child" ? straight : stand, [...namesIn(copy)]).map(({ track, name }) => {
      const t = track.clone();
      t.name = name;
      return t;
    });
    // 아이: 머리 위로 올린 두 손 사이(조금 위)에 지슬을 얹어 왼손에 붙인다 (손이 살짝 흔들려도 함께)
    const holdPotato = (hand, other) => {
      const jisul = makePotato(0.16);
      const l = hand.getWorldPosition(new THREE.Vector3());
      jisul.position.copy(other.getWorldPosition(new THREE.Vector3()).add(l).multiplyScalar(0.5)).add(new THREE.Vector3(0, 0.06, 0));
      template.add(jisul);
      jisul.updateMatrixWorld(true);
      hand.attach(jisul);
    };
    const idle = posedClip(template, new THREE.AnimationClip(`GhostIdle:${rigName}`, clip.duration, tracks), pose, heights[kind], potato ? holdPotato : undefined, kind === "child", headRest);
    return { kind, template, idle };
  });

  // kind 의 원혼 몸 하나 (같은 종류 중 무작위). 재질은 ghosts.js 가 실루엣으로 바꾼다
  function make(kind) {
    const pool = variants.filter((v) => v.kind === kind);
    const v = pool[Math.floor(Math.random() * pool.length)];
    const object = cloneSkinned(v.template);
    object.traverse((o) => {
      if (o.isMesh) o.frustumCulled = false; // 뼈로 움직이는 몸은 경계 상자가 정확하지 않아 가끔 사라진다
    });
    const mixer = new THREE.AnimationMixer(object);
    const action = mixer.clipAction(v.idle);
    action.time = Math.random() * v.idle.duration;
    action.play();
    return { object, mixer };
  }

  return { make };
}
