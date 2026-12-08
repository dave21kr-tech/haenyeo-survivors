// 시작 화면 규칙 (순수 함수 — 화면 없이 테스트한다). 화면은 start.js

// 시작 화면을 보여 줄까: 관리자 테스트 판(#test)과 2챕터(?chapter=2, 게임 안에서 넘어온다)는 건너뛴다
export function shouldShowStart(search, hash) {
  return hash !== "#test" && new URLSearchParams(search).get("chapter") !== "2";
}

// 무기 도감 칸: ids(upgrades.js 의 WEAPONS) 순서대로 choices(BRAND.choices)의 아이콘·이름·설명과 최종 강화
export function weaponBook(ids, choices) {
  return ids
    .filter((id) => choices[id])
    .map((id) => {
      const c = choices[id];
      return { id, icon: c.icon, name: c.name, desc: c.desc, final: c.final ?? null };
    });
}
