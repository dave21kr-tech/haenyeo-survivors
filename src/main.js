// 게임 화면 조립: 제주 들판 + 해녀 + 좀비·보스 + 소라 던지기·무기 + 경험치·레벨업 + 스테이지·점수 + 따라가는 카메라.
import * as THREE from "three";
import { CAVE_FILES, loadAssets } from "./assets.js";
import { BASE } from "./balance.js";
import { createBossKit } from "./boss-kit.js";
import { BRAND } from "./brand.js";
import { createClams } from "./clams.js";
import { GAME } from "./config.js";
import { createBulteoks } from "./bulteok.js";
import { insideHut, steerTarget } from "./bulteok-rules.js";
import { createEnemies } from "./enemies.js";
import { createEnemyShots } from "./enemy-shots.js";
import { createFireworks } from "./fireworks.js";
import { createBossPatterns } from "./boss-patterns.js";
import { showResult, updateHud } from "./hud.js";
import { heightAt, isWalkable, mostOpenCell, slideMove } from "./grid.js";
import { createInput } from "./input.js";
import { createJejuMap } from "./jeju-map.js";
import { createCaveMap, createCaveSky } from "./cave-map.js";
import { caveStart, torchRadius } from "./cave-rules.js";
import { CARRY_KEY, carryOver, chapter2Stage, dragonsBar, elitesDue, newWeaponChoices, readCarry } from "./chapter2.js";
import { createLevelUp } from "./levelup.js";
import { createMinimap } from "./minimap.js";
import { addXp, regenHp, angleTo, cameraZoom, endingCamera, clamp, findNearest, pickPattern, pinchZoom, wheelZoom, xpToNext } from "./logic.js";
import { createPlayer } from "./player.js";
import { createCat } from "./cat.js";
import { createHorse } from "./horse.js";
import { flockFormation, flocksDue } from "./owl-flock.js";
import { createProjectiles } from "./projectiles.js";
import { afterBossDefeated, bossCountdown, buildSummary, enemyPool, pickEnemy, scoreOf, stageEnemySpeed, stageSpawnInterval, stageZombieHp } from "./stage.js";
import { applyChoice, drawChoices, isFinalPick, isRiding, newBuild } from "./upgrades.js";
import { createWeapons } from "./weapons/index.js";
import { createSpeech } from "./speech.js";
import { createPause, pauseView } from "./pause.js";
import { createRanking } from "./ranking.js";
import { playStory } from "./story.js";
import { sound } from "./sound.js";
import { musicFor } from "./sound-rules.js";
import { mountTestBar, readTestMode } from "./test-mode.js";
import { createSky } from "./world.js";
import { createZombieKit } from "./zombie-kit.js";
import { createGhosts } from "./ghosts.js";
import { createGhostKit } from "./ghost-kit.js";
import { ghostKind, ghostTick, healBy, pickBuff, poweredBuild } from "./ghost-rules.js";
import { playCredits } from "./credits.js";
import { createGifts } from "./gifts.js";

const $ = (id) => document.getElementById(id);
document.title = BRAND.name;
$("title").textContent = BRAND.name;
$("title").append(Object.assign(document.createElement("small"), { className: "version", textContent: BRAND.version }));
$("help").textContent = BRAND.help;
$("retry").textContent = BRAND.retry;
const say = (text, isError = false) => {
  $("status").hidden = !text;
  $("status").textContent = text;
  $("status").classList.toggle("error", isError);
};
say(BRAND.loading);
// 몇 챕터인가: 주소 끝 ?chapter=2 면 2챕터 폭포 동굴
const CHAPTER = new URLSearchParams(location.search).get("chapter") === "2" ? 2 : 1;
// 첫 화면 4컷 만화. 보는 동안 모델을 불러오고, 다 보면 게임이 움직인다 (2챕터는 이미 입장 만화를 봤으니 건너뛴다)
// 관리자 테스트 판(#test): 정한 라운드·시각에서 바로 시작한다 (test-mode.js)
const TEST = readTestMode(location.search, location.hash, GAME.stage.count);
const storyDone = CHAPTER === 2 || TEST ? Promise.resolve() : playStory($("story"), BRAND.story, BRAND.howto);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
$("game").appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 300);
// 안개(fog)를 만들므로 카메라 맞추기(fitCamera)보다 먼저
const caveSky = CHAPTER === 2 ? createCaveSky(scene) : null;
if (!caveSky) createSky(scene);
// 위에서 비스듬히 내려다보는 자리 (해녀 기준)
const CAMERA_BASE = new THREE.Vector3(0, 7, 7.5);
const CAMERA_OFFSET = new THREE.Vector3();
let wheelView = 1; // 마우스 휠로 넓히거나 좁힌 배율
const FOG = { near: scene.fog?.near, far: scene.fog?.far };
const fitCamera = () => {
  const base = cameraZoom(innerWidth / innerHeight, GAME.camera.portraitMaxZoom) * GAME.camera.view;
  // 카메라 높이가 maxHeight 를 넘지 않게. 휠 배율도 같이 묶어야 다시 좁힐 때 헛도는 구간이 없다
  const cap = GAME.camera.maxHeight / CAMERA_BASE.y;
  wheelView = clamp(wheelView, GAME.camera.wheel.min, Math.max(GAME.camera.wheel.min, cap / base));
  const zoom = Math.min(base * wheelView, cap);
  CAMERA_OFFSET.copy(CAMERA_BASE).multiplyScalar(zoom);
  // 카메라가 멀어진 만큼 안개도 뒤로 물려야 바닥이 뿌옇게 묻히지 않는다
  if (scene.fog) {
    scene.fog.near = FOG.near * zoom;
    scene.fog.far = FOG.far * zoom;
  }
};
fitCamera();
// 마우스 휠: 아래로 굴리면 넓게, 위로 굴리면 좁게 (페이지가 스크롤되지 않게 막는다)
addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    wheelView = wheelZoom(wheelView, e.deltaY, GAME.camera.wheel);
    fitCamera();
  },
  { passive: false },
);
// 폰: 두 손가락 핀치로 휠과 같은 시야 배율을 바꾼다
const input = createInput(renderer.domElement, $("stick"), $("knob"), {
  onPinch: (before, now) => {
    wheelView = pinchZoom(wheelView, before, now, GAME.camera.wheel);
    fitCamera();
  },
});

