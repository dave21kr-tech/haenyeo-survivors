// 언어 고르기 (순수 함수 — 화면 없이 테스트한다).
// 한국어 문구(BRAND)가 바탕이고, 영어·중국어는 brand.js 의 BRAND_EN · BRAND_ZH 가 바뀐 곳만 덮어쓴다.

export const LANGS = [
  { id: "ko", label: "한국어", html: "ko", locale: "ko-KR" },
  { id: "en", label: "English", html: "en", locale: "en-US" },
  { id: "zh", label: "中文", html: "zh-CN", locale: "zh-CN" },
];
export const LANG_KEY = "haenyeo-lang"; // 고른 언어를 이 기기에 기억해 다음에도 그 언어로

const isLang = (id) => LANGS.some((l) => l.id === id);

// 쓸 언어: 저장한 언어 → 브라우저 언어(en*, zh*) → 한국어
export function pickLanguage(saved, browser = "") {
  if (isLang(saved)) return saved;
  const b = String(browser).toLowerCase();
  if (b.startsWith("zh")) return "zh";
  if (b.startsWith("en")) return "en";
  return "ko";
}

const isPlain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// base 를 바탕으로 over 를 덮은 새 값. base 는 바꾸지 않는다.
// 목록은 칸 수가 같을 때만 바꾼다 — 관리자가 만화 컷 수를 바꿨으면 번역이 맞지 않으니 한국어를 그대로 둔다
export function localize(base, over) {
  if (over === undefined) return copy(base);
  if (Array.isArray(base)) return Array.isArray(over) && over.length === base.length ? copy(over) : copy(base);
  if (isPlain(base) && isPlain(over)) {
    const out = {};
    for (const key of Object.keys(base)) out[key] = localize(base[key], over[key]);
    for (const key of Object.keys(over)) if (!(key in base)) out[key] = copy(over[key]);
    return out;
  }
  return isPlain(base) ? copy(base) : over;
}

// 깊은 복사 (함수는 그대로 쓴다 — structuredClone 은 함수를 못 옮긴다)
function copy(v) {
  if (Array.isArray(v)) return v.map(copy);
  if (isPlain(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
  return v;
}
