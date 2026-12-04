// 게임 규칙을 화면(three.js) 없이 계산하는 순수 함수들.
// 왜 따로 두나: 브라우저를 띄우지 않고도 `npm test` 로 규칙을 확인하려고.
// 위치는 모두 바닥 평면의 { x, z } 로 다룬다.

export function distance(a, b) {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

// a 에서 b 를 바라보는 각도. 모델이 +z 를 보고 있으므로 rotation.y 에 그대로 넣으면 된다
export function angleTo(a, b) {
  return Math.atan2(b.x - a.x, b.z - a.z);
}

// 각도를 -π ~ π 사이로 접는다 (359° 와 1° 가 2° 차이로 계산되도록)
export function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// from 에서 to 쪽으로 step 만큼 다가간 위치. 지나치지 않는다
export function stepToward(from, to, step) {
  const d = distance(from, to);
  if (d <= step || d === 0) return { x: to.x, z: to.z };
  return { x: from.x + ((to.x - from.x) / d) * step, z: from.z + ((to.z - from.z) / d) * step };
}

// center 둘레 roam 안의 무작위 지점 (흑돼지가 뛰어갈 곳). 너무 가깝지 않게 roam 의 0.35~1 사이
export function wanderPoint(center, roam, rand = Math.random) {
  const a = rand() * Math.PI * 2;
  const r = roam * (0.35 + 0.65 * rand());
  return { x: center.x + Math.sin(a) * r, z: center.z + Math.cos(a) * r };
}

// 이 레벨 흑돼지의 똥 설정. pig = GAME.weapons.pig. 최고 레벨이면 evolved.poop 을 덮어 쓴다
export function poopStats(pig, level, maxLevel) {
  if (level >= maxLevel) return { ...pig.poop, ...pig.evolved.poop };
  const n = level - 1;
  return { ...pig.poop, damage: pig.poop.damage + pig.perLevel.damage * n, every: pig.poop.every + pig.perLevel.every * n };
}

// 던진 성게가 지금 어디쯤인가: 날아가는 중(fly) → 바닥에 박힘(stuck, fuse 초 동안) → 터짐(boom)
export function urchinPhase(age, flight, fuse) {
  if (age < flight) return "fly";
  return age < flight + fuse ? "stuck" : "boom";
}

// 돌하르방이 바닥에서 얼마나 위·아래에 있나 (0 = 다 올라옴, -height = 땅속). 끝났으면 null.
// rise 초 동안 빠르게 솟았다가(처음이 빠르게) stay 초 서 있고 sink 초 동안 천천히 들어간다
export function hareubangY(t, { rise, stay, sink, height }) {
  if (t < rise) {
    const k = t / rise;
    return -height * (1 - k) * (1 - k);
  }
  const after = t - rise;
  if (after < stay) return 0;
  if (after < stay + sink) return (-height * (after - stay)) / sink;
  return null;
}

// 적이 가장 많이 몰린 곳: from 에서 range 안의 적마다 둘레 radius 안의 적 수를 세어 가장 많은 무리를 고르고
// (같으면 from 에 가까운 쪽), 그 무리의 가운데 자리를 돌려준다. range 안에 적이 없으면 null
export function crowdCenter(from, enemies, range, radius) {
  const near = enemies.filter((e) => distance(from, e) <= range);
  let best = null;
  for (const e of near) {
    const group = near.filter((o) => distance(e, o) <= radius);
    const d = distance(from, e);
    if (!best || group.length > best.group.length || (group.length === best.group.length && d < best.d)) best = { e, group, d };
  }
  if (!best) return null;
  const n = best.group.length;
  const sum = best.group.reduce((s, o) => ({ x: s.x + o.x, z: s.z + o.z }), { x: 0, z: 0 });
  return { x: sum.x / n, z: sum.z / n, y: best.e.y };
}

// 메테오 돌하르방의 높이: drop 에서 fall 초 동안 점점 빠르게 떨어져 0 에 닿는다
export function meteorY(t, fall, drop) {
  const k = Math.min(1, t / fall);
  return drop * (1 - k * k);
}

// 갈치가 다음에 벨 적: at 에서 jump 안에 있고, 이번에 아직 안 벤(hitSet 에 없는) 살아 있는 적 중 가장 가까운 것
export function nextChainTarget(at, enemies, hitSet, jump) {
  let best = null;
  let bestD = jump;
  for (const e of enemies) {
    if (hitSet.has(e) || e.dying > 0) continue;
    const d = Math.hypot(e.x - at.x, e.z - at.z);
    if (d <= bestD) [best, bestD] = [e, d];
  }
  return best;
}

// a → b 로 가는 길의 t(0~1) 자리. 가운데에서 옆으로 zig 만큼 휜다 (side = 1 이면 오른쪽, -1 이면 왼쪽)
export function zigzagPoint(a, b, t, zig, side) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const bend = Math.sin(Math.PI * t) * zig * side;
  // 가는 쪽에 수직인 방향 (dz, -dx)
  return { x: a.x + dx * t + (dz / len) * bend, z: a.z + dz * t - (dx / len) * bend };
}

