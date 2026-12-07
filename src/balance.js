// 관리자가 저장한 밸런스(/api/balance)를 불러와 GAME(config.js)·BRAND(brand.js)를 덮어쓴다.
// 게임 코드보다 먼저 돌아야 해서 boot.js 가 이것을 끝낸 뒤 main.js 를 연다.
// 서버가 꺼져 있거나 느리면 기다리지 않고 기본값으로 시작한다 (화면이 멈추지 않게).
import { applyOverride, cloneData } from "./balance-rules.js";
import { BRAND } from "./brand.js";
import { GAME } from "./config.js";

// 코드에 적힌 기본값 (덮어쓰기 전에 떠 둔다). 에디터가 "무엇이 달라졌나"를 셀 때 쓴다
export const BASE = { game: cloneData(GAME), brand: cloneData(BRAND) };

// 웹(로컬 미리보기·Vercel)은 같은 곳의 /api/balance, 앱은 배포된 서버 (ranking.js 와 같은 방법)
const DEPLOYED = "https://haenyeo-survivors.vercel.app/api/balance";
export const BALANCE_API = location.port === "5180" || location.hostname.endsWith("vercel.app") ? "/api/balance" : DEPLOYED;

// 돌려주는 값: { data, updatedAt, error } — data 가 null 이면 기본값 그대로
export async function loadBalance(timeoutMs = 2500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(BALANCE_API, { signal: ctrl.signal, cache: "no-store" });
    const body = await res.json();
    if (body.data) {
      applyOverride(GAME, body.data.game);
      applyOverride(BRAND, body.data.brand);
    }
    return { data: body.data ?? null, updatedAt: body.updatedAt ?? null, error: body.error ?? null };
  } catch {
    return { data: null, updatedAt: null, error: "설정 서버에 연결하지 못했어요 (기본값으로 시작)" };
  } finally {
    clearTimeout(timer);
  }
}
