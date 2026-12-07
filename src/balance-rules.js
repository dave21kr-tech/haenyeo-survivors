// 관리자 모드(밸런스 에디터)의 규칙 (순수 함수). 화면·서버 없이 `npm test` 로 확인한다.
// 저장하는 것은 "기본값(config.js · brand.js)과 달라진 곳만" 담은 덮어쓰기(override)다.
//   { game: { zombie: { speed: 1.2 } }, brand: { lines: { boss: ["..."] } } }
// 이렇게 차이만 두면 나중에 코드의 기본값을 고쳐도, 관리자가 손대지 않은 값은 새 기본값을 따른다.

// 함수(문구 만드는 함수 등)는 빼고 숫자·글자·참거짓·목록·묶음만 복사한다
export function cloneData(value) {
  if (Array.isArray(value)) return value.map(cloneData);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) if (typeof v !== "function") out[k] = cloneData(v);
    return out;
  }
  return value;
}

const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// base 와 edited 를 비교해 달라진 곳만 담는다. 목록은 한 칸이라도 다르면 통째로 담는다 (칸 추가·삭제 때문)
export function diffFrom(base, edited) {
  const out = {};
  for (const [k, v] of Object.entries(edited)) {
    if (typeof base?.[k] === "function") continue;
    if (isObject(v) && isObject(base?.[k])) {
      const d = diffFrom(base[k], v);
      if (Object.keys(d).length) out[k] = d;
    } else if (!same(v, base?.[k])) {
      out[k] = cloneData(v);
    }
  }
  return out;
}

// target 에 override 를 그 자리에서 덮어쓴다. 다른 파일이 들고 있는 묶음·목록을 그대로 쓰게
// 새 것으로 바꿔 끼우지 않고 안을 고친다 (예: createCat(scene, gltf, GAME.cat) 이 받은 GAME.cat)
export function applyOverride(target, override) {
  if (!isObject(override)) return target;
  for (const [k, v] of Object.entries(override)) {
    const cur = target[k];
    if (typeof cur === "function") continue;
    if (isObject(v) && isObject(cur)) applyOverride(cur, v);
    else if (Array.isArray(v) && Array.isArray(cur)) cur.splice(0, cur.length, ...cloneData(v));
    else target[k] = cloneData(v);
  }
  return target;
}

export const BALANCE_LIMITS = { bytes: 200_000, text: 300, list: 30 };

// 서버가 저장하기 전에 확인: 기본값에 있는 자리만, 같은 종류의 값만 받는다.
// 글자에 < > 는 받지 않는다 (카드 설명은 화면에 HTML 로 그리므로 — 다른 사람 화면에 코드가 끼어들지 않게)
// base = { game, brand } (cloneData 한 기본값). 돌려주는 값: { ok: true, data } 또는 { ok: false, error }
export function cleanBalance(data, base) {
  if (!isObject(data)) return { ok: false, error: "설정 모양이 아니에요" };
  if (JSON.stringify(data).length > BALANCE_LIMITS.bytes) return { ok: false, error: "설정이 너무 커요" };
  const out = {};
  for (const key of ["game", "brand"]) {
    if (data[key] === undefined) continue;
    const checked = checkNode(data[key], base[key], key);
    if (checked) return { ok: false, error: checked };
    out[key] = cloneData(data[key]);
  }
  if (out.game?.stage?.count !== undefined && out.game.stage.count !== base.game.stage.count) {
    return { ok: false, error: "스테이지 수는 보스 수와 묶여 있어 바꿀 수 없어요" };
  }
  const story = out.brand?.story;
  if (story && (story.cuts ?? base.brand.story.cuts).length !== (story.images ?? base.brand.story.images).length) {
    return { ok: false, error: "4컷 만화의 그림과 문구 수가 달라요" };
  }
  return { ok: true, data: out };
}

