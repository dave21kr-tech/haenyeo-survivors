// 레벨업 선택지 규칙 (순수 함수). 화면·three.js 없이 테스트한다.
// "빌드" = 해녀가 지금 가진 무기 수와 능력 배율을 담은 값. 고를 때마다 새 빌드를 만든다.

export const WEAPONS = ["tangerine", "octopus", "carrot", "pig", "urchin", "hareubang", "galchi"];
export const STAT_UPS = ["power", "moveSpeed", "size", "maxHp", "attackSpeed"];
// 한 번만 고르는 패시브 (길고양이: 곁에서 따라다니며 체력을 채운다). 고르면 다시 나오지 않는다
export const PASSIVES = ["cat"];
// 이동 속도는 MOVE_MAX 번까지만 오르고, 마지막에는 제주마를 탄다 (오르는 양은 config 의 upgrade.moveSpeed[단계])
export const MOVE_MAX = 3;
export const ALL_CHOICES = [...STAT_UPS, ...WEAPONS, ...PASSIVES];

export function newBuild(maxHp) {
  return {
    weapons: { tangerine: 0, octopus: 0, carrot: 0, pig: 0, urchin: 0, hareubang: 0, galchi: 0 }, // 같은 무기를 여러 번 고르면 수가 늘어난다
    power: 1, // 모든 무기 피해 배율
    moveSpeed: 1,
    moveLevel: 0, // 이동 속도를 고른 횟수 (MOVE_MAX 면 제주마를 탄다)
    size: 1, // 투사체·문어 크기와 맞는 범위 배율
    maxHp,
    attackSpeed: 1, // 클수록 자주 쏜다 (간격 ÷ attackSpeed)
    cat: 0, // 길고양이가 채워 주는 초당 체력 (0 = 아직 없음)
  };
}

export const hasWeapon = (build) => WEAPONS.some((w) => build.weapons[w] > 0);

// 무기 레벨 = 그 무기를 고른 횟수. 최고 레벨(maxLevel)에 닿으면 공격 방식이 바뀐다
export const isMaxed = (build, id, maxLevel) =>
  (WEAPONS.includes(id) && build.weapons[id] >= maxLevel) || (id === "moveSpeed" && build.moveLevel >= MOVE_MAX);

// 이 선택지를 고르면 최고 레벨이 되나 (레벨업 카드를 빛나게 할지)
// 길고양이는 한 번만 고르는 패시브라 처음 고를 때가 곧 마지막 — 카드가 빛난다
export const isFinalPick = (build, id, maxLevel) =>
  (WEAPONS.includes(id) && build.weapons[id] === maxLevel - 1) ||
  (id === "moveSpeed" && build.moveLevel === MOVE_MAX - 1) ||
  (id === "cat" && !build.cat);

// 제주마를 탔나
export const isRiding = (build) => build.moveLevel >= MOVE_MAX;

// 무기가 하나도 없으면(= 첫 레벨업) 무기 중 무작위 3개, 그 뒤로는 남은 선택지 중 무작위 3개.
// 최고 레벨에 닿은 무기는 더 나오지 않는다. 무기를 maxWeapons 종류 가졌으면 새 무기도 더 나오지 않는다.
// 이미 가진 패시브(길고양이)도 더 나오지 않는다
export function drawChoices(build, rand = Math.random, count = 3, maxLevel = Infinity, maxWeapons = Infinity) {
  const full = WEAPONS.filter((w) => build.weapons[w] > 0).length >= maxWeapons;
  const isNew = (id) => WEAPONS.includes(id) && build.weapons[id] === 0;
  const owned = (id) => PASSIVES.includes(id) && build[id] > 0;
  const pool = hasWeapon(build) ? ALL_CHOICES.filter((id) => !isMaxed(build, id, maxLevel) && !(full && isNew(id)) && !owned(id)) : [...WEAPONS];
  // 피셔-예이츠 섞기: 앞에서부터 count 개만 섞으면 된다
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const j = i + Math.floor(rand() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

// 고른 것을 반영한 새 빌드. step 은 config 의 GAME.upgrade (한 번 고를 때 오르는 양)
export function applyChoice(build, id, step, maxLevel = Infinity) {
  if (WEAPONS.includes(id)) {
    const level = Math.min(maxLevel, build.weapons[id] + 1);
    return { ...build, weapons: { ...build.weapons, [id]: level } };
  }
  if (id === "maxHp") return { ...build, maxHp: build.maxHp + step.maxHp };
  if (id === "cat") return { ...build, cat: step.cat };
  if (id === "moveSpeed") {
    if (build.moveLevel >= MOVE_MAX) return build;
    return { ...build, moveSpeed: build.moveSpeed + step.moveSpeed[build.moveLevel], moveLevel: build.moveLevel + 1 };
  }
  if (STAT_UPS.includes(id)) return { ...build, [id]: build[id] + step[id] };
  throw new Error(`모르는 선택지: ${id}`);
}