let assets;
try {
  assets = await loadAssets((done, total) => say(`${BRAND.loading} (${done}/${total})`), CHAPTER === 2 ? CAVE_FILES : {});
} catch (err) {
  console.error(err);
  say(`${BRAND.loadError}\n${err.message}`, true);
  throw err;
}

const map = CHAPTER === 2 ? createCaveMap(scene, assets) : createJejuMap(scene, assets);
const { grid } = map;
const bulteoks = createBulteoks(scene, grid, CHAPTER === 2 ? { ...GAME.bulteok, spots: [] } : GAME.bulteok); // 돌담 칸을 막으므로 다른 것보다 먼저
map.landmarks.push(...bulteoks.huts.map((h) => ({ kind: "bulteok", x: h.x, z: h.z, door: h.door, r: GAME.bulteok.radius })));
const inHut = (p) => bulteoks.huts.some((h) => insideHut(h, p, GAME.bulteok));
const player = createPlayer(scene, assets.haenyeo);
const cat = createCat(scene, assets.cat, GAME.cat); // 길고양이 패시브를 고르면 나타난다
const horse = createHorse(scene, assets.horse, GAME.horse); // 이동 속도 3단계면 타는 제주마
const bossKits = GAME.bosses.map((cfg, i) => createBossKit(assets[`boss${i + 1}`], cfg));
const monsterKits = Object.fromEntries(GAME.monsters.map((cfg) => [cfg.id, createBossKit(assets[cfg.id], cfg)]));
// 부엉이 무리용 틀. 관리자가 몬스터 출현에서 부엉이를 빼도 무리는 날아오게 처음 설정으로 만든다
const owlKit = monsterKits.owl ?? createBossKit(assets.owl, BASE.game.monsters.find((m) => m.id === "owl"));
const enemies = createEnemies(scene, grid, createZombieKit(assets.zombies), bossKits, monsterKits, inHut);
// 2챕터 원혼 (ghosts.js): 사람 팩의 여자 셋(쪽머리)·남자아이를 투명한 실루엣으로
// 원혼이 해녀 둘레 stopAt 안에 들어오면 그 자리에 선물을 놓는다 — 아이는 지슬, 어른은 금빛 구슬(버프는 그때 고른다)
const gifts = CHAPTER === 2 ? createGifts(scene, GAME.chapter2.ghosts.gifts, (x, z) => heightAt(grid, x, z)) : null;
const ghosts =
  CHAPTER === 2
    ? createGhosts(scene, grid, createGhostKit(assets.ghostPeople, assets.ghostHair, GAME.chapter2.ghosts.height), (g) => {
        // 원혼은 벽을 지나다니니, 벽 속이면 해녀 쪽으로 당겨 주울 수 있는 땅에 놓는다 (선물은 안 사라지므로)
        let { x, z } = g;
        for (let k = 0; k < 1 && !isWalkable(grid, x, z); k += 0.05) {
          x = g.x + (state.pos.x - g.x) * k;
          z = g.z + (state.pos.z - g.z) * k;
        }
        if (g.kind === "child") gifts.drop("heal", x, z);
        else gifts.drop("orb", x, z, pickBuff(Math.random));
      })
    : null;
