// 해녀 모델의 동작(애니메이션) 클립. 뼈대 없이 팔·다리·머리 Group 을 돌리고 움직인다.
// 왜 "쉬는 자세에서 얼마나 바뀌나"로 적나: 모델 모양을 고쳐도 동작 숫자는 그대로 쓰려고.
import * as THREE from "three";

// 쉬는 자세 회전에 [x, y, z] 만큼 더한 회전들을 쿼터니언 트랙으로 만든다
function turn(node, times, offsets) {
  const rest = node.rotation;
  const values = offsets.flatMap(([x, y, z]) => {
    const e = new THREE.Euler(rest.x + x, rest.y + y, rest.z + z, rest.order);
    return new THREE.Quaternion().setFromEuler(e).toArray();
  });
  return new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values);
}

// 쉬는 자세 위치에 [x, y, z] 만큼 더한 위치들
function move(node, times, offsets) {
  const rest = node.position;
  const values = offsets.flatMap(([x, y, z]) => [rest.x + x, rest.y + y, rest.z + z]);
  return new THREE.VectorKeyframeTrack(`${node.name}.position`, times, values);
}

export function makeClips(root) {
  const n = (name) => {
    const node = root.getObjectByName(name);
    if (!node) throw new Error(`${name} 부품이 없어요`);
    return node;
  };
  const [body, head, armL, armR, legL, legR, taewak] = ["Body", "Head", "ArmL", "ArmR", "LegL", "LegR", "Taewak"].map(n);
  const up = (y) => [0, y, 0];
  const rx = (x) => [x, 0, 0];

  // 가만히 서서 숨쉬기 — 2초 반복
  const t2 = [0, 1, 2];
  const idle = new THREE.AnimationClip("Idle", 2, [
    move(body, t2, [up(0), up(0.012), up(0)]),
    move(head, t2, [up(0), up(0.018), up(0)]),
    turn(head, [0, 0.5, 1.5, 2], [[0, 0, 0], [0, 0, 0.05], [0, 0, -0.05], [0, 0, 0]]),
    turn(armL, t2, [[0, 0, 0], [0, 0, 0.06], [0, 0, 0]]),
    turn(armR, t2, [[0, 0, 0], [0, 0, -0.06], [0, 0, 0]]),
    move(taewak, t2, [up(0), up(0.01), up(0)]),
  ]);

  // 아장아장 걷기 — 0.6초에 두 걸음. 걸음마다 몸이 통통 튄다
  const w = [0, 0.15, 0.3, 0.45, 0.6];
  const bob = [up(0), up(0.035), up(0), up(0.035), up(0)];
  const walk = new THREE.AnimationClip("Walk", 0.6, [
    turn(legL, w, [rx(0.55), rx(0), rx(-0.55), rx(0), rx(0.55)]),
    turn(legR, w, [rx(-0.55), rx(0), rx(0.55), rx(0), rx(-0.55)]),
    turn(armL, w, [rx(-0.3), rx(0), rx(0.3), rx(0), rx(-0.3)]),
    turn(armR, w, [rx(0.45), rx(0), rx(-0.45), rx(0), rx(0.45)]),
    move(body, w, bob),
    move(head, w, bob),
    turn(head, w, [[0, 0, 0.06], [0, 0, 0], [0, 0, -0.06], [0, 0, 0], [0, 0, 0.06]]),
    move(taewak, w, [up(0), up(0.045), up(0), up(0.045), up(0)]),
    turn(taewak, w, [rx(0.15), rx(0), rx(-0.15), rx(0), rx(0.15)]),
  ]);

  // 소라 던지기 (기본 자동 공격) — 0.55초 한 번. 오른손을 머리 뒤로 젖혔다가 앞으로 휙.
  // 0.26초쯤 손이 머리 앞을 지날 때 소라가 손을 떠난다 (게임 쪽 THROW_RELEASE 와 맞춘다)
  const th = [0, 0.18, 0.26, 0.4, 0.55];
  const toss = new THREE.AnimationClip("Throw", 0.55, [
    turn(armR, th, [[0, 0, 0], [2.6, 0, 0.1], [0.4, 0, 0.15], [-0.9, 0, 0.1], [0, 0, 0]]),
  ]);

  // 좀비에게 맞았을 때 움찔 — 0.4초 한 번
  const h = [0, 0.08, 0.4];
  const hit = new THREE.AnimationClip("Hit", 0.4, [
    turn(body, h, [rx(0), rx(-0.15), rx(0)]),
    turn(head, h, [rx(0), rx(-0.3), rx(0)]),
    turn(armL, h, [[0, 0, 0], [0, 0, 0.5], [0, 0, 0]]),
    turn(armR, h, [[0, 0, 0], [0, 0, -0.5], [0, 0, 0]]),
  ]);

  return [idle, walk, toss, hit];
}
