// 곧게 날아가는 던질 거리(귤·당근). 땅과 나란히 날고, 닿은 적에게 피해를 준다.
// pierce 가 참이면 맞혀도 사라지지 않고 계속 날아가며 (같은 적은 한 번만) 줄줄이 꿰뚫는다.
export function createBullets(scene) {
  const list = [];

  // object: 날아가는 쪽이 +z 인 모양, from: { x, y, z }, dir: 바닥 방향 각도
  function fire({ object, from, dir, speed, range, damage, radius, pierce = false, spin = 0 }) {
    object.position.set(from.x, from.y, from.z);
    object.rotation.set(0, dir, 0);
    scene.add(object);
    list.push({ object, x: from.x, z: from.z, dir, speed, left: range, damage, radius, pierce, spin, hitSet: new Set() });
  }

  function remove(b) {
    scene.remove(b.object);
    list.splice(list.indexOf(b), 1);
  }

  // enemies 중 이번 프레임에 맞은 것을 [{ enemy, damage, dir }] 로 돌려준다
  function update(dt, enemies) {
    const hits = [];
    for (const b of [...list]) {
      const step = b.speed * dt;
      b.x += Math.sin(b.dir) * step;
      b.z += Math.cos(b.dir) * step;
      b.left -= step;
      b.object.position.x = b.x;
      b.object.position.z = b.z;
      if (b.spin) b.object.children[0].rotation.x += b.spin * dt; // 귤은 데굴데굴 구르듯
      let gone = b.left <= 0;
      for (const e of enemies) {
        if (gone || b.hitSet.has(e)) continue;
        if (Math.hypot(e.x - b.x, e.z - b.z) > e.radius + b.radius) continue;
        b.hitSet.add(e);
        hits.push({ enemy: e, damage: b.damage, dir: b.dir });
        if (!b.pierce) gone = true;
      }
      if (gone) remove(b);
    }
    return hits;
  }

  return { list, fire, update };
}
