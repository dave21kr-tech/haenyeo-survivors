// 웹 게임 파일을 Flutter 앱 에셋(app/assets/www)으로 복사한다. 실행: npm run app:www
// 폴더 이름을 주면 거기로 복사한다: npm run build → dist (Vercel 배포용, vercel.json)
// 왜 복사하나: 앱은 이 폴더를 앱 속 작은 서버로 띄운다. 게임에 쓰는 파일만 골라 넣어 앱 크기를 줄인다.
// (Flutter 에셋 목록은 하위 폴더를 따로 적어야 해서, 새 폴더가 생기면 app/pubspec.yaml 에도 더한다)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, posix } from "node:path";

const root = join(import.meta.dirname, "..");
const outRel = process.argv[2] ?? "app/assets/www";
const out = join(root, outRel);
rmSync(out, { recursive: true, force: true });

const copy = (rel) => {
  const from = join(root, rel);
  if (!existsSync(from)) throw new Error(`${rel} 이(가) 없어요`);
  mkdirSync(dirname(join(out, rel)), { recursive: true });
  cpSync(from, join(out, rel), { recursive: true });
};

// 1) 화면과 게임 코드
copy("index.html");
copy("src");
copy("public/story"); // 첫 화면 4컷 만화 그림
copy("public/start.webp"); // 시작 화면 그림 (가로 화면)
copy("public/start-mobile.webp"); // 시작 화면 그림 (세로 화면)
copy("public/credits-logo.webp"); // 크레딧 맨 위 로고
copy("public/credit.gif"); // 크레딧 배경 (가로 화면)
copy("public/credit_mobile.gif"); // 크레딧 배경 (세로 화면)
copy("public/audio"); // 음악·효과음 (npm run audio 로 만든 mp3. 원본 팩 public/music·sfx 는 넣지 않는다)
// 버튼·판 그림: style.css 가 쓰는 public/ui 그림만 (팩의 나머지 아이콘·화살표는 넣지 않는다)
const css = readFileSync(join(root, "src", "style.css"), "utf8");
[...new Set([...css.matchAll(/"\/(public\/ui\/[^"]+\.png)"/g)].map((m) => m[1]))].forEach(copy);

// 2) 게임이 불러오는 모델만 (assets.js 의 주소 목록에서 찾는다)
const assetList = readFileSync(join(root, "src", "assets.js"), "utf8");
const models = [...assetList.matchAll(/"\/(public\/models\/[^"]+\.glb)"/g)].map((m) => m[1]);
models.forEach(copy);

// 3) three.js: 본체 + 게임 코드가 쓰는 addons, 그리고 그 addons 가 다시 부르는 파일까지
copy("node_modules/three/build/three.module.js");
copy("node_modules/three/build/three.core.js");
const jsm = "node_modules/three/examples/jsm";
const srcFiles = readdirSync(join(root, "src"), { recursive: true }).filter((f) => f.endsWith(".js"));
const todo = new Set();
for (const f of srcFiles) {
  for (const m of readFileSync(join(root, "src", f), "utf8").matchAll(/from "three\/addons\/([^"]+)"/g)) todo.add(m[1]);
}
const done = new Set();
while (todo.size) {
  const [rel] = todo;
  todo.delete(rel);
  if (done.has(rel)) continue;
  done.add(rel);
  copy(`${jsm}/${rel}`);
  const text = readFileSync(join(root, jsm, rel), "utf8");
  for (const m of text.matchAll(/from '(\.{1,2}\/[^']+)'/g)) todo.add(posix.normalize(posix.join(posix.dirname(rel), m[1])));
}

console.log(`${outRel} 에 복사함: 모델 ${models.length}개, three addons ${done.size}개 (${[...done].join(", ")})`);
