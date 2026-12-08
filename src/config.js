// 게임의 손맛을 정하는 숫자들. 난이도를 고칠 때는 이 파일만 보면 된다.
export const GAME = {
  player: { speed: 2.7, maxHp: 100, radius: 0.35, hurtCooldown: 0.5 },
  // 기본 자동 공격: 소라 던지기. release 는 던지기 동작에서 소라가 손을 떠나는 순간(초)
  throw: {
    interval: 0.9,
    release: 0.26,
    speed: 12, // 수평으로 날아가는 빠르기
    gravity: 9,
    handHeight: 1.05,
    range: 11, // 이 안에 적이 있으면 가장 가까운 적을 겨냥
    damage: 20,
    knockback: 0.35,
  },
  zombie: {
    height: 1.5,
    hp: 30,
    hpPerMinute: 20, // 시간이 갈수록 단단해진다
    speed: 1.0,
    speedJitter: 0.4,
    radius: 0.33,
    touchDamage: 10, // 붙어 있는 동안 초당 피해
    max: 60, // 뼈 동작 좀비가 많으면 무거워서 60마리까지
    yaw: 0, // 모델이 바라보는 방향 보정
  },
  // 스테이지: 각 스테이지가 시작하고 bossAt 초 뒤에 그 스테이지 보스가 나온다. 보스를 잡으면 다음 스테이지.
  // 다섯째(마지막) 보스를 잡으면 승리. 난이도는 스테이지마다 조금씩만 오른다.
  stage: {
    count: 5,
    bossAt: 120,
    zombieHpPerStage: 0.3, // 스테이지가 하나 오를 때마다 좀비 체력 +30%
    spawnFasterPerStage: 0.08, // 스테이지가 하나 오를 때마다 좀비가 8% 더 자주
    spawnSlowerWithBoss: 1.6, // 보스와 싸우는 동안은 좀비가 덜 나온다 (간격 × 1.6)
    // 3스테이지부터 점점 거세진다. 칸은 1~5 스테이지 순서
    // spawn = 좀비·몬스터가 나오는 간격을 그만큼 줄임 (가장 빨리 나오는 간격 minInterval 보다도 더)
    // speed = 좀비·몬스터 이동 속도를 그만큼 올림 (보스는 그대로)
    lateRush: { spawn: [0, 0, 0.1, 0.2, 0.3], speed: [0, 0, 0.08, 0.16, 0.25] },
    // 부엉이 무리: 3줄로 길게 늘어선 부엉이 떼가 해녀 근처를 지나 맵을 가로지른다 (해녀를 쫓지 않는다. 닿으면 아프고 잡으면 조개)
    // 칸은 1~5 스테이지 순서: starts = 스테이지 시작 때 몇 번(startGap 초 간격), every = 그 뒤 몇 초마다 한 번 (0 = 안 함)
    // pass = 가운데 줄이 해녀 옆으로 최대 이만큼 비켜 지나감, from = 해녀에서 이만큼 떨어진 곳에서 날아옴
    owlFlock: { starts: [0, 1, 2, 1, 1], every: [0, 0, 0, 30, 20], startGap: 6, lines: 3, perLine: 8, gap: 1.1, lineGap: 1.4, speed: 5, lift: 1.2, from: 22, pass: 4, hpMul: 0.3, touchDamage: 8 },
    bossRewardPicks: 1, // 보스를 잡으면 레벨업 카드를 몇 번 고르게 할지 (마지막 보스는 바로 승리)
  },
  // 해녀 말풍선 (speech.js). 초 단위
  speech: {
    duration: 2.2, // 말풍선이 떠 있는 시간
    gap: 3, // 말 사이 최소 간격 (보스 등장·승리는 무시하고 바로)
    fightEvery: 14, // 적이 가까이 있을 때 싸움 말을 하는 간격
    fightRange: 6, // 이 거리 안에 적이 있으면 싸우는 중
    hurtEvery: 8, // 맞았을 때 말하는 간격
    headHeight: 2.1, // 말풍선을 띄울 높이 (해녀 발 기준)
  },
  // 점수 = 버틴 초 × perSecond + 좀비 × perKill + 보스 × perBoss
  camera: {
    portraitMaxZoom: 1.6, // 세로 화면에서 카메라를 최대 몇 배까지 물릴지
    view: 1.5, // 기본 시야 배율 (처음 7·7.5 거리의 몇 배로 물릴지)
    wheel: { min: 0.3, max: 2, step: 0.1 }, // 마우스 휠·핀치로 바꾸는 배율 범위 (기본 시야에 곱한다. min 이 작을수록 가까이 — 머리 위 고양이가 보이게)
    maxHeight: 15, // 카메라가 해녀 위로 올라갈 수 있는 가장 높은 곳 (시야를 아무리 넓혀도 여기까지)
  },
  score: { perSecond: 10, perKill: 10, perBoss: 1000 },
  // 보스 다섯. 순서대로 1~5 스테이지에 나온다. 파일은 public/models/boss/ 의 앞 번호 순서.
  // yaw = 모델이 앞(+z)을 보게 돌리는 값(화면을 보며 머리 뼈 위치로 확인), back = 몸을 뒤로 물리는 거리,
  // motion = boss-kit.js 의 동작 방법
  bosses: [
    { height: 3.6, yaw: 0, hp: 700, speed: 1.0, radius: 0.8, touchDamage: 25, motion: "clip", rootMotion: 20, patterns: ["charge"] },
    {
      height: 3.2, yaw: 0, hp: 1300, speed: 0.9, radius: 0.9, touchDamage: 30, motion: "mixamo",
      // T 자로 벌린 팔을 내려 앞으로 내미는 회전. 손이 해녀 쪽을 향하는지 숫자로 확인한 값
      armL: [0, 0.7, 1.0], armR: [0, -0.7, -1.0],
      patterns: ["fan"],
    },
    { height: 2.6, yaw: 0, hp: 2100, speed: 1.1, radius: 0.9, touchDamage: 30, motion: "waddle", patterns: ["crack"] },
    { height: 2.6, yaw: -Math.PI / 2, hp: 3200, speed: 1.35, radius: 1.0, touchDamage: 35, motion: "waddle", patterns: ["charge", "ring", "summon"] },
    { height: 3.6, yaw: Math.PI, back: 2.2, hp: 5000, speed: 0.9, radius: 1.3, touchDamage: 40, motion: "clip", patterns: ["charge", "crack", "fan", "summon"] },
  ],
  // 좀비 말고 스테이지가 오르면 섞여 나오는 몬스터. from 스테이지부터 나오고 그 뒤로도 계속 나온다.
  // weight = 뽑힐 비율(좀비는 zombieWeight), hpMul = 그 스테이지 좀비 체력의 몇 배,
  // clip = 쓸 동작 이름(없으면 motion 방법으로), yaw = 앞(+z)을 보게 돌리는 값. 파일은 public/models/monster/
  // steady = 맞아도 넉백에 밀리지 않는다 (보스는 늘 그렇다)
  zombieWeight: 10,
  monsters: [
    { id: "owl", from: 2, weight: 4, hpMul: 0.3, speed: 3, height: 0.6, radius: 0.22, touchDamage: 8, yaw: Math.PI, motion: "waddle", matte: true },
    { id: "golem", from: 3, weight: 2, hpMul: 3.5, speed: 0.7, height: 2.2, radius: 0.6, touchDamage: 20, yaw: 0, motion: "clip", clip: "root|Walk", rootMotion: 0, steady: true },
    {
      id: "spitter", from: 4, weight: 2, hpMul: 1.2, speed: 1.1, height: 1.6, radius: 0.4, touchDamage: 10, yaw: Math.PI, // 모델이 뒤(-z)를 보고 있어 반 바퀴
      motion: "clip", clip: "Armature|niet basic", rootMotion: 0,
      // 원거리: keep 거리까지만 다가가 멈추고 every 초마다 침을 뱉는다
      ranged: { keep: 6, range: 9, every: 2.2, speed: 3.5, damage: 12, life: 5, size: 0.7 },
    },
    { id: "gorilla", from: 5, weight: 2, hpMul: 3, speed: 2.4, height: 1.8, radius: 0.55, touchDamage: 18, yaw: 0, motion: "clip", clip: "gorillishRUN", rootMotion: 0, steady: true },
  ],
  // 보스 패턴 숫자 (boss-patterns.js). 보스마다 쓰는 패턴은 위 bosses[i].patterns
  bossPatterns: {
    firstDelay: 2.5, // 보스가 나오고 첫 패턴까지
    every: 3.5, // 패턴 사이에 걸어오며 쉬는 초
    charge: { warn: 1, length: 10, width: 1.8, speed: 15, damage: 25 }, // 붉은 경고선 warn 초 → 돌진
    crack: { warn: 1.5, radius: 2, count: 3, spread: 4, damage: 30 }, // 해녀 자리 + 둘레에 경고 원 count 개
    fan: { volleys: 3, gap: 0.45, count: 7, spread: 0.2, speed: 4, damage: 10, life: 6, size: 0.98 },
    ring: { waves: 2, gap: 0.7, count: 16, speed: 3, damage: 10, life: 7, size: 0.98 },
    summon: { cast: 0.8, count: 4, kinds: ["zombie", "spitter"], radius: 3 }, // 근접·원거리 부하를 번갈아
  },
  spawn: { minRadius: 10, maxRadius: 15, startInterval: 1.2, minInterval: 0.35, rampPerSecond: 0.005 },
  // 좀비가 떨어뜨리는 경험치 조개. 보스는 boss 개를 한꺼번에 떨어뜨린다
  clam: { magnet: 2.4, pickup: 0.55, pullSpeed: 9, boss: 12 },
  // 레벨업에서 한 번 고를 때 오르는 양 (power·moveSpeed·size·attackSpeed 는 배율에 더하는 값)
  // cat = 길고양이가 채워 주는 초당 체력
  // moveSpeed = 단계마다 오르는 양 (3단계는 제주마를 타서 50% 오른다)
  upgrade: { power: 0.2, moveSpeed: [0.1, 0.1, 0.5], size: 0.2, maxHp: 20, attackSpeed: 0.15, cat: 1.5 },
  // 길고양이(패시브): 해녀 머리 위에 올라타 함께 다닌다. height = 고양이 키(m),
  // lift = 해녀 발에서 고양이 발까지 높이(m, 해녀 머리 꼭대기 1.28 보다 조금 낮게 해 머리에 폭 앉게)
  cat: { height: 0.4, lift: 1.2, endingSpin: 5 }, // endingSpin = 승리 춤 때 머리 위에서 도는 빠르기 (라디안/초, 5 ≈ 1.25초에 한 바퀴)
  // 제주마(이동 속도 3단계): height = 말 키(m), seat = 해녀를 올리는 안장 높이(m),
  // yaw = 모델 머리를 +z(앞)로 돌리는 각도, runSpeed = 달리는 동작 빠르기
  horse: { height: 1.4, seat: 0.75, yaw: 0, runSpeed: 1 },
  // 무기 최고 레벨. 이 레벨이 되면 공격 방식이 바뀌고(evolved), 그 무기는 더 고를 수 없다
  weaponMaxLevel: 5,
  // 한 판에 가질 수 있는 무기 종류 수. 다 채우면 새 무기는 레벨업 선택지에 나오지 않는다 (가진 무기는 계속 올릴 수 있다)
  maxWeapons: 3,
  // 무기. 같은 무기를 또 고르면 레벨이 올라 한 번에 그만큼 더 쏜다.
  // evolved = 최고 레벨에서 바뀌는 값
  weapons: {
    // 귤: 빠르게 연달아 곧게 던진다. 가까운 적부터 한 개씩 (귤이 여럿이면 서로 다른 적을)
    tangerine: {
      interval: 0.7, damage: 9, speed: 15, range: 10, radius: 0.22, size: 0.3,
      // 파치 미깡: 아주 빠르게 쏘는 대신 한 알의 피해는 낮다. volley = 한 번에 던지는 수
      evolved: { interval: 0.1, damage: 4, volley: 3 },
    },
    // 문어: 해녀 둘레를 한 바퀴 휘둘러 닿는 적을 모두 친다. swing = 한 바퀴 도는 시간(눈에 잘 보이게 천천히),
    // reach = 해녀에서 문어까지, hit = 문어 둘레 맞는 범위
    octopus: {
      interval: 2.8, swing: 1.2, damage: 20, reach: 1.6, hit: 0.95, size: 0.75,
      // 파란고리문어: 쉬지 않고 계속 돈다. lap = 한 바퀴 시간, rehit = 같은 적을 다시 칠 수 있을 때까지(초)
      // color = 최고 레벨에서 바뀌는 문어 몸 색 (파란색)
      evolved: { color: 0x2f7be0, count: 4, lap: 2.4, damage: 14, rehit: 0.6 },
    },
    // 당근: 바라보는 쪽으로 곧게 날아가며 닿는 적을 모두 꿰뚫는다. 여럿이면 spread(라디안) 간격 부채꼴
    carrot: {
      interval: 2.2, damage: 24, speed: 12, range: 15, radius: 0.28, size: 0.8, spread: 0.22,
      // 구좌 햇 홍당무: 사방으로 count 개를 고르게 쏜다
      evolved: { count: 16 },
    },
    // 성게: 가까운 적 자리로 레벨 수만큼 포물선으로 던진다(throwSpeed, gravity). 바닥에 박혀 fuse 초 뒤 터지며
    // 가시 spikes 개를 사방으로 고르게 쏜다. 가시는 spikeSpeed 로 spikeRange(m)까지, radius = 가시 맞는 범위
    urchin: {
      interval: 2.6, range: 9, throwSpeed: 10, gravity: 18, fuse: 1.5, size: 0.55,
      spikes: 8, spikeSpeed: 10, spikeRange: 6, damage: 14, radius: 0.25,
      // 왕구살: 한 번에 count 개, 가시 수 두 배, 가시가 적을 꿰뚫는다. 성게 몸은 1.5배 (size, 가시·펑 고리는 그대로)
      evolved: { count: 5, spikes: 16, pierce: true, damage: 16, size: 0.825 },
    },
    // 갈치: 가장 가까운 적(range 안)에게 날아가 베고, jump(m) 안의 다른 적에게 곧장 도약해 차례로 벤다.
    // 레벨(1~4)별 연쇄 수 chains, 한 번에 던지는 수 counts. speed = 도약 빠르기,
    // (speed 는 갈치 모습이 눈에 보이게 일부러 느리게) zig = 도약할 때 옆으로 휘는 정도(m), hop = 위로 솟는 높이(m), size = 갈치 길이(m)
    galchi: {
      interval: 2.2, range: 9, jump: 4.5, speed: 7, zig: 0.8, hop: 0.5, damage: 18, size: 1.7,
      chains: [3, 4, 5, 5], counts: [1, 1, 1, 2],
      // 은갈치: count 마리가 각각 chain 마리까지, 더 멀리(jump) 튕긴다
      evolved: { count: 3, chain: 8, jump: 6, damage: 22 },
    },
    // 돌하르방: 가까운 적 자리에서 레벨 수만큼 땅밑에서 솟아올라(rise 초) radius(m) 안의 적을 모두 친다.
    // stay 초 서 있다가 sink 초 동안 들어간다. height = 돌하르방 키(m)
    hareubang: {
      interval: 3.2, range: 8, rise: 0.25, stay: 0.6, sink: 0.45, height: 1.6, radius: 1.5, damage: 24,
      // 돌하르방의 분노: 키 height 의 돌하르방 count 개가 drop(m) 높이에서 fall 초 동안 떨어진다.
      // range 안에서 적이 가장 많이 몰린 곳(radius 안의 적 수 기준)에 떨어지고,
      // 땅에 닿으면 충격파가 wave 초 동안 radius 까지 퍼지며 지나가는 적을 친다
      evolved: { count: 1, range: 10, height: 3.2, drop: 14, fall: 0.75, wave: 0.55, radius: 6, damage: 40, stay: 0.8, sink: 0.6 },
    },
    // 흑돼지: 한 마리가 해녀 둘레 roam(m) 안을 이리저리 뛰어다니며 똥을 싼다. height = 돼지 키(m)
    // poop: every 초마다 한 번. 장판 반지름 radius(m), life 초 동안 남는다. 장판 위의 적은 slow 배로 느려지고
    //       tick 초마다 damage 피해 (장판이 겹쳐도 한 번만). max = 바닥에 남는 장판 수 한도
    // perLevel: 레벨이 하나 오를 때마다 더하는 값
    pig: {
      speed: 4.5, roam: 4.5, height: 0.7,
      poop: { every: 2.2, radius: 1.1, life: 6, tick: 0.5, damage: 6, slow: 0.45, max: 14 },
      perLevel: { damage: 3, every: -0.3 },
      // 흑도새기: 몸집이 scale 배로 커지고 클럽 조명을 받으며 뱅글뱅글(spin 라디안/초) 돈다.
      // 해녀에게서 far(m)까지 달려 나갔다가 near(m)까지 돌아오기를 여러 방향으로 되풀이한다.
      // 돌면서 몸에 닿은 적도 친다 (hit 범위, rehit 초마다). 똥도 더 자주·크게
      evolved: {
        scale: 1.9, speed: 8, far: 7, near: 1.2, spin: 14, hit: 0.9, damage: 18, rehit: 0.5,
        poop: { every: 0.9, radius: 1.5, damage: 16 },
        // 클럽 조명: 돼지 왼쪽·오른쪽 위(side, height)에서 blink 초마다 번갈아 켜진다 (분홍, 하늘색).
        // radius = 바닥에 닿는 빛의 반지름. 모두 돼지 크기 1 기준 (돼지가 커지면 같이 커진다).
        // 돼지 몸 반 길이가 약 0.48 이라 그보다 작게 두어 빛이 돼지를 넘지 않게
        spotlight: { height: 3.5, side: 1.6, radius: 0.45, blink: 0.35, colors: [0xff5fb4, 0x5fd2ff], intensity: 2.5 },
      },
    },
  },
  // 제주 바닷가 맵: 걸을 수 있는 동그라미의 반지름(m), 가운데에서 바닷물 선까지 거리(m), 해변 폭(m),
  // 땅 격자 한 칸 크기, 장식 배치 씨앗(바꾸면 꽃밭·야자나무 자리가 바뀜)
  map: { radius: 36, shore: 27, beach: 6, cell: 0.5, seed: 2026 },
  // 2챕터 진행 (chapter2.js). 1챕터 빌드를 이어받고 입장하자마자 새 무기를 하나 더 골라 maxWeapons 개까지.
  // 난이도는 startStage 스테이지처럼 시작해 minutesPerStage 분마다 한 단계씩 (stage.js 의 계산을 그대로 쓴다).
  // dragonAt 초에 한라산 용들이 나온다
  // elites: every 초마다 기존 보스 count 마리 — 보스만큼 세지만(체력·공격·빠르기는 GAME.bosses 그대로 × hpMul)
  //   일반 몬스터처럼 다룬다: 체력 막대가 없고, 잡아도 레벨업 카드가 없고 조개도 1개. order = 나오는 보스 번호(0부터) 차례
  chapter2: {
    maxWeapons: 4, startStage: 6, minutesPerStage: 2, dragonAt: 420,
    elites: { every: 60, count: 2, order: [0, 1, 2, 3], hpMul: 1 },
    // dragonAt 초에 한라산 용(다섯째 보스) count 마리 — 다 잡으면 엔딩 만화 → 결과 화면. 체력은 보스 그대로 × hpMul
    dragons: { count: 5, hpMul: 1 },
    // 원혼 (ghosts.js, ghost-rules.js): start 초부터 나오기 시작 — 처음엔 firstEvery 초마다 하나, 점점 잦아져
    // 용이 나오는 dragonAt 부터는 lastEvery 초마다. 아이(childChance)는 지슬, 어른은 금빛 구슬을 놓고 간다
    // appear = 해녀 둘레 나타나는 거리 (몬스터처럼 멀리 아무 자리), speed = 다가오는 빠르기, stopAt = 해녀 둘레 몇 m 안에 들어오면 그 자리에 멈춰 선물을 놓는가, linger = 멈춰 있는 시간, fade = 나타나고 사라지는 시간
    ghosts: {
      start: 120, firstEvery: 40, lastEvery: 2, childChance: 0.5,
      height: { adult: 1.6, child: 0.95 },
      appear: { min: 10, max: 15 }, stopAt: 5, speed: 2, linger: 1.2, fade: 0.8,
      // opacity = 속 진하기, rimAlpha = 가장자리 진하기, lowFade = 키의 이만큼 아래쪽은 발치로 갈수록 흐려진다
      opacity: 0.22, rimAlpha: 0.55, lowFade: 0.45, color: 0x8fb4ff, rim: 0xffd27a,
      // 선물 (gifts.js): 해녀가 pickup m 안에 오면 먹는다. 먹을 때까지 사라지지 않는다
      //   지슬 = 최대 체력의 heal 만큼 회복 / 금빛 구슬 = 셋 중 하나: shield 초 무적, power.sec 초 무기 파워 × power.mul, stun 초 모든 적 기절
      gifts: { pickup: 0.9, heal: 0.5, shield: 5, power: { sec: 10, mul: 1.5 }, stun: 3 },
    },
  },
  // 2챕터 폭포 동굴 (cave-map.js, cave-rules.js). 남북으로 길쭉한 타원 바닥 — 넓이는 1챕터 맵의 약 40%
  // halfW·halfD = 동서·남북 반지름, entrance = 남쪽 입구 너비(각도), wall = 벽 높이(남·옆·북 — 남쪽은 카메라를 가리지 않게 낮게)
  cave: {
    halfW: 15.5, halfD: 31, cell: 0.5, seed: 4303, entrance: 0.55, startIn: 2.5, // startIn = 입구에서 이만큼 안쪽에서 시작
    wall: { south: 2.2, side: 6, north: 9 },
    // 해녀 횃불: 동굴은 어둡고 해녀 둘레만 밝다. 밝은 둘레는 처음 radius.start 에서 1분마다 perMinute 씩 넓어져
    // 7분(마지막 용들이 나올 때)이면 max 로 동굴 어디에 서 있어도 끝까지 닿는다: 7 + 7 × 9 = 70
    torch: { intensity: 6, radius: { start: 7, perMinute: 9, max: 70 } },
    camellias: 30, petals: 20, moss: 14, // 동백꽃은 벽 둘레를 따라 듬성듬성, 꽃잎은 바닥에 조금. 동굴엔 불턱이 없다
  },
  // 소리 (sound.js). 파일은 public/audio/ — 원본 팩에서 고르는 표는 tools/make-audio.mjs (npm run audio)
  // volume = 종류별 전체 음량(0~1). 효과음마다 volume = 그 소리 음량,
  // gap = 같은 소리를 다시 내기까지 최소 초 (적이 한꺼번에 쓰러질 때 소리가 수십 겹 쌓이지 않게)
  audio: {
    volume: { music: 0.4, ambient: 0.2, sfx: 0.7 },
    fade: 1.2, // 음악을 바꿀 때 줄였다 키우는 초
    // 장면 → 배경 음악. 시작 화면·만화(이어도사나) / 1챕터 / 보스·용 / 2챕터 동굴 / 1챕터 승리 / 2챕터 엔딩·크레딧(서우제소리)
    tracks: { start: "start", field: "field", boss: "boss", cave: "cave", ending: "ending", finale: "finale" },
    // 챕터 → 배경 소리 (1챕터 바닷가 파도, 2챕터 동굴 물방울)
    ambients: { 1: "sea", 2: "cave" },
    sfx: {
      click: { volume: 0.6, gap: 0.05 }, // 버튼
      book: { volume: 0.7, gap: 0.2 }, // 무기 도감 열기
      pause: { volume: 0.6, gap: 0.1 },
      stage: { volume: 0.6, gap: 1 }, // 게임·스테이지 시작
      throw: { volume: 0.2, gap: 0.25 }, // 소라 던지기 (아주 잦아서 작게)
      kill: { volume: 0.35, gap: 0.07 }, // 적이 쓰러짐
      clam: { volume: 0.3, gap: 0.06 }, // 조개 줍기
      levelup: { volume: 0.7, gap: 0.5 },
      pick: { volume: 0.6, gap: 0.1 }, // 레벨업 카드 고름
      cat: { volume: 0.8, gap: 0.5 }, // 길고양이 카드를 고르면 야옹
      hurt: { volume: 0.5, gap: 0.3 }, // 해녀가 맞음
      boss: { volume: 0.8, gap: 1 }, // 보스·용·정예 등장
      bossdown: { volume: 0.8, gap: 1 }, // 보스 처치
      heal: { volume: 0.7, gap: 0.3 }, // 군고구마·지슬
      buff: { volume: 0.7, gap: 0.3 }, // 원혼의 금빛 구슬 (무적·파워)
      stun: { volume: 0.7, gap: 0.3 }, // 원혼의 금빛 구슬 (모두 얼어붙음)
      win: { volume: 0.8, gap: 1 },
      lose: { volume: 0.8, gap: 1 },
    },
  },
  // 마지막 보스를 잡은 뒤 엔딩: 해녀를 가까이 비추고 춤 + 폭죽, resultDelay 초 뒤 결과 화면
  ending: {
    resultDelay: 5,
    // 카메라: 해녀 앞 back 만큼, height 높이에서 lookY 를 본다 (살짝 올려다봐서 뒤 하늘의 폭죽이 보이게).
    // 좌우로 orbit 라디안만큼 천천히 돈다
    camera: { back: 3.6, height: 1.1, lookY: 1.5, orbit: 0.45, orbitSpeed: 0.5, ease: 2.5 },
    fireworks: {
      every: 0.5, // 평균 몇 초마다 하나 쏘나
      rise: 0.9, // 솟아오르는 시간
      height: [3.5, 5], // 터지는 높이 (해녀 발 기준)
      behind: 4, // 해녀 뒤로 이만큼 떨어진 곳부터 (카메라는 해녀 앞에 있다)
      spread: 4, // 좌우·뒤로 얼마나 넓게
      count: 80, // 한 번 터질 때 불꽃 조각 수
      speed: 3,
      gravity: 1.8,
      life: 1.6,
      size: 0.6,
      colors: [0xff3b3b, 0xffb000, 0x1f7be0, 0x2fbf4a, 0xe03bc4, 0x8a4dff],
    },
  },
  // 해안가 불턱 셋 (bulteok.js). 둥근 돌담에 입구는 한쪽(door: 각도, +z=남쪽이 0, 동쪽 π/2, 서쪽 -π/2)
  bulteok: {
    radius: 2.4, // 돌담 반지름
    wall: 0.5, // 돌담 두께 (이만큼은 걸을 수 없다)
    gap: 1.2, // 입구 너비 (각도)
    around: 1.5, // 적이 담을 돌아갈 때 담에서 떨어지는 거리
    passBy: 1.9, // 적이 입구에서 이만큼 가까우면 해녀에게 곧장
    spots: [
      { x: -15, z: -21.5, door: -Math.PI / 2 }, // 서쪽 불턱: 입구가 서쪽
      { x: 0, z: -21.5, door: 0 }, // 가운데 불턱: 입구가 남쪽(풀밭 쪽)
      { x: 15, z: -21.5, door: Math.PI / 2 }, // 동쪽 불턱: 입구가 동쪽
    ],
    // 모닥불에 구워지는 군고구마. first 초 뒤 처음, 먹으면 every 초 뒤 다시. 최대 체력의 ratio 만큼 회복
    heal: { first: 10, every: 25, ratio: 0.5, pickup: 0.7, offset: 0.9 },
  },
};
