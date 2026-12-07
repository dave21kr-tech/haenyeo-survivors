// 게임 이름과 화면 문구는 여기 한 곳에 모은다.
export const BRAND = {
  name: "할망 해녀 서바이벌",
  version: "v0.1.0 (2026.12.07)", // 제목 옆 작은 글씨. 배포할 때 package.json 의 version 과 함께 올린다
  loading: "해녀 할망을 부르는 중…",
  loadError: "해녀 모델을 불러오지 못했어요. 프로젝트 폴더에서 npm start 로 열었는지 확인해 주세요.",
  help: "WASD · 방향키 · 화면 끌기: 걷기  /  무기는 저절로 써요  /  좀비가 떨군 조개를 모으면 레벨 업  /  B: 보스 부르기(시험용)",
  bossAppears: (name) => `보스 ${name} 나타났어요!`,
  heal: "🍠 따끈한 군고구마! 체력 회복",
  // 첫 화면 4컷 만화 (story.js). images[i] 그림에 cuts[i] 나레이션 — 두 목록은 칸 수가 같아야 한다.
  // 관리자 모드(#admin)에서 컷을 더하고 빼거나 그림을 올리면 그 값이 이 자리를 덮어쓴다
  story: {
    images: ["/public/story/cut1.jpg", "/public/story/cut2.jpg", "/public/story/cut3.jpg", "/public/story/cut4.jpg"],
    cuts: [
      "오래전, 설문대할망과 영등할망이 깊은 바다 아래 가두어 둔 어둠의 봉인이 흔들리기 시작했다.",
      "해저 균열에서 솟구친 검은 탁류에 물든 자들이 되살아나, 제주의 바다와 땅을 덮쳐온다.",
      "하지만 거친 물살을 견뎌온 해녀의 숨결에는, 영등할망이 남긴 바다의 생명력이 깃들어 있다.",
      "이제 제주의 숨을 지키기 위한 싸움이 시작된다!",
    ],
    next: "다음 ▶",
    skip: "건너뛰기",
    start: "게임 시작",
    howto: "게임 방법",
  },
  // 2챕터 폭포 동굴. 1챕터를 이기면 결과 화면의 "다음 이야기 보기" → 입장 만화(story) → 동굴.
  // 동굴의 용 다섯을 다 잡으면 엔딩 만화(ending). 나레이션(cuts)이 비어 있으면 그림만 나온다
  chapter2: {
    // 원혼의 선물을 먹었을 때
    gifts: {
      heal: "🥔 원혼이 두고 간 지슬! 체력 회복",
      shield: (sec) => `✨ ${sec}초 동안 무적!`,
      power: (sec, mul) => `✨ ${sec}초 동안 무기 파워 +${Math.round((mul - 1) * 100)}%!`,
      stun: (sec) => `✨ 모든 적이 ${sec}초 동안 얼어붙었어요!`,
    },
    button: "다음 이야기 보기 ▶",
    story: {
      images: ["/public/story/ch2-1.jpg", "/public/story/ch2-2.jpg"],
      cuts: ["싸움이 멈춘 자리, 폭포 뒤로 희미한 빛이 새어 나온다.", ""],
      // 컷마다 말풍선 목록 (x·y: 그림 안 %, tail: 꼬리 방향 — story.js)
      bubbles: [[], [{ text: "저디로구나", x: 72, y: 34, tail: "left" }]],
      next: "다음 ▶",
      skip: "건너뛰기",
      start: "동굴로 들어가기",
      howto: "", // 비우면 게임 방법 버튼을 숨긴다
    },
    ending: {
      images: ["/public/story/ch2-end-1.jpg", "/public/story/ch2-end-2.jpg", "/public/story/ch2-end-3.jpg"],
      cuts: ["어둠이 걷히고 빛이 스며들자, 그림자 속에 머물던 넋들이 조심스레 모습을 드러낸다.", "", ""],
      bubbles: [[], [{ text: "잘도 아꼬운것..\n이제랑 펜안히 쉬라", x: 17, y: 30, tail: "right" }], []],
      next: "다음 ▶",
      skip: "건너뛰기",
      start: "결과 보기",
      howto: "",
    },
    place: "폭포 동굴",
    hudPlace: "🕳 폭포 동굴",
    dragonIn: (time) => `🐉 용까지 ${time}`,
    elitesAppear: (name, n) => `⚠ ${name} ${n}마리가 나타났어요!`,
    dragonsAppear: (name, n) => `🐉 ${name} ${n}마리! 모두 물리쳐요!`,
    dragonFight: (n) => `🐉 남은 용 ${n}`,
    win: "동굴의 봉인을 지켜 냈어요!",
    pickTitle: "🗡 새 무기를 하나 더 골라요 (무기 4개까지)",
    pause: { stage: "장소", boss: "용까지" },
  },
  // 랭킹 (ranking.js). 결과 화면에서 이름 등록 → 랭킹 화면
  ranking: {
    placeholder: "이름 (12자까지)",
    submit: "랭킹 등록",
    needName: "이름을 적어 주세요",
    sending: "등록하는 중…",
    done: (rank) => (rank ? `🎉 ${rank}등으로 등록했어요!` : "🎉 등록했어요!"),
    failed: "등록하지 못했어요.",
    open: "🏆 랭킹 보기",
    title: "🏆 할망 해녀 랭킹",
    close: "닫기",
    loading: "불러오는 중…",
    empty: "아직 등록된 기록이 없어요. 첫 번째가 되어 보세요!",
    loadFailed: "랭킹을 불러오지 못했어요.",
    clear: "🌊 클리어",
    stage: (n) => `스테이지 ${n}`,
  },
  // 일시정지 상태창 (pause.js)
  pause: {
    button: "일시정지",
    title: "⏸ 일시정지",
    hp: "체력",
    level: "레벨",
    stage: "스테이지",
    boss: "보스까지",
    bossFight: "싸우는 중!",
    time: "버틴 시간",
    kills: "처치",
    score: "점수",
    weapons: "무기",
    stats: "능력",
    none: "아직 없음",
    hint: "P · Esc 키로도 멈추고 이어 해요",
    resume: "계속하기",
    restart: "처음부터",
  },
  // 게임 방법 화면 (마지막 컷에서 "게임 방법"). [아이콘, 제목, 설명]
  howto: {
    title: "게임 방법",
    items: [
      ["🕹️", "걷기", "WASD · 방향키로 움직여요. 폰에서는 화면을 누른 채 끌어요."],
      ["🐚", "공격", "가까운 적에게 소라를 저절로 던져요. 피하는 데만 집중하세요."],
      ["🦪", "레벨 업", "좀비가 떨군 조개를 모으면 레벨 업! 카드 3장 중 하나를 골라 귤·문어·당근 무기를 얻거나 키워요."],
      ["👹", "보스", "스테이지마다 2분 뒤 보스가 나와요. 바닥의 붉은 경고와 빨간 탄을 피하세요. 잡으면 카드를 한 장 더 골라요."],
      ["🔥", "불턱", "해안가 돌담 쉼터예요. 군고구마를 먹으면 체력 50% 회복! 입구가 하나뿐이라 좀비가 몰려와요."],
      ["🔍", "시야", "마우스 휠이나 두 손가락으로 더 넓게 볼 수 있어요."],
      ["🌊", "목표", "스테이지 5개의 보스를 모두 물리치고 제주를 지켜 내요!"],
    ],
  },
  // 해녀 말풍선 (제주어). 어휘 출처는 docs/jeju-words.md
  lines: {
    boss: ["아이고 메께라!", "큰일 낫저!"], // 보스 등장 (둘 중 하나)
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
    galchi: {
      icon: "🐟", name: "갈치", desc: "몸이 칼처럼 가늘고 길며 은빛 광택을 띠는 육식성 바닷물고기예요.",
      final: { name: "은갈치", desc: "낚시로 한 마리씩 올려 몸통에 상처가 적고 번쩍번쩍 은빛 광택이 고르게 살아 있어요." },
    },
    hareubang: {
      icon: "🗿", name: "돌하르방", desc: "'돌 할아버지'라는 뜻으로 나쁜 기운과 재앙을 막고 마을의 안전을 지키는 수호신 석상이에요.",
      final: { name: "돌하르방의 분노", desc: "돌 할아버지가 화를 내요." },
    },
    urchin: {
      icon: "✴️", name: "구살", desc: "\"제주도 인심은 구살국에서 난다\"는 말이 있을 정도로 성게는 귀한 해산물이에요.",
      final: { name: "왕구살", desc: "베테랑 해녀들도 큰 성게 가시에 찔리면 통증이 몇시간이나 이어져요." },
    },
    pig: {
      icon: "🐖", name: "똥돼지", desc: "집 안 화장실과 돼지막을 연결한 돗통시에서 자란 토종 흑돼지예요.",
      final: { name: "흑도새기", desc: "척박한 제주 풍토에 적응해 동작이 빠르고 질병에 저항성력이 매우 강한 흑돼지예요." },
    },
    power: { icon: "💪", name: "무기 파워", desc: "모든 무기 피해 +20%" },
    moveSpeed: {
      icon: "👟", name: "이동 속도", desc: "걸음이 10% 빨라져요",
      // 마지막(3단계): 제주마를 타고 50% 더 빨라진다
      final: { icon: "🐎", name: "제주마", desc: "체구는 작지만 거친 성격으로 한 때 한민족의 군마였어요. 지금은 천연기념물로 지정되었어요." },
    },
    size: { icon: "🔍", name: "투사체 크기", desc: "던지는 것·문어가 20% 커지고 맞히기 쉬워져요" },
    maxHp: { icon: "❤️", name: "최대 체력", desc: "최대 체력 +20, 그만큼 회복" },
    // stat(rate) = 일시정지·결과 화면에 보이는 효과
    cat: { icon: "🐈", name: "길고양이", desc: "길에서 귀여운 고양이를 만났어요. 고양이는 체력을 조금씩 채워줘요.", stat: (rate) => `초당 체력 +${rate}` },
    attackSpeed: { icon: "⚡", name: "공격 속도", desc: "모든 무기를 15% 더 자주 써요" },
  },
  // 무기 카드 아래 꼬리표: 새 무기 / Lv.1 → Lv.2 / 최종 강화
  // 이동 속도 카드 꼬리표: Lv.0 → Lv.1 / 최종 강화
  statTag: (level, max) => (level === max - 1 ? `최종 강화 · Lv.${max}` : `Lv.${level} → Lv.${level + 1}`),
  weaponTag: (level, max) => (level === 0 ? "새 무기" : level === max - 1 ? `최종 강화 · Lv.${max}` : `Lv.${level} → Lv.${level + 1}`),
};
