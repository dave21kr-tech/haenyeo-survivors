// 시작 화면 · 언어 규칙 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { BRAND, BRAND_EN, BRAND_ZH } from "../src/brand.js";
import { LANGS, localize, pickLanguage } from "../src/i18n.js";
import { shouldShowStart, weaponBook } from "../src/start-rules.js";
import { WEAPONS } from "../src/upgrades.js";

test("언어: 저장한 언어 → 브라우저 언어 → 한국어", () => {
  assert.equal(pickLanguage("zh", "en-US"), "zh");
  assert.equal(pickLanguage(null, "en-GB"), "en");
  assert.equal(pickLanguage(null, "zh-TW"), "zh");
  assert.equal(pickLanguage("fr", "fr-FR"), "ko");
  assert.equal(pickLanguage(undefined), "ko");
});

test("localize: 바뀐 곳만 덮고, 바탕은 그대로 둔다", () => {
  const base = { a: "가", b: { c: "나", d: "다" }, f: (n) => `${n}개` };
  const out = localize(base, { b: { c: "N" }, f: (n) => `${n} pcs` });
  assert.deepEqual({ a: out.a, b: out.b }, { a: "가", b: { c: "N", d: "다" } });
  assert.equal(out.f(2), "2 pcs");
  assert.equal(base.b.c, "나");
  assert.equal(base.f(2), "2개");
});

test("localize: 칸 수가 다른 목록(관리자가 컷 수를 바꿈)은 한국어를 둔다", () => {
  const base = { cuts: ["하나", "둘", "셋"] };
  assert.deepEqual(localize(base, { cuts: ["one", "two"] }).cuts, ["하나", "둘", "셋"]);
  assert.deepEqual(localize(base, { cuts: ["one", "two", "three"] }).cuts, ["one", "two", "three"]);
});

test("영어·중국어 문구는 한국어에 있는 이름만 쓰고, 함수 자리에는 함수를 둔다", () => {
  const check = (ko, over, path) => {
    for (const [key, v] of Object.entries(over)) {
      const p = `${path}.${key}`;
      assert.ok(key in ko, `${p} 는 BRAND 에 없는 이름`);
      if (typeof ko[key] === "function") assert.equal(typeof v, "function", p);
      else if (Array.isArray(ko[key])) assert.equal(v.length, ko[key].length, `${p} 칸 수`);
      else if (typeof ko[key] === "object") check(ko[key], v, p);
      else assert.equal(typeof v, typeof ko[key], p);
    }
  };
  check(BRAND, BRAND_EN, "en");
  check(BRAND, BRAND_ZH, "zh");
});

test("세 언어 모두 시작 화면·도감 문구와 무기 7종 이름이 있다", () => {
  assert.deepEqual(LANGS.map((l) => l.id), ["ko", "en", "zh"]);
  for (const over of [{}, BRAND_EN, BRAND_ZH]) {
    const b = localize(BRAND, over);
    for (const key of ["play", "book", "bookTitle", "close"]) assert.ok(b.start[key], key);
    const book = weaponBook(WEAPONS, b.choices);
    assert.equal(book.length, 7);
    for (const w of book) assert.ok(w.icon && w.name && w.desc && w.final.name, w.id);
  }
});

test("도감: WEAPONS 순서대로, 능력 카드는 빼고", () => {
  const book = weaponBook(WEAPONS, BRAND.choices);
  assert.deepEqual(book.map((w) => w.name), ["미깡", "물꾸럭", "홍당무", "똥돼지", "구살", "돌하르방", "갈치"]);
  assert.equal(book[0].final.name, "파치 미깡");
});

test("해녀 말: 영어·중국어도 말풍선 수가 같고, 만화 말풍선 자리는 한국어와 같다", () => {
  for (const over of [BRAND_EN, BRAND_ZH]) {
    for (const key of ["boss", "fight", "hurt"]) assert.equal(over.lines[key].length, BRAND.lines[key].length, key);
    assert.ok(over.lines.win);
    for (const part of ["story", "ending"]) {
      const ko = BRAND.chapter2[part].bubbles;
      const tr = over.chapter2[part].bubbles;
      const spot = (list) => list.map((cut) => cut.map(({ x, y, tail }) => ({ x, y, tail })));
      assert.deepEqual(spot(tr), spot(ko), part);
    }
  }
});

test("시작 화면은 테스트 판·2챕터에서 건너뛴다", () => {
  assert.equal(shouldShowStart("", ""), true);
  assert.equal(shouldShowStart("?stage=3", "#test"), false);
  assert.equal(shouldShowStart("?chapter=2", ""), false);
});

test("시작 화면·버튼 그림: style.css 가 부르는 그림 파일이 모두 있다", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  const files = [...css.matchAll(/url\("\/(public\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(files.includes("public/start.webp") && files.includes("public/start-mobile.webp"));
  assert.ok(files.some((f) => f.startsWith("public/ui/")));
  for (const f of files) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
});
