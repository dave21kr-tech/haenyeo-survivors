// 좀비 팩(10종이 한 파일에 진열돼 있음)에서 좀비를 한 종씩 떼어 내 "찍어 내는 틀"로 만든다.
import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { GAME } from "./config.js";
import { retargetTrackNames } from "./retarget.js";

// 팩 안의 10종 중 다리를 크게 움직여 걷는 동작을 가진 좀비 (도구로 발 움직임을 재서 골랐다)
const WALK_SOURCE = "rig_CharRoot007";

const namesIn = (obj) => {
  const s = new Set();
  obj.traverse((o) => s.add(o.name));
  return s;
};

// 모델을 발바닥이 원점, 키가 height 가 되도록 감싼다
export function normalize(object, height) {
  const holder = new THREE.Group();
  holder.add(object);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const center = box.getCenter(new THREE.Vector3());
  object.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  const wrapper = new THREE.Group();
  wrapper.add(holder);
  holder.scale.setScalar(height / (box.max.y - box.min.y));
  return wrapper;
}

export function createZombieKit(gltf) {
  gltf.scene.updateMatrixWorld(true);
  const rootNode = gltf.scene.getObjectByName("RootNode");
  const rigs = rootNode.children.filter((c) => c.name.startsWith("rig_CharRoot"));
  const clip = gltf.animations[0];
  const source = rigs.find((r) => r.name === WALK_SOURCE);
  if (!source) throw new Error("좀비 팩에서 걷는 좀비를 찾지 못했어요");
  const sourceNames = namesIn(source);
  const walkTracks = clip.tracks.filter((t) => sourceNames.has(t.name.slice(0, t.name.lastIndexOf("."))));

  const variants = rigs.map((rig) => {
    // 원래 부모가 준 크기(0.01배)·회전을 그대로 이어받는 틀에 담아 떼어 낸다
    const inherit = new THREE.Group();
    rig.parent.matrixWorld.decompose(inherit.position, inherit.quaternion, inherit.scale);
    inherit.add(cloneSkinned(rig));
    const template = normalize(inherit, GAME.zombie.height);

    const tracks = retargetTrackNames(walkTracks, [...namesIn(rig)]).map(({ track, name }) => {
      const t = track.clone();
      t.name = name;
      return t;
    });
    return { template, walk: new THREE.AnimationClip(`ZombieWalk:${rig.name}`, clip.duration, tracks) };
  });

  // 좀비 한 마리 만들기: 모양 복제 + 재질 복제(맞을 때 혼자 번쩍이도록) + 걷기 동작
  function make(index = Math.floor(Math.random() * variants.length)) {
    const v = variants[index % variants.length];
    const object = cloneSkinned(v.template);
    const materials = [];
    object.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false; // 뼈로 움직이는 몸은 경계 상자가 정확하지 않아 가끔 사라진다
      o.material = o.material.clone();
      materials.push(o.material);
    });
    const mixer = new THREE.AnimationMixer(object);
    const action = mixer.clipAction(v.walk);
    action.time = Math.random() * v.walk.duration; // 모두 같은 걸음으로 걷지 않게
    action.play();
    return { object, mixer, materials };
  }

  return { count: variants.length, make };
}
