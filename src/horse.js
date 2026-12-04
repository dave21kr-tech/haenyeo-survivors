// 제주마: 이동 속도를 마지막(3단계)까지 올리면 해녀가 말을 타고 달린다.
// 모델은 모양 변형(morph)으로 달리는 동작이 든 모델이라 복제하지 않고 한 마리만 쓴다.
// 해녀를 안장 높이(cfg.seat)로 올리는 것은 main.js 가 한다.
import * as THREE from "three";

// gltf: horse_run.glb, cfg: GAME.horse
export function createHorse(scene, gltf, cfg) {
  const model = gltf.scene;
  // 키를 cfg.height 로 맞추고 발밑 가운데를 원점에, 머리가 +z(앞)를 보게
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  const k = cfg.height / size.y;
  const center = box.getCenter(new THREE.Vector3());
  model.scale.multiplyScalar(k);
  model.position.set(-center.x * k, -box.min.y * k, -center.z * k);
  // 모양 변형 모델은 화면 밖 판정이 틀려 사라지는 일이 있어 늘 그린다
  model.traverse((o) => o.isMesh && (o.frustumCulled = false));

  const turn = new THREE.Group(); // 모델이 보는 쪽을 +z 로 돌려 두는 틀
  turn.rotation.y = cfg.yaw;
  turn.add(model);
  const frame = new THREE.Group();
  frame.name = "horse";
  frame.add(turn);
  frame.visible = false;
  scene.add(frame);

  const mixer = new THREE.AnimationMixer(model);
  const run = gltf.animations[0] ? mixer.clipAction(gltf.animations[0]).play() : null;

  // active: 말을 탔나, pos/y: 해녀 자리, facing: 해녀가 보는 쪽, moving: 걷는 중인가
  function update(dt, active, pos, y, facing, moving) {
    frame.visible = active;
    if (!active) return;
    frame.position.set(pos.x, y, pos.z);
    frame.rotation.y = facing;
    // 달릴 때만 다리를 움직이고, 서 있으면 그 자리에 멈춘다
    // (이 모델에는 달리기 동작만 있고 서 있는 모양이 없다)
    if (run) run.timeScale = moving ? cfg.runSpeed : 0;
    mixer.update(dt);
  }

  return { update, object: frame };
}
