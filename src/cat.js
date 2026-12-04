// 길고양이 (패시브): 고르면 해녀 머리 위에 올라타 함께 다닌다. 체력 회복은 main.js 가 build.cat 으로 한다.
// 모델은 뼈대로 움직이는(스킨) 모델이라 복제하지 않고 한 마리만 쓴다. 모델에 든 동작을 계속 튼다.
import * as THREE from "three";

// gltf: famous_standing_cat_xd.glb, cfg: GAME.cat
export function createCat(scene, gltf, cfg) {
  const model = gltf.scene;
  // 키를 cfg.height 로 맞추고 발밑 가운데를 원점에 (뼈대가 움직인 모양 그대로 재려고 precise)
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  const k = cfg.height / size.y;
  model.scale.multiplyScalar(k);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x * k, -box.min.y * k, -center.z * k);
  // 뼈대 모델은 화면 밖 판정이 틀려 사라지는 일이 있어 늘 그린다
  model.traverse((o) => o.isMesh && (o.frustumCulled = false));

  const frame = new THREE.Group();
  frame.name = "cat";
  frame.add(model);
  frame.visible = false;
  scene.add(frame);

  const mixer = new THREE.AnimationMixer(model);
  if (gltf.animations[0]) mixer.clipAction(gltf.animations[0]).play();
  // active: 길고양이를 골랐나, pos/y: 해녀 자리, facing: 해녀가 보는 쪽
  function update(dt, active, pos, y, facing) {
    frame.visible = active;
    if (!active) return;
    // 해녀 머리 위에 앉아 해녀와 같은 쪽을 본다
    frame.position.set(pos.x, y + cfg.lift, pos.z);
    frame.rotation.y = facing;
    mixer.update(dt);
  }

  return { update, object: frame };
}
