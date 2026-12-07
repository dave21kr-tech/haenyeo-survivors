// 관리자 모드(밸런스 에디터) 서버 함수 (Vercel Functions). 주소: /api/balance
//  - GET    : 저장된 덮어쓰기 { data, updatedAt } — 게임이 시작할 때 누구나 읽는다 (없으면 data: null)
//  - PUT    : { data } 저장 — 관리자 비밀번호 필요
//  - DELETE : 저장된 값을 지워 기본값(config.js · brand.js)으로 — 관리자 비밀번호 필요
//  - POST ?image=이름.jpg : 4컷 만화 그림 올리기 (본문 = 그림 파일) → { url } — 관리자 비밀번호 필요
// 값은 Supabase 의 balance 표(한 줄), 그림은 Storage 의 story 통에 둔다. 표 만드는 SQL: docs/admin.md
// 비밀번호(ADMIN_PASSWORD)와 Supabase 키는 Vercel 환경 변수(로컬은 .env)에만 둔다.
import { createHash, timingSafeEqual } from "node:crypto";
import { cleanBalance, cloneData } from "../src/balance-rules.js";
import { GAME } from "../src/config.js";
import { BRAND } from "../src/brand.js";

const BASE = { game: cloneData(GAME), brand: cloneData(BRAND) };
const BUCKET = "story";
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const IMAGE_MAX = 3_000_000; // Vercel 함수 본문 한도(4.5MB)보다 작게

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Password",
};
const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

// Supabase 주소·키. 없으면 null (아직 연결 전). ranking.js 와 같은 방법
function supabase() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  const headers = key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
  return { url, rest: `${url}/rest/v1/balance`, storage: `${url}/storage/v1`, headers };
}

async function ask(url, init) {
  try {
    return await fetch(url, init);
  } catch {
    return null;
  }
}

async function why(res) {
  if (!res) return "(Supabase 연결 안 됨)";
  const code = await res.json().then((b) => b?.code ?? b?.error ?? "").catch(() => "");
  return `(Supabase ${res.status}${code ? ` ${code}` : ""})`;
}

// 관리자 비밀번호 확인. 길이가 달라도 걸리는 시간이 같게 해시끼리 비교한다
// 돌려주는 값: null(통과) 또는 오류 응답
function checkAdmin(request) {
  const secret = process.env.ADMIN_PASSWORD?.trim();
  if (!secret) return json({ error: "관리자 비밀번호가 아직 설정되지 않았어요 (ADMIN_PASSWORD)" }, 503);
  // 머리말에는 한글을 못 담아 화면이 encodeURIComponent 로 보낸다
  let given = request.headers.get("x-admin-password") ?? "";
  try {
    given = decodeURIComponent(given);
  } catch {
    given = "";
  }
  const hash = (s) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(given), hash(secret)) ? null : json({ error: "관리자 비밀번호가 틀렸어요" }, 401);
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function GET() {
  const db = supabase();
  if (!db) return json({ data: null }); // 저장소가 없으면 기본값으로 — 게임은 그대로 돈다
  const res = await ask(`${db.rest}?select=data,updated_at&id=eq.1`, { headers: db.headers });
  if (!res?.ok) return json({ data: null, error: `설정을 불러오지 못했어요 ${await why(res)}` });
  const [row] = await res.json();
  return json({ data: row?.data ?? null, updatedAt: row?.updated_at ?? null });
}

export async function PUT(request) {
  const denied = checkAdmin(request);
  if (denied) return denied;
  const db = supabase();
  if (!db) return json({ error: "설정 저장소가 아직 준비되지 않았어요" }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "설정을 읽지 못했어요" }, 400);
  }
  const checked = cleanBalance(body?.data, BASE);
  if (!checked.ok) return json({ error: checked.error }, 400);
  const updatedAt = new Date().toISOString();
  const saved = await ask(db.rest, {
    method: "POST",
    headers: { ...db.headers, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: 1, data: checked.data, updated_at: updatedAt }),
  });
  if (!saved?.ok) return json({ error: `설정을 저장하지 못했어요 ${await why(saved)}` }, 502);
  return json({ ok: true, updatedAt });
}

export async function DELETE(request) {
  const denied = checkAdmin(request);
  if (denied) return denied;
  const db = supabase();
  if (!db) return json({ error: "설정 저장소가 아직 준비되지 않았어요" }, 503);
  const res = await ask(`${db.rest}?id=eq.1`, { method: "DELETE", headers: db.headers });
  if (!res?.ok) return json({ error: `기본값으로 되돌리지 못했어요 ${await why(res)}` }, 502);
  return json({ ok: true });
}

// 그림 올리기. 이름은 서버가 시각으로 새로 지어 겹치지 않게 한다 (올린 이름은 확장자만 본다)
export async function POST(request) {
  const denied = checkAdmin(request);
  if (denied) return denied;
  const db = supabase();
  if (!db) return json({ error: "설정 저장소가 아직 준비되지 않았어요" }, 503);
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  const ext = IMAGE_TYPES[type];
  if (!ext) return json({ error: "jpg · png · webp 그림만 올릴 수 있어요" }, 400);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length || bytes.length > IMAGE_MAX) return json({ error: "그림은 3MB 까지 올릴 수 있어요" }, 400);

  const name = `cut-${Date.now()}.${ext}`;
  const upload = () =>
    ask(`${db.storage}/object/${BUCKET}/${name}`, { method: "POST", headers: { ...db.headers, "Content-Type": type }, body: bytes });
  let res = await upload();
  if (res && !res.ok && [400, 404].includes(res.status)) {
    // 통이 아직 없으면 공개 통으로 만들고 다시 올린다 (처음 한 번)
    await ask(`${db.storage}/bucket`, {
      method: "POST",
      headers: { ...db.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }),
    });
    res = await upload();
  }
  if (!res?.ok) return json({ error: `그림을 올리지 못했어요 ${await why(res)}` }, 502);
  return json({ url: `${db.storage}/object/public/${BUCKET}/${name}` });
}
