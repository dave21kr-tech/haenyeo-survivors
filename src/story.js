// 첫 화면 4컷 만화 (이야기 소개). 한 컷씩 넘기고, 마지막 컷에서 "게임 시작" 또는 "게임 방법".
// 그림 주소는 BRAND.story.images (기본은 public/story/cut1~4.jpg). 그림을 못 불러오면 빈 칸에 나레이션만 보여 준다.
// 문구는 brand.js 의 BRAND.story, 게임 방법은 BRAND.howto. 컷 수는 관리자 모드에서 바뀔 수 있다.

// 다음 컷 번호 (순수 함수 — 테스트용으로 내보낸다). 마지막 컷 다음이면 done
export function nextCut(index, count) {
  return index + 1 >= count ? { index, done: true } : { index: index + 1, done: false };
}

// 이전 컷 번호 (순수 함수). 첫 컷에서는 더 뒤로 가지 않는다
export function prevCut(index) {
  return Math.max(0, index - 1);
}

// object-fit: contain 으로 줄어든 그림이 상자(boxW×boxH) 안 어디에 그려지는가 (순수 함수 — 테스트용).
// 말풍선 자리(그림 기준 %)를 그림이 실제로 보이는 곳에 맞추려고 쓴다
export function containRect(boxW, boxH, natW, natH) {
  const k = Math.min(boxW / natW, boxH / natH);
  const width = natW * k;
  const height = natH * k;
  return { left: (boxW - width) / 2, top: (boxH - height) / 2, width, height };
}

// 게임 방법 화면을 채운다. 아래 버튼은 "게임 시작"
function fillHowto(root, howto, start) {
  root.querySelector("#howto-title").textContent = howto.title;
  root.querySelector("#howto-start").textContent = start;
  root.querySelector("#howto-list").replaceChildren(
    ...howto.items.map(([icon, name, desc]) => {
      const li = document.createElement("li");
      li.innerHTML = `<span class="icon">${icon}</span><strong>${name}</strong><small>${desc}</small>`;
      return li;
    }),
  );
}

// root: #story 요소, story: BRAND.story, howto: BRAND.howto. 다 보면(또는 건너뛰면) 풀리는 Promise 를 돌려준다
export function playStory(root, story, howto) {
  const img = root.querySelector("#story-img");
  const text = root.querySelector("#story-text");
  const layer = root.querySelector("#story-bubbles");
  const dots = root.querySelector("#story-dots");
  const next = root.querySelector("#story-next");
  const skip = root.querySelector("#story-skip");
  const prev = root.querySelector("#story-prev");
  const howtoButton = root.querySelector("#story-howto");
  const howtoBox = root.querySelector("#howto");
  const count = story.cuts.length;
  let index = 0;

  skip.textContent = story.skip;
  prev.textContent = story.prev ?? "◀";
  howtoButton.textContent = story.howto;
  howtoButton.hidden = !story.howto; // 2챕터 만화처럼 게임 방법이 필요 없으면 숨긴다
  fillHowto(root, howto, story.start);
  dots.replaceChildren(...story.cuts.map(() => document.createElement("i")));
  // 그림이 없으면 빈 칸(.empty)으로 — 나레이션만으로도 이야기가 이어지게
  img.onerror = () => root.classList.add("empty");
  // 말풍선 판을 그림이 보이는 자리에 딱 겹친다 (그림이 바뀌거나 창 크기가 바뀔 때마다)
  const fitBubbles = () => {
    if (!img.naturalWidth) return;
    const r = containRect(img.clientWidth, img.clientHeight, img.naturalWidth, img.naturalHeight);
    Object.assign(layer.style, {
      left: `${img.offsetLeft + r.left}px`,
      top: `${img.offsetTop + r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
  };
  img.onload = () => {
    root.classList.remove("empty");
    fitBubbles();
  };

  function show() {
    img.src = story.images[index];
    img.alt = story.cuts[index];
    text.textContent = story.cuts[index];
    // 말풍선: { text, x, y (그림 안 %, 풍선 가운데), tail: "left"|"right" (꼬리가 아래 왼쪽/오른쪽으로) }
    layer.replaceChildren(
      ...(story.bubbles?.[index] ?? []).map((b) => {
        const p = document.createElement("p");
        p.className = `bubble tail-${b.tail ?? "left"}`;
        p.textContent = b.text;
        p.style.left = `${b.x}%`;
        p.style.top = `${b.y}%`;
        return p;
      }),
    );
    [...dots.children].forEach((d, i) => d.classList.toggle("on", i === index));
    const last = index === count - 1;
    next.textContent = last ? story.start : story.next;
    prev.hidden = index === 0; // 첫 컷에는 돌아갈 곳이 없다
    root.classList.toggle("last", last); // 마지막 컷: 시작 버튼을 크게, 건너뛰기는 숨김
  }

  return new Promise((resolve) => {
    const finish = () => {
      removeEventListener("keydown", onKey);
      removeEventListener("resize", fitBubbles);
      root.hidden = true;
      resolve();
    };
    const forward = () => {
      const step = nextCut(index, count);
      if (step.done) return finish();
      index = step.index;
      show();
    };
    const back = () => {
      index = prevCut(index);
      show();
    };
    const onKey = (e) => {
      // 만화가 쓴 키는 표시해 둔다 — 같은 Esc 로 게임의 일시정지가 바로 열리지 않게 (main.js)
      if (["Enter", "Space", "ArrowRight", "ArrowLeft", "Escape"].includes(e.code)) e.preventDefault();
      if (!howtoBox.hidden) {
        // 게임 방법을 보는 중: Enter·Space 는 게임 시작, Esc 는 마지막 컷으로
        if (["Enter", "Space"].includes(e.code)) finish();
        if (e.code === "Escape") howtoBox.hidden = true;
        return;
      }
      if (["Enter", "Space", "ArrowRight"].includes(e.code)) forward();
      if (e.code === "ArrowLeft") back();
      if (e.code === "Escape") finish();
    };
    // 그림을 눌러도 다음 컷 (폰에서 버튼을 찾지 않아도 되게)
    // 마지막 컷에서는 그림을 눌러도 시작하지 않는다 — 시작·게임 방법 중 버튼으로 고르게
    root.querySelector("#story-panel").onclick = () => index < count - 1 && forward();
    next.onclick = forward;
    prev.onclick = back;
    skip.onclick = finish;
    howtoButton.onclick = () => (howtoBox.hidden = false);
    root.querySelector("#howto-start").onclick = finish;
    addEventListener("keydown", onKey);
    addEventListener("resize", fitBubbles);
    root.hidden = false;
    show();
  });
}
