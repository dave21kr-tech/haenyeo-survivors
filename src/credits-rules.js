// 크레딧 줄 만들기 (순수 함수 — 화면 없이 테스트한다). 문구·출처 목록은 brand.js 의 BRAND.credits, 화면은 credits.js

// 줄 안의 {이름} 을 labels 의 그 언어 낱말로 바꾼다 (모르는 이름은 그대로 둔다)
export const fillLabels = (text, labels = {}) => text.replace(/\{(\w+)\}/g, (all, key) => labels[key] ?? all);

// 올라갈 줄 목록: 맨 위에 로고(logo)·한 줄(tagline), 그다음 list 차례대로 —
// { section } 은 큰 제목, { head, lines, name } 은 작은 제목(있으면) + 내용 줄 + 맡은 사람(있으면). 맨 끝에 인사(end)
export function creditRows(credits) {
  const rows = [];
  if (credits.logo) rows.push({ type: "logo", src: credits.logo, text: credits.title });
  if (credits.tagline) rows.push({ type: "tagline", text: credits.tagline });
  const heading = (key) => credits.heads[key] ?? key;
  for (const group of credits.list) {
    if (group.section) {
      rows.push({ type: "section", text: heading(group.section) });
      continue;
    }
    if (group.head) rows.push({ type: "head", text: heading(group.head) });
    for (const line of group.lines ?? []) rows.push({ type: "line", text: fillLabels(line, credits.labels) });
    if (group.name) rows.push({ type: "name", text: group.name });
  }
  if (credits.end) rows.push({ type: "end", text: credits.end });
  return rows;
}

// 다 올라가는 데 걸리는 초: 줄마다 perRow 초, 너무 짧거나 길지 않게
export const rollSeconds = (rows, perRow = 1.1, min = 20, max = 90) => Math.min(max, Math.max(min, rows.length * perRow));
