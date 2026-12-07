# 관리자 모드 (밸런스 에디터)

코드를 고치지 않고 게임 숫자·문구를 바꿔 저장하는 화면입니다. 저장한 값은 **모든 플레이어(웹·앱)가 다음 판부터** 씁니다.

- 여는 법: 게임 주소 끝에 `#admin` — 예) <https://haenyeo-survivors.vercel.app/#admin>
- 저장·그림 올리기 때만 관리자 비밀번호를 묻습니다 (브라우저 탭을 닫으면 잊음).
- 일반 플레이어 화면에는 관리자 버튼이 없습니다.

## 고칠 수 있는 것

| 탭 | 바꾸기 | 더하기 / 빼기 |
|---|---|---|
| 숫자 | `src/config.js` 의 숫자 (해녀·좀비·무기·보스·불턱·점수 …) | — |
| 스테이지 난이도 | 스테이지마다 적이 더 자주(%), 더 빠르게(%) | 칸 추가 · 마지막 칸 삭제 |
| 몬스터 출현 | 나오는 스테이지 · 나올 비율 · 체력 배율 · 빠르기 · 닿으면 피해 | 몬스터 삭제 · 다시 추가 (처음 설정으로) |
| 제주어 대사 | 보스 등장 · 싸울 때 · 맞았을 때 · 보스 처치 대사 | 대사 줄 추가 · 삭제 |
| 레벨업 카드 | 카드 이름 · 설명 · 최종 강화 이름 · 설명 | — |
| 4컷 만화 | 그림(올리기 또는 주소) · 나레이션 · 순서 | 컷 추가 · 삭제 |

코드와 묶인 것은 바꿀 수 없게 막아 두었습니다: 모델 방향·동작 이름, 지도, 스테이지 수(보스 수와 같음), 새 무기·새 몬스터 종류(3D 모델과 코드가 필요).

## 처음 한 번 준비 (Supabase · Vercel)

1. Supabase › SQL Editor 에서 실행:

```sql
-- 관리자 모드가 저장하는 덮어쓰기 값 (한 줄만 쓴다)
create table public.balance (
  id int primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- 화면(브라우저)이 직접 읽고 쓰지 못하게. 서버 함수(api/balance.js)는 비밀 키로 접속해 RLS 를 건너뛴다
alter table public.balance enable row level security;
-- 새 표에 서버용 권한이 자동으로 붙지 않는 프로젝트가 있다 (없으면 "Supabase 403 42501")
grant select, insert, update, delete on table public.balance to service_role;
```

2. 4컷 만화 그림은 Storage 의 `story` 통(공개)에 올라갑니다. 통이 없으면 처음 올릴 때 서버가 만듭니다.
3. Vercel › Settings › Environment Variables 에 `ADMIN_PASSWORD` 를 넣고 다시 배포합니다. (로컬은 `.env` 에 같은 이름)
   - 비워 두면 저장이 막힙니다(503). `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 는 랭킹과 같은 값을 씁니다.

## 어떻게 동작하나

```
index.html → src/boot.js ─ /api/balance (GET) 로 저장된 값을 받아 GAME·BRAND 를 덮어씀 (2.5초 안에 못 받으면 기본값)
                        ├─ #admin 이면 src/admin.js (에디터)
                        └─ 아니면   src/main.js  (게임)
에디터 💾 저장 → /api/balance (PUT, X-Admin-Password) → 검사(src/balance-rules.js 의 cleanBalance) → Supabase balance 표
```

- 저장하는 것은 **기본값과 달라진 곳만** 입니다. 그래서 나중에 `config.js` 의 기본값을 고쳐도, 관리자가 손대지 않은 값은 새 기본값을 따릅니다.
- 서버는 기본값에 있는 자리·같은 종류의 값만 받고, 글자의 `< >` 는 막습니다 (카드 설명은 화면에 HTML 로 그리므로).
- "🧹 기본값으로"는 저장된 줄을 지웁니다. 올린 그림 파일은 Storage 에 남습니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `src/boot.js` | 시작점. 밸런스를 먼저 덮어쓴 뒤 게임 또는 에디터를 연다 |
| `src/balance.js` | `/api/balance` 에서 불러와 덮어쓰기, 코드 기본값(`BASE`) 보관 |
| `src/balance-rules.js` | 차이 계산 · 덮어쓰기 · 검사 · 칸 더하기/빼기 (순수 함수, `tests/balance.test.js`) |
| `src/admin.js` | 에디터 화면 |
| `api/balance.js` | 서버 함수: 불러오기 · 저장 · 기본값으로 · 그림 올리기 (`tests/balance-api.test.js`) |
