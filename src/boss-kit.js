// 보스 5종의 모양과 동작. 모델마다 동작 사정이 달라서 세 가지 방법을 쓴다.
//  - clip   : 모델에 든 동작을 그대로 되풀이 (1 소, 5 용)
//  - mixamo : 믹사모 뼈인데 동작이 없음 → 팔·다리·허리 뼈를 코드로 돌려 뒤뚱뒤뚱 (2)
//  - waddle : 뼈가 없거나 쓸 만한 동작이 없음 → 몸 전체를 좌우로 흔들고 통통 튀게 (3 바나나, 4 SCP-939)
import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { normalize } from "./zombie-kit.js";

// 믹사모 뼈 이름에서 원하는 뼈 찾기 ("mixamorigLeftUpLeg_014" 처럼 뒤에 번호가 붙어 있다)
const findBone = (root, part) => {
  let found = null;
  root.traverse((o) => {
    if (!found && o.isBone && o.name.replace(/^mixamorig:?/, "").replace(/_\d+$/, "") === part) found = o;
  });
  return found;
};

// 동작 안에서 몸 전체를 멀리 옮기는 위치 트랙(루트 모션)은 높이만 남기고 앞뒤·좌우 이동을 지운다.
// 왜: 보스 위치는 게임이 정하는데, 동작이 몸을 끌고 가면 맞는 자리와 보이는 자리가 어긋난다.
// 트랙을 통째로 빼면 엉덩이가 바닥(묶인 자세 자리)으로 내려가 누운 것처럼 보여서 높이는 살린다.
function inPlace(clip, root, maxMove) {
  const tracks = clip.tracks.map((t) => {
    if (!t.name.endsWith(".position")) return t;
    const v = t.values;
    let far = 0;
    for (let i = 3; i < v.length; i += 3) far = Math.max(far, Math.hypot(v[i] - v[0], v[i + 1] - v[1], v[i + 2] - v[2]));
    if (far <= maxMove) return t;
    const node = root.getObjectByName(t.name.slice(0, t.name.lastIndexOf(".")));
    const toWorld = node?.parent?.matrixWorld;
    if (!toWorld) return t;
    const toLocal = toWorld.clone().invert();
    const p = new THREE.Vector3();
    const first = new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(toWorld);
    const flat = Float32Array.from(v);
    for (let i = 0; i < v.length; i += 3) {
      p.set(v[i], v[i + 1], v[i + 2]).applyMatrix4(toWorld);
      p.x = first.x; // 땅 위 자리는 처음 그대로, 높이(y)만 동작대로
      p.z = first.z;
      p.applyMatrix4(toLocal);
      flat[i] = p.x;
      flat[i + 1] = p.y;
      flat[i + 2] = p.z;
    }
    return new THREE.VectorKeyframeTrack(t.name, t.times, flat);
  });
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

function mixamoWalker(object, arms) {
  const bones = Object.fromEntries(["LeftArm", "RightArm", "LeftUpLeg", "RightUpLeg", "Spine"].map((p) => [p, findBone(object, p)]));
  const rest = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b?.quaternion.clone()]));
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pose = (name, x, y, z) => bones[name]?.quaternion.copy(rest[name]).multiply(q.setFromEuler(e.set(x, y, z)));
  let t = 0;
  return {
    update(dt) {
      t += dt;
      const s = Math.sin(t * 4);
      pose("LeftArm", ...arms.armL); // T 자로 벌린 팔을 내려 앞으로 내민다
      pose("RightArm", ...arms.armR);
      pose("LeftUpLeg", s * 0.45, 0, 0);
      pose("RightUpLeg", -s * 0.45, 0, 0);
      pose("Spine", 0, 0, s * 0.08);
    },
  };
}

function waddler(object) {
  let t = Math.random() * 10;
  return {
    update(dt) {
      t += dt;
      object.rotation.z = Math.sin(t * 5) * 0.12;
      object.position.y = Math.abs(Math.sin(t * 5)) * 0.15;
    },
  };
}

// gltf: 불러온 보스 GLB, cfg: config.js 의 GAME.bosses[i] (몬스터 GAME.monsters[i] 도 같은 틀로 만든다)
// cfg.clip 이 있으면 그 이름의 동작을, 없으면 첫 동작을 쓴다
export function createBossKit(gltf, cfg) {
  gltf.scene.updateMatrixWorld(true);
  const template = normalize(cloneSkinned(gltf.scene), cfg.height);
  const source = cfg.clip ? gltf.animations.find((a) => a.name === cfg.clip) : gltf.animations[0];
  const clip = cfg.motion === "clip" && source ? inPlace(source, gltf.scene, cfg.rootMotion ?? Infinity) : null;

  function make() {
    const inner = cloneSkinned(template);
    inner.rotation.y = cfg.yaw; // 모델이 앞(+z)을 보도록 돌리는 값
    // 몸이 긴 보스는 머리가 너무 앞으로 나와 해녀를 뚫고 지나가 보이므로 몸을 뒤로 물린다
    inner.position.z = cfg.back ? -cfg.back : 0;
    const object = new THREE.Group(); // 흔들기는 바깥 틀에 해서 방향 보정과 섞이지 않게
    object.add(inner);
    const materials = [];
    inner.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false; // 뼈로 움직이는 모델은 경계 상자가 틀려 화면 끝에서 사라질 수 있다
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      // matte: 금속 재질은 비출 주변 그림(환경맵)이 없으면 까맣게 나와서 금속성을 끈다 (부엉이)
      if (cfg.matte) for (const m of [o.material].flat()) m.metalness = 0;
      materials.push(...[o.material].flat());
    });
    let mixer;
    if (clip) {
      mixer = new THREE.AnimationMixer(inner);
      mixer.clipAction(clip).play();
    } else if (cfg.motion === "mixamo") mixer = mixamoWalker(inner, cfg);
    else mixer = waddler(object);
    return { object, mixer, materials };
  }

  return { make };
}
