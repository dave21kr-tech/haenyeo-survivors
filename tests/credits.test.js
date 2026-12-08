// 크레딧 줄 만들기 테스트
import { test } from "node:test";
import assert from "node:assert/strict";
import { creditRows, fillLabels, rollSeconds } from "../src/credits-rules.js";
import { BRAND, BRAND_EN, BRAND_ZH } from "../src/brand.js";

test("{이름} 은 그 언어 낱말로, 모르는 이름은 그대로", () => {
  assert.equal(fillLabels("{source}: 책", { source: "출처" }), "출처: 책");
  assert.equal(fillLabels("{nope}", {}), "{nope}");
});

test("묶음 제목 → 내용 줄 → 끝 인사 차례로 나온다", () => {
  const rows = creditRows({
    heads: { a: "가" },
    labels: { x: "엑스" },
    list: [{ head: "a", lines: ["{x} 하나", "둘"] }],
    end: "끝",
  });
  assert.deepEqual(rows, [
    { type: "head", text: "가" },
    { type: "line", text: "엑스 하나" },
    { type: "line", text: "둘" },
    { type: "end", text: "끝" },
  ]);
});

test("로고·한 줄 → 역할 → 기술·AI → 라이선스 → 문의 차례", () => {
  const rows = creditRows(BRAND.credits);
  assert.equal(rows[0].type, "logo");
  assert.deepEqual(rows[1], { type: "tagline", text: "기억은 살아남은 이들의 걸음 위에 남습니다." });
  const sections = rows.filter((r) => r.type === "section").map((r) => r.text);
  assert.deepEqual(sections, ["역할", "사용된 기술 및 AI 도구", "라이선스", "문의"]);
  assert.ok(rows.some((r) => r.type === "name" && r.text === "미더덕"));
  // 라이선스 첫 묶음은 엔딩 노래 서우제소리, 문의는 인스타그램
  const lic = rows.findIndex((r) => r.text === "라이선스");
  assert.deepEqual(rows[lic + 1], { type: "head", text: "엔딩 노래" });
  assert.match(rows[lic + 2].text, /서우제/);
  assert.ok(rows.some((r) => r.text === "인스타그램 @duodeoji"));
  const text = rows.map((r) => r.text).join("\n");
  assert.match(text, /이어도사나/);
  assert.match(text, /jst\.re\.kr/);
  assert.ok(!/\{\w+\}/.test(text), "바꾸지 못한 {이름} 이 없다");
});

test("영어·중국어도 모든 묶음 제목과 낱말이 번역돼 있다", () => {
  for (const over of [BRAND_EN, BRAND_ZH]) {
    const c = over.credits;
    for (const g of BRAND.credits.list) for (const key of [g.section, g.head].filter(Boolean)) assert.ok(c.heads[key], key);
    for (const key of Object.keys(BRAND.credits.labels)) assert.ok(c.labels[key], key);
    for (const key of ["button", "title", "close", "tagline", "end"]) assert.ok(c[key], key);
  }
});

test("큰 제목·이름만 있는 묶음도 줄이 된다", () => {
  const rows = creditRows({
    logo: "/logo.webp",
    title: "크레딧",
    tagline: "한 줄",
    heads: { r: "역할" },
    labels: {},
    list: [{ section: "r" }, { lines: ["기획"], name: "미더덕" }],
  });
  assert.deepEqual(rows, [
    { type: "logo", src: "/logo.webp", text: "크레딧" },
    { type: "tagline", text: "한 줄" },
    { type: "section", text: "역할" },
    { type: "line", text: "기획" },
    { type: "name", text: "미더덕" },
  ]);
});

test("올라가는 시간은 줄 수에 맞추되 20~90초 안", () => {
  assert.equal(rollSeconds(new Array(5)), 20);
  assert.equal(rollSeconds(new Array(40)), 44);
  assert.equal(rollSeconds(new Array(500)), 90);
});
