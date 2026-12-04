// 적 탄 막기 테스트 (문어 무기가 쓰는 block). 장면은 가짜로 넣는다
import { test } from "node:test";
import assert from "node:assert/strict";
import { createEnemyShots } from "../src/enemy-shots.js";

const fakeScene = { add() {}, remove() {} };

test("block: 둘레 안의 적 탄만 없애고 막은 수를 돌려준다", () => {
  const shots = createEnemyShots(fakeScene);
  const cfg = { speed: 0, damage: 5, life: 9 };
  shots.fireDir({ x: 0, y: 1, z: 0 }, 0, cfg);
  shots.fireDir({ x: 0.5, y: 1, z: 0 }, 0, cfg);
  shots.fireDir({ x: 5, y: 1, z: 0 }, 0, cfg);
  assert.equal(shots.block({ x: 0, z: 0 }, 0.6), 2);
  assert.equal(shots.list.length, 1);
  // 막힌 탄은 해녀를 맞히지 않는다
  assert.equal(shots.update(0.01, { x: 0, z: 0 }), 0);
});