const enemyShots = createEnemyShots(scene);
// 보스가 부하를 부를 때: 지금 스테이지 좀비 체력으로 보스 둘레에
const summonMinion = (kind, at) => {
  const hp = stageZombieHp(state.stage, state.stageTime, GAME.zombie, GAME.stage);
  const around = { min: 1.5, max: GAME.bossPatterns.summon.radius };
  return kind === "zombie" ? enemies.spawnZombie(at, hp, around) : enemies.spawnMonster(at, kind, hp, around);
};
const bossPatterns = createBossPatterns(scene, grid, enemyShots, summonMinion);
const soras = createProjectiles(scene, grid); // 기본 공격 소라
const weapons = createWeapons(scene, assets); // 레벨업으로 얻는 귤·문어·당근·흑돼지·성게·돌하르방·갈치
const clams = createClams(scene); // 경험치 조개
const fireworks = createFireworks(scene, GAME.ending.fireworks); // 엔딩 폭죽
const levelUp = createLevelUp($("levelup"));
const minimap = createMinimap($("minimap"), map);
say("");

// 게임 상태
// 1챕터는 사방이 트인 곳에서, 2챕터는 동굴 입구(남쪽 끝)에서 시작
const start = CHAPTER === 2 ? caveStart(GAME.cave) : mostOpenCell(grid);
const state = {
  pos: { x: start.x, z: start.z },
  y: heightAt(grid, start.x, start.z),
  hp: GAME.player.maxHp,
  build: newBuild(GAME.player.maxHp), // 무기 수와 능력 배율 (upgrades.js)
  level: 1,
  xp: 0,
  pendingLevels: 0, // 아직 고르지 않은 레벨업 수 (조개를 한꺼번에 먹으면 여러 번)
  paused: true, // 첫 화면 만화·레벨업 화면이 떠 있는 동안 멈춘다
  time: 0, // 게임 전체에서 버틴 시간
  kills: 0, // 보스 포함
  stage: 1,
  stageTime: 0, // 이번 스테이지가 시작하고 흐른 시간 (bossAt 이 되면 보스)
  boss: null, // 지금 싸우는 보스 (없으면 null)
  bossKills: 0,
  dragons: null, // 2챕터: 7분에 나온 한라산 용들 (다 잡으면 승리)
  ghostTimer: 0, // 2챕터: 다음 원혼까지 남은 시간 (ghost-rules.js)
  buffs: { shield: 0, power: 0 }, // 2챕터 원혼 버프가 끝나는 때 (state.time 기준)
  spawnTimer: 1,
  throwTimer: 0.5,
  releaseIn: -1, // 던지기 동작 중 소라가 손을 떠날 때까지 남은 시간 (-1 = 없음)
  aim: null, // 던질 때 겨냥한 적
  hurtTimer: 0,
  hurtTalkAt: -Infinity, // 맞았을 때 말풍선을 마지막으로 띄운 때 (너무 자주 말하지 않게)
  fightTalkAt: 0, // 싸우는 중 말풍선을 마지막으로 띄운 때
  over: false,
  won: false,
  ending: null, // 이긴 뒤 엔딩 { t, shown } — 춤·폭죽을 보여 주다가 결과 화면
};

// 2챕터: 1챕터에서 맡겨 둔 빌드·레벨·기록을 이어받는다 (주소로 바로 들어왔으면 새 빌드). 체력은 가득
if (CHAPTER === 2) {
  const carry = readCarry(sessionStorage.getItem(CARRY_KEY), GAME.player.maxHp);
  if (carry) Object.assign(state, carry);
  state.hp = state.build.maxHp;
}
if (TEST) {
  if (CHAPTER === 1) state.stage = TEST.stage;
  state.stageTime = TEST.time;
  document.body.classList.add("test-mode"); // 랭킹 등록 칸을 숨긴다 (style.css)
}
const maxWeapons = CHAPTER === 2 ? GAME.chapter2.maxWeapons : GAME.maxWeapons;

// 게임이 움직이기 시작하면 배경 소리(파도·동굴)와 시작 소리. 음악은 그 뒤 매 프레임 장면에 맞춘다 (아래 setAnimationLoop)
let started = false;
storyDone.then(() => {
  started = true;
  sound.ambient(CHAPTER);
  sound.play("stage");
  return CHAPTER === 2 ? pickChapter2Weapon() : (state.paused = false);
});

// 동굴에 들어오자마자 새 무기를 하나 더 고른다 (2챕터는 무기 4개까지)
async function pickChapter2Weapon() {
  const choices = newWeaponChoices(state.build);
  if (choices.length) {
    const id = await levelUp.open(choices, state.build, BRAND.chapter2.pickTitle);
    sound.play("pick");
    state.build = applyChoice(state.build, id, GAME.upgrade, GAME.weaponMaxLevel);
    toast(`${BRAND.choices[id].icon} ${BRAND.choices[id].name}!`);
  }
  state.paused = false;
  clock.getDelta();
}

