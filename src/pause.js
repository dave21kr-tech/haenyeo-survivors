// 일시정지 상태창: 지금 해녀 상태(체력·레벨·스테이지·기록)와 무기·능력을 보여 주고, 계속하기 / 처음부터.
// 보여 줄 글줄은 순수 함수 pauseView 가 만들고(테스트), 화면 그리기는 createPause 가 한다. 문구는 BRAND.pause.
import { formatTime } from "./logic.js";
import { isRiding, WEAPONS } from "./upgrades.js";

const STATS = ["power", "attackSpeed", "moveSpeed", "size"];

// s: { hp, maxHp, level, xp, xpNext, stage, stageCount, time, kills, score, countdown, boss, build }
// labels: BRAND.choices (아이콘·이름), text: BRAND.pause, maxLevel: 무기 최고 레벨
// → { rows: [[이름, 값]], weapons: [[이름, 값]], stats: [[이름, 값]] }
export function pauseView(s, labels, text, maxLevel) {
  const rows = [
    [text.hp, `${Math.ceil(s.hp)} / ${s.maxHp}`],
    [text.level, `Lv.${s.level} (${s.xp} / ${s.xpNext})`],
    [text.stage, s.stageText ?? `${s.stage} / ${s.stageCount}`], // stageText: 2챕터는 "폭포 동굴"
    [text.boss, s.boss ? text.bossFight : formatTime(s.countdown)],
    [text.time, formatTime(s.time)],
    [text.kills, `${s.kills}`],
    [text.score, s.score.toLocaleString("ko-KR")],
  ];
  const weapons = WEAPONS.map((id) => {
    const n = s.build.weapons[id];
    // 최고 레벨이면 바뀐 이름(파치 미깡 등)으로
    const info = n >= maxLevel && labels[id].final ? { ...labels[id], ...labels[id].final } : labels[id];
    return [`${info.icon} ${info.name}`, n > 0 ? `Lv.${n} / ${maxLevel}` : text.none];
  });
  // 이동 속도를 끝까지 올렸으면 제주마로
  const statInfo = (id) => (id === "moveSpeed" && isRiding(s.build) ? { ...labels[id], ...labels[id].final } : labels[id]);
  const stats = STATS.map((id) => [`${statInfo(id).icon} ${statInfo(id).name}`, `+${Math.round((s.build[id] - 1) * 100)}%`]);
  if (s.build.cat > 0) stats.push([`${labels.cat.icon} ${labels.cat.name}`, labels.cat.stat(s.build.cat)]);
  return { rows, weapons, stats };
}

const fill = (el, pairs, tag) =>
  el.replaceChildren(
    ...pairs.flatMap(([k, v]) => {
      if (tag === "dl") {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = k;
        dd.textContent = v;
        return [dt, dd];
      }
      const li = document.createElement("li");
      li.innerHTML = "<span></span><strong></strong>";
      li.children[0].textContent = k;
      li.children[1].textContent = v;
      return [li];
    }),
  );

// root: #pause 요소, text: BRAND.pause, on: { resume(), restart() }
export function createPause(root, text, on) {
  const $ = (id) => root.querySelector(`#${id}`);
  $("pause-title").textContent = text.title;
  $("pause-weapons-title").textContent = text.weapons;
  $("pause-stats-title").textContent = text.stats;
  $("pause-hint").textContent = text.hint;
  $("pause-resume").textContent = text.resume;
  $("pause-restart").textContent = text.restart;
  $("pause-resume").onclick = on.resume;
  $("pause-restart").onclick = on.restart;

  return {
    open(view) {
      fill($("pause-rows"), view.rows, "dl");
      fill($("pause-weapons"), view.weapons, "ul");
      fill($("pause-stats"), view.stats, "ul");
      root.hidden = false;
    },
    close() {
      root.hidden = true;
    },
    get isOpen() {
      return !root.hidden;
    },
  };
}