// 문제가 있으면 그 자리(path)를 담은 오류 문구, 없으면 null
function checkNode(value, base, path) {
  if (base === undefined || typeof base === "function") return `모르는 설정이에요: ${path}`;
  if (Array.isArray(base)) {
    if (!Array.isArray(value)) return `목록이어야 해요: ${path}`;
    if (value.length === 0 || value.length > BALANCE_LIMITS.list) return `칸 수가 맞지 않아요 (1~${BALANCE_LIMITS.list}): ${path}`;
    for (let i = 0; i < value.length; i++) {
      // 새로 더한 칸은 같은 목록의 같은 id 칸(몬스터처럼), 없으면 첫 칸과 같은 모양이어야 한다
      const model = base.find((b) => isObject(b) && b.id !== undefined && b.id === value[i]?.id) ?? base[i] ?? base[0];
      const err = checkNode(value[i], model, `${path}[${i}]`);
      if (err) return err;
    }
    if (isObject(base[0]) && base[0].id !== undefined) {
      const ids = value.map((v) => v.id);
      if (new Set(ids).size !== ids.length) return `같은 것이 두 번 있어요: ${path}`;
    }
    return null;
  }
  if (isObject(base)) {
    if (!isObject(value)) return `묶음이어야 해요: ${path}`;
    for (const [k, v] of Object.entries(value)) {
      const err = checkNode(v, base[k], `${path}.${k}`);
      if (err) return err;
    }
    return null;
  }
  if (typeof base === "number") return typeof value === "number" && Number.isFinite(value) ? null : `숫자여야 해요: ${path}`;
  if (typeof base === "boolean") return typeof value === "boolean" ? null : `참/거짓이어야 해요: ${path}`;
  if (typeof base === "string") {
    if (typeof value !== "string") return `글자여야 해요: ${path}`;
    // game 의 글자는 모델 동작 이름(motion·clip) 같은 코드와 묶인 값이라 바꾸지 못한다
    if (path.startsWith("game") && value !== base) return `바꿀 수 없는 설정이에요: ${path}`;
    if (value.length > BALANCE_LIMITS.text) return `글자가 너무 길어요 (${BALANCE_LIMITS.text}자까지): ${path}`;
    if (/[<>]/.test(value)) return `< > 는 쓸 수 없어요: ${path}`;
    // 그림 주소: 게임 폴더(/public/) 나 https 주소만 (로컬 확인용 localhost 도)
    if (path.includes(".images[") && !/^(\/public\/|https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(value)) return `그림 주소는 /public/ 이나 https:// 로 시작해야 해요: ${path}`;
    return null;
  }
  return same(value, base) ? null : `바꿀 수 없는 설정이에요: ${path}`;
}

// ── 에디터에서 목록 칸을 더하고 빼는 규칙 ──

// 몬스터: 지금 목록에 없는 종류만 더할 수 있고, 더할 때는 기본 설정(config.js)을 그대로 가져온다
export function missingMonsters(baseMonsters, monsters) {
  return baseMonsters.filter((b) => !monsters.some((m) => m.id === b.id)).map((b) => b.id);
}
export function addMonster(baseMonsters, monsters, id) {
  const model = baseMonsters.find((b) => b.id === id);
  return model && !monsters.some((m) => m.id === id) ? [...monsters, cloneData(model)] : monsters;
}

// 스테이지별 난이도 칸: spawn·speed 두 목록을 함께 늘리고 줄인다 (새 칸은 마지막 칸 값으로)
export function addStageRow(rush) {
  return { spawn: [...rush.spawn, rush.spawn.at(-1) ?? 0], speed: [...rush.speed, rush.speed.at(-1) ?? 0] };
}
export function removeStageRow(rush) {
  if (rush.spawn.length <= 1) return rush;
  return { spawn: rush.spawn.slice(0, -1), speed: rush.speed.slice(0, -1) };
}

// 4컷 만화: 그림(images)과 문구(cuts)를 같은 자리에 함께 더하고 빼고 옮긴다
export function addCut(story, image, text) {
  return { ...story, images: [...story.images, image], cuts: [...story.cuts, text] };
}
export function removeCut(story, i) {
  if (story.cuts.length <= 1) return story;
  return { ...story, images: story.images.filter((_, j) => j !== i), cuts: story.cuts.filter((_, j) => j !== i) };
}
export function moveCut(story, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= story.cuts.length) return story;
  const swap = (list) => list.map((v, k) => (k === i ? list[j] : k === j ? list[i] : v));
  return { ...story, images: swap(story.images), cuts: swap(story.cuts) };
}