// 주소 끝에 #debug(또는 관리자 테스트 판 #test)를 붙이면 개발자 도구에서 game.state 등을 들여다볼 수 있다
if (location.hash === "#debug" || TEST) window.game = { state, ghosts, gifts, player, enemies, enemyShots, bossPatterns, soras, weapons, clams, grid, camera, THREE, gainXp, endGame };

// 테스트 판: 보스를 끝까지 잡지 않고도 클리어·정산·다음 컷 흐름을 바로 볼 수 있게
if (TEST) {
  const killAll = (list) => applyHits(list.filter((e) => e.hp > 0).map((enemy) => ({ enemy, damage: Infinity, dir: 0, push: false })));
  mountTestBar(
    CHAPTER === 1
      ? [
          ["⏭ 보스 바로", () => !state.boss && (state.stageTime = Math.max(state.stageTime, GAME.stage.bossAt))],
          ["🏁 라운드 클리어", () => (state.boss ? killAll([state.boss]) : bossDefeated())],
        ]
      : [
          ["🐉 용 바로", () => (state.stageTime = Math.max(state.stageTime, GAME.chapter2.dragonAt))],
          ["🏁 용 모두 처치", () => (state.dragons ? killAll(state.dragons) : toast("아직 용이 없어요 — 🐉 용 바로"))],
        ],
    () => !state.over,
    { win: () => endGame(true), lose: () => endGame(false) },
  );
}

// 일시정지: 버튼 또는 P·Esc. 레벨업·첫 화면 만화처럼 이미 멈춘 동안에는 열지 않는다
const pause = createPause($("pause"), BRAND.pause, {
  resume: () => togglePause(),
  restart: () => location.reload(),
});
$("pause-button").setAttribute("aria-label", BRAND.pause.button);
$("pause-button").onclick = () => togglePause();
function togglePause() {
  if (pause.isOpen) {
    pause.close();
    state.paused = false;
    return;
  }
  if (state.over || state.paused) return;
  state.paused = true;
  sound.play("pause");
  pause.open(
    pauseView(
      {
        ...state,
        maxHp: state.build.maxHp,
        xpNext: xpToNext(state.level),
        stageCount: GAME.stage.count,
        score: scoreOf(state, GAME.score),
        countdown: countdown(),
        stageText: CHAPTER === 2 ? BRAND.chapter2.place : undefined,
      },
      BRAND.choices,
      CHAPTER === 2 ? { ...BRAND.pause, ...BRAND.chapter2.pause } : BRAND.pause,
      GAME.weaponMaxLevel,
    ),
  );
}

addEventListener("keydown", (e) => {
  if (!e.repeat && !e.defaultPrevented && (e.code === "KeyP" || e.code === "Escape")) togglePause();
  if (e.repeat || state.over || state.paused) return;
  if (e.code === "KeyH") player.hurt();
  // 동작 확인용: 이번 스테이지 보스를 바로 부르기
  if (e.code === "KeyB" && !state.boss) state.stageTime = Math.max(state.stageTime, GAME.stage.bossAt);
});

let toastTimer;

// 해녀 머리 위 제주어 말풍선 (speech.js)
const headPoint = new THREE.Vector3();
const speech = createSpeech(
  $("bubble"),
  (x, y, z) => {
    headPoint.set(x, y, z).project(camera);
    if (headPoint.z > 1) return null; // 카메라 뒤
    return { x: ((headPoint.x + 1) / 2) * innerWidth, y: ((1 - headPoint.y) / 2) * innerHeight };
  },
  GAME.speech,
);
let lastLine = null;
// 같은 말이 연달아 나오지 않게 고른다 (보스 패턴 고르기와 같은 규칙)
const line = (list) => (lastLine = pickPattern(list, lastLine));
function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2000);
}

// 해녀 발 높이: 제주마를 탔으면 안장 위
const seatY = () => state.y + (isRiding(state.build) ? GAME.horse.seat : 0);

function movePlayer(dt) {
  const dir = input.direction();
  const moving = Math.hypot(dir.x, dir.z) > 0.05;
  if (moving) {
    const step = GAME.player.speed * state.build.moveSpeed * dt;
    const next = slideMove(grid, state.pos, { x: state.pos.x + dir.x * step, z: state.pos.z + dir.z * step });
    state.pos.x = next.x;
    state.pos.z = next.z;
    player.turnTo(Math.atan2(dir.x, dir.z), dt);
  } else if (state.aim) {
    player.turnTo(angleTo(state.pos, state.aim), dt); // 서 있을 땐 던질 적을 바라본다
  }
  state.y = heightAt(grid, state.pos.x, state.pos.z) ?? state.y;
  // 제주마를 타면 말이 달리고 해녀는 안장 위에 가만히 서 있다
  const riding = isRiding(state.build);
  player.setMoving(moving && !riding);
  player.model.position.set(state.pos.x, seatY(), state.pos.z);
  horse.update(dt, riding, state.pos, state.y, player.facing, moving);
}

