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
  await import("./main.js");
}
