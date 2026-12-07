// 관리자 모드 (밸런스 에디터). 주소 끝에 #admin 을 붙여 연다 (boot.js).
// 코드를 고치지 않고 숫자·대사·카드 문구·몬스터 목록·스테이지 칸·4컷 만화를 바꿔 서버(/api/balance)에 저장한다.
// 저장한 값은 모든 플레이어가 다음 판(새로 열 때)부터 쓴다. 저장·그림 올리기에는 관리자 비밀번호가 필요하다.
// 규칙(차이 계산·검사·칸 더하기)은 balance-rules.js, 불러오기는 balance.js.
import {
  addCut, addMonster, addStageRow, cleanBalance, cloneData, diffFrom, missingMonsters, moveCut, removeCut, removeStageRow,
} from "./balance-rules.js";
import { BALANCE_API, BASE } from "./balance.js";
import { BRAND } from "./brand.js";
import { GAME } from "./config.js";
import { playStory } from "./story.js";
import { testUrl } from "./test-mode.js";

// 숫자 탭에 묶음 이름. 여기 없는 묶음도 영어 이름으로 나온다
const GROUPS = {
  player: "해녀", throw: "소라 던지기 (기본 공격)", zombie: "좀비", spawn: "적이 나오는 간격", stage: "스테이지",
  weapons: "무기 7종", upgrade: "레벨업 한 번에 오르는 양", clam: "조개(경험치)", bosses: "보스", bossPatterns: "보스 공격 패턴",
  cat: "길고양이", horse: "제주마", bulteok: "불턱(쉼터)", speech: "말풍선", score: "점수", camera: "카메라", ending: "엔딩",
};
// 자주 나오는 칸 이름 (영어 이름 옆에 붙인다)
const LABELS = {
  speed: "빠르기", hp: "체력", maxHp: "최대 체력", damage: "피해", radius: "반지름", height: "키", interval: "간격(초)",
  touchDamage: "닿으면 피해", range: "사거리", count: "개수", weight: "나올 비율", from: "나오는 스테이지", hpMul: "체력 배율",
  bossAt: "보스까지(초)", hpPerMinute: "분당 체력 증가", knockback: "밀어내기", life: "남는 시간(초)", every: "간격(초)",
};
// 모델 방향·지도 모양처럼 숫자만 바꾸면 화면이 깨지는 칸은 숨긴다
const HIDDEN = new Set(["yaw", "rootMotion", "back", "seed", "map", "monsters", "lateRush", "zombieWeight", "weaponMaxLevel", "maxWeapons"]);
const MONSTER_NAMES = { owl: "🦉 부엉이", golem: "🪨 골렘", gorilla: "🦍 고릴라", spitter: "🤢 침 뱉는 몬스터" };
const MONSTER_FIELDS = ["from", "weight", "hpMul", "speed", "touchDamage"];
const LINE_NAMES = { boss: "보스 등장", fight: "적이 가까이 있을 때", hurt: "맞았을 때" };
const PASSWORD_KEY = "haenyeo-admin-password";

// 작은 DOM 도우미: el("input", { type: "number", value: 3 }, 자식…). 글자는 textContent 로만 넣는다 (HTML 로 해석하지 않게)
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) node.append(typeof c === "string" ? document.createTextNode(c) : c);
  return node;
}
const label = (key) => (LABELS[key] ? `${LABELS[key]} (${key})` : key);

