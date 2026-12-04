# 할망 해녀 서바이벌 — 전체 구조

서버 없이 브라우저에서만 도는 three.js 게임입니다. 빌드 도구 없이 ES 모듈과 import map 으로 씁니다.

## 한 프레임의 흐름

```
입력(input) → 해녀 이동(player) → 적 이동(enemies) → 무기 발사·명중(weapons/projectiles)
           → 경험치·레벨업(progress) → 스테이지·보스 시간(stage) → 화면 정보(hud) → 그리기
```

## 파일 나눔

| 층 | 파일 | 하는 일 |
|---|---|---|
| 규칙(순수 함수) | `src/logic.js`, `src/grid.js`, `src/retarget.js`, `src/upgrades.js`, `src/stage.js` | three.js 없이 계산만. `npm test` 로 확인 |
| 숫자 | `src/config.js` | 속도·체력·간격 등 난이도 숫자는 여기만 |
| 문구 | `src/brand.js` | 게임 이름, 화면 글 |
| 에셋 | `src/assets.js` | GLB 불러오기, 진행률 |
| 맵 | `src/jeju-map.js`, `src/jeju-props.js` | 제주 들판(둥근 평지 + 돌담 + 바깥 풍경)과 걸을 수 있는 땅 격자 |
| 해녀 | `src/player.js` | 부위별 동작 섞기(걷기·서기·던지기·맞기) |
| 적 | `src/zombie-kit.js`, `src/boss-kit.js`, `src/enemies.js` | 좀비·보스 5종 모양과 동작, 무리 관리 |
| 무기 | `src/projectiles.js`(기본 공격 소라), `src/weapons/`(귤·문어·당근·흑돼지·성게·돌하르방·갈치) | 발사체 비행과 명중 |
| 경험치 | `src/clams.js`, `src/levelup.js` | 조개 떨어뜨리기·줍기, 레벨업 카드 화면 |
| 첫 화면 | `src/story.js`, `public/story/` | 4컷 만화 이야기 (한 컷씩 넘기기 → 게임 시작). 그림은 `cut1~4.jpg` |
| 엔딩 | `src/fireworks.js`, `src/player.js`(`dance`) | 마지막 보스를 잡으면 남은 적이 쓰러지고, 카메라가 해녀 앞으로 다가가 춤(팔·몸통을 코드로 흔듦)과 폭죽을 보여 준 뒤 결과 화면. 숫자는 `GAME.ending` |
| 일시정지 | `src/pause.js` | ⏸ 버튼·P·Esc 로 멈추고 상태창(체력·레벨·스테이지·기록, 무기 레벨, 능력)을 띄운다. 계속하기 / 처음부터 |
| 랭킹 | `src/ranking.js`, `src/ranking-rules.js`, `api/ranking.js` | 결과 화면에서 이름 등록, 랭킹 화면. 서버 함수가 Supabase 에 저장 (docs/ranking.md) |
| 조립 | `src/main.js` | 위 것들을 이어 붙이고 매 프레임 돌리기 |
| 화면 정보 | `index.html`, `src/style.css`, `src/hud.js`, `src/minimap.js` | 체력·경험치, 스테이지·보스까지 남은 시간·처치·점수, 보스 체력, 미니맵, 결과 화면 |

## 에셋

