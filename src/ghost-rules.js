// 2챕터 원혼이 나오는 때 (순수 함수 — 화면 없이 테스트한다). 숫자는 config.js 의 GAME.chapter2.ghosts.

// 동굴 t 초에 원혼이 나오는 간격(초). start 전이면 null.
// start 에 firstEvery 로 시작해 dragonAt 까지 lastEvery 로 고르게 줄고, 용이 나온 뒤에는 lastEvery 그대로
export function ghostInterval(t, cfg, dragonAt) {
  if (t < cfg.start) return null;
  const k = Math.min(1, (t - cfg.start) / (dragonAt - cfg.start));
  return cfg.firstEvery + (cfg.lastEvery - cfg.firstEvery) * k;
}

// 한 프레임: timer = 다음 원혼까지 남은 시간. 이번 프레임에 나올 수와 새 timer 를 돌려준다.
// start 가 되는 순간 첫 원혼이 바로 나온다 (timer 가 0 에서 시작하므로)
export function ghostTick(timer, t, dt, cfg, dragonAt) {
  const every = ghostInterval(t, cfg, dragonAt);
  if (every === null) return { timer: 0, spawn: 0 };
  let left = timer - dt;
  let spawn = 0;
  while (left <= 0) {
    spawn++;
    left += every;
  }
  return { timer: left, spawn };
}

// 아이 원혼인가 어른 원혼인가
export const ghostKind = (rand, cfg) => (rand() < cfg.childChance ? "child" : "adult");

// 금빛 구슬의 버프: 무적 · 무기 파워 · 모든 적 기절 중 하나
export const BUFFS = ["shield", "power", "stun"];
export const pickBuff = (rand) => BUFFS[Math.min(BUFFS.length - 1, Math.floor(rand() * BUFFS.length))];

// 지슬: 최대 체력의 ratio 만큼 채우되 최대를 넘지 않게
export const healBy = (hp, max, ratio) => Math.min(max, hp + max * ratio);

// 파워 버프가 켜져 있으면 power 만 mul 배로 올린 빌드 (원래 빌드는 건드리지 않는다 — 버프가 끝나면 그대로 돌아오게)
export const poweredBuild = (build, on, mul) => (on ? { ...build, power: build.power * mul } : build);
