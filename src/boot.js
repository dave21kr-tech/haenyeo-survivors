// 시작점 (index.html). 관리자가 저장한 밸런스를 먼저 덮어쓴 뒤 게임(main.js)을 연다.
// 주소 끝이 #admin 이면 게임 대신 관리자 모드(밸런스 에디터, admin.js)를 연다.
import { loadBalance } from "./balance.js";

const isAdmin = () => location.hash === "#admin";
const admin = isAdmin();
// 같은 페이지에서 #admin 을 붙이거나 떼면 새로 연다 (게임과 에디터를 한 화면에 섞지 않게)
addEventListener("hashchange", () => isAdmin() !== admin && location.reload());

const balance = await loadBalance();
if (admin) {
  const { openAdmin } = await import("./admin.js");
  openAdmin(balance);
} else {
  // 고른 언어로 문구를 바꾼 뒤 시작 화면 → 게임(main.js: 첫 만화 → 게임). 테스트 판·2챕터는 시작 화면을 건너뛴다
  const { applySavedLanguage, showStart } = await import("./start.js");
  const { shouldShowStart } = await import("./start-rules.js");
  const { sound } = await import("./sound.js");
  const lang = applySavedLanguage();
  sound.mount(document.getElementById("sound-button"));
  if (shouldShowStart(location.search, location.hash)) {
    sound.music("start"); // 시작 화면과 첫 만화 동안 (게임이 움직이면 main.js 가 장면 음악으로 바꾼다)
    await showStart(document.getElementById("start"), lang);
  }
  await import("./main.js");
}
