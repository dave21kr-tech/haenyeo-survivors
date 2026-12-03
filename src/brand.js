// 게임 이름과 화면 문구는 여기 한 곳에 모은다.
export const BRAND = {
  name: "할망 해녀 서바이벌",
  loading: "해녀 할망을 부르는 중…",
  loadError: "해녀 모델을 불러오지 못했어요. 프로젝트 폴더에서 npm start 로 열었는지 확인해 주세요.",
  help: "WASD · 방향키 · 화면 끌기: 걷기  /  무기는 저절로 써요  /  좀비가 떨군 조개를 모으면 레벨 업  /  B: 보스 부르기(시험용)",
  bossAppears: (name) => `보스 ${name} 나타났어요!`,
  heal: "🍠 따끈한 군고구마! 체력 회복",
  // 해녀 말풍선 (제주어). 어휘 출처는 docs/jeju-words.md
  lines: {
    boss: "아이고 메께라, 큰일 낫저!", // 보스 등장
    fight: ["봐주는 거 엇져!", "다 댁이라!"], // 적이 가까이 있을 때 가끔
    hurt: ["히여뜩 햄쪄…", "부에 남쪄!"], // 맞았을 때 (어질어질하다 / 화난다)
    win: "아이구 지꺼지다!", // 보스를 잡았을 때
  },
  // 보스 이름 (스테이지 순서)
  bossNames: ["미스터 불", "좀비 대장", "바나나 괴물", "붉은 사냥꾼", "한라산 용"],
  stage: (n, count) => `🌊 스테이지 ${n}/${count}`,
  kills: (n) => `🧟 처치 ${n}`,
  score: (n) => `⭐ ${n.toLocaleString("ko-KR")}점`,
  time: (t) => `⏱ ${t}`,
  stageStart: (n) => `스테이지 ${n} 시작!`,
  bossIn: (time) => `👹 보스까지 ${time}`,
  bossFight: "👹 보스와 싸우는 중!",
  win: "제주를 지켜 냈어요!",
  lose: "쓰러졌어요",
  resultTime: "버틴 시간",
  resultKills: "처치",
  resultScore: "점수",
  noBuild: "무기 없이 소라만으로!",
  levelUp: "레벨 업!",
  levelUpHint: "하나를 골라 주세요 (1 · 2 · 3 키도 돼요)",
  // 레벨업 선택지 이름과 설명. 키는 upgrades.js 의 선택지 id
  choices: {
    // final = 최고 레벨이 될 때 카드에 보이는 이름·설명 (공격 방식이 바뀐다)
    tangerine: {
      icon: "🍊", name: "미깡", desc: "온화한 해양성 기후에서 자라 새콤달콤한 맛이 나는 귤이에요.",
      final: { name: "파치 미깡", desc: "상품성이 없는 귤이 너무 많이 버려지고 있어요." },
    },
    octopus: {
      icon: "🐙", name: "물꾸럭", desc: "육질이 단단하고 쫄깃쫄깃한 문어에요.",
      final: { name: "파란고리문어", desc: "복어 독과 같은 맹독을 지닌 문어로 절대 먹으면 안돼요." },
    },
    carrot: {
      icon: "🥕", name: "홍당무", desc: "화산회토와 바닷바람의 영향으로 단맛과 향이 진한 당근이에요.",
      final: { name: "구좌 햇 홍당무", desc: "겨울 추위를 견디며 당분이 응축된 당근이에요." },
    },
    power: { icon: "💪", name: "무기 파워", desc: "모든 무기 피해 +20%" },
    moveSpeed: { icon: "👟", name: "이동 속도", desc: "걸음이 10% 빨라져요" },
    size: { icon: "🔍", name: "투사체 크기", desc: "던지는 것·문어가 20% 커지고 맞히기 쉬워져요" },
    maxHp: { icon: "❤️", name: "최대 체력", desc: "최대 체력 +20, 그만큼 회복" },
    attackSpeed: { icon: "⚡", name: "공격 속도", desc: "모든 무기를 15% 더 자주 써요" },
  },
  // 무기 카드 아래 꼬리표: 새 무기 / Lv.1 → Lv.2 / 최종 강화
  weaponTag: (level, max) => (level === 0 ? "새 무기" : level === max - 1 ? `최종 강화 · Lv.${max}` : `Lv.${level} → Lv.${level + 1}`),
};
