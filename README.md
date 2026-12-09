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
| `api/` | 서버 함수 (Vercel) — 랭킹 `ranking.js`, 관리자 모드 밸런스 `balance.js` |
| `app/` | 안드로이드 앱 (Flutter — 게임을 앱 안의 작은 서버로 띄워 웹뷰로 보여 줌) |
| `tests/` | 규칙(순수 함수) 단위 테스트 |
| `tools/` | 미리보기 서버, 해녀 모델 만들기, 앱·배포용 파일 복사 |
| `docs/` | 문서 (아래 "문서" 표) |

## 제출물 — 영상 · 포트폴리오 · 배포 주소

최종 프로젝트에서 내는 묶음입니다. 파일은 [portfolio/](portfolio) 폴더에 있습니다.

| 번호 | 무엇 | 어디 |
|---|---|---|
| 1 | 기능 소개 영상 (2분 25초, 음성 해설 · 자막) | [portfolio/haenyeo_intro.mp4](portfolio/haenyeo_intro.mp4) |
| 2 | 포트폴리오 pptx (17장) | [portfolio/haenyeo_portfolio.pptx](portfolio/haenyeo_portfolio.pptx) |
| 3 | Vercel 배포 주소와 QR 코드 | 웹 게임 <https://haenyeo-survivors.vercel.app> · 랭킹 서버 <https://haenyeo-survivors.vercel.app/api/ranking> · [QR 그림](portfolio/qr-vercel.png) |
| 4 | 발표 PPT (표지 + 7장: 한 줄 소개 · 풀려는 문제 · 시연 화면 · 구조 · 내가 한 일 · 막힌 것과 해결 · 다음 계획) | [portfolio/해녀서바이벌.pptx](portfolio/해녀서바이벌.pptx) |
| 5 | 시연 영상 (3분 1초, 타입캐스트 음성 · 자막 — 발표 PPT 3번째 "시연 화면"에서 틀고, PPT 목차를 한 번씩 짚음) | [portfolio/demo/haenyeo_demo.mp4](portfolio/demo/haenyeo_demo.mp4) |

### 시연 영상 바로 보기

https://github.com/user-attachments/assets/844d6b09-7161-497e-881a-f5de026c6ec9

(README 에서는 720p 로 재생됩니다. 1080p 원본은 위 표의 5번 링크에서 받을 수 있습니다.)

<img src="portfolio/qr-vercel.png" alt="웹 게임으로 가는 QR 코드" width="180">

## 기획 의도 — "가장 제주다운 이야기로 만든 직관적인 액션"

제주 고유의 신화 · 해녀 문화 · 언어 · 특산물을 누구나 아는 로그라이트 액션 장르에 녹였습니다. 플레이하는 것만으로 제주의 색채와 문화를 자연스럽게 경험하도록 만들었습니다.

| 제주다움 | 게임에서 |
|---|---|
| 🌋 설화 | 설문대할망과 영등할망이 해저에 봉인한 어둠의 균열이 열려 좀비가 들이닥치고, 영등할망의 숨결을 이어받은 해녀 할망이 '숨비소리'의 힘으로 제주를 지킵니다. 시작 화면 4컷 만화로 봉인의 균열부터 해녀의 각성까지 보여 줍니다 |
| 🤿 해녀 문화 · 🍊 특산물 | 숫자만 오르는 무기가 아니라 미깡(귤) · 물꾸럭(문어) · 구살(성게) · 똥돼지 · 갈치 · 돌하르방을 저마다 다른 공격 방식으로 바꿨습니다 |
| 🗣️ 제주어 | 위기에도 주눅 들지 않는 할망의 배짱을 "아이고 메께라, 큰일 낫저!" 같은 말풍선 대사로 살렸습니다 ([제주어 어휘](docs/jeju-words.md)) |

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
| [관리자 모드](docs/admin.md) | `#admin` 밸런스 에디터 — 코드 없이 숫자·대사·카드·몬스터·4컷 만화를 고쳐 저장, Supabase 표 만들기 |
| [랭킹](docs/ranking.md) | 랭킹 서버 함수, Supabase 표 만들기, 환경 변수 넣기 |
| [제주어 어휘](docs/jeju-words.md) | 게임 문구에 쓸 제주어 (출처: 제주학연구센터) |
| [앱](app/README.md) | Flutter 앱 껍데기 |
| [체크리스트](docs/CHECKLIST.md) | 기능별 테스트·미리보기 확인 표 (✅ 확인 / ⏳ 아직) |
| [인수인계 2026-12-09](docs/handover-2026-12-09.md) | 2챕터 원혼·크레딧·민요 작업 내역과 남은 일 |

