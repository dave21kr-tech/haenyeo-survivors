// 소리: 배경 음악 · 배경 소리(파도·동굴) · 효과음, 그리고 소리 켜기/끄기 버튼.
// 파일은 public/audio/ (tools/make-audio.mjs 로 만든다), 음량·간격은 config.js 의 GAME.audio, 규칙은 sound-rules.js.
// 배경 음악·소리는 길어서 <audio> 로 흘려 듣고, 효과음은 짧고 잦아서 Web Audio 로 미리 풀어 둔 것을 겹쳐 낸다.
// 브라우저는 사용자가 화면을 누르기 전에는 소리를 막는다 → 첫 누름·키에서 풀고, 미뤄 둔 음악을 다시 튼다.
// 파일이 없거나 소리를 못 내는 브라우저여도 게임은 그대로 돌아가야 하므로 실패는 모두 조용히 넘긴다.
import { BRAND } from "./brand.js";
import { GAME } from "./config.js";
import { SOUND_KEY, canPlay, volumeOf } from "./sound-rules.js";

const DIR = "/public/audio";
const cfg = () => GAME.audio; // 관리자 밸런스가 덮어쓴 값을 읽게 매번 꺼낸다

const readSaved = () => {
  try {
    return localStorage.getItem(SOUND_KEY);
  } catch {
    return null;
  }
};
let muted = readSaved() === "off";
let ctx = null;
const buffers = {}; // 효과음 이름 → 풀어 둔 소리
const lastAt = {}; // 효과음 이름 → 마지막으로 낸 때 (초)
const loops = { music: { name: null, el: null }, ambient: { name: null, el: null } };
let button = null;

// 처음 쓸 때 Web Audio 를 만들고 효과음을 모두 받아 둔다
function context() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  for (const name of Object.keys(cfg().sfx)) {
    fetch(`${DIR}/sfx/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => (buffers[name] = buf))
      .catch(() => {});
  }
  return ctx;
}

function unlock() {
  context()?.resume().catch(() => {});
  if (muted) return;
  for (const l of Object.values(loops)) if (l.el?.paused) l.el.play().catch(() => {});
}

// 음량을 fade 초 동안 target 까지 천천히 (음악이 툭 끊기거나 튀지 않게). done: 다 줄인 뒤 할 일
function fade(el, target, done) {
  clearInterval(el.fadeTimer);
  const step = 0.05;
  const delta = (step / Math.max(cfg().fade, step)) * (target >= el.volume ? 1 : -1);
  el.fadeTimer = setInterval(() => {
    const v = el.volume + delta;
    const end = delta > 0 ? v >= target : v <= target;
    el.volume = Math.min(1, Math.max(0, end ? target : v));
    if (end) {
      clearInterval(el.fadeTimer);
      done?.();
    }
  }, step * 1000);
}

// kind 자리(music·ambient)의 되풀이 소리를 name 으로 바꾼다. 같은 이름이면 아무것도 하지 않는다 (매 프레임 불러도 된다)
function setLoop(kind, folder, name) {
  const l = loops[kind];
  if (l.name === name) return;
  l.name = name;
  const old = l.el;
  if (old) fade(old, 0, () => old.pause());
  l.el = null;
  if (!name) return;
  const el = new Audio(`${DIR}/${folder}/${name}.mp3`);
  el.loop = true;
  el.volume = 0;
  el.muted = muted;
  l.el = el;
  if (!muted) el.play().catch(() => {}); // 아직 누르기 전이면 unlock 에서 다시 튼다
  fade(el, volumeOf(cfg().volume[kind]));
}

function paintButton() {
  if (!button) return;
  button.textContent = muted ? "🔇" : "🔊";
  button.setAttribute("aria-label", muted ? BRAND.sound.on : BRAND.sound.off);
  button.title = button.getAttribute("aria-label");
}

export const sound = {
  // 장면 이름(GAME.audio.tracks 의 키)으로 배경 음악. null 이면 끈다
  music: (scene) => setLoop("music", "music", scene ? (cfg().tracks[scene] ?? null) : null),
  // 챕터 번호로 배경 소리 (GAME.audio.ambients). null 이면 끈다
  ambient: (chapter) => setLoop("ambient", "ambient", chapter ? (cfg().ambients[chapter] ?? null) : null),
  // 효과음 하나. 너무 잦으면(gap 안) 건너뛴다
  play(name) {
    const s = cfg().sfx[name];
    const c = context();
    if (muted || !s || !c || c.state !== "running" || !buffers[name]) return;
    if (!canPlay(lastAt[name], c.currentTime, s.gap)) return;
    lastAt[name] = c.currentTime;
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buffers[name];
    gain.gain.value = volumeOf(cfg().volume.sfx, s.volume);
    src.connect(gain).connect(c.destination);
    src.start();
  },
  toggle() {
    muted = !muted;
    try {
      localStorage.setItem(SOUND_KEY, muted ? "off" : "on");
    } catch {
      // 저장 못 해도 이번 판은 고른 대로
    }
    for (const l of Object.values(loops)) if (l.el) l.el.muted = muted;
    if (!muted) unlock();
    paintButton();
  },
  // 소리 버튼을 붙인다 (M 키로도). 문구는 BRAND.sound — 언어를 고른 뒤 paint 로 다시 칠한다
  mount(el) {
    button = el;
    el.hidden = false;
    el.onclick = (e) => {
      e.currentTarget.blur(); // 초점이 남아 Space·Enter 가 다시 이 버튼을 누르지 않게
      sound.toggle();
    };
    addEventListener("keydown", (e) => !e.repeat && e.code === "KeyM" && e.target.tagName !== "INPUT" && sound.toggle());
    paintButton();
  },
  paint: paintButton,
};

addEventListener("pointerdown", unlock);
addEventListener("keydown", unlock);
