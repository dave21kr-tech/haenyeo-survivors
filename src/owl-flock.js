// 부엉이 무리 (순수 함수). 스테이지가 시작할 때, 그리고 정해진 간격마다 3줄로 길게 늘어선 부엉이 떼가
// 해녀 근처를 지나 맵을 곧게 가로지른다 (해녀를 쫓지 않는다). 숫자는 config.js 의 GAME.owlFlock.
// 움직이는 것은 enemies.js 의 spawnFlyer, 언제 부르는지는 main.js.

// 스테이지 칸 값 (표보다 높은 스테이지는 마지막 칸)
const at = (list, stage) => list[Math.min(stage, list.length) - 1] ?? 0;

// 이번 스테이지에서 무리가 날아오는 시각(초)이 [from, to) 사이에 몇 번 있나
// 시작할 때 starts 번 (startGap 초 간격) + every 초마다 한 번씩 (every 가 0 이면 반복 없음)
export function flocksDue(stage, from, to, cfg) {
  let n = 0;
  const starts = at(cfg.starts, stage);
  for (let i = 0; i < starts; i++) if (i * cfg.startGap >= from && i * cfg.startGap < to) n++;
  const every = at(cfg.every, stage);
  if (every > 0) {
    const first = Math.max(1, Math.ceil(from / every));
    const last = Math.ceil(to / every) - 1;
    n += Math.max(0, last - first + 1);
  }
  return n;
}

// 무리 한 번의 대형. center = 해녀 자리, angle = 날아가는 방향(라디안), offset = 가운데 줄이 해녀 옆으로 비켜 가는 거리
// 돌려주는 값: { dir: {x,z}, travel, birds: [{x,z}] } — 모두 dir 쪽으로 travel 만큼 날아가면 사라진다
export function flockFormation(center, angle, offset, cfg) {
  const dir = { x: Math.sin(angle), z: Math.cos(angle) };
  const side = { x: Math.cos(angle), z: -Math.sin(angle) }; // dir 에 직각
  const birds = [];
  for (let line = 0; line < cfg.lines; line++) {
    const lateral = offset + (line - (cfg.lines - 1) / 2) * cfg.lineGap;
    for (let j = 0; j < cfg.perLine; j++) {
      const back = cfg.from + j * cfg.gap; // 줄 앞에서 뒤로 길게
      birds.push({ x: center.x + side.x * lateral - dir.x * back, z: center.z + side.z * lateral - dir.z * back });
    }
  }
  // 맨 뒤 부엉이도 해녀를 지나 from 만큼 더 가야 사라진다
  return { dir, travel: cfg.from * 2 + cfg.perLine * cfg.gap, birds };
}