## 지키는 규칙

1. 게임 화면(`src/`)은 Supabase 를 직접 부르지 않고 **반드시 서버 함수(`/api/ranking`)를 거칩니다.**
2. **비밀 키는 Vercel 환경 변수와 로컬 `.env` 에만** 둡니다. `.env` 는 git 에 올라가지 않고, 새 변수는 `.env.example` 에 이름만 적습니다.
3. 난이도 숫자는 `src/config.js`, 화면 문구는 `src/brand.js` 한 곳에만 둡니다.
4. 계산 규칙은 three.js 없는 순수 함수로 빼서 `npm test` 로 확인합니다.

## 다시 열었을 때 실행하기 (튜토리얼)

오랜만에 이 프로젝트를 열었을 때 아래 순서대로 하면 됩니다.

### 0. 준비물 확인

| 도구 | 언제 필요 | 확인 명령 |
|---|---|---|
| Node.js 22 이상 | 웹 게임 (필수) | `node -v` |
| Git | 코드 받기·올리기 | `git --version` |
| Flutter 3.35 이상 + Android Studio(에뮬레이터) | 앱 | `flutter doctor` |
| Supabase 프로젝트 | 랭킹 (없어도 게임은 됨) | — |

폴더는 `C:\work\jeju\haenyeo-survivors` 처럼 **영문 경로**에 두세요. (한글 경로에서는 Flutter 빌드가 깨질 수 있어요)

### 1. 코드 받기

```bash
git clone https://github.com/dave21kr-tech/haenyeo-survivors.git
cd haenyeo-survivors
npm install          # three.js 하나만 설치됨
```

이미 받아 둔 폴더라면 `git pull` 로 최신으로 맞춥니다.

### 2. 웹 게임 켜기

```bash
npm start            # 브라우저에서 http://localhost:5180 열기
```

- 첫 화면 4컷 만화 → "게임 시작" → 방향키로 걸으면 됩니다.
- 빌드 도구가 없어서 `src/` 파일을 고치고 **브라우저를 새로 고침**하면 바로 반영됩니다.
- 주소 끝에 `#debug` 를 붙이면 개발자 도구(F12)에서 `window.game` 으로 게임 상태를 볼 수 있고, `B` 키로 보스를 바로 부를 수 있습니다.

### 3. 테스트

```bash
npm test             # 게임 규칙(순수 함수) 단위 테스트 — 모두 통과해야 함
```

### 4. 랭킹 쓰기 (선택)

1. `.env.example` 을 복사해 `.env` 를 만듭니다.
2. Supabase › Project Settings › API 에서 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 값을 넣습니다.
3. 표가 없다면 [랭킹 문서](docs/ranking.md)의 SQL 로 `rankings` 표를 만듭니다.
4. `npm start` 를 다시 켜면 결과 화면에서 랭킹 등록이 됩니다.

`.env` 는 git 에 올라가지 않습니다. 값이 없으면 랭킹만 "불러오지 못했어요"로 나오고 게임은 그대로 됩니다.

### 5. 앱 (app) 실행·빌드

