# 랭킹

게임이 끝나면(쓰러지거나 5스테이지를 모두 깨면) 결과 화면에서 이름을 적어 랭킹에 올리고, "🏆 랭킹 보기"로 점수 높은 순 50명을 본다.

```
게임 화면 (src/ranking.js)  →  /api/ranking (api/ranking.js, Vercel 함수)  →  Supabase rankings 표
```

- 게임 화면은 Supabase 를 직접 부르지 않는다. 비밀 키는 서버 함수만 쓴다.
- 앱(app/)은 게임을 앱 안의 작은 서버로 띄우므로 배포 주소(`https://haenyeo-survivors.vercel.app/api/ranking`)로 보낸다.
- 검사 규칙(이름 1~12자, 점수·스테이지 범위)은 `src/ranking-rules.js` 하나를 서버와 화면이 같이 쓴다.
- 점수는 게임(브라우저)이 보내는 값이라 마음먹으면 꾸며 보낼 수 있다. 말이 안 되는 값만 막는다.
- 같은 점수면 먼저 등록한 사람이 앞선다.

## 처음 한 번: Supabase 준비

1. [supabase.com](https://supabase.com) 에서 프로젝트를 만든다 (무료).
2. SQL Editor 에서 아래를 실행한다.

```sql
create table public.rankings (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 12),
  score integer not null check (score >= 0),
  stage integer not null check (stage between 1 and 5),
  time integer not null check (time >= 0),
  kills integer not null check (kills >= 0),
  won boolean not null default false,
  created_at timestamptz not null default now()
);

-- 정책(policy)을 만들지 않으므로 공개 키(anon)로는 읽지도 쓰지도 못한다. 서버 함수만 비밀 키로 접근한다
alter table public.rankings enable row level security;

create index rankings_score_idx on public.rankings (score desc, id);

-- 새 표에 서버용 권한이 자동으로 붙지 않는 프로젝트가 있다 (없으면 "Supabase 403 42501")
grant select, insert on table public.rankings to service_role;
```

- 주소(`SUPABASE_URL`)는 `https://xxxx.supabase.co` 까지만. 끝에 `/rest/v1` 을 붙여도 서버가 떼어 내지만 붙이지 않는 게 좋다.
- 연결이 안 되면 랭킹 화면에 원인이 함께 나온다: `(Supabase 401)` 키가 틀림, `(Supabase 403 42501)` 위 grant 를 안 함, `(Supabase 404 PGRST205)` 표가 없음.

3. Project Settings › API 에서 두 값을 찾는다.
   - Project URL → `SUPABASE_URL`
   - 비밀 키 (`sb_secret_...` 또는 예전 `service_role` 키) → `SUPABASE_SERVICE_ROLE_KEY` (절대 게임 코드·문서·커밋에 적지 않는다)

## 키 넣기

- **배포(Vercel)**: 프로젝트 › Settings › Environment Variables 에 위 두 이름으로 넣고 다시 배포한다.
- **로컬 미리보기(`npm start`)**: `.env.example` 을 `.env` 로 복사해 값을 넣는다. `.env` 는 git 에 올라가지 않고, 미리보기 서버도 점(.)으로 시작하는 파일은 내주지 않는다.

키가 없으면 서버는 503 "랭킹 서버가 아직 준비되지 않았어요"로 답하고, 게임은 그 문구를 보여 줄 뿐 멈추지 않는다.
