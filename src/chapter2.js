// 2챕터 폭포 동굴의 진행 규칙 (순수 함수 — 화면 없이 테스트한다). 숫자는 config.js 의 GAME.chapter2.
// 1챕터를 이기고 "동굴로 들어가기"를 누르면 빌드·레벨·기록을 sessionStorage 에 맡기고 ?chapter=2 로 다시 연다.
// 다시 열린 페이지가 그것을 받아 이어서 싸운다 (같은 페이지에서 맵을 바꾸는 것보다 단순하고 안전해서).
import { newBuild, WEAPONS } from "./upgrades.js";

export const CARRY_KEY = "haenyeo-chapter2";

// 1챕터에서 2챕터로 가져갈 것
export function carryOver(state) {
  const { build, level, xp, time, kills, bossKills } = state;
  return { build, level, xp, time, kills, bossKills };
}

// 맡겨 둔 값을 읽는다. 없거나 망가졌으면 null (주소로 바로 들어온 경우 — 새 빌드로 시작)
// 빌드에 나중에 생긴 칸이 없으면 새 빌드의 기본값으로 채운다
export function readCarry(text, baseHp) {
  try {
    const data = JSON.parse(text);
    if (!data?.build?.weapons) return null;
    const base = newBuild(baseHp);
    const num = (v, d) => (Number.isFinite(v) ? v : d);
    return {
      build: { ...base, ...data.build, weapons: { ...base.weapons, ...data.build.weapons } },
      level: num(data.level, 1),
      xp: num(data.xp, 0),
      time: num(data.time, 0),
      kills: num(data.kills, 0),
      bossKills: num(data.bossKills, 0),
    };
  } catch {
    return null;
  }
}

// 동굴에 들어가자마자 고르는 새 무기 카드: 아직 없는 무기 중 count 장
export function newWeaponChoices(build, rand = Math.random, count = 3) {
  const pool = WEAPONS.filter((w) => !(build.weapons[w] > 0));
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const j = i + Math.floor(rand() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

// 동굴에 들어온 뒤 [from, to) 초 사이에 나와야 할 "보스급 몬스터"들의 보스 번호 (0부터) 목록.
// every 초마다 count 마리씩, 순서는 order 를 돌아가며 (한 번에 나오는 둘은 같은 보스). 용이 나오는 dragonAt 부터는 없다
export function elitesDue(from, to, cfg) {
  const e = cfg.elites;
  const out = [];
  for (let k = Math.max(1, Math.ceil(from / e.every)); k * e.every < to; k++) {
    if (k * e.every >= cfg.dragonAt) break;
    const index = e.order[(k - 1) % e.order.length];
    for (let i = 0; i < e.count; i++) out.push(index);
  }
  return out;
}

// 한라산 용들의 체력 막대 하나: 남은 용 수와 체력 합 (dragons: 나왔던 용 목록, 쓰러진 용도 들어 있다)
export function dragonsBar(dragons) {
  const alive = dragons.filter((d) => d.hp > 0);
  return {
    left: alive.length,
    hp: alive.reduce((sum, d) => sum + d.hp, 0),
    maxHp: dragons.reduce((sum, d) => sum + d.maxHp, 0),
  };
}

// 동굴에 들어와 t 초가 지났을 때의 난이도 단계. 1챕터 마지막(5)보다 센 startStage 에서 시작해
// minutesPerStage 분마다 한 단계씩 — 이 값을 stage.js 의 스테이지 자리에 넣어 적 체력·출현 간격·속도를 정한다
export function chapter2Stage(t, cfg) {
  return cfg.startStage + Math.floor(Math.max(0, t) / 60 / cfg.minutesPerStage);
}
