# Vercel 배포 안내

이 저장소는 Vite 프런트엔드와 FastAPI 폰트 작업기를 하나의 Vercel Services 프로젝트로 배포합니다. 프로젝트 루트의 `vercel.json`이 두 서비스를 구성하고 `/api/*` 요청을 FastAPI로 연결합니다.

## 1. Vercel 프로젝트 설정

- 저장소 루트: `.`
- Application Preset: `Services`
- 별도의 Build Command, Output Directory, Root Directory는 입력하지 않습니다.

## 2. 환경 변수

Vercel 프로젝트의 Settings → Environment Variables에 아래 네 값을 추가합니다.

| 이름 | 용도 |
| --- | --- |
| `VITE_SUPABASE_URL` | 브라우저에서 사용할 Supabase 프로젝트 URL |
| `VITE_SUPABASE_ANON_KEY` | 브라우저에서 사용할 Supabase publishable key(또는 기존 anon key) |
| `SUPABASE_URL` | FastAPI 작업기가 사용할 Supabase 프로젝트 URL |
| `SUPABASE_SECRET_KEY` | FastAPI 작업기 전용 secret key |

`SUPABASE_SECRET_KEY`에는 `VITE_` 접두사를 붙이지 않습니다. 브라우저 코드나 Git 저장소에 넣지 마세요. 기존 `SUPABASE_SERVICE_ROLE_KEY`도 호환되지만, 새 secret key 사용을 권장합니다.

환경 변수를 추가하거나 변경한 뒤에는 새 배포를 실행해야 합니다.

## 3. 확인 순서

1. 배포가 완료되면 `https://배포주소/api/health`를 엽니다.
2. `{"status":"ok","service":"fontmaru-font-worker"}`가 표시되는지 확인합니다.
3. 로그인 후 폰트 생성 페이지에서 작업을 시작합니다.
4. Vercel Logs에서 `font-worker` 서비스를 선택해 처리 상태를 확인합니다.

폰트 생성 한 건은 하나의 요청 안에서 처리됩니다. Hobby 플랜에서는 Fluid Compute 기준 최대 300초 안에 완료되어야 합니다. 이를 넘는 작업은 Vercel Queue나 Workflow 같은 지속 실행 방식으로 옮겨야 합니다.
