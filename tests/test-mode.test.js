// 관리자 테스트 판 주소 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { readTestMode, testUrl } from "../src/test-mode.js";

test("#test 가 아니면 테스트 판이 아니다", () => {
  assert.equal(readTestMode("?stage=3", "", 5), null);
  assert.equal(readTestMode("?stage=3", "#debug", 5), null);
});

test("라운드·시각을 읽고, 벗어난 값은 맞춘다", () => {
  assert.deepEqual(readTestMode("?stage=3", "#test", 5), { stage: 3, time: 0 });
  assert.deepEqual(readTestMode("?chapter=2&t=410", "#test", 5), { stage: 1, time: 410 });
  assert.deepEqual(readTestMode("?stage=9&t=-5", "#test", 5), { stage: 5, time: 0 });
  assert.deepEqual(readTestMode("?stage=abc&t=xyz", "#test", 5), { stage: 1, time: 0 });
  assert.deepEqual(readTestMode("", "#test", 5), { stage: 1, time: 0 });
});

test("관리자 버튼의 주소를 다시 읽으면 같은 값", () => {
  const read = (url) => readTestMode(url.slice(1, url.indexOf("#")), url.slice(url.indexOf("#")), 5);
  assert.deepEqual(read(testUrl({ stage: 4 })), { stage: 4, time: 0 });
  assert.deepEqual(read(testUrl({ chapter: 2, time: 420 })), { stage: 1, time: 420 });
  assert.ok(testUrl({ chapter: 2, time: 60 }).startsWith("/?chapter=2"));
});