// 기본 자동 공격: 일정 간격으로 가장 가까운 적에게 소라를 던진다
function autoThrow(dt) {
  state.throwTimer -= dt;
  if (state.throwTimer <= 0) {
    state.throwTimer += GAME.throw.interval / state.build.attackSpeed;
    const alive = enemies.alive();
    const near = findNearest(state.pos, alive);
    state.aim = near.index >= 0 && near.dist <= GAME.throw.range ? alive[near.index] : null;
    player.throw();
    state.releaseIn = GAME.throw.release;
  }
  if (state.releaseIn < 0) return;
  state.releaseIn -= dt;
  if (state.releaseIn >= 0) return;
  // 던지는 손은 오른손 — 해녀 기준 오른쪽(-x)을 지금 바라보는 방향으로 돌린 자리
  const f = player.facing;
  const hand = { x: state.pos.x - Math.cos(f) * 0.25, y: state.y + GAME.throw.handHeight, z: state.pos.z + Math.sin(f) * 0.25 };
  const a = state.aim && state.aim.dying === 0 ? state.aim : null;
  soras.launch(hand, f, a && { x: a.x, y: a.y + a.height * 0.55, z: a.z });
  sound.play("throw");
}

// 무기·소라가 맞힌 적에게 피해를 주고, 쓰러지면 조개를 떨어뜨린다
function applyHits(hits) {
  for (const { enemy, damage, dir, push } of hits) {
    if (!enemies.hit(enemy, damage, dir, push)) continue;
    state.kills++;
    sound.play("kill");
    clams.drop(enemy.x, enemy.z, enemy.kind === "boss" ? GAME.clam.boss : 1);
    if (enemy === state.boss) bossDefeated();
  }
  // 2챕터: 한라산 용을 모두 잡으면 승리 → 엔딩 (춤·폭죽 → 엔딩 만화 → 결과)
  if (!state.over && state.dragons?.length && dragonsBar(state.dragons).left === 0) endGame(true);
}

// 보스를 잡으면 다음 스테이지로. 마지막 보스였으면 승리
function bossDefeated() {
  state.boss = null;
  state.bossKills++;
  speech.say(BRAND.lines.win, true);
  sound.play("bossdown");
  const next = afterBossDefeated(state.stage, GAME.stage.count);
  if (next.won) return endGame(true);
  state.stage = next.stage;
  state.stageTime = 0;
  toast(BRAND.stageStart(state.stage));
  sound.play("stage");
  // 보스를 잡은 상으로 레벨업 카드를 고른다 (레벨 숫자는 그대로, 고르는 기회만 더한다)
  state.pendingLevels += GAME.stage.bossRewardPicks;
  if (!state.paused) openLevelUp();
}

function endGame(won) {
  state.over = true;
  state.won = won;
  sound.play(won ? "win" : "lose");
  if (!won) sound.ambient(null); // 지면 조용히 — 지는 소리만 남긴다
  if (won) return startEnding();
  showFinalResult();
}

// 이겼을 때: 남은 적은 모두 쓰러지고, 해녀를 가까이 비추며 춤 + 폭죽. 잠시 뒤 결과 화면
function startEnding() {
  state.ending = { t: 0, shown: false };
  for (const e of enemies.alive()) enemies.hit(e, Infinity, angleTo(state.pos, e));
  enemyShots.clear();
  bossPatterns.update(0, null, state.pos); // 하던 패턴의 바닥 경고를 치운다
  player.dance(seatY());
  document.body.classList.add("ending"); // 체력 막대·미니맵 등을 숨긴다 (style.css)
}

function updateEnding(dt) {
  const end = state.ending;
  end.t += dt;
  enemies.update(dt, state.pos); // 쓰러지는 동작만 마저 (살아 있는 적은 없다)
  fireworks.update(dt, { x: state.pos.x, y: state.y, z: state.pos.z });
  speech.update(dt, { x: state.pos.x, y: state.y + GAME.speech.headHeight, z: state.pos.z });
  // 길고양이도 깡충 뛰는 해녀 머리 위에 붙은 채 뱅글뱅글 돈다 (해녀 모델의 높이를 그대로 따라간다)
  cat.update(dt, state.build.cat > 0, state.pos, player.model.position.y, end.t * GAME.cat.endingSpin);
  if (!end.shown && end.t >= GAME.ending.resultDelay) {
    end.shown = true;
    // 2챕터는 엔딩 만화를 보고 나서 결과 화면
    // 2챕터는 엔딩 만화 → 크레딧 → 결과 화면. 만화가 시작되면서 서우제소리가 크레딧까지 이어진다 (musicFor 의 finale)
    if (CHAPTER === 2) playStory($("story"), BRAND.chapter2.ending, BRAND.howto).then(() => playCredits()).then(showFinalResult);
    else showFinalResult();
  }
}

const ranking = createRanking(BRAND.ranking);