export function openAdmin(loaded) {
  // 고치는 중인 값. 화면의 GAME·BRAND 는 이미 저장된 값이 덮어쓴 상태다
  let draft = { game: cloneData(GAME), brand: cloneData(BRAND) };
  let dirty = false;
  let tab = "numbers";

  document.body.classList.add("admin-mode");
  const status = el("span", { class: "admin-status" });
  const body = el("div", { class: "admin-body" });
  const tabs = el("nav", { class: "admin-tabs" });
  const root = el(
    "div",
    { id: "admin" },
    el(
      "header",
      {},
      el("h1", {}, "🛠 관리자 모드 — 밸런스 에디터"),
      status,
      el(
        "div",
        { class: "admin-actions" },
        el("button", { class: "primary", onclick: save }, "💾 저장"),
        el("button", { onclick: () => confirmLeave() && location.reload() }, "↩ 저장된 값으로"),
        el("button", { class: "danger", onclick: resetAll }, "🧹 기본값으로"),
        el("button", { onclick: () => confirmLeave() && ((location.hash = ""), location.reload()) }, "🎮 게임으로"),
      ),
    ),
    tabs,
    body,
  );
  document.body.append(root);
  addEventListener("beforeunload", (e) => dirty && e.preventDefault());

  const TABS = {
    numbers: ["숫자", renderNumbers],
    stages: ["스테이지 난이도", renderStages],
    monsters: ["몬스터 출현", renderMonsters],
    lines: ["제주어 대사", renderLines],
    cards: ["레벨업 카드", renderCards],
    story: ["4컷 만화", renderStory],
    test: ["🧪 테스트", renderTest],
  };

  function setStatus(text, kind = "") {
    status.textContent = text;
    status.dataset.kind = kind;
  }
  const changed = () => {
    dirty = true;
    const n = JSON.stringify(diffFrom(BASE, draft)).length > 2;
    setStatus(n ? "✏️ 저장하지 않은 변경이 있어요" : "기본값과 같아요", "edit");
  };
  const confirmLeave = () => !dirty || confirm("저장하지 않은 변경이 있어요. 버리고 갈까요?");

  function render() {
    tabs.replaceChildren(
      ...Object.entries(TABS).map(([id, [name]]) =>
        el("button", { class: id === tab ? "on" : "", onclick: () => ((tab = id), render()) }, name),
      ),
    );
    body.replaceChildren(TABS[tab][1]());
  }

  // ── 숫자: GAME 의 숫자 칸을 묶음별로 ──
  function numberInput(get, set) {
    const input = el("input", { type: "number", step: "any", value: get() });
    input.addEventListener("input", () => {
      const v = input.valueAsNumber;
      input.classList.toggle("bad", !Number.isFinite(v));
      if (Number.isFinite(v)) {
        set(v);
        changed();
      }
    });
    return input;
  }
  function numberRows(obj, path) {
    const rows = [];
    for (const [k, v] of Object.entries(obj)) {
      if (HIDDEN.has(k) || (path === "stage" && k === "count")) continue; // 스테이지 수는 보스 수와 묶여 있다
      if (typeof v === "number") {
        rows.push(el("label", { class: "admin-field" }, el("span", {}, label(k)), numberInput(() => obj[k], (n) => (obj[k] = n))));
      } else if (Array.isArray(v) && v.every((x) => typeof x === "number")) {
        rows.push(
          el("label", { class: "admin-field" }, el("span", {}, label(k)),
            el("span", { class: "admin-inline" }, v.map((_, i) => numberInput(() => v[i], (n) => (v[i] = n))))),
        );
      } else if (Array.isArray(v)) {
        v.forEach((item, i) => {
          if (item && typeof item === "object") rows.push(subGroup(`${label(k)} ${i + 1}`, numberRows(item, `${path}.${k}[${i}]`)));
        });
      } else if (v && typeof v === "object") {
        const inner = numberRows(v, `${path}.${k}`);
        if (inner.length) rows.push(subGroup(label(k), inner));
      }
    }
    return rows;
  }
  const subGroup = (title, rows) => el("fieldset", {}, el("legend", {}, title), rows);
  function renderNumbers() {
    const groups = Object.entries(draft.game)
      .filter(([k, v]) => !HIDDEN.has(k) && v && typeof v === "object")
      .map(([k, v]) => {
        const rows = numberRows(v, k);
        return rows.length ? el("details", {}, el("summary", {}, GROUPS[k] ?? k), el("div", { class: "admin-grid" }, rows)) : null;
      });
    return el("div", {}, el("p", { class: "admin-hint" }, "묶음을 눌러 펼치고 숫자를 고친 뒤 위의 💾 저장을 누르세요. 빨간 칸은 숫자가 아니라 반영되지 않아요."), groups);
  }

  // ── 스테이지 난이도 칸 ──
  function renderStages() {
    const stage = draft.game.stage;
    const pct = (list, i) =>
      numberInput(() => Math.round(list[i] * 100), (n) => (list[i] = n / 100));
    const rows = stage.lateRush.spawn.map((_, i) =>
      el("tr", {}, el("th", {}, `스테이지 ${i + 1}`), el("td", {}, pct(stage.lateRush.spawn, i), " %"), el("td", {}, pct(stage.lateRush.speed, i), " %")),
    );
    const edit = (fn) => {
      stage.lateRush = fn(stage.lateRush);
      changed();
      render();
    };
    return el(
      "div",
      {},
      el("p", { class: "admin-hint" }, `스테이지마다 적이 더 자주(나오는 간격을 몇 % 줄일지), 더 빠르게(이동 속도를 몇 % 올릴지). 스테이지는 ${stage.count}개이고, 칸보다 높은 스테이지는 마지막 칸 값을 써요.`),
      el("table", { class: "admin-table" }, el("tr", {}, el("th", {}, ""), el("th", {}, "더 자주"), el("th", {}, "더 빠르게")), rows),
      el("div", { class: "admin-row" },
        el("button", { onclick: () => edit(addStageRow) }, "+ 칸 추가"),
        el("button", { onclick: () => edit(removeStageRow), disabled: stage.lateRush.spawn.length <= 1 }, "− 마지막 칸 삭제")),
    );
  }

  // ── 몬스터 출현 목록 ──
  function renderMonsters() {
    const list = draft.game.monsters;
    const base = BASE.game.monsters;
    const rows = list.map((m, i) =>
      el("tr", {},
        el("th", {}, MONSTER_NAMES[m.id] ?? m.id),
        MONSTER_FIELDS.map((f) => el("td", {}, numberInput(() => m[f], (n) => (m[f] = n)))),
        el("td", {}, el("button", { class: "danger", onclick: () => { list.splice(i, 1); changed(); render(); } }, "삭제"))),
    );
    const missing = missingMonsters(base, list);
    const pick = el("select", {}, missing.map((id) => el("option", { value: id }, MONSTER_NAMES[id] ?? id)));
    return el(
      "div",
      {},
      el("p", { class: "admin-hint" }, "몬스터가 몇 스테이지부터, 얼마나 자주 나올지. 삭제하면 게임에 나오지 않아요. 다시 추가하면 처음(코드) 설정으로 돌아와요."),
      el("label", { class: "admin-field" }, el("span", {}, "좀비가 뽑힐 비율 (zombieWeight)"),
        numberInput(() => draft.game.zombieWeight, (n) => (draft.game.zombieWeight = n))),
      el("table", { class: "admin-table" }, el("tr", {}, el("th", {}, ""), MONSTER_FIELDS.map((f) => el("th", {}, LABELS[f] ?? f)), el("th", {}, "")), rows),
      missing.length
        ? el("div", { class: "admin-row" }, pick, el("button", { onclick: () => { draft.game.monsters = addMonster(base, list, pick.value); changed(); render(); } }, "+ 몬스터 추가"))
        : el("p", { class: "admin-hint" }, "모든 몬스터가 나오고 있어요. (새 종류는 3D 모델과 코드가 필요해요)"),
    );
  }

  // ── 글자 칸 ──
  function textInput(get, set, area = false) {
    const input = el(area ? "textarea" : "input", { value: get(), rows: 2 });
    input.addEventListener("input", () => {
      set(input.value);
      input.classList.toggle("bad", /[<>]/.test(input.value) || !input.value.trim());
      changed();
    });
    return input;
  }

  // ── 제주어 대사 ──
  function renderLines() {
    const lines = draft.brand.lines;
    const lists = Object.entries(LINE_NAMES).map(([key, name]) =>
      el("fieldset", {}, el("legend", {}, name),
        lines[key].map((_, i) =>
          el("div", { class: "admin-row" },
            textInput(() => lines[key][i], (v) => (lines[key][i] = v)),
            el("button", { class: "danger", disabled: lines[key].length <= 1, onclick: () => { lines[key].splice(i, 1); changed(); render(); } }, "삭제"))),
        el("button", { onclick: () => { lines[key].push("새 대사"); changed(); render(); } }, "+ 대사 추가")),
    );
    return el("div", {},
      el("p", { class: "admin-hint" }, "해녀 머리 위 말풍선. 목록에서 무작위로 하나를 말해요 (칸마다 한 줄은 남겨야 해요)."),
      lists,
      el("fieldset", {}, el("legend", {}, "보스를 잡았을 때"), textInput(() => lines.win, (v) => (lines.win = v))));
  }

  // ── 레벨업 카드 문구 ──
  function renderCards() {
    const cards = Object.entries(draft.brand.choices).map(([id, c]) =>
      el("fieldset", {}, el("legend", {}, `${c.icon} ${c.name}`),
        el("label", { class: "admin-field" }, el("span", {}, "이름"), textInput(() => c.name, (v) => (c.name = v))),
        el("label", { class: "admin-field" }, el("span", {}, "설명"), textInput(() => c.desc, (v) => (c.desc = v), true)),
        c.final ? [
          el("label", { class: "admin-field" }, el("span", {}, "최종 강화 이름"), textInput(() => c.final.name, (v) => (c.final.name = v))),
          el("label", { class: "admin-field" }, el("span", {}, "최종 강화 설명"), textInput(() => c.final.desc, (v) => (c.final.desc = v), true)),
        ] : null),
    );
    return el("div", {}, el("p", { class: "admin-hint" }, "카드에 보이는 이름과 설명. < > 는 쓸 수 없어요. (새 카드는 코드가 필요해요)"), el("div", { class: "admin-cards" }, cards));
  }

  // ── 4컷 만화 ──
  function renderStory() {
    const story = draft.brand.story;
    const edit = (next) => {
      draft.brand.story = next;
      changed();
      render();
    };
    const cuts = story.cuts.map((_, i) => {
      const preview = el("img", { src: story.images[i], alt: `${i + 1}번 컷` });
      const url = textInput(() => story.images[i], (v) => ((story.images[i] = v), (preview.src = v)));
      const file = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
      file.addEventListener("change", async () => {
        if (!file.files[0]) return;
        const got = await uploadImage(file.files[0]);
        if (got) {
          story.images[i] = got;
          changed();
          render();
        }
      });
      return el("div", { class: "admin-cut" },
        preview,
        el("div", { class: "admin-cut-edit" },
          el("strong", {}, `${i + 1}번 컷`),
          el("label", { class: "admin-field" }, el("span", {}, "그림 주소"), url),
          el("label", { class: "admin-field" }, el("span", {}, "그림 올리기"), file),
          el("label", { class: "admin-field" }, el("span", {}, "나레이션"), textInput(() => story.cuts[i], (v) => (story.cuts[i] = v), true)),
          el("div", { class: "admin-row" },
            el("button", { disabled: i === 0, onclick: () => edit(moveCut(story, i, -1)) }, "↑ 앞으로"),
            el("button", { disabled: i === story.cuts.length - 1, onclick: () => edit(moveCut(story, i, 1)) }, "↓ 뒤로"),
            el("button", { class: "danger", disabled: story.cuts.length <= 1, onclick: () => edit(removeCut(story, i)) }, "삭제"))));
    });
    return el("div", {},
      el("p", { class: "admin-hint" }, "첫 화면 만화. 그림을 올리면 서버에 저장되고 주소가 채워져요 (jpg·png·webp, 큰 그림은 줄여서 올려요). 다 고친 뒤 💾 저장을 눌러야 게임에 반영돼요."),
      cuts,
      el("button", { onclick: () => edit(addCut(story, story.images.at(-1), "새 컷 나레이션")) }, "+ 컷 추가"));
  }

  // ── 테스트: 라운드·동굴 시각으로 바로 들어가기, 만화 바로 보기 (test-mode.js) ──
  function renderTest() {
    const go = (url) => confirmLeave() && (location.href = url);
    const jump = (text, opts) => el("button", { onclick: () => go(testUrl(opts)) }, text);
    const mm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    const at = draft.game.chapter2.dragonAt;
    const comic = (text, pick) =>
      el("button", { onclick: () => playStory(document.querySelector("#story"), pick(draft.brand), draft.brand.howto) }, text);
    return el("div", {},
      el("p", { class: "admin-hint" },
        "테스트 판은 첫 만화를 건너뛰고, 오른쪽 아래에 ⏭ 보스 바로 · 🏁 라운드 클리어 · 🏆 게임 클리어 · 💀 게임 오버 버튼이 나와요. 랭킹에는 올라가지 않아요. 숫자는 💾 저장한 값으로 열려요."),
      el("fieldset", {}, el("legend", {}, "1챕터 라운드로 바로"),
        el("div", { class: "admin-row" }, ...Array.from({ length: draft.game.stage.count }, (_, i) => jump(`${i + 1}라운드`, { stage: i + 1 })))),
      el("fieldset", {}, el("legend", {}, "2챕터 폭포 동굴로 바로 (빌드 없이 새로 시작)"),
        el("div", { class: "admin-row" },
          ...[0, 60, 180, at - 10, at].map((t) => jump(t === at ? `🐉 ${mm(t)} 용 등장` : `${mm(t)}부터`, { chapter: 2, time: t })))),
      el("fieldset", {}, el("legend", {}, "만화 바로 보기 (저장 안 한 고침도 보여요)"),
        el("div", { class: "admin-row" },
          comic("첫 화면 4컷", (b) => b.story),
          comic("2챕터 입장", (b) => b.chapter2.story),
          comic("2챕터 엔딩", (b) => b.chapter2.ending))),
      el("p", { class: "admin-hint" },
        "1챕터 클리어 연출(춤·폭죽 → 결과 → 다음 이야기 보기)은 아무 라운드에서나 🏆 게임 클리어를 누르면 볼 수 있어요."));
  }

  // ── 서버와 주고받기 ──
  function password() {
    let pw = sessionStorage.getItem(PASSWORD_KEY);
    if (!pw) {
      pw = prompt("관리자 비밀번호");
      if (!pw) return null;
      sessionStorage.setItem(PASSWORD_KEY, pw);
    }
    return pw;
  }
  async function call(method, body, headers = {}) {
    const pw = password();
    if (!pw) return null;
    setStatus("서버에 보내는 중…", "busy");
    try {
      const res = await fetch(BALANCE_API + (method === "POST" ? "?image=1" : ""), {
        method,
        body,
        headers: { "X-Admin-Password": encodeURIComponent(pw), ...headers },
      });
      const out = await res.json().catch(() => ({}));
      if (res.status === 401) sessionStorage.removeItem(PASSWORD_KEY); // 다음에 다시 묻게
      if (!res.ok) {
        setStatus(`⚠️ ${out.error ?? `실패 (${res.status})`}`, "error");
        return null;
      }
      return out;
    } catch {
      setStatus("⚠️ 서버에 연결하지 못했어요", "error");
      return null;
    }
  }

  async function save() {
    const data = diffFrom(BASE, draft);
    const checked = cleanBalance(data, BASE); // 서버도 같은 검사를 하지만, 먼저 알려 준다
    if (!checked.ok) return setStatus(`⚠️ ${checked.error}`, "error");
    const out = await call("PUT", JSON.stringify({ data }), { "Content-Type": "application/json" });
    if (!out) return;
    dirty = false;
    setStatus(`✅ 저장했어요 (${new Date(out.updatedAt).toLocaleString("ko-KR")}). 게임을 새로 열면 적용돼요`, "ok");
  }

  async function resetAll() {
    if (!confirm("저장된 값을 모두 지우고 코드의 기본값으로 되돌릴까요?")) return;
    if (await call("DELETE")) {
      dirty = false;
      location.reload();
    }
  }

  // 그림은 긴 변 1280px 의 jpg 로 줄여 올린다 (폰 사진도 한도 3MB 안에 들게)
  async function uploadImage(file) {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return setStatus("⚠️ 그림을 읽지 못했어요", "error"), null;
    const k = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = el("canvas", { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    const out = await call("POST", blob, { "Content-Type": "image/jpeg" });
    if (!out) return null;
    setStatus("🖼 그림을 올렸어요. 💾 저장을 눌러야 게임에 반영돼요", "edit");
    return out.url;
  }

  setStatus(
    loaded.error ? `⚠️ ${loaded.error}` : loaded.data ? `저장된 값 사용 중 (${new Date(loaded.updatedAt).toLocaleString("ko-KR")})` : "기본값 사용 중 (저장된 값 없음)",
    loaded.error ? "error" : "",
  );
  render();
}