```bash
npm run app:www                          # 게임 파일을 app/assets/www 로 복사 (게임을 고칠 때마다)
cd app
flutter pub get
flutter emulators                        # 만들어 둔 에뮬레이터 이름 보기
flutter emulators --launch <이름>         # 에뮬레이터 켜기 (또는 폰을 USB 로 연결)
flutter run                              # 앱 설치하고 실행
flutter build apk --debug                # APK 파일만 만들기 → build/app/outputs/flutter-apk/
```

검사: `flutter analyze`, `flutter test`

### 6. 해녀 모델을 고쳤을 때

`npm run model` 로 `public/models/haenyeo.glb` 를 다시 만듭니다. 미리보기: <http://localhost:5180/tools/preview.html>

### 7. 배포 (Vercel)

GitHub `main` 에 푸시하면 Vercel 이 `npm run build`(→ `dist/`)로 자동 배포합니다. 랭킹용 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 는 Vercel › Settings › Environment Variables 에 넣습니다.

### 자주 막히는 곳

| 증상 | 해결 |
|---|---|
| 해녀 모델을 불러오지 못했어요 | 파일을 더블클릭해 열지 말고 `npm start` 로 연 주소에서 실행 |
| 5180 포트가 이미 쓰는 중 | 켜 둔 다른 `npm start` 창을 닫고 다시 실행 |
| 앱에 고친 내용이 안 보임 | `npm run app:www` 를 다시 하고 `flutter run` |
| 랭킹이 안 됨 | `.env` 의 두 값 확인 · 배포는 Vercel 환경 변수 확인 |

## VS Code 에서 작업하기

1. VS Code 에서 **이 저장소 폴더 하나**를 엽니다. (`파일 > 폴더 열기`)
2. `터미널 > 새 터미널` 을 열고 `npm start` → <http://localhost:5180> 을 브라우저로 엽니다.
3. `src/` 를 고치고 저장한 뒤 브라우저를 새로 고침하면 바로 바뀝니다. 고친 뒤에는 `npm test`.
4. 앱은 `app/` 폴더에서 `flutter run` (에뮬레이터를 먼저 켜 둠).

## 배포 점검 — 랭킹 서버와 DB 가 정말 연결됐는지

단위 테스트(`npm test`)는 화면 없이 규칙만 보고, 배포 점검은 **올라간 서버를 실제로 불러** Supabase 까지 다녀온 결과를 봅니다.

```bash
curl https://haenyeo-survivors.vercel.app/api/ranking     # {"rows":[...]} 가 오면 DB 까지 연결된 것
curl http://localhost:5180/api/ranking                    # 로컬 (npm start). .env 가 없으면 "랭킹 서버가 아직 준비되지 않았어요"
```

`rows` 대신 오류가 오면 Vercel › Settings › Environment Variables 의 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 를 확인하고 다시 배포합니다.

## 내 주제로 바꾸기 — 세 가지만

| 바꾸는 것 | 고치는 파일 |
|---|---|
| ① 난이도 · 숫자 | `src/config.js` (해녀 속도·체력, 좀비, 스테이지·보스 시간, 무기 숫자) |
| ② 문구 · 이름 · 대사 | `src/brand.js` (게임 이름, 4컷 나레이션, 카드 이름·설명, 제주어 대사, 보스 이름) |
| ③ 무기 더하기 | `src/weapons/` 에 무기 파일 → `src/weapons/index.js` 에 연결 → `src/upgrades.js` 의 `WEAPONS` 와 `config.js` · `brand.js` 에 같은 id 로 추가 |

3D 모델을 바꾸려면 `public/models/` 에 넣고 `src/assets.js` 의 경로를 고친 뒤, 만든 이와 라이선스를 [docs/architecture.md](docs/architecture.md#에셋) 표에 적습니다.

## 쓰는 외부 서비스 (모두 무료 등급)

three.js · Supabase · Vercel · Sketchfab 등의 무료 3D 모델 (모델별 만든 이와 라이선스는 [docs/architecture.md](docs/architecture.md#에셋))
