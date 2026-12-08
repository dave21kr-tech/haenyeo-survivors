// 랭킹: 결과 화면에서 이름을 적어 등록하고, 랭킹 화면(점수 높은 순 50명)을 본다.
// 서버 주소는 /api/ranking (api/ranking.js). 화면에서 Supabase 를 직접 부르지 않는다.
import { formatTime } from "./logic.js";
import { NAME_MAX, rankTitle } from "./ranking-rules.js";

// 웹(Vercel·로컬 미리보기)은 같은 주소의 /api, 앱(app/)은 앱 안의 작은 서버라 배포된 주소로 보낸다
const DEPLOYED = "https://haenyeo-survivors.vercel.app/api/ranking";
const API = location.port === "5180" || location.hostname.endsWith("vercel.app") ? "/api/ranking" : DEPLOYED;
const NAME_KEY = "haenyeo-ranking-name"; // 다음 판에 이름을 다시 적지 않게 이 기기에만 기억

async function call(init) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000); // 서버가 답이 없으면 8초 뒤 포기
  try {
    const res = await fetch(API, { ...init, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? `서버 오류 (${res.status})`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

const store = {
  get: () => {
    try {
      return localStorage.getItem(NAME_KEY) ?? "";
    } catch {
      return "";
    }
  },
  set: (v) => {
    try {
      localStorage.setItem(NAME_KEY, v);
    } catch {
      // 저장이 막힌 브라우저면 다음에 다시 적으면 된다
    }
  },
};

// text: BRAND.ranking
export function createRanking(text) {
  const $ = (id) => document.getElementById(id);
  const form = $("rank-form");
  const input = $("rank-name");
  const submit = $("rank-submit");
  const msg = $("rank-msg");
  const board = $("ranking");
  const list = $("ranking-list");
  const status = $("ranking-status");
  let entry = null; // 이번 판 기록 (이름 빼고)
  let myId = null; // 등록한 기록 — 랭킹 화면에서 강조

  input.maxLength = NAME_MAX;
  input.placeholder = text.placeholder;
  submit.textContent = text.submit;
  $("rank-open").textContent = text.open;
  $("ranking-title").textContent = text.title;
  $("ranking-close").textContent = text.close;
  $("ranking-close").onclick = () => (board.hidden = true);
  $("rank-open").onclick = openBoard;

  const say = (t, error = false) => {
    msg.textContent = t;
    msg.classList.toggle("error", error);
  };

  form.onsubmit = async (e) => {
    e.preventDefault(); // 페이지가 새로 고쳐지지 않게
    const name = input.value.trim();
    if (!name) return say(text.needName, true);
    submit.disabled = true;
    say(text.sending);
    try {
      const res = await call({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...entry, name }) });
      myId = res.id;
      store.set(name);
      form.hidden = true; // 한 판에 한 번만
      say(text.done(res.rank));
    } catch (err) {
      submit.disabled = false;
      say(`${text.failed} ${err.message}`, true);
    }
  };

  async function openBoard() {
    board.hidden = false;
    list.replaceChildren();
    status.textContent = text.loading;
    try {
      const { rows } = await call({});
      status.textContent = rows.length ? "" : text.empty;
      list.replaceChildren(...rows.map((r, i) => row(r, i + 1)));
      list.querySelector(".me")?.scrollIntoView({ block: "center" });
    } catch (err) {
      status.textContent = `${text.loadFailed} ${err.message}`;
    }
  }

  function row(r, rank) {
    const li = document.createElement("li");
    if (r.id === myId) li.className = "me";
    // 이름은 사람이 적은 글이라 textContent 로만 넣는다 (HTML 로 해석되지 않게)
    const cells = [rank, r.name, r.score.toLocaleString("ko-KR"), r.won ? text.clear : text.stage(r.stage), formatTime(r.time)];
    for (const c of cells) {
      const span = document.createElement("span");
      span.textContent = c;
      li.append(span);
    }
    // 이름 앞에 등수 칭호 (전설의해녀 · 대상군 · 상군 · 중군 · 똥군)
    const title = document.createElement("small");
    title.className = `rank-title ${rankTitle(rank)}`;
    title.textContent = text.titles[rankTitle(rank)];
    li.children[1].prepend(title);
    return li;
  }

  return {
    open: openBoard, // 시작 화면의 랭킹 버튼 (start.js)
    // 게임이 끝났을 때 부른다: 이번 판 기록으로 등록 칸을 준비
    ready(result) {
      entry = result;
      myId = null;
      form.hidden = false;
      submit.disabled = false;
      input.value = store.get();
      say("");
    },
  };
}
