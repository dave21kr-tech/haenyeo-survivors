// 받아 둔 음악·효과음 팩(public/music, public/sfx — 원본 wav 는 아주 커서 저장소에 올리지 않는다)에서
// 게임에 쓰는 것만 골라 작은 mp3 로 바꿔 public/audio/ 에 둔다. 게임은 public/audio/ 만 쓴다.
// 실행: npm run audio   (ffmpeg 가 필요하다. PATH 에 없으면 FFMPEG=ffmpeg.exe 경로 로 알려 준다)
// 소리를 바꾸려면 아래 표의 원본 파일만 바꾸고 다시 실행한다. 어느 장면에 쓰는지는 config.js 의 GAME.audio
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MUSIC = "public/music/poopie pack/poopie pack";
const SFX = "public/sfx/400 Sounds Pack";
const TOM = "public/sfx/Free Fantasy SFX Pack By TomMusic/Free Fantasy SFX Pack By TomMusic/OGG Files";
const EXTRA = "public/sfx/96 Extra SFX";

// 만들 파일 → 원본
const TRACKS = {
  // 배경 음악 (스테레오, 되풀이)
  // 시작 화면 = 제주 민요 「이어도사나」, 2챕터 엔딩·크레딧 = 「서우제소리」 (제주학연구센터 제주학 아카이브, 공공누리 출처표시)
  "music/start.mp3": "public/music/이어도사나.mp3",
  "music/field.mp3": `${MUSIC}/journey.wav`,
  "music/boss.mp3": `${MUSIC}/boss battle.wav`,
  "music/cave.mp3": `${MUSIC}/regrowth wip.wav`,
  "music/ending.mp3": `${MUSIC}/blossom.wav`,
  "music/finale.mp3": "public/music/서우제.mp3",
  // 배경 소리 (파도·동굴)
  "ambient/sea.mp3": `${TOM}/BGS Loops/Sea/Sea.ogg`,
  "ambient/cave.mp3": `${TOM}/BGS Loops/Cave/Cave.ogg`,
};
const EFFECTS = {
  "sfx/click.mp3": `${SFX}/UI/select_1.wav`,
  "sfx/book.mp3": `${SFX}/Items/book_open.wav`,
  "sfx/pause.mp3": `${SFX}/UI/pop_1.wav`,
  "sfx/stage.mp3": `${SFX}/Musical Effects/steel_drums_level_start.wav`,
  "sfx/throw.mp3": `${SFX}/Other/whoosh_1.wav`,
  "sfx/kill.mp3": `${SFX}/Combat and Gore/splat_quick.wav`,
  "sfx/clam.mp3": `${SFX}/Items/gem_collect.wav`,
  "sfx/levelup.mp3": `${SFX}/Musical Effects/steel_drums_chime_positive.wav`,
  "sfx/pick.mp3": `${SFX}/Items/item_equip.wav`,
  "sfx/cat.mp3": `${EXTRA}/cat_meow_3.wav`, // 레벨업에서 길고양이를 골랐을 때
  "sfx/hurt.mp3": `${SFX}/Combat and Gore/punch_2.wav`,
  "sfx/boss.mp3": `${SFX}/Musical Effects/horror_sting.wav`,
  "sfx/bossdown.mp3": `${SFX}/Musical Effects/steel_drums_positive_long.wav`,
  "sfx/heal.mp3": `${SFX}/Items/heart_collect.wav`,
  "sfx/buff.mp3": `${SFX}/Musical Effects/vibraphone_mystery.wav`,
  "sfx/stun.mp3": `${TOM}/SFX/Spells/Ice Freeze 1.ogg`,
  "sfx/win.mp3": `${SFX}/Musical Effects/steel_drums_level_complete.wav`,
  "sfx/lose.mp3": `${SFX}/Musical Effects/steel_drums_defeated.wav`,
};

const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
const run = (src, out, args) => {
  mkdirSync(join(ROOT, "public/audio", out, ".."), { recursive: true });
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", join(ROOT, src), ...args, join(ROOT, "public/audio", out)]);
  console.log("✔", out);
};
// 음악: 96kbps 스테레오 (3분에 약 2MB)
for (const [out, src] of Object.entries(TRACKS)) run(src, out, ["-ac", "2", "-b:a", "96k"]);
// 효과음: 모노 · 앞쪽 무음을 잘라 누르자마자 소리가 나게
for (const [out, src] of Object.entries(EFFECTS)) {
  run(src, out, ["-af", "silenceremove=start_periods=1:start_threshold=-50dB", "-ac", "1", "-b:a", "96k"]);
}
