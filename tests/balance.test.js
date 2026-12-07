// 관리자 모드(밸런스 에디터) 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCut, addMonster, addStageRow, applyOverride, cleanBalance, cloneData, diffFrom, missingMonsters, moveCut, removeCut, removeStageRow,
} from "../src/balance-rules.js";
import { GAME } from "../src/config.js";
import { BRAND } from "../src/brand.js";

const BASE = { game: cloneData(GAME), brand: cloneData(BRAND) };

test("cloneData: 함수는 빼고 값만 깊게 복사한다", () => {
  const src = { a: 1, f: () => 1, list: [{ b: 2 }] };
  const out = cloneData(src);
  assert.deepEqual(out, { a: 1, list: [{ b: 2 }] });
  out.list[0].b = 9;
  assert.equal(src.list[0].b, 2);
});

test("diffFrom: 달라진 값만 담고, 목록은 다르면 통째로 담는다", () => {
  const base = { zombie: { speed: 1, hp: 30 }, lines: ["가", "나"], name: "할망", say: () => "" };
  const edited = { zombie: { speed: 1.2, hp: 30 }, lines: ["가"], name: "할망" };
  assert.deepEqual(diffFrom(base, edited), { zombie: { speed: 1.2 }, lines: ["가"] });
  assert.deepEqual(diffFrom(base, cloneData(base)), {});
});

test("applyOverride: 묶음과 목록을 새로 바꾸지 않고 그 자리에서 고친다 (함수는 그대로)", () => {
  const cat = { height: 0.4, lift: 1.2 };
  const rush = [0, 0, 0.1];
  const say = () => "안녕";
  const target = { cat, stage: { rush }, say };
  applyOverride(target, { cat: { lift: 1.5 }, stage: { rush: [0, 0.2] }, say: "바꿈" });
  assert.equal(target.cat, cat);
  assert.equal(cat.lift, 1.5);
  assert.equal(cat.height, 0.4);
  assert.equal(target.stage.rush, rush);
  assert.deepEqual(rush, [0, 0.2]);
  assert.equal(target.say, say);
  applyOverride(target, null); // 저장된 값이 없으면 그대로
  assert.equal(cat.lift, 1.5);
});

test("cleanBalance: 기본값에 있는 자리, 같은 종류의 값만 받는다", () => {
  const ok = { game: { zombie: { speed: 1.3 }, stage: { lateRush: { spawn: [0, 0, 0.1, 0.2, 0.3, 0.4] } } }, brand: { lines: { boss: ["메께라!"] } } };
  assert.deepEqual(cleanBalance(ok, BASE), { ok: true, data: ok });
  assert.equal(cleanBalance({ game: { zombie: { speed: "빠르게" } } }, BASE).ok, false);
  assert.equal(cleanBalance({ game: { zombie: { speed: Infinity } } }, BASE).ok, false);
  assert.equal(cleanBalance({ game: { zombie: { flying: 1 } } }, BASE).ok, false); // 없는 자리
  assert.equal(cleanBalance({ game: { monsters: [{ id: "owl", motion: "fly" }] } }, BASE).ok, false); // 모델 동작 이름은 못 바꿈
  assert.equal(cleanBalance({ brand: { bossAppears: "보스!" } }, BASE).ok, false); // 함수 자리
  assert.equal(cleanBalance({ brand: { lines: { boss: [] } } }, BASE).ok, false); // 빈 목록
  assert.equal(cleanBalance({ brand: { lines: { win: "<img src=x onerror=alert(1)>" } } }, BASE).ok, false);
  assert.equal(cleanBalance({ brand: { lines: { win: "가".repeat(301) } } }, BASE).ok, false);
  assert.equal(cleanBalance("문자", BASE).ok, false);
  assert.equal(cleanBalance({ game: { stage: { count: 6 } } }, BASE).ok, false); // 보스 수와 묶임
  assert.equal(cleanBalance({ other: 1 }, BASE).ok, true); // game·brand 밖은 버린다
  assert.deepEqual(cleanBalance({ other: 1 }, BASE).data, {});
});

test("cleanBalance: 몬스터는 아는 종류만, 같은 종류 두 번은 안 된다", () => {
  const owl = BASE.game.monsters.find((m) => m.id === "owl");
  assert.equal(cleanBalance({ game: { monsters: [{ ...owl, weight: 9 }] } }, BASE).ok, true);
  assert.equal(cleanBalance({ game: { monsters: [owl, owl] } }, BASE).ok, false);
  assert.equal(cleanBalance({ game: { monsters: [{ ...owl, id: 7 }] } }, BASE).ok, false);
});

test("cleanBalance: 4컷 만화는 그림과 문구 수가 같아야 하고 그림 주소는 /public/ 이나 https:// 만", () => {
  const story = BASE.brand.story;
  assert.equal(cleanBalance({ brand: { story: addCut(story, "https://x.supabase.co/a.jpg", "다섯째 컷") } }, BASE).ok, true);
  assert.equal(cleanBalance({ brand: { story: { cuts: [...story.cuts, "하나 더"] } } }, BASE).ok, false);
  assert.equal(cleanBalance({ brand: { story: addCut(story, "javascript:alert(1)", "나쁜 그림") } }, BASE).ok, false);
});

test("몬스터 칸: 없는 종류만 기본 설정으로 더한다", () => {
  const base = BASE.game.monsters;
  const without = base.filter((m) => m.id !== "golem");
  assert.deepEqual(missingMonsters(base, without), ["golem"]);
  const back = addMonster(base, without, "golem");
  assert.deepEqual(back.at(-1), base.find((m) => m.id === "golem"));
  assert.equal(addMonster(base, back, "golem"), back); // 이미 있으면 그대로
  assert.equal(addMonster(base, without, "dragon"), without); // 모르는 종류
});

test("스테이지 난이도 칸: 두 목록을 함께 늘리고 줄이며 한 칸은 남긴다", () => {
  const rush = { spawn: [0, 0.1], speed: [0, 0.2] };
  assert.deepEqual(addStageRow(rush), { spawn: [0, 0.1, 0.1], speed: [0, 0.2, 0.2] });
  assert.deepEqual(removeStageRow(rush), { spawn: [0], speed: [0] });
  const one = { spawn: [0], speed: [0] };
  assert.equal(removeStageRow(one), one);
});

test("4컷 만화 칸: 그림과 문구를 같은 자리에서 빼고 옮긴다", () => {
  const story = { next: "다음", images: ["a", "b", "c"], cuts: ["가", "나", "다"] };
  assert.deepEqual(removeCut(story, 1), { next: "다음", images: ["a", "c"], cuts: ["가", "다"] });
  assert.deepEqual(moveCut(story, 0, 1), { next: "다음", images: ["b", "a", "c"], cuts: ["나", "가", "다"] });
  assert.equal(moveCut(story, 2, 1), story); // 끝에서 더 못 감
  const one = { images: ["a"], cuts: ["가"] };
  assert.equal(removeCut(one, 0), one);
});