function showFinalResult() {
  const score = scoreOf(state, GAME.score);
  showResult({
    won: state.won,
    title: CHAPTER === 2 && state.won ? BRAND.chapter2.win : undefined,
    time: state.time,
    kills: state.kills,
    score,
    build: buildSummary(state.build, BRAND.choices, GAME.player.maxHp, GAME.weaponMaxLevel),
  });
  $("next-chapter").hidden = !state.won || CHAPTER === 2; // 1챕터를 이겼을 때만 다음 이야기로
  $("retry").hidden = state.won && CHAPTER === 1; // 1챕터를 이기면 다음 이야기로만 가게 한다
  // 이름만 적으면 랭킹에 올릴 수 있게 이번 판 기록을 넘긴다 (랭킹의 스테이지는 1~5 — 동굴은 5로 적는다)
  const stage = Math.min(state.stage, GAME.stage.count);
  ranking.ready({ score, stage, time: Math.floor(state.time), kills: state.kills, won: state.won });
}

function gainXp(amount) {
  const next = addXp(state, amount);
  state.level = next.level;
  state.xp = next.xp;
  state.pendingLevels += next.gained;
  if (next.gained > 0 && !state.paused) openLevelUp();
}

// 레벨업 화면을 띄우고 고른 것을 바로 빌드에 반영한다. 여러 레벨이 쌓였으면 차례로 하나씩
async function openLevelUp() {
  state.paused = true;
  sound.play("levelup");
  while (state.pendingLevels > 0 && !state.over) {
    const max = GAME.weaponMaxLevel;
    const id = await levelUp.open(drawChoices(state.build, Math.random, 3, max, maxWeapons), state.build);
    const before = state.build.maxHp;
    sound.play(id === "cat" ? "cat" : "pick"); // 길고양이를 고르면 카드 소리 대신 야옹
    const final = isFinalPick(state.build, id, max);
    state.build = applyChoice(state.build, id, GAME.upgrade, max);
    state.hp += state.build.maxHp - before; // 최대 체력이 늘면 그만큼 채워 준다
    state.pendingLevels--;
    const info = BRAND.choices[id];
    toast(`${info.icon} ${final && info.final ? info.final.name : info.name}!`);
  }
  state.paused = false;
  clock.getDelta(); // 고르는 동안 흐른 시간을 다음 프레임에 몰아 넣지 않게
}

// 위쪽 표시의 남은 시간: 1챕터는 이번 스테이지 보스까지, 2챕터는 한라산 용들까지
const countdown = () => bossCountdown(state.stageTime, CHAPTER === 2 ? GAME.chapter2.dragonAt : GAME.stage.bossAt);

function spawn(dt) {
  // 2챕터는 스테이지가 없다: 동굴에 들어온 뒤 흐른 시간으로 난이도 단계를 정해 스테이지 자리에 넣는다
  if (CHAPTER === 2) state.stage = chapter2Stage(state.stageTime, GAME.chapter2);
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    state.spawnTimer += stageSpawnInterval(state.stage, state.stageTime, !!state.boss, GAME.spawn, GAME.stage);
    enemies.setSpeedScale(stageEnemySpeed(state.stage, GAME.stage));
    // 스테이지가 오를수록 몬스터가 섞여 나온다 (config.js 의 GAME.monsters)
    const hp = stageZombieHp(state.stage, state.stageTime, GAME.zombie, GAME.stage);
    const id = pickEnemy(enemyPool(state.stage, GAME.monsters, GAME.zombieWeight));
    if (id === "zombie") enemies.spawnZombie(state.pos, hp);
    else enemies.spawnMonster(state.pos, id, hp);
  }
  // 부엉이 무리 (config.js 의 GAME.stage.owlFlock): 이번 프레임에 올 차례면 해녀 옆을 지나가게 띄운다
  const f = GAME.stage.owlFlock;
  for (let n = flocksDue(state.stage, state.stageTime - dt, state.stageTime, f); n > 0; n--) {
    const flock = flockFormation(state.pos, Math.random() * Math.PI * 2, (Math.random() * 2 - 1) * f.pass, f);
    const hp = Math.round(stageZombieHp(state.stage, state.stageTime, GAME.zombie, GAME.stage) * f.hpMul);
    for (const at of flock.birds) enemies.spawnFlyer(owlKit, at, flock.dir, flock.travel, hp, f);
  }
  // 이번 스테이지 보스 차례. 둘레에 빈 땅이 없어 못 나왔으면 다음 프레임에 다시
  // 2챕터: 1분마다 기존 보스 둘 (보스만큼 세지만 일반 몬스터 — 체력 막대·레벨업 상 없음)
  if (CHAPTER === 2) {
    const due = elitesDue(state.stageTime - dt, state.stageTime, GAME.chapter2);
    for (const index of due) enemies.spawnElite(state.pos, index, GAME.chapter2.elites.hpMul);
    if (due.length) {
      sound.play("boss");
      toast(BRAND.chapter2.elitesAppear(BRAND.bossNames[due[0]], due.length));
      speech.say(line(BRAND.lines.boss), true);
    }
    // 원혼: 2분부터 나오기 시작해 점점 잦아진다 (아이 · 어른)
    const g = GAME.chapter2.ghosts;
    const tick = ghostTick(state.ghostTimer, state.stageTime, dt, g, GAME.chapter2.dragonAt);
    state.ghostTimer = tick.timer;
    for (let n = 0; n < tick.spawn; n++) ghosts.spawn(ghostKind(Math.random, g), state.pos);
    // 7분을 버티면 한라산 용들. 체력 막대는 다섯을 합쳐 하나로 (dragonsBar)
    const d = GAME.chapter2.dragons;
    if (!state.dragons && state.stageTime >= GAME.chapter2.dragonAt) {
      const last = GAME.bosses.length - 1;
      state.dragons = [];
      for (let i = 0; i < d.count; i++) {
        const dragon = enemies.spawnElite(state.pos, last, d.hpMul);
        if (dragon) state.dragons.push(dragon);
      }
      sound.play("boss");
      toast(BRAND.chapter2.dragonsAppear(BRAND.bossNames[last], state.dragons.length));
      speech.say(line(BRAND.lines.boss), true);
    }
  }
  if (CHAPTER === 1 && !state.boss && state.stageTime >= GAME.stage.bossAt) {
    const index = state.stage - 1;
    state.boss = enemies.spawnBoss(state.pos, index);
    if (state.boss) {
      sound.play("boss");
      toast(BRAND.bossAppears(BRAND.bossNames[index]));
      speech.say(line(BRAND.lines.boss), true);
    }
  }
}

