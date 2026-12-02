// 무기 레벨에 맞는 설정. 최고 레벨이면 기본 숫자 위에 evolved 숫자를 덮어 쓴다.
import { GAME } from "../config.js";

export function weaponConfig(id, build) {
  const cfg = GAME.weapons[id];
  return build.weapons[id] >= GAME.weaponMaxLevel ? { ...cfg, ...cfg.evolved, evolved: true } : { ...cfg, evolved: false };
}
