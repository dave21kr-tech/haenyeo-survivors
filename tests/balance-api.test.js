// 관리자 모드 서버 함수(/api/balance) 테스트. Supabase 는 가짜 fetch 로 바꿔 끼운다 (진짜 서버에 보내지 않는다)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DELETE, GET, POST, PUT } from "../api/balance.js";

function fakeSupabase(answers) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? "GET", body: init.body, headers: init.headers });
    return answers.shift();
  };
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
  process.env.ADMIN_PASSWORD = "jeju-admin";
  return calls;
}
const req = (method, { body, password, type } = {}) =>
  new Request("http://x/api/balance", {
    method,
    body,
    headers: { ...(password ? { "X-Admin-Password": password } : {}), ...(type ? { "Content-Type": type } : {}) },
  });
const GOOD = { game: { zombie: { speed: 1.3 } } };

test("GET: 저장된 값을 돌려주고, 저장소가 없거나 실패해도 게임이 돌게 data: null", async () => {
  fakeSupabase([Response.json([{ data: GOOD, updated_at: "2026-12-07" }])]);
  assert.deepEqual(await (await GET()).json(), { data: GOOD, updatedAt: "2026-12-07" });
  fakeSupabase([Response.json({ code: "PGRST205" }, { status: 404 })]);
  const failed = await GET();
  assert.equal(failed.status, 200);
  assert.equal((await failed.json()).data, null);
  delete process.env.SUPABASE_URL;
  assert.deepEqual(await (await GET()).json(), { data: null });
});

test("PUT: 비밀번호가 맞아야 저장하고, 틀린 설정은 Supabase 에 보내지 않는다", async () => {
  const calls = fakeSupabase([new Response(null, { status: 201 })]);
  assert.equal((await PUT(req("PUT", { body: JSON.stringify({ data: GOOD }) }))).status, 401);
  assert.equal((await PUT(req("PUT", { body: JSON.stringify({ data: GOOD }), password: encodeURIComponent("틀린 비번") }))).status, 401);
  const bad = await PUT(req("PUT", { body: JSON.stringify({ data: { game: { zombie: { speed: "빨리" } } } }), password: "jeju-admin" }));
  assert.equal(bad.status, 400);
  assert.equal(calls.length, 0);
  process.env.ADMIN_PASSWORD = "제주-admin"; // 한글 비밀번호도 (화면이 encodeURIComponent 로 보냄)
  const ok = await PUT(req("PUT", { body: JSON.stringify({ data: GOOD }), password: encodeURIComponent("제주-admin") }));
  assert.equal(ok.status, 200);
  assert.deepEqual(JSON.parse(calls[0].body).data, GOOD);
  assert.equal(JSON.parse(calls[0].body).id, 1);
  assert.match(calls[0].headers.Prefer, /merge-duplicates/);
});

test("관리자 비밀번호가 설정되지 않았으면 저장을 막는다 (503)", async () => {
  fakeSupabase([]);
  delete process.env.ADMIN_PASSWORD;
  assert.equal((await PUT(req("PUT", { body: "{}", password: "" }))).status, 503);
});

test("DELETE: 저장된 한 줄을 지워 기본값으로", async () => {
  const calls = fakeSupabase([new Response(null, { status: 204 })]);
  assert.equal((await DELETE(req("DELETE", { password: "jeju-admin" }))).status, 200);
  assert.equal(calls[0].method, "DELETE");
  assert.match(calls[0].url, /balance\?id=eq\.1$/);
});

test("POST: 그림만 받아 story 통에 올리고 공개 주소를 돌려준다, 통이 없으면 만들고 다시", async () => {
  const calls = fakeSupabase([
    Response.json({ error: "Bucket not found" }, { status: 404 }),
    Response.json({ name: "story" }),
    Response.json({ Key: "story/x" }),
  ]);
  const res = await POST(req("POST", { body: new Uint8Array([1, 2, 3]), password: "jeju-admin", type: "image/jpeg" }));
  const { url } = await res.json();
  assert.match(url, /^https:\/\/example\.supabase\.co\/storage\/v1\/object\/public\/story\/cut-\d+\.jpg$/);
  assert.match(calls[1].url, /storage\/v1\/bucket$/);
  assert.equal(calls.length, 3);
  fakeSupabase([]);
  const notImage = await POST(req("POST", { body: "글", password: "jeju-admin", type: "text/html" }));
  assert.equal(notImage.status, 400);
});