| 쓰임 | 파일 | 메모 |
|---|---|---|
| 해녀 | `haenyeo.glb` | 직접 만든 모델 (`tools/make-haenyeo.mjs`) |
| 좀비 | `polyart_zombies_with_animations_free_pack.glb` | 10종. 걷는 동작은 7번 좀비 것을 모두에게 옮겨 씀 |
| 보스 1 미스터 불 | `boss/1mr.bull.glb` | 든 동작(기어 오기)을 제자리 걸음으로 바꿔 씀 |
| 보스 2 좀비 대장 | `boss/2boss_low_poly.glb` | 동작이 없어 코드로 팔·다리·허리 뼈를 흔든다 |
| 보스 3 바나나 괴물 | `boss/3low-poly_banana-monster.glb` | 뼈가 없어 몸 전체를 뒤뚱뒤뚱 |
| 보스 4 붉은 사냥꾼 | `boss/4low_poly_scp-939.glb` | 동작이 없어 몸 전체를 뒤뚱뒤뚱. SCP-939 원작은 CC BY-SA 3.0 이라 배포할 때 출처 표기 필요 |
| 보스 5 한라산 용 | `boss/5low-poly_dragon.glb` | 든 Attack 동작. 옛 재질 방식이라 색 그림을 불러올 때 직접 붙인다(`assets.js`) |
| 몬스터 부엉이 (2~) | `monster/2fast_owl.glb` | 체력 아주 낮고(좀비의 0.3배) 작고 빠름. 동작이 없어 뒤뚱. 금속 재질이라 까맣게 나와 금속성을 끈다(`matte`) |
| 몬스터 골렘 (3~) | `monster/3tank_golem.glb` | 체력 많고 느림. Walk 동작 |
| 몬스터 침 뱉는 벌레 (4~) | `monster/4range_reptisect.glb` | 6m 앞에서 멈춰 침을 뱉는다(`enemy-shots.js`). 움직이면 피할 수 있다 |
| 몬스터 고릴라 (5~) | `monster/5fast_and_tank_gorillish_-_animated.glb` | 빠르고 단단함. RUN 동작 |
| 돌하르방 | `hareubang.glb` | 키 2.2m 로 맞춰 돌담 밖에 |
| 야자나무 | `palm_a.glb` | 돌담 밖 해변 (Low Poly Nature Biomes 무료 샘플) |
| 바위·덤불 | `low_poly_nature.glb` | `Stone01~06`, `bush01~03` 조각을 이름으로 떼어 씀 |
| 귤 무기 | `low-poly_stylized_fruits_collection.glb` | `Orange` 조각만 떼어 씀 |
| 당근 무기 | `low-poly_veges.glb` | `pSphere2` 조각 + 코드로 만든 잎. 뾰족한 끝을 계산해 날아가는 쪽으로 돌림 |
| 문어 무기 | (코드로 만듦) | `src/weapons/models.js` 의 `makeOctopus` |
| 흑돼지 무기 | `origami_animals_pack.glb` | `Cube` 조각(분홍 돼지)을 검은 회색으로 칠해 씀. 똥·클럽 조명은 코드로 만듦 |
| 성게 무기 | (코드로 만듦) | `makeUrchin`(몸+가시 30개), 가시 투사체 `makeSpike` |
| 돌하르방 무기 | `hareubang.glb` | 맵에 서 있는 돌하르방과 같은 모델. 메테오 불꼬리·그림자·충격파 고리는 코드로 만듦 |
| 갈치 무기 | (코드로 만듦) | `makeGalchi`(납작한 은빛 몸), 번개 자국 `makeStreak` |
| 길고양이 (패시브) | `famous_standing_cat_xd.glb` | 뼈대 동작 모델 그대로 한 마리. 만든 이: OldTÜRK34 (Sketchfab, Sketchfab Standard 라이선스) |
| 제주마 (이동 속도 3단계) | `horse_run.glb` | 모양 변형(morph) 달리기 동작 모델 한 마리. 걸을 때만 다리가 움직임. 만든 이: [NewGameDeveloper](https://sketchfab.com/NewGameDeveloper) (Sketchfab, CC Attribution 라이선스 — 만든 이 이름을 밝혀야 함) |

맵 모양은 코드로 직접 만듭니다. 걸을 수 있는 곳은 위(북쪽)가 바닷물에 잘린 동그라미입니다.
남쪽은 풀밭, 북쪽은 물가까지 걸어 들어갈 수 있는 검은 모래 해변이고, 둥근 쪽 둘레만 현무암 돌담이 두릅니다.
안쪽엔 막히는 것이 없어 좀비가 걸리지 않고, 야자나무·돌하르방·귤밭·오름·등대는 돌담 밖과 바다에만 둡니다.

내려받은 에셋은 Sketchfab Standard 라이선스입니다. 다른 게임의 캐릭터·맵을 옮긴 에셋(`wuhu_island…`, `animal_crossing…octopus`, `half-life_scientists`)은 그 게임 회사의 것이라 쓰지 않습니다.

## 단계

1. 맵·해녀·좀비·보스 불러오기, 이동, 기본 공격(소라 던지기) ✅
2. 무기(귤·문어·당근), 경험치 조개, 레벨업(8개 중 3개 고르기) ✅
3. 스테이지(2분마다 보스, 5스테이지), 점수, 승리·패배, 결과 화면(빌드 요약) ✅
4. **미니맵(해녀·보스·좀비·주요 지형), 화면 정보 다듬기** ← 지금

### 무기와 레벨업

- 기본 공격 소라 던지기는 처음부터 있고, 무기는 레벨업에서 얻어 **함께** 씁니다.
- 귤: 빠른 공격속도. 가까운 적에게 곧게 연달아 던집니다.
- 문어: 주변 휘두르기. 해녀 둘레를 한 바퀴 돌며 닿는 적을 모두 칩니다.
- 당근: 일직선 관통. 바라보는 쪽으로 날아가 줄줄이 꿰뚫습니다.
- 같은 무기를 또 고르면 한 번에 쓰는 수가 늘어납니다(귤은 다른 적을, 문어는 둘레에 나눠 서고, 당근은 부채꼴).
- 무기 최고 레벨은 5(`config.js` 의 `weaponMaxLevel`)입니다. 5가 되는 카드는 금빛으로 빛나고, 고르면 공격 방식이 바뀝니다. 그 뒤로 그 무기는 선택지에 나오지 않습니다.
  - 파치 미깡: 0.1초마다 3알씩, 한 알 피해는 4로 낮아짐
  - 구좌 햇 홍당무: 사방으로 16개를 한꺼번에
  - 파란고리문어: 문어 넷이 쉬지 않고 돌며, 같은 적은 0.6초마다 다시 맞음
- 좀비를 쓰러뜨리면 조개 1개(보스 12개). 조개를 모아 경험치가 차면 게임이 멈추고 카드 3장이 뜹니다.
- 첫 레벨업은 무기 7개(귤·문어·당근·흑돼지·성게·돌하르방·갈치) 중 무작위 3개. 그 뒤로는 무기 7개 + 강화 5개(무기 파워·이동 속도·투사체 크기·최대 체력·공격 속도) + 패시브(길고양이: 따라다니며 초당 체력 +1.5, 한 번만) 중 무작위 3개입니다. 무기는 한 판에 3종류까지(`GAME.maxWeapons`)만 가질 수 있어서, 3종류를 얻은 뒤에는 새 무기가 선택지에 나오지 않습니다.
- 고른 것은 `upgrades.js` 의 `applyChoice` 가 새 "빌드"로 만들고 바로 반영됩니다. 오르는 양은 `config.js` 의 `upgrade`, 무기 숫자는 `weapons` 에 있습니다.

### 스테이지와 점수

- 스테이지가 시작하고 2분(`stage.bossAt`)이 지나면 그 스테이지 보스가 나옵니다. 보스를 잡으면 다음 스테이지가 처음부터 시작합니다.
- 다섯째 보스를 잡으면 승리, 체력이 0 이 되면 패배입니다. 보스를 못 잡으면 다음 보스는 나오지 않습니다.
- 스테이지마다 좀비 체력 +30%, 좀비가 8% 더 자주 나옵니다. 보스와 싸우는 동안은 좀비가 덜 나옵니다.
- 점수 = 버틴 초 × 10 + 좀비 × 10 + 보스 × 1000 (`config.js` 의 `score`).
- 결과 화면에 버틴 시간, 처치 수, 점수, 빌드(가진 무기 수와 오른 능력)를 보여 줍니다.

### 화면 정보와 미니맵

- 왼쪽 위: 체력(숫자), 경험치(레벨), 알약 다섯 개(스테이지 · 보스까지 남은 시간 · 처치 · 점수 · 시간). 보스가 10초 안에 나오거나 싸우는 중이면 보스 알약이 빨개집니다. 도움말은 처음 12초만 보입니다.
- 오른쪽 위 미니맵: 바다·검은 모래 해변·풀밭·돌담, 돌하르방(회색)·등대(빨강), 좀비(작은 점), 보스(두근거리는 빨간 원), 해녀(바라보는 쪽을 가리키는 주황 세모). 북쪽이 위라서 화면과 방향이 같습니다.
- 땅 모양은 처음에 한 번만 그려 두고, 매 프레임 점만 덧그립니다.
- 폭 640px 이하(폰)에서는 미니맵을 줄이고 보스 체력 막대를 화면 아래로 내립니다.

## 보스 패턴 (boss-patterns.js)

보스는 every 초 동안 걸어오다가 자기 패턴 중 하나를 쓴다(같은 패턴은 연달아 쓰지 않는다). 패턴을 쓰는 동안은 걸어오지 않는다(`hold`).

| 패턴 | 하는 일 | 쓰는 보스 |
|---|---|---|
| charge 돌진 | 붉은 경고선이 1초 동안 차오른 뒤 그 선을 따라 돌진 | 1, 4, 5 |
| crack 해저 균열 | 해녀 자리와 둘레에 경고 원 3개 → 1.5초 뒤 폭발 | 3, 5 |
| fan 부채꼴 탄막 | 해녀 쪽으로 7발씩 3번 | 2, 5 |
| ring 원형 탄막 | 사방으로 16발씩 2번(엇갈려서) | 4 |
| summon 부하 소환 | 둘레에 좀비·원거리 몬스터 4마리 | 4, 5 |

숫자는 `config.js` 의 `bossPatterns`, 보스별 목록은 `bosses[i].patterns`. 탄은 `enemy-shots.js` 가 함께 다룬다.

## 불턱 (bulteok.js, bulteok-rules.js)

해안가(풀밭 끝)에 둥근 현무암 돌담 쉼터 셋. 입구는 서·남·동으로 하나씩만 나 있다.

- 돌담은 걷기 격자 칸을 막아(`carveHut`) 해녀와 적 모두 입구로만 드나든다.
- 적은 길찾기가 없어서, 해녀와 적 중 하나만 안에 있으면 `steerTarget` 이 입구(또는 담 옆)를 거쳐 가게 한다. 그래서 안에 있으면 좀비가 입구로 몰린다 — 들어가는 위험.
- 모닥불 곁에 군고구마가 `heal.first` 초 뒤 처음, 먹으면 `heal.every` 초 뒤 다시 구워진다. 체력이 덜 찼을 때만 먹고 최대 체력의 50% 회복.
- 불턱 안에서는 적이 생겨나지 않는다. 적 탄과 보스 패턴은 담을 무시한다.
- 숫자는 `GAME.bulteok`, 미니맵에는 입구가 빈 주황 고리.

## 안드로이드 앱 (app/)

게임을 고치지 않고 Flutter 앱 안의 웹뷰로 그대로 띄운다.

- `npm run app:www` → `tools/build-app-www.mjs` 가 `index.html`, `src/`, 쓰는 모델(.glb), three.js 와 쓰는 addon 만 `app/assets/www/` 로 복사한다. (만들어지는 파일이라 git 에 올리지 않는다)
- `app/lib/game_server.dart` 가 앱 안에서 `http://localhost:8080` 작은 서버를 열어 그 파일들을 내준다.
  왜: 안드로이드 웹뷰는 `file://` 주소에서 ES 모듈(import map)을 막는다.
- `app/lib/game_page.dart` 는 `webview_flutter` 로 그 주소를 연다. 불러오는 중·오류(다시 시도) 화면이 있다.
- 평문 http 는 `res/xml/network_security_config.xml` 에서 localhost 에만 허용한다.
- 빌드 설정: Gradle 9.5.0, AGP 9.3.1, Kotlin 2.4.20, Java 17. (`flutter_inappwebview` 는 AGP 9 와 맞지 않아 쓰지 않는다)

실행:

```
npm run app:www
cd app
flutter run
```

## 웹 배포 (Vercel)

`vercel.json` 이 `npm run build` 로 `dist/` 를 만들고 그 폴더를 그대로 올린다. (앱용 복사 스크립트와 같은 것, 폴더만 다르다)
GitHub 의 main 에 푸시하면 Vercel 이 다시 배포한다.
