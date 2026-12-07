// 미니맵: 오른쪽 위 작은 지도에 땅 모양(바다·해변·풀밭·돌담)과 돌하르방·등대, 해녀·보스·좀비를 그린다.
// 땅 모양은 바뀌지 않으니 한 번만 그려 두고, 매 프레임 움직이는 점만 덧그린다.
import { minimapView, toMinimap } from "./logic.js";

const COLORS = {
  sea: "#3fa9c9",
  outside: "#3d6b2e", // 돌담 밖 땅
  caveOut: "#111014", // 동굴 벽 너머 (2챕터)
  caveFloor: "#5a4a3c",
  caveDoor: "#ffe7b0",
  beach: "#3b3936",
  grass: "#6aa84f",
  wall: "#2b2927",
  hareubang: "#9a958c",
  lighthouse: "#d9483b",
  bulteok: "#ff8a2a",
  zombie: "rgba(40, 30, 30, 0.75)",
  boss: "#e0332b",
  player: "#f08a2c",
  edge: "#fff",
};

// 2챕터 동굴: 어두운 바탕에 길쭉한 바닥, 둘레 벽, 남쪽 입구의 빛
function drawCave(g, cave, at, scale, size) {
  const c = at({ x: 0, z: 0 });
  const [rx, rz] = [cave.halfW * scale, cave.halfD * scale];
  g.fillStyle = COLORS.caveOut;
  g.fillRect(0, 0, size, size);
  g.fillStyle = COLORS.caveFloor;
  g.beginPath();
  g.ellipse(c.x, c.y, rx, rz, 0, 0, Math.PI * 2);
  g.fill();
  // 벽: 남쪽 입구(캔버스 아래 = π/2)만 비운다
  const gap = cave.entrance / 2;
  g.strokeStyle = COLORS.wall;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(c.x, c.y, rx + 1.5, rz + 1.5, 0, Math.PI / 2 + gap, Math.PI / 2 - gap + Math.PI * 2);
  g.stroke();
  g.fillStyle = COLORS.caveDoor;
  g.beginPath();
  g.arc(c.x, c.y + rz + 2, 3, 0, Math.PI * 2);
  g.fill();
}

// map: createJejuMap 이 돌려준 { radius, waterZ, grassZ, landmarks }
export function createMinimap(canvas, map) {
  const size = canvas.clientWidth || 150;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  const ctx = canvas.getContext("2d");
  const view = minimapView(size, map.radius + 3, 2); // 돌담·돌하르방까지 보이게 조금 넓게
  const at = (p) => toMinimap(p, view);
  const R = map.radius * view.scale;
  const c = at({ x: 0, z: 0 });
  const water = at({ x: 0, z: map.waterZ }).y;
  const grass = at({ x: 0, z: map.grassZ }).y;

  // 바뀌지 않는 땅 모양을 따로 그려 둔다
  const ground = document.createElement("canvas");
  ground.width = canvas.width;
  ground.height = canvas.height;
  const g = ground.getContext("2d");
  g.scale(ratio, ratio);
  if (map.cave) drawCave(g, map.cave, at, view.scale, size);
  else drawJeju();
  function drawJeju() {
    g.fillStyle = COLORS.outside;
    g.fillRect(0, 0, size, size);
    g.fillStyle = COLORS.beach;
    g.fillRect(0, water, size, grass - water);
    g.fillStyle = COLORS.sea;
    g.fillRect(0, 0, size, water);
    // 걸을 수 있는 동그라미 = 풀밭, 그중 해변 줄은 검은 모래
    g.save();
    g.beginPath();
    g.arc(c.x, c.y, R, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = COLORS.grass;
    g.fillRect(0, grass, size, size);
    g.fillStyle = COLORS.beach;
    g.fillRect(0, water, size, grass - water);
    g.restore();
    // 돌담: 바닷물 쪽을 뺀 둘레
    const open = Math.asin(Math.min(1, (c.y - water) / R)); // 물가 선이 동그라미와 만나는 각도
    g.strokeStyle = COLORS.wall;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(c.x, c.y, R + 1, -open, Math.PI + open);
    g.stroke();
  }
  for (const l of map.landmarks) {
    const p = at(l);
    if (l.kind === "bulteok") {
      // 불턱: 주황 동그라미, 입구 쪽은 비워 그린다 (화면 각도 = 땅 각도를 캔버스 각도로)
      const r = Math.max(3.5, l.r * view.scale);
      const door = Math.PI / 2 - l.door; // 땅(+z=0, 시계 반대) → 캔버스(+x=0, 시계)
      g.strokeStyle = COLORS.bulteok;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p.x, p.y, r, door + 0.6, door - 0.6 + Math.PI * 2);
      g.stroke();
      g.fillStyle = COLORS.bulteok;
      g.beginPath();
      g.arc(p.x, p.y, 1.3, 0, Math.PI * 2);
      g.fill();
      continue;
    }
    g.fillStyle = l.kind === "lighthouse" ? COLORS.lighthouse : COLORS.hareubang;
    g.beginPath();
    g.arc(p.x, p.y, l.kind === "lighthouse" ? 3 : 2.5, 0, Math.PI * 2);
    g.fill();
  }

  // state: { pos, facing, enemies(살아 있는 적), boss, time }
  function draw({ pos, facing, enemies, boss, time }) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(ground, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = COLORS.zombie;
    for (const e of enemies) {
      if (e === boss) continue;
      const p = at(e);
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
    if (boss) {
      // 보스는 크게, 두근두근 커졌다 작아지게
      const p = at(boss);
      const r = 4.5 + Math.sin(time * 6) * 1.2;
      ctx.fillStyle = COLORS.boss;
      ctx.strokeStyle = COLORS.edge;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // 해녀: 바라보는 쪽을 가리키는 세모
    const p = at(pos);
    const dx = Math.sin(facing);
    const dy = Math.cos(facing);
    ctx.fillStyle = COLORS.player;
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + dx * 6, p.y + dy * 6);
    ctx.lineTo(p.x - dx * 4 + dy * 4, p.y - dy * 4 - dx * 4);
    ctx.lineTo(p.x - dx * 4 - dy * 4, p.y - dy * 4 + dx * 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  return { draw };
}
