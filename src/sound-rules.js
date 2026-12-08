// 소리 규칙 (순수 함수 — 화면·브라우저 없이 테스트한다). 재생은 sound.js

export const SOUND_KEY = "haenyeo-sound"; // "off" 면 소리 끔. 이 기기에 기억해 다음에도 그대로

// 지금 장면에 맞는 배경 음악 이름 (config.js 의 GAME.audio.tracks 의 키). null = 음악 없음
// 이겨서 엔딩이면 ending, 져서 끝났으면 없음(지는 소리만), 보스·용과 싸우는 중이면 boss, 그 밖은 챕터 음악.
// finale: 2챕터 엔딩 만화가 시작됐는가 — 그때부터 크레딧이 끝날 때까지 민요 서우제소리(finale)가 이어진다
export function musicFor({ chapter = 1, boss = false, over = false, won = false, finale = false }) {
  if (over) return won ? (chapter === 2 && finale ? "finale" : "ending") : null;
  if (boss) return "boss";
  return chapter === 2 ? "cave" : "field";
}

// 같은 효과음을 다시 내도 될까: 마지막으로 낸 때(last, 초)에서 gap 초가 지났는가
export function canPlay(last, now, gap = 0) {
  return last === undefined || now - last >= gap;
}

// 실제 음량 = 종류 음량 × 그 소리 음량, 0~1 로 자른다
export function volumeOf(group, each = 1) {
  return Math.min(1, Math.max(0, group * each));
}
