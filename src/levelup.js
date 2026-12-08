// 레벨업 화면: 선택지 카드 3장을 보여 주고, 고른 선택지 id 를 Promise 로 돌려준다.
// 마우스·터치로 누르거나 1·2·3 키로 고른다.
import { BRAND } from "./brand.js";
import { GAME } from "./config.js";
import { isFinalPick, MOVE_MAX, WEAPONS } from "./upgrades.js";

export function createLevelUp(root) {
  const cards = root.querySelector("#levelup-cards");
  root.querySelector("#levelup-title").textContent = BRAND.levelUp;
  root.querySelector("#levelup-hint").textContent = BRAND.levelUpHint;

  function card(id, n, build) {
    // 고르면 최고 레벨이 되는 무기(와 제주마, 길고양이)는 바뀐 공격 방식을 보여 주고 카드를 빛나게 한다
    const final = isFinalPick(build, id, GAME.weaponMaxLevel);
    const info = final ? { ...BRAND.choices[id], ...BRAND.choices[id].final } : BRAND.choices[id];
    const b = document.createElement("button");
    b.className = final ? "card final" : "card";
    const tagText = WEAPONS.includes(id) ? BRAND.weaponTag(build.weapons[id], GAME.weaponMaxLevel) : id === "moveSpeed" ? BRAND.statTag(build.moveLevel, MOVE_MAX) : "";
    const tag = tagText ? `<span class="tag">${tagText}</span>` : "";
    // 이름은 카드 그림의 위쪽 띠에, 아이콘·설명은 그 아래 밝은 칸에 (style.css .card)
    b.innerHTML = `<span class="key">${n}</span><strong>${info.name}</strong><span class="icon">${info.icon}</span><small>${info.desc}</small>${tag}`;
    return b;
  }

  // choices: 선택지 id 배열, build: 지금 빌드(무기를 몇 개 가졌는지 보여 주려고)
  // title: 위 제목 (기본은 "레벨 업!", 2챕터 입장 때는 새 무기 고르기)
  function open(choices, build, title = BRAND.levelUp) {
    return new Promise((resolve) => {
      root.querySelector("#levelup-title").textContent = title;
      cards.replaceChildren();
      const done = (id) => {
        removeEventListener("keydown", onKey);
        root.hidden = true;
        resolve(id);
      };
      const onKey = (e) => {
        const i = Number(e.key) - 1;
        if (i >= 0 && i < choices.length) done(choices[i]);
      };
      choices.forEach((id, i) => {
        const b = card(id, i + 1, build);
        b.onclick = () => done(id);
        cards.appendChild(b);
      });
      addEventListener("keydown", onKey);
      root.hidden = false;
    });
  }

  return { open };
}