// 갈치 레벨별 연쇄 수(chain)와 한 번에 던지는 수(count). cfg = weaponConfig("galchi", build)
export function galchiCounts(cfg, level) {
  if (cfg.evolved) return { chain: cfg.chain, count: cfg.count };
  const i = Math.min(level, cfg.chains.length) - 1;
  return { chain: cfg.chains[i], count: cfg.counts[i] };
}

// 시간이 지나며 체력이 rate(초당)만큼 차오른다. max 를 넘지 않는다 (길고양이)
export function regenHp(hp, max, rate, dt) {
  return Math.min(max, hp + rate * dt);
}

// 지금 켜질 조명 번호: every 초마다 0, 1, …, count-1 을 돌아가며
export function blinkIndex(t, every, count) {
  return Math.floor(t / every) % count;
}

// 흑도새기가 다음에 달려 나갈 방향. 지난번과 60도 이상 다르게 (같은 쪽만 오가지 않게)
export function nextSortie(prev, rand = Math.random) {
  return wrapAngle(prev + Math.PI / 3 + rand() * (Math.PI * 4) / 3);
}

// 가장 가까운 것의 순서 번호와 거리. 없으면 index -1
export function findNearest(pos, items) {
  let index = -1;
  let dist = Infinity;
  items.forEach((item, i) => {
    const d = distance(pos, item);
    if (d < dist) {
      dist = d;
      index = i;
    }
  });
  return { index, dist };
}

// target 이 origin 의 앞쪽 부채꼴(사거리 range, 반각 halfAngle) 안에 있나
export function inCone(origin, facing, target, range, halfAngle) {
  const d = distance(origin, target);
  if (d > range) return false;
  if (d < 0.5) return true; // 몸에 붙은 좀비는 방향과 상관없이 찔린다
  return Math.abs(wrapAngle(angleTo(origin, target) - facing)) <= halfAngle;
}

// center 둘레 radius 거리의 아무 곳 (화면 밖에서 좀비가 걸어 들어오게)
export function spawnPoint(center, radius, rand = Math.random) {
  const a = rand() * Math.PI * 2;
  return { x: center.x + Math.sin(a) * radius, z: center.z + Math.cos(a) * radius };
}

// 시간이 갈수록 좀비가 더 자주 나온다
export function spawnInterval(seconds, cfg) {
  return Math.max(cfg.minInterval, cfg.startInterval - seconds * cfg.rampPerSecond);
}

export function zombieHp(seconds, cfg) {
  return Math.round(cfg.hp + (seconds / 60) * cfg.hpPerMinute);
}

// 다음 레벨까지 필요한 조개 수
export function xpToNext(level) {
  return 4 + level * 3;
}

// 조개를 먹은 뒤의 레벨과 경험치. 한 번에 여러 레벨이 오를 수도 있다
export function addXp({ level, xp }, amount) {
  let next = { level, xp: xp + amount, gained: 0 };
  while (next.xp >= xpToNext(next.level)) {
    next = { level: next.level + 1, xp: next.xp - xpToNext(next.level), gained: next.gained + 1 };
  }
  return next;
}

// from 에서 range 안에 있는 것 중 가까운 순으로 n 개 (같은 적을 여러 귤이 노리지 않게)
export function nearestN(from, list, n, range = Infinity) {
  return list
    .map((item) => ({ item, d: distance(from, item) }))
    .filter((o) => o.d <= range)
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((o) => o.item);
}

// center 를 가운데로 spread 간격씩 부채꼴로 벌린 count 개의 방향
export function fanAngles(count, center, spread) {
  return Array.from({ length: count }, (_, i) => center + (i - (count - 1) / 2) * spread);
}

// start 에서 시작해 한 바퀴를 count 개로 고르게 나눈 방향 (사방으로 쏘기)
export function circleAngles(count, start = 0) {
  return Array.from({ length: count }, (_, i) => start + (i / count) * Math.PI * 2);
}

