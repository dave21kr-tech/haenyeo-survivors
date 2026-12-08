// 소리 규칙 테스트 (sound-rules.js) — 장면 음악 고르기, 같은 소리 겹침 막기, 음량
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { GAME } from "../src/config.js";
import { canPlay, musicFor, volumeOf } from "../src/sound-rules.js";

test("장면 음악: 1챕터 들판 → 보스 → 이기면 엔딩, 지면 없음", () => {
  assert.equal(musicFor({ chapter: 1 }), "field");
  assert.equal(musicFor({ chapter: 1, boss: true }), "boss");
  assert.equal(musicFor({ chapter: 1, boss: true, over: true, won: true }), "ending");
  assert.equal(musicFor({ chapter: 1, over: true, won: false }), null);
});

test("장면 음악: 2챕터는 동굴, 용과 싸우면 보스", () => {
  assert.equal(musicFor({ chapter: 2 }), "cave");
  assert.equal(musicFor({ chapter: 2, boss: true }), "boss");
  // 이긴 뒤 춤·폭죽 동안은 승리 음악, 엔딩 만화가 시작되면 서우제소리
  assert.equal(musicFor({ chapter: 2, boss: true, over: true, won: true }), "ending");
  assert.equal(musicFor({ chapter: 2, over: true, won: true, finale: true }), "finale");
  assert.equal(musicFor({ chapter: 1, over: true, won: true, finale: true }), "ending");
});

test("같은 효과음은 gap 초가 지나야 다시 난다", () => {
  assert.equal(canPlay(undefined, 0, 0.1), true);
  assert.equal(canPlay(1, 1.05, 0.1), false);
  assert.equal(canPlay(1, 1.1, 0.1), true);
});

test("음량은 종류 음량 × 소리 음량, 0~1", () => {
  assert.equal(volumeOf(0.5, 0.5), 0.25);
  assert.equal(volumeOf(2, 1), 1);
  assert.equal(volumeOf(-1), 0);
});

test("config 에 적힌 소리 파일이 모두 public/audio 에 있다", () => {
  const a = GAME.audio;
  const files = [
    ...Object.values(a.tracks).map((n) => `music/${n}.mp3`),
    ...Object.values(a.ambients).map((n) => `ambient/${n}.mp3`),
    ...Object.keys(a.sfx).map((n) => `sfx/${n}.mp3`),
  ];
  for (const f of files) assert.ok(existsSync(new URL(`../public/audio/${f}`, import.meta.url)), f);
  // musicFor 가 돌려주는 장면 이름은 모두 tracks 에 있다
  for (const scene of ["field", "boss", "cave", "ending", "finale"]) assert.ok(a.tracks[scene], scene);
});
