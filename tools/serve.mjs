// 미리보기용 아주 작은 정적 파일 서버. 프로젝트 폴더를 그대로 보여 준다.
// 실행: npm start  →  http://localhost:5180
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".glb": "model/gltf-binary", ".json": "application/json" };

createServer(async (req, res) => {
  // ".." 로 폴더 밖을 읽지 못하게 경로를 정리한다
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([\\/]|\.\.)+/, "");
  try {
    const file = path || "index.html";
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("없음");
  }
}).listen(5180, () => console.log("http://localhost:5180"));
