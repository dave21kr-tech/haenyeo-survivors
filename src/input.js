// 조작: 키보드(WASD·방향키) 또는 화면을 누른 채 끌기(가상 조이스틱, 폰에서도 됨).
// 돌려주는 값은 길이 0~1 의 방향 { x, z } — 화면 위쪽이 -z.
const KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};
const STICK_RADIUS = 60; // 이만큼 끌면 최고 속도

export function createInput(target, stickEl, knobEl) {
  const held = new Set();
  let drag = null; // { id, ox, oy, x, y }

  addEventListener("keydown", (e) => {
    if (KEYS[e.code]) {
      held.add(e.code);
      e.preventDefault();
    }
  });
  addEventListener("keyup", (e) => held.delete(e.code));
  addEventListener("blur", () => held.clear()); // 다른 창으로 가면 키가 눌린 채 남지 않게

  target.addEventListener("pointerdown", (e) => {
    drag = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    stickEl.style.left = `${e.clientX}px`;
    stickEl.style.top = `${e.clientY}px`;
    stickEl.hidden = false;
  });
  target.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const end = (e) => {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    stickEl.hidden = true;
  };
  target.addEventListener("pointerup", end);
  target.addEventListener("pointercancel", end);

  function direction() {
    let x = 0;
    let z = 0;
    for (const code of held) {
      x += KEYS[code][0];
      z += KEYS[code][1];
    }
    if (drag) {
      const dx = drag.x - drag.ox;
      const dy = drag.y - drag.oy;
      const len = Math.hypot(dx, dy);
      const k = Math.min(len, STICK_RADIUS) / (len || 1);
      knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      if (len > 6) {
        x += (dx / len) * Math.min(1, len / STICK_RADIUS);
        z += (dy / len) * Math.min(1, len / STICK_RADIUS);
      }
    }
    const len = Math.hypot(x, z);
    return len > 1 ? { x: x / len, z: z / len } : { x, z };
  }

  return { direction, reset: () => held.clear() };
}
