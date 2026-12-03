// 해녀 머리 위 말풍선 (제주어 한마디). 문구는 brand.js 의 BRAND.lines, 숫자는 config.js 의 GAME.speech.
// 보스 등장·승리 같은 중요한 말(important)은 바로 띄우고, 싸움·피격 말은 너무 자주 나오지 않게 쉰다.

// 지금 이 말을 띄워도 되나 (순수 함수 — 테스트용으로 내보낸다)
// now: 지금 시각(초), until: 지금 말풍선이 사라질 시각, lastAt: 마지막으로 말한 시각, gap: 말 사이 최소 간격
export function canSpeak(important, now, until, lastAt, gap) {
  if (important) return true;
  return now >= until && now - lastAt >= gap;
}

// el: 말풍선 요소, project(x, y, z): 땅 위 자리 → 화면 픽셀 { x, y } (화면 뒤쪽이면 null)
export function createSpeech(el, project, cfg) {
  let now = 0;
  let until = 0;
  let lastAt = -Infinity;

  // 띄웠으면 true
  function say(text, important = false) {
    if (!canSpeak(important, now, until, lastAt, cfg.gap)) return false;
    el.textContent = text;
    el.hidden = false;
    el.classList.remove("pop");
    void el.offsetWidth; // 같은 말풍선을 다시 띄울 때도 튀어나오는 움직임이 다시 돌게
    el.classList.add("pop");
    until = now + cfg.duration;
    lastAt = now;
    return true;
  }

  // 매 프레임: 시간을 흘리고 말풍선을 머리 위로 옮긴다. head = 해녀 머리 위 자리 { x, y, z }
  function update(dt, head) {
    now += dt;
    if (el.hidden) return;
    if (now >= until) {
      el.hidden = true;
      return;
    }
    const p = project(head.x, head.y, head.z);
    if (!p) return;
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
  }

  return { say, update };
}
