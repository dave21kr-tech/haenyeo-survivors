// 미리보기용 아주 작은 정적 파일 서버. 프로젝트 폴더를 그대로 보여 준다.
// /api/ranking · /api/balance 는 Vercel 처럼 api/ 의 같은 이름 파일을 불러 처리한다 (비밀 키는 .env 에서 읽는다).
// 실행: npm start  →  http://localhost:5180
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
// .env 의 KEY=VALUE 를 환경 변수로 (Vercel 에서는 대시보드의 환경 변수를 쓴다)
if (existsSync(join(ROOT, ".env"))) process.loadEnvFile(join(ROOT, ".env"));
const routes = { "/api/ranking": await import("../api/ranking.js"), "/api/balance": await import("../api/balance.js") };

// Node 요청 → 표준 Request → api 함수 → 표준 Response → Node 응답
async function api(req, res, fn) {
  const handler = fn[req.method];
  if (!handler) return res.writeHead(405).end();
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const out = await handler(new Request(`http://localhost${req.url}`, { method: req.method, headers: req.headers, body }));
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".glb": "model/gltf-binary", ".json": "application/json", ".mp3": "audio/mpeg", ".png": "image/png", ".jpg": "image/jpeg" };

createServer(async (req, res) => {
  const route = Object.keys(routes).find((r) => req.url.startsWith(r));
  if (route) return api(req, res, routes[route]).catch((err) => res.writeHead(500).end(String(err)));
  // ".." 로 폴더 밖을 읽지 못하게 경로를 정리한다
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([\\/]|\.\.)+/, "");
  try {
    const file = path || "index.html";
    // .env 같은 점 파일(비밀 값)은 내주지 않는다
    if (file.split(/[\\/]/).some((part) => part.startsWith("."))) throw new Error("숨김 파일");
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("없음");
  }
}).listen(5180, () => console.log("http://localhost:5180"));
