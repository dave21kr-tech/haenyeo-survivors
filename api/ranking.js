// 랭킹 서버 함수 (Vercel Functions). 주소: /api/ranking
//  - GET  : 점수 높은 순 50개
//  - POST : { name, score, stage, time, kills, won } 를 등록하고 { rank } 를 돌려준다
// 기록은 Supabase 의 rankings 표에 둔다. 비밀 키는 Vercel 환경 변수(로컬은 .env)에만 둔다 — 게임 화면에는 절대 넣지 않는다.
// 표 만드는 SQL: docs/ranking.md
import { cleanEntry, RANKING_LIMIT } from "../src/ranking-rules.js";

const COLUMNS = "id,name,score,stage,time,kills,won,created_at";

// 앱(app/)은 게임을 앱 안의 작은 서버로 띄우므로 주소가 달라 CORS 허락이 필요하다 (쿠키는 쓰지 않는다)
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

// Supabase 주소·키. 없으면 null (아직 연결 전)
function supabase() {
  // 주소 끝에 /rest/v1 이나 / 를 붙여 넣어도 되게 떼어 낸다 (아래에서 다시 붙인다). 키 앞뒤 빈칸도 뗀다
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  // 새 비밀 키(sb_secret_...)는 apikey 머리말만, 예전 service_role 키(JWT)는 Authorization 에도 함께 넣는다
  const headers = key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
  return { rest: `${url.replace(/\/$/, "")}/rest/v1/rankings`, headers };
}

// Supabase 에 묻기. 연결이 아예 안 되면 null (서버가 죽지 않고 502 로 답하게)
async function ask(url, init) {
  try {
    return await fetch(url, init);
  } catch {
    return null;
  }
}

// 실패했을 때 원인을 알 수 있게 Supabase 의 상태 번호와 오류 코드만 붙인다 (키·내용은 담지 않는다)
// 예: 401 = 키가 틀림, 404 PGRST205 = rankings 표가 없음, 연결 안 됨 = 주소가 틀림
async function why(res) {
  if (!res) return "(Supabase 연결 안 됨)";
  const code = await res.json().then((b) => b?.code ?? "").catch(() => "");
  return `(Supabase ${res.status}${code ? ` ${code}` : ""})`;
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function GET() {
  const db = supabase();
  if (!db) return json({ error: "랭킹 서버가 아직 준비되지 않았어요" }, 503);
  const res = await ask(`${db.rest}?select=${COLUMNS}&order=score.desc,id.asc&limit=${RANKING_LIMIT}`, { headers: db.headers });
  if (!res?.ok) return json({ error: `랭킹을 불러오지 못했어요 ${await why(res)}` }, 502);
  return json({ rows: await res.json() });
}

export async function POST(request) {
  const db = supabase();
  if (!db) return json({ error: "랭킹 서버가 아직 준비되지 않았어요" }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "기록을 읽지 못했어요" }, 400);
  }
  const checked = cleanEntry(body);
  if (!checked.ok) return json({ error: checked.error }, 400);

  const saved = await ask(db.rest, {
    method: "POST",
    headers: { ...db.headers, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify(checked.entry),
  });
  if (!saved?.ok) return json({ error: `랭킹에 등록하지 못했어요 ${await why(saved)}` }, 502);
  const [row] = await saved.json();

  // 몇 등인가 = 나보다 앞선 기록 수 + 1. 점수가 같으면 먼저 등록한 사람이 앞 (랭킹 목록 순서와 같게)
  // 전체 수는 Content-Range 끝에 온다
  const before = `or=(score.gt.${row.score},and(score.eq.${row.score},id.lt.${row.id}))`;
  const above = await ask(`${db.rest}?select=id&${before}`, {
    method: "HEAD",
    headers: { ...db.headers, Prefer: "count=exact" },
  });
  const total = Number((above?.headers.get("content-range") ?? "").split("/")[1]);
  return json({ id: row.id, rank: Number.isFinite(total) ? total + 1 : null });
}
