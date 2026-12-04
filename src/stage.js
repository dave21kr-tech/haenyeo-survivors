// 스테이지·점수 규칙 (순수 함수). three.js 없이 `npm test` 로 확인한다.
import { spawnInterval, zombieHp } from "./logic.js";
import { isRiding } from "./upgrades.js";

// 이번 스테이지에서 새로 나오는 좀비의 체력. 스테이지 안에서도 시간이 갈수록 조금씩 단단해진다
export function stageZombieHp(stage, secondsInStage, zombieCfg, stageCfg) {
  return Math.round(zombieHp(secondsInStage, zombieCfg) * (1 + (stage - 1) * stageCfg.zombieHpPerStage));
}

// 다음 좀비까지의 간격. 스테이지가 오르면 조금 더 자주, 보스와 싸우는 동안은 덜 자주
export function stageSpawnInterval(stage, secondsInStage, bossAlive, spawnCfg, stageCfg) {
  const base = spawnInterval(secondsInStage, spawnCfg) * Math.max(0.5, 1 - (stage - 1) * stageCfg.spawnFasterPerStage);
  const rush = 1 - rushAt(stage, stageCfg.lateRush.spawn); // 3스테이지부터는 최소 간격 아래로도 더 자주
  return Math.max(spawnCfg.minInterval, base) * rush * (bossAlive ? stageCfg.spawnSlowerWithBoss : 1);
}

// 이번 스테이지에서 새로 나오는 좀비·몬스터의 이동 속도 배율 (3스테이지부터 점점 빨라진다)
export function stageEnemySpeed(stage, stageCfg) {
  return 1 + rushAt(stage, stageCfg.lateRush.speed);
}

// 스테이지 칸 값. 표보다 높은 스테이지는 마지막 칸을 쓴다
const rushAt = (stage, list) => list[Math.min(stage, list.length) - 1] ?? 0;

// 이번 스테이지에 나올 수 있는 적과 뽑힐 비율. 몬스터는 from 스테이지부터 나오고 그 뒤로도 계속 나온다.
// monsters: config.js 의 GAME.monsters, zombieWeight: 좀비가 뽑힐 비율
export function enemyPool(stage, monsters, zombieWeight) {
  return [{ id: "zombie", weight: zombieWeight }, ...monsters.filter((m) => stage >= m.from).map((m) => ({ id: m.id, weight: m.weight }))];
}

// 비율대로 하나 뽑는다 (rand 는 0~1)
export function pickEnemy(pool, rand = Math.random) {
  const total = pool.reduce((sum, p) => sum + p.weight, 0);
  let r = rand() * total;
  for (const p of pool) {
    r -= p.weight;
    if (r < 0) return p.id;
  }
  return pool[pool.length - 1].id;
}

// 보스까지 남은 초 (이미 나왔으면 0)
export function bossCountdown(secondsInStage, bossAt) {
  return Math.max(0, bossAt - secondsInStage);
}

// 보스를 잡은 뒤의 다음 상태: 마지막 스테이지였으면 승리, 아니면 다음 스테이지를 처음부터
export function afterBossDefeated(stage, count) {
  return stage >= count ? { stage, won: true } : { stage: stage + 1, won: false };
}

// 점수 = 버틴 시간 + 처치 보너스 (보스는 따로 크게)
export function scoreOf({ time, kills, bossKills }, cfg) {
  return Math.floor(time) * cfg.perSecond + (kills - bossKills) * cfg.perKill + bossKills * cfg.perBoss;
}

// 결과 화면의 빌드 요약 한 줄씩. labels: brand.js 의 choices (이름·아이콘), baseHp: 처음 최대 체력,
// maxLevel: 무기 최고 레벨 (닿았으면 바뀐 이름으로)
export function buildSummary(build, labels, baseHp, maxLevel = Infinity) {
  const lines = [];
  for (const [id, n] of Object.entries(build.weapons)) {
    if (n <= 0) continue;
    const name = n >= maxLevel && labels[id].final ? labels[id].final.name : labels[id].name;
    lines.push(`${labels[id].icon} ${name} Lv.${n}`);
  }
  for (const id of ["power", "moveSpeed", "size", "attackSpeed"]) {
    const up = Math.round((build[id] - 1) * 100);
    // 이동 속도를 끝까지 올렸으면 제주마로
    const info = id === "moveSpeed" && isRiding(build) ? { ...labels[id], ...labels[id].final } : labels[id];
    if (up > 0) lines.push(`${info.icon} ${info.name} +${up}%`);
  }
  if (build.maxHp > baseHp) lines.push(`${labels.maxHp.icon} ${labels.maxHp.name} ${build.maxHp}`);
  if (build.cat > 0) lines.push(`${labels.cat.icon} ${labels.cat.name}`);
  return lines;
}