// 불턱 군고구마: 체력이 덜 찼을 때만 먹고, 최대 체력의 ratio 만큼 회복
function healAtBulteok(dt) {
  const max = state.build.maxHp;
  const eaten = bulteoks.update(dt, state.time, state.pos, state.hp < max);
  if (eaten <= 0) return;
  state.hp = Math.min(max, state.hp + max * GAME.bulteok.heal.ratio * eaten);
  toast(BRAND.heal);
  sound.play("heal");
}

// 원혼의 선물을 먹으면: 지슬은 회복, 금빛 구슬은 버프 하나
function eatGifts(dt) {
  if (!gifts) return;
  const c = GAME.chapter2.ghosts.gifts;
  const say = BRAND.chapter2.gifts;
  for (const g of gifts.update(dt, state.pos)) {
    if (g.kind === "heal") {
      state.hp = healBy(state.hp, state.build.maxHp, c.heal);
      toast(say.heal);
      sound.play("heal");
    } else if (g.buff === "shield") {
      state.buffs.shield = state.time + c.shield;
      toast(say.shield(c.shield));
      sound.play("buff");
    } else if (g.buff === "power") {
      state.buffs.power = state.time + c.power.sec;
      toast(say.power(c.power.sec, c.power.mul));
      sound.play("buff");
    } else {
      enemies.stunAll(c.stun);
      toast(say.stun(c.stun));
      sound.play("stun");
    }
  }
}

// 적이 가까이 있으면 가끔 싸움 말풍선
function talkInFight() {
  if (state.time - state.fightTalkAt < GAME.speech.fightEvery) return;
  const near = enemies.alive().some((e) => Math.hypot(e.x - state.pos.x, e.z - state.pos.z) <= GAME.speech.fightRange);
  if (near && speech.say(line(BRAND.lines.fight))) state.fightTalkAt = state.time;
}

function takeDamage(dt) {
  state.hurtTimer -= dt;
  // 모든 적이 기절한 동안은 보스 패턴도 멈춘다. 무적 동안은 맞아도 피해가 없다 (날아온 침은 그대로 사라진다)
  const patterns = enemies.stunned() ? 0 : bossPatterns.update(dt, state.boss, state.pos);
  const dmg = enemies.touchDamage(state.pos, dt) + enemyShots.update(dt, state.pos) + patterns;
  if (dmg <= 0 || state.time < state.buffs.shield) return;
  state.hp = Math.max(0, state.hp - dmg);
  if (state.hurtTimer <= 0) {
    player.hurt();
    sound.play("hurt");
    state.hurtTimer = GAME.player.hurtCooldown;
    if (state.time - state.hurtTalkAt >= GAME.speech.hurtEvery && speech.say(line(BRAND.lines.hurt))) state.hurtTalkAt = state.time;
  }
  if (state.hp <= 0) endGame(false);
}

$("retry").onclick = () => location.reload(); // 새로 고쳐서 처음부터
// 1챕터를 이기면: 다음 이야기 만화를 보고 2챕터(폭포 동굴)로
$("next-chapter").textContent = BRAND.chapter2.button;
$("next-chapter").onclick = async () => {
  $("result").hidden = true;
  await playStory($("story"), BRAND.chapter2.story, BRAND.howto);
  enterChapter2();
};

