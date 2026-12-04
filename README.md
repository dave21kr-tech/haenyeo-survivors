# 할망 해녀 서바이벌

해녀 할망이 제주 들판에서 몰려오는 좀비와 싸우는 3D 서바이벌 웹게임.
three.js 로 브라우저에서 돌고, 같은 게임을 Flutter 앱(웹뷰)으로도 할 수 있습니다.

```
[웹 브라우저  three.js 게임] ─┐
                             ├─→ [/api/ranking  Vercel 함수] ──→ Supabase (rankings 표)
[app  Flutter 웹뷰 (같은 게임)] ─┘
```

| 폴더 | 내용 |
|---|---|
| `src/` | 게임 코드 (three.js, ES 모듈 + import map — 빌드 도구 없음) |
| `src/weapons/` | 무기 7종 |
| `public/` | 3D 모델(`models/`), 첫 화면 4컷 만화(`story/`) |
| `api/` | 랭킹 서버 함수 (`ranking.js`, Vercel) |
| `app/` | 안드로이드 앱 (Flutter — 게임을 앱 안의 작은 서버로 띄워 웹뷰로 보여 줌) |
| `tests/` | 규칙(순수 함수) 단위 테스트 |
| `tools/` | 미리보기 서버, 해녀 모델 만들기, 앱·배포용 파일 복사 |
| `docs/` | 문서 (아래 "문서" 표) |

## 배포 주소

- 웹 게임: <https://haenyeo-survivors.vercel.app>

## 게임 방법

- **걷기**: WASD · 방향키 · 화면 끌기. 무기는 저절로 씁니다.
- **레벨 업**: 좀비가 떨군 조개를 모으면 카드 3장 중 하나를 고릅니다. 무기는 3종류까지, 무기마다 5단계까지 오르고 5단계에서는 이름과 공격 방식이 바뀝니다(카드가 빛남).
- **스테이지**: 5스테이지. 스테이지마다 2분 뒤 보스가 나오고, 보스를 잡으면 다음 스테이지로 갑니다. 마지막 보스를 잡으면 해녀가 춤을 추고 폭죽이 터집니다.
- **불턱**: 해안가 돌담 쉼터에서 군고구마를 먹으면 체력을 회복합니다.
- **일시정지**: ⏸ 버튼 · P · Esc. 마우스 휠 · 두 손가락으로 시야를 넓히고 좁힙니다.
- **랭킹**: 게임이 끝나면 이름을 적어 등록하고 "🏆 랭킹 보기"로 점수 높은 순 50명을 봅니다.

### 무기와 능력

| 무기 | 1~4단계 | 5단계 |
|---|---|---|
| 🍊 미깡 | 가까운 적부터 귤 던지기 | 파치 미깡 (여러 개씩 아주 빠르게) |
| 🐙 물꾸럭 | 해녀 둘레를 휘두르는 문어 (적의 침·탄막도 막음) | 파란고리문어 (쉬지 않고 돎) |
| 🥕 홍당무 | 바라보는 쪽으로 부채꼴, 꿰뚫기 | 구좌 햇 홍당무 (사방으로) |
| 🐖 똥돼지 | 돌아다니며 똥을 싸 적을 느리게 함 | 흑도새기 (커지고 클럽 조명) |
| ✴️ 구살 | 성게를 던져 박은 뒤 펑, 가시 8방향 | 왕구살 (가시 16개, 꿰뚫음) |
| 🗿 돌하르방 | 땅에서 솟아오르며 둘레 공격 | 돌하르방의 분노 (메테오 + 충격파) |
| 🐟 갈치 | 적과 적 사이를 튕기며 베기 | 은갈치 (더 많이, 더 멀리 튕김) |

| 능력 | 효과 |
|---|---|
| 💪 무기 파워 · ⚡ 공격 속도 · 🔍 투사체 크기 · ❤️ 최대 체력 | 고를 때마다 조금씩 오름 |
| 👟 이동 속도 | 10% → 10% → 3단계 🐎 **제주마** (말을 타고 50% 더 빨라짐) |
| 🐈 길고양이 | 한 번만 고름. 해녀 머리 위에 올라타 체력을 초당 1.5 채움 |

보스는 미스터 불 → 좀비 대장 → 바나나 괴물 → 붉은 사냥꾼 → 한라산 용 순서로 나옵니다.

## 문서

| 문서 | 내용 |
|---|---|
| [구조와 에셋](docs/architecture.md) | 한 프레임의 흐름, 파일 나눔, 3D 모델 목록과 만든 이·라이선스 |
| [랭킹](docs/ranking.md) | 랭킹 서버 함수, Supabase 표 만들기, 환경 변수 넣기 |
| [제주어 어휘](docs/jeju-words.md) | 게임 문구에 쓸 제주어 (출처: 제주학연구센터) |
| [앱](app/README.md) | Flutter 앱 껍데기 |

## 지키는 규칙

1. 게임 화면(`src/`)은 Supabase 를 직접 부르지 않고 **반드시 서버 함수(`/api/ranking`)를 거칩니다.**
2. **비밀 키는 Vercel 환경 변수와 로컬 `.env` 에만** 둡니다. `.env` 는 git 에 올라가지 않고, 새 변수는 `.env.example` 에 이름만 적습니다.
3. 난이도 숫자는 `src/config.js`, 화면 문구는 `src/brand.js` 한 곳에만 둡니다.
4. 계산 규칙은 three.js 없는 순수 함수로 빼서 `npm test` 로 확인합니다.

## 처음 실행하기

준비물: Node.js 22 이상 · (앱) Flutter 3.35 이상 · (랭킹) Supabase 프로젝트

### 1. 웹 게임

```bash
npm install
npm start            # http://localhost:5180
npm test             # 단위 테스트
```

- 주소 뒤에 `#debug` 를 붙이면 개발자 도구에서 `window.game` 으로 게임 상태를 볼 수 있습니다.
- 랭킹까지 쓰려면 `.env.example` 을 `.env` 로 복사해 값을 넣습니다 ([랭킹](docs/ranking.md)).
- 해녀 모델을 고쳤으면 `npm run model` 로 `public/models/haenyeo.glb` 를 다시 만듭니다. 미리보기: `/tools/preview.html`

### 2. 앱 (app)

```bash
npm run app:www      # 게임 파일을 app/assets/www 로 복사
cd app
flutter pub get
flutter run          # 에뮬레이터나 폰을 먼저 켜 둠
```

게임을 고친 뒤에는 `npm run app:www` 를 다시 해야 앱에 들어갑니다. 검사: `flutter analyze`, `flutter test`

### 3. 배포 (Vercel)

GitHub `main` 에 푸시하면 Vercel 이 `npm run build`(→ `dist/`)로 자동 배포합니다. 랭킹용 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 는 Vercel › Settings › Environment Variables 에 넣습니다.

## 쓰는 외부 서비스 (모두 무료 등급)

three.js · Supabase · Vercel · Sketchfab 등의 무료 3D 모델 (모델별 만든 이와 라이선스는 [docs/architecture.md](docs/architecture.md#에셋))
