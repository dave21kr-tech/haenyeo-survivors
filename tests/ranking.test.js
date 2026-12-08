// 랭킹 규칙과 서버 함수 테스트. Supabase 는 가짜 fetch 로 바꿔 끼운다 (진짜 서버에 보내지 않는다)
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanEntry, rankTitle } from "../src/ranking-rules.js";
import { BRAND, BRAND_EN, BRAND_ZH } from "../src/brand.js";

test("등수 칭호: 1위 전설의해녀 · 2~3 대상군 · 4~6 상군 · 7~10 중군 · 11~ 똥군", () => {
  const titles = [1, 2, 3, 4, 6, 7, 10, 11, 50].map((r) => BRAND.ranking.titles[rankTitle(r)]);
  assert.deepEqual(titles, ["전설의해녀", "대상군", "대상군", "상군", "상군", "중군", "중군", "똥군", "똥군"]);
  // 영어·중국어에도 칭호 다섯 개가 모두 있다
  for (const b of [BRAND_EN, BRAND_ZH]) assert.deepEqual(Object.keys(b.ranking.titles).sort(), Object.keys(BRAND.ranking.titles).sort());
});
import { GET, POST } from "../api/ranking.js";

const GOOD = { name: "  할망​  해녀 ", score: 1200, stage: 3, time: 400, kills: 120, won: false };

test("cleanEntry: 이름을 다듬고 올바른 기록만 받는다", () => {
  assert.deepEqual(cleanEntry(GOOD), { ok: true, entry: { ...GOOD, name: "할망 해녀" } });
  assert.equal(cleanEntry({ ...GOOD, name: "   " }).ok, false);
  assert.equal(cleanEntry({ ...GOOD, name: "가".repeat(13) }).ok, false);
  assert.equal(cleanEntry({ ...GOOD, name: "가".repeat(12) }).ok, true);
  assert.equal(cleanEntry({ ...GOOD, score: -1 }).ok, false);
  assert.equal(cleanEntry({ ...GOOD, score: 1.5 }).ok, false);
  assert.equal(cleanEntry({ ...GOOD, stage: 6 }).ok, false);
  assert.equal(cleanEntry({ ...GOOD, won: "yes" }).ok, false);
  assert.equal(cleanEntry(null).ok, false);
});

// 가짜 Supabase: 받은 요청을 적어 두고 정해 둔 답을 준다
function fakeSupabase(answers) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? "GET", body: init.body, headers: init.headers });
    return answers.shift();
  };
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
  return calls;
}

test("GET: 점수 높은 순으로 불러온다, 키가 없으면 503", async () => {
  const calls = fakeSupabase([Response.json([{ name: "a", score: 10 }])]);
  const res = await GET();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { rows: [{ name: "a", score: 10 }] });
  assert.match(calls[0].url, /order=score\.desc/);
  delete process.env.SUPABASE_URL;
  assert.equal((await GET()).status, 503);
});

test("POST: 다듬은 기록을 넣고 등수를 돌려준다, 틀린 기록은 400", async () => {
  const calls = fakeSupabase([
    Response.json([{ id: 7, score: 1200 }]),
    new Response(null, { headers: { "content-range": "*/4" } }), // 나보다 높은 기록 4개
  ]);
  const req = (body) => new Request("http://x/api/ranking", { method: "POST", body: JSON.stringify(body) });
  const res = await POST(req(GOOD));
  assert.deepEqual(await res.json(), { id: 7, rank: 5 });
  assert.equal(JSON.parse(calls[0].body).name, "할망 해녀");
  assert.match(calls[1].url, /or=\(score\.gt\.1200,and\(score\.eq\.1200,id\.lt\.7\)\)/);
  const bad = await POST(req({ ...GOOD, name: "" }));
  assert.equal(bad.status, 400);
  assert.equal(calls.length, 2); // 틀린 기록은 Supabase 에 보내지 않는다
});

test("실패하면 Supabase 상태 번호·코드를 붙여 알려 준다", async () => {
  fakeSupabase([Response.json({ code: "PGRST205", message: "표 없음" }, { status: 404 })]);
  const res = await GET();
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /Supabase 404 PGRST205/);
});

test("주소 끝에 /rest/v1/ 를 붙여 넣어도 같은 주소로 묻는다", async () => {
  const calls = fakeSupabase([Response.json([])]);
  process.env.SUPABASE_URL = " https://example.supabase.co/rest/v1/ ";
  await GET();
  assert.match(calls[0].url, /^https:\/\/example\.supabase\.co\/rest\/v1\/rankings\?/);
});
