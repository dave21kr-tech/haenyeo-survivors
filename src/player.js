// 해녀 모델을 불러와 동작을 섞어서 보여 준다.
//
// 몸을 세 부위(몸통·왼팔·오른팔)로 나눠, 부위마다 따로 동작을 고른다.
// 왜: 걸으면서 던지려면 "다리·몸통은 걷기, 오른팔은 던지기" 처럼 부위별로 달라야 한다.
// 한 부위에 두 동작이 동시에 걸리면 three.js 가 평균을 내서 둘 다 반쯤만 움직인다.
import * as THREE from "three";
import { wrapAngle } from "./logic.js";

// 트랙 이름 앞부분으로 부위를 가른다 (나머지는 모두 몸통)
const PARTS = {
  armL: ["ArmL."],
  armR: ["ArmR."],
};
const partOf = (track) => Object.keys(PARTS).find((p) => PARTS[p].some((n) => track.name.startsWith(n))) ?? "body";
const LAYERS = ["body", "armL", "armR"];

// 한 번만 하는 동작이 어느 부위를 차지하나
const ONE_SHOTS = { Throw: "armR", Hit: "body" };

const BLEND_SPEED = 10; // 걷기↔서기 바뀌는 빠르기 (초당)
const TAKE_SPEED = 18; // 한 번 동작이 부위를 넘겨받고 돌려주는 빠르기

// gltf: 불러온 haenyeo.glb (assets.js 가 한꺼번에 불러 준다)
export function createPlayer(scene, gltf) {
  const model = gltf.scene;
  scene.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const clipNamed = (name) => {
    const c = gltf.animations.find((a) => a.name === name);
    if (!c) throw new Error(`모델에 ${name} 동작이 없어요`);
    return c;
  };
  // 동작 하나를 한 부위 몫만 남긴 액션으로
  const actionFor = (name, layer) => {
    const c = clipNamed(name);
    const tracks = c.tracks.filter((t) => partOf(t) === layer);
    return mixer.clipAction(new THREE.AnimationClip(`${name}:${layer}`, c.duration, tracks));
  };

  const loco = {};
  for (const layer of LAYERS) {
    loco[layer] = { idle: actionFor("Idle", layer), walk: actionFor("Walk", layer) };
    loco[layer].idle.play();
    loco[layer].walk.play();
  }
  const once = {};
  for (const [name, layer] of Object.entries(ONE_SHOTS)) {
    const a = actionFor(name, layer);
    a.setLoop(THREE.LoopOnce);
    a.clampWhenFinished = false;
    once[name] = a;
  }

  // 엔딩 춤: 모델에 춤 동작이 없어서, 서 있기 동작 위에 팔·몸통·머리를 코드로 더 돌린다
  const part = (name) => model.getObjectByName(name);
  const bones = { head: part("Head"), armL: part("ArmL"), armR: part("ArmR") };
  let dancing = null; // { t, baseY } — 춤추는 중이면

  let moving = false;
  let walkMix = 0; // 0 = 서 있기, 1 = 걷기
  const taken = { body: 0, armL: 0, armR: 0 }; // 부위를 한 번 동작이 얼마나 차지했나
  let facing = 0;

  function play(name) {
    once[name].reset().play();
  }

  function update(dt) {
    walkMix += ((moving ? 1 : 0) - walkMix) * Math.min(1, dt * BLEND_SPEED);
    for (const layer of LAYERS) {
      const shot = Object.keys(ONE_SHOTS).find((n) => ONE_SHOTS[n] === layer && once[n].isRunning());
      taken[layer] += ((shot ? 1 : 0) - taken[layer]) * Math.min(1, dt * TAKE_SPEED);
      // 무게의 합이 1 이 되게 나눠 준다: 한 번 동작 몫을 빼고 남은 만큼 걷기·서기에
      const rest = 1 - taken[layer];
      loco[layer].idle.setEffectiveWeight(rest * (1 - walkMix));
      loco[layer].walk.setEffectiveWeight(rest * walkMix);
      if (shot) once[shot].setEffectiveWeight(taken[layer]);
    }
    mixer.update(dt);
    if (dancing) danceStep(dt);
  }

  // 카메라 쪽을 보고 깡충깡충 뛰며 팔을 번갈아 흔들고 고개를 까딱인다 (몸통은 흔들거나 돌리지 않는다)
  function danceStep(dt) {
    const t = (dancing.t += dt);
    const beat = t * Math.PI * 2; // 1초에 두 번 뛴다 (|sin| 은 반 바퀴마다 한 번)
    model.position.y = dancing.baseY + Math.abs(Math.sin(beat)) * 0.22;
    model.rotation.y = 0; // +z = 카메라 쪽
    const wave = Math.sin(beat * 1.5);
    // 왼팔은 +x 쪽에 붙어 있어 z축으로 + 만큼 돌리면 바깥·위로 든다 (오른팔은 반대)
    bones.armL?.rotateZ(1.9 + wave * 0.6);
    bones.armR?.rotateZ(-(1.9 - wave * 0.6));
    bones.head?.rotateX(Math.sin(beat) * 0.12);
  }

  return {
    model,
    get facing() {
      return facing;
    },
    setMoving(next) {
      moving = next;
    },
    // 바라볼 방향으로 천천히 돈다 (휙 돌면 어지럽다)
    turnTo(angle, dt, speed = 14) {
      facing = wrapAngle(facing + wrapAngle(angle - facing) * Math.min(1, dt * speed));
      model.rotation.y = facing;
    },
    // 엔딩 춤 시작 (멈춰 서서 춘다). baseY: 서 있는 땅 높이
    dance(baseY) {
      moving = false;
      dancing = { t: 0, baseY };
    },
    throw: () => play("Throw"),
    hurt: () => play("Hit"),
    update,
  };
}