// 미니맵: size 픽셀 정사각형 가운데에 반지름 radius(m) 땅이 pad 픽셀 여백을 두고 들어가게
export function minimapView(size, radius, pad = 4) {
  return { cx: size / 2, cy: size / 2, scale: (size / 2 - pad) / radius };
}

// 땅 위 자리 { x, z } → 미니맵 픽셀 { x, y }. 화면처럼 북쪽(-z)이 위
export function toMinimap(p, view) {
  return { x: view.cx + p.x * view.scale, y: view.cy + p.z * view.scale };
}

// 겹친 것들을 서로 밀어낸다 (좀비가 한 점에 뭉치지 않게). items 를 직접 고친다
export function separate(items, minDist) {
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d >= minDist) continue;
      // 완전히 겹치면 방향이 없으니 아무 쪽으로나 민다
      const nx = d > 0 ? dx / d : 1;
      const nz = d > 0 ? dz / d : 0;
      const push = (minDist - d) / 2;
      a.x -= nx * push;
      a.z -= nz * push;
      b.x += nx * push;
      b.z += nz * push;
    }
  }
  return items;
}

// 마우스 휠 한 칸으로 바뀐 시야 배율. 아래로 굴리면(deltaY > 0) 넓게, 위로 굴리면 좁게. min~max 안에서
// 엔딩 카메라 자리: 해녀 기준으로 얼마나 떨어져 있나 (t: 엔딩이 시작되고 흐른 초)
// 해녀 앞(+z)에서 좌우로 천천히 오가며 비춘다
export function endingCamera(t, cfg) {
  const a = Math.sin(t * cfg.orbitSpeed) * cfg.orbit;
  return { x: Math.sin(a) * cfg.back, y: cfg.height, z: Math.cos(a) * cfg.back };
}

export function wheelZoom(zoom, deltaY, { min, max, step }) {
  if (deltaY === 0) return zoom;
  return clamp(zoom * (deltaY > 0 ? 1 + step : 1 / (1 + step)), min, max);
}

// 두 손가락 핀치: 손가락 사이가 before → now 로 바뀌었을 때의 시야 배율.
// 벌리면(now > before) 가까이(좁게), 오므리면 멀리(넓게) — 지도 앱과 같은 느낌
export function pinchZoom(zoom, before, now, { min, max }) {
  if (before <= 0 || now <= 0) return zoom;
  return clamp(zoom * (before / now), min, max);
}

// 점 p 에서 선분 a-b 까지 가장 가까운 거리 (돌진 경고선 안에 있나 볼 때)
export function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  const t = len2 === 0 ? 0 : clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / len2, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t));
}

// 보스가 쓸 다음 패턴. 같은 패턴이 두 번 이어지지 않게 (하나뿐이면 그것)
export function pickPattern(list, last, rand = Math.random) {
  const pool = list.length > 1 ? list.filter((p) => p !== last) : list;
  return pool[Math.floor(rand() * pool.length)];
}

export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

// 화면이 세로로 길수록(폰·앱) 카메라를 뒤로 물리는 배율. 가로 화면은 1.
// 왜: 세로 화면은 좌우가 좁아 옆에서 오는 좀비가 늦게 보인다. 너무 멀어지지 않게 max 로 막는다
export function cameraZoom(aspect, max) {
  return clamp(1 / aspect, 1, max);
}

// 던진 물건의 t 초 뒤 위치 (포물선). dir 은 바닥 방향 각도
export function arcPosition(start, dir, t, { speed, up, gravity }) {
  return {
    x: start.x + Math.sin(dir) * speed * t,
    y: start.y + up * t - 0.5 * gravity * t * t,
    z: start.z + Math.cos(dir) * speed * t,
  };
}

// start 에서 target 으로 던질 때의 방향과 위로 던지는 세기 (수평 속도 speed 일 때 target 높이에 닿도록)
export function aimArc(start, target, speed, gravity) {
  const d = Math.hypot(target.x - start.x, target.z - start.z);
  const time = Math.max(d / speed, 0.05);
  return {
    dir: Math.atan2(target.x - start.x, target.z - start.z),
    up: (target.y - start.y + 0.5 * gravity * time * time) / time,
    time,
  };
}

// 씨앗(seed)이 같으면 늘 같은 순서로 나오는 0~1 난수 (mulberry32).
// 왜: 맵 장식을 Math.random 으로 흩뿌리면 새로 고칠 때마다 모양이 바뀐다.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 초 → "02:05"
export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
