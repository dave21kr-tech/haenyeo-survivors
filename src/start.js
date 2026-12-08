// 시작 화면: 큰 "게임 시작" 버튼 · 무기 도감 · 랭킹 보기 · 언어(한국어/English/中文).
// 고른 언어는 이 기기에 저장하고, BRAND 의 문구를 그 언어로 바꿔 둔다 — 그 뒤에 여는 만화·게임도 같은 언어로 나온다.
// 규칙(순수 함수)은 i18n.js · start-rules.js, 문구는 brand.js 의 BRAND.start 와 BRAND_EN · BRAND_ZH.
import { BRAND, BRAND_EN, BRAND_ZH } from "./brand.js";
import { LANGS, LANG_KEY, localize, pickLanguage } from "./i18n.js";
import { playCredits } from "./credits.js";
import { createRanking } from "./ranking.js";
import { sound } from "./sound.js";
import { weaponBook } from "./start-rules.js";
import { WEAPONS } from "./upgrades.js";

const OVERRIDES = { ko: {}, en: BRAND_EN, zh: BRAND_ZH };
let korean = null; // 관리자 값까지 반영된 한국어 BRAND (언어를 바꿀 때마다 여기서 다시 만든다)

// 저장소가 막힌 브라우저(사생활 모드 등)에서도 게임은 열려야 한다
const readSaved = () => {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
};
const save = (id) => {
  try {
    localStorage.setItem(LANG_KEY, id);
  } catch {
    // 저장 못 해도 이번 판은 고른 언어로 진행
  }
};

// BRAND 를 id 언어로 바꾼다. 관리자 밸런스(loadBalance)를 덮어쓴 뒤에 불러야 한다
export function setLanguage(id) {
  korean ??= localize(BRAND, {});
  for (const key of Object.keys(BRAND)) delete BRAND[key];
  Object.assign(BRAND, localize(korean, OVERRIDES[id]));
  const lang = LANGS.find((l) => l.id === id);
  document.documentElement.lang = lang.html;
  document.title = BRAND.name;
  return id;
}

// 저장한 언어(없으면 브라우저 언어)로 맞춘다
export const applySavedLanguage = () => setLanguage(pickLanguage(readSaved(), navigator.language));

// 시작 화면을 보여 주고, "게임 시작"을 누르면 풀리는 Promise
export function showStart(root, current) {
  const $ = (sel) => root.querySelector(sel);
  const langs = $("#start-langs");
  const book = $("#book");
  let lang = current;

  langs.replaceChildren(
    ...LANGS.map((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.lang = l.id;
      b.textContent = l.label; // 언어 이름은 늘 그 언어로 적는다 (모르는 언어 화면에서도 찾게)
      b.onclick = () => {
        lang = setLanguage(l.id);
        save(l.id);
        sound.play("click");
        sound.paint(); // 소리 버튼 설명도 고른 언어로
        fill();
      };
      return b;
    }),
  );

  function fill() {
    const t = BRAND.start;
    $("#start-title").textContent = BRAND.name;
    $("#start-tagline").textContent = t.tagline;
    $("#start-play").textContent = t.play;
    $("#start-book").textContent = t.book;
    $("#start-ranking").textContent = BRAND.ranking.open;
    $("#start-credits").textContent = BRAND.credits.button;
    langs.setAttribute("aria-label", t.language);
    for (const b of langs.children) b.classList.toggle("on", b.dataset.lang === lang);
    $("#book-title").textContent = t.bookTitle;
    $("#book-hint").textContent = t.bookHint;
    $("#book-close").textContent = t.close;
    $("#book-list").replaceChildren(
      ...weaponBook(WEAPONS, BRAND.choices).map((w) => {
        const li = document.createElement("li");
        const final = w.final
          ? `<p class="final"><b>${t.final} · ${w.final.name}</b>${w.final.desc}</p>`
          : "";
        li.innerHTML = `<span class="icon">${w.icon}</span><div><strong>${w.name}</strong><p>${w.desc}</p>${final}</div>`;
        return li;
      }),
    );
  }

  return new Promise((resolve) => {
    const openBook = (open) => {
      book.hidden = !open;
      sound.play(open ? "book" : "click");
      (open ? $("#book-close") : $("#start-book")).focus();
    };
    const board = document.getElementById("ranking"); // 랭킹 판은 결과 화면과 같이 쓴다 (ranking.js)
    const closeBoard = () => {
      board.hidden = true;
      $("#start-ranking").focus();
    };
    const credits = document.getElementById("credits");
    const onKey = (e) => {
      if (!credits.hidden) return; // 크레딧이 떠 있으면 credits.js 가 키를 맡는다
      if (!board.hidden) {
        if (e.code === "Escape") closeBoard();
        return;
      }
      if (!book.hidden) {
        if (e.code === "Escape") openBook(false);
        return;
      }
      // Enter·Space 로 바로 시작 — 단, 다른 버튼(언어·도감)에 초점이 있으면 그 버튼이 눌리게 둔다
      if (["Enter", "Space"].includes(e.code) && document.activeElement?.tagName !== "BUTTON") {
        e.preventDefault();
        finish();
      }
    };
    const finish = () => {
      sound.play("click");
      removeEventListener("keydown", onKey);
      root.hidden = true;
      resolve(lang);
    };
    $("#start-play").onclick = finish;
    $("#start-book").onclick = () => openBook(true);
    $("#book-close").onclick = () => openBook(false);
    // 지금 고른 언어 문구로 랭킹 판을 연다 (언어를 바꿨을 수 있어 누를 때마다 새로 맞춘다)
    $("#start-ranking").onclick = () => {
      sound.play("book");
      createRanking(BRAND.ranking).open();
      document.getElementById("ranking-close").onclick = closeBoard;
    };
    // 크레딧: 보는 동안은 엔딩 노래(서우제소리), 닫으면 다시 시작 노래
    $("#start-credits").onclick = async () => {
      sound.play("book");
      sound.music("finale");
      await playCredits();
      sound.music("start");
      $("#start-credits").focus();
    };
    board.onclick = (e) => e.target === board && !root.hidden && closeBoard(); // 바깥을 눌러도 닫는다
    book.onclick = (e) => e.target === book && openBook(false); // 바깥 어두운 곳을 눌러도 닫는다
    addEventListener("keydown", onKey);
    fill();
    root.hidden = false;
    $("#start-play").focus();
  });
}
