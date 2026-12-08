// 크레딧: 만든 데 쓴 노래·소리·모델·글꼴의 출처가 아래에서 위로 올라간다.
// 2챕터 엔딩 만화 뒤(main.js)와 시작 화면의 "크레딧" 버튼(start.js)에서 연다. 다 올라가거나 닫기·Esc 를 누르면 풀린다
import { BRAND } from "./brand.js";
import { creditRows, rollSeconds } from "./credits-rules.js";
import { sound } from "./sound.js";

export function playCredits(root = document.getElementById("credits")) {
  const c = BRAND.credits;
  const rows = creditRows(c);
  root.querySelector("#credits-title").textContent = c.title;
  const close = root.querySelector("#credits-close");
  close.textContent = c.close;
  const roll = root.querySelector("#credits-roll");
  roll.replaceChildren(
    ...rows.map((r) => {
      if (r.type === "logo") {
        const img = document.createElement("img");
        img.className = "logo";
        img.src = r.src;
        img.alt = r.text;
        return img;
      }
      const tag = { section: "h2", head: "h3" }[r.type] ?? "p";
      const el = document.createElement(tag);
      el.className = r.type;
      el.textContent = r.text;
      return el;
    }),
  );
  // 화면 아래에서 시작해 맨 끝 줄이 위로 사라질 때까지 (style.css 의 credits-roll 애니메이션)
  roll.style.animation = "none";
  void roll.offsetHeight; // 다시 열 때 처음부터 올라가게
  root.hidden = false;
  // 올라갈 거리 = 줄 목록 높이 + 창 높이의 절반 (가운데에서 시작 — 창 높이는 화면마다 달라 보이고 나서 잰다)
  roll.style.setProperty("--window", `${roll.parentElement.clientHeight}px`);
  roll.style.animation = `credits-roll ${rollSeconds(rows)}s linear forwards`;
  close.focus();

  return new Promise((resolve) => {
    const done = () => {
      removeEventListener("keydown", onKey, { capture: true });
      roll.onanimationend = null;
      root.hidden = true;
      resolve();
    };
    const onKey = (e) => {
      if (e.code !== "Escape") return;
      e.stopImmediatePropagation(); // 시작 화면·일시정지 같은 다른 Esc 처리로 넘기지 않는다
      sound.play("click");
      done();
    };
    close.onclick = () => {
      sound.play("click");
      done();
    };
    roll.onanimationend = done;
    addEventListener("keydown", onKey, { capture: true });
  });
}
