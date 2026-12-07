// 관리자 테스트 도구: 주소로 원하는 라운드·동굴 시각에 바로 들어가 점검한다 (순수 함수 — 화면 없이 테스트한다).
// 주소 끝이 #test 면 테스트 판이다: 첫 만화를 건너뛰고, 화면 구석에 강제 클리어·게임오버 버튼이 나오고, 랭킹에는 올리지 않는다.
//   1챕터 3라운드부터:      ?stage=3#test
//   2챕터 동굴 6분 50초부터: ?chapter=2&t=410#test

// 주소의 테스트 값을 읽는다. 테스트 판이 아니면 null. stage 는 1~count, t 는 0 이상 초
export function readTestMode(search, hash, stageCount) {
  if (hash !== "#test") return null;
  const q = new URLSearchParams(search);
  const stage = Math.round(Number(q.get("stage")));
  const time = Number(q.get("t"));
  return {
    stage: Number.isFinite(stage) ? Math.min(Math.max(stage, 1), stageCount) : 1,
    time: Number.isFinite(time) && time > 0 ? time : 0,
  };
}

// 테스트 판 주소. chapter 2 면 동굴 time 초부터, 아니면 stage 라운드부터
export function testUrl({ chapter = 1, stage = 1, time = 0 }) {
  if (chapter === 2) return `/?chapter=2&t=${time}#test`;
  return `/?stage=${stage}#test`;
}

// 테스트 판 화면 오른쪽 아래의 작은 버튼 줄. buttons: [[글, 할 일]], canAct(): 아직 판이 안 끝났는가
export function mountTestBar(buttons, canAct, { win, lose }) {
  const bar = document.createElement("div");
  bar.id = "test-bar";
  const all = [...buttons, ["🏆 게임 클리어", win], ["💀 게임 오버", lose]];
  for (const [text, act] of all) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => canAct() && act();
    bar.append(b);
  }
  const back = document.createElement("a");
  back.href = "/#admin";
  back.textContent = "🛠 관리자로";
  bar.append(back);
  document.body.append(bar);
}
