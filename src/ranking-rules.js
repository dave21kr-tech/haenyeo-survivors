// 랭킹 규칙 (순수 함수). 서버(api/ranking.js)와 게임 화면이 같이 쓴다.
// 점수는 게임이 보내 주는 값이라 완전히 믿을 수는 없다 — 말이 안 되는 값만 막는다.

export const NAME_MAX = 12;
export const RANKING_LIMIT = 50; // 랭킹 화면에 보여 줄 수

// 등수에 따른 해녀 칭호 (물질 솜씨로 나누는 상군·중군 등급에서 땄다). 문구는 brand.js 의 BRAND.ranking.titles
// 1위 전설의해녀 · 2~3위 대상군 · 4~6위 상군 · 7~10위 중군 · 11위부터 똥군
export function rankTitle(rank) {
  if (rank <= 1) return "legend";
  if (rank <= 3) return "daesang";
  if (rank <= 6) return "sang";
  if (rank <= 10) return "jung";
  return "ttong";
}

const intIn = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

// 보낸 기록을 검사하고 다듬는다 → { ok: true, entry } 또는 { ok: false, error }
export function cleanEntry(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "기록이 비어 있어요" };
  // 보이지 않는 글자를 빼고, 띄어쓰기는 하나로
  const name = String(body.name ?? "")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "") // 제어 글자·폭 없는 글자·줄 나눔 글자
    .replace(/\s+/g, " ")
    .trim();
  if (!name) return { ok: false, error: "이름을 적어 주세요" };
  if ([...name].length > NAME_MAX) return { ok: false, error: `이름은 ${NAME_MAX}자까지예요` };
  const { score, stage, time, kills, won } = body;
  if (!intIn(score, 0, 10_000_000) || !intIn(stage, 1, 5) || !intIn(time, 0, 36_000) || !intIn(kills, 0, 1_000_000) || typeof won !== "boolean") {
    return { ok: false, error: "기록 값이 올바르지 않아요" };
  }
  return { ok: true, entry: { name, score, stage, time, kills, won } };
}