// 2챕터 시작: 빌드·레벨·기록을 맡기고 동굴(?chapter=2)로 다시 연다 (chapter2.js)
function enterChapter2() {
  sessionStorage.setItem(CARRY_KEY, JSON.stringify(carryOver(state)));
  location.href = `${location.pathname}?chapter=2${location.hash}`;
}

camera.position.set(state.pos.x, state.y, state.pos.z).add(CAMERA_OFFSET);
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  // 탭을 오래 떠났다 돌아와도 순간이동하지 않게 한 프레임 시간을 자른다
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!state.over && !state.paused) {
    state.time += dt;
    state.stageTime += dt;
    caveSky?.setTorch(torchRadius(state.stageTime, GAME.cave.torch)); // 2챕터 동굴: 해녀 횃불 둘레가 1분마다 넓어진다
    caveSky?.follow(state.pos.x, state.y, state.pos.z);
    movePlayer(dt);
    spawn(dt);
    autoThrow(dt);
    enemies.update(
      dt,
      state.pos,
      (e) => enemyShots.fire(e, state.pos),
      (e) => steerTarget(e, state.pos, bulteoks.huts, GAME.bulteok),
    );
    ghosts?.update(dt, state.pos);
    eatGifts(dt);
    healAtBulteok(dt);
    // 길고양이: 머리 위에서 체력을 초당 build.cat 만큼 채운다
    cat.update(dt, state.build.cat > 0, state.pos, seatY(), player.facing);
    if (state.build.cat > 0) state.hp = regenHp(state.hp, state.build.maxHp, state.build.cat, dt);
    // 원혼 파워 버프 동안은 무기 파워만 올린 빌드로 싸운다
    const build = poweredBuild(state.build, state.time < state.buffs.power, GAME.chapter2.ghosts.gifts.power.mul);
    const soraDamage = GAME.throw.damage * build.power;
    applyHits(soras.update(dt, enemies.alive()).map((h) => ({ ...h, damage: soraDamage })));
    applyHits(weapons.update(dt, { pos: state.pos, y: state.y, facing: player.facing, enemies: enemies.alive(), build, blockShots: enemyShots.block }));
    const eaten = clams.update(dt, state.time, state.pos);
    takeDamage(dt);
    if (eaten > 0) sound.play("clam");
    if (eaten > 0 && !state.over) gainXp(eaten); // 피해 뒤에: 쓰러진 프레임에 레벨업 화면이 뜨지 않게
    updateHud({
      ...state,
      maxHp: state.build.maxHp,
      score: scoreOf(state, GAME.score),
      countdown: countdown(),
      chapter: CHAPTER,
      boss: state.boss ?? (state.dragons ? { index: GAME.bosses.length - 1, ...dragonsBar(state.dragons) } : null),
    });
    minimap.draw({ pos: state.pos, facing: player.facing, enemies: enemies.alive(), boss: state.boss, time: state.time });
    talkInFight();
    speech.update(dt, { x: state.pos.x, y: state.y + GAME.speech.headHeight, z: state.pos.z });
  }
  if (state.ending) updateEnding(dt);
  // 장면에 맞는 배경 음악 (보스·용과 싸우는 중이면 보스 음악, 이기면 엔딩). 같은 곡이면 그대로 둔다
  if (started) {
    const fighting = !!state.boss || (state.dragons?.length > 0 && dragonsBar(state.dragons).left > 0);
    sound.music(musicFor({ chapter: CHAPTER, boss: fighting, over: state.over, won: state.won, finale: !!state.ending?.shown }));
  }
  if (!state.paused) player.update(dt);

  if (state.ending) {
    // 엔딩: 멀리서 해녀 앞으로 천천히 다가가 머리 쪽을 본다
    const c = GAME.ending.camera;
    const o = endingCamera(state.ending.t, c);
    camera.position.lerp(new THREE.Vector3(state.pos.x + o.x, state.y + o.y, state.pos.z + o.z), Math.min(1, dt * c.ease));
    camera.lookAt(state.pos.x, state.y + c.lookY, state.pos.z);
  } else {
    // 카메라는 해녀를 살짝 늦게 따라간다 (딱 붙으면 화면이 덜컹거린다)
    const want = new THREE.Vector3(state.pos.x, state.y, state.pos.z).add(CAMERA_OFFSET);
    camera.position.lerp(want, Math.min(1, dt * 6));
    camera.lookAt(camera.position.x - CAMERA_OFFSET.x, camera.position.y - CAMERA_OFFSET.y + 0.6, camera.position.z - CAMERA_OFFSET.z);
  }
  renderer.render(scene, camera);
});

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  fitCamera();
  renderer.setSize(innerWidth, innerHeight);
});
