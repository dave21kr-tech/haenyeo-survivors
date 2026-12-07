// 화면 정보: 체력·경험치 막대, 스테이지·보스까지 남은 시간·처치·점수 알약, 보스 체력, 결과 화면. (미니맵은 minimap.js)
// 계산은 stage.js 의 순수 함수가 하고, 여기서는 글자와 막대 길이만 바꾼다.
import { BRAND } from "./brand.js";
import { GAME } from "./config.js";
import { formatTime, xpToNext } from "./logic.js";

const $ = (id) => document.getElementById(id);
const pct = (v, max) => `${Math.max(0, Math.min(1, v / max)) * 100}%`;

// view: { hp, maxHp, xp, level, stage, time, kills, score, countdown, boss(살아 있는 보스 또는 null) }
export function updateHud(view) {
  $("hp-fill").style.width = pct(view.hp, view.maxHp);
  $("hp-text").textContent = `${Math.ceil(view.hp)} / ${view.maxHp}`;
  $("xp-fill").style.width = pct(view.xp, xpToNext(view.level));
  $("level").textContent = `Lv.${view.level}`;
  // 2챕터는 스테이지 대신 "폭포 동굴", 보스 대신 한라산 용들까지 남은 시간
  const ch2 = view.chapter === 2;
  $("chip-stage").textContent = ch2 ? BRAND.chapter2.hudPlace : BRAND.stage(view.stage, GAME.stage.count);
  const fight = ch2 && view.boss ? BRAND.chapter2.dragonFight(view.boss.left) : BRAND.bossFight;
  $("chip-boss").textContent = view.boss ? fight : (ch2 ? BRAND.chapter2.dragonIn : BRAND.bossIn)(formatTime(view.countdown));
  // 보스가 곧 나오거나 싸우는 중이면 빨갛게
  $("chip-boss").classList.toggle("alert", !!view.boss || view.countdown <= 10);
  $("chip-kills").textContent = BRAND.kills(view.kills);
  $("chip-score").textContent = BRAND.score(view.score);
  $("chip-time").textContent = BRAND.time(formatTime(view.time));
  $("help").classList.toggle("gone", view.time > 12); // 도움말은 처음 12초만
  $("boss").hidden = !view.boss;
  if (view.boss) {
    // 2챕터 한라산 용들은 막대 하나에 남은 수를 붙인다 (left)
    const name = BRAND.bossNames[view.boss.index];
    $("boss-name").textContent = view.boss.left ? `${name} ×${view.boss.left}` : name;
    $("boss-fill").style.width = pct(view.boss.hp, view.boss.maxHp);
  }
}

// result: { won, time, kills, score, build: [줄...] }
// title: 제목을 바꿀 때 (2챕터 승리)
export function showResult({ won, title, time, kills, score, build }) {
  $("result-title").textContent = title ?? (won ? BRAND.win : BRAND.lose);
  $("result-lines").replaceChildren(
    ...[
      [BRAND.resultTime, formatTime(time)],
      [BRAND.resultKills, `${kills}`],
      [BRAND.resultScore, score.toLocaleString("ko-KR")],
    ].flatMap(([k, v]) => {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = k;
      dd.textContent = v;
      return [dt, dd];
    }),
  );
  $("result-build").replaceChildren(
    ...(build.length ? build : [BRAND.noBuild]).map((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      return li;
    }),
  );
  $("boss").hidden = true;
  $("result").classList.toggle("won", won); // 이겼으면 춤·폭죽이 보이게 화면을 덜 가린다
  $("result").hidden = false;
}
