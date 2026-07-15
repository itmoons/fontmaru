# Fontmaru

React + TypeScript + Supabase 기반 개인 손글씨 폰트 제작 MVP입니다.

## Frontend

```bash
copy .env.example .env
npm install
npm run dev
```

Supabase CLI 사용 시 마이그레이션과 Edge Function을 적용합니다.

```bash
supabase db push
supabase functions deploy create-font-job --no-verify-jwt=false
supabase functions deploy retry-font-job --no-verify-jwt=false
```

## Worker

```bash
cd services/font-worker
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt
copy .env.example .env
.venv/Scripts/uvicorn app.main:app --reload --port 8080
```

`SUPABASE_SERVICE_ROLE_KEY`는 Worker 환경에만 설정하며 `VITE_` 접두사를 붙이거나 프론트엔드에 노출하지 않습니다. 실제 11,172자 생성은 `AIGlyphGenerationEngine` 어댑터에 모델 엔드포인트를 연결해야 합니다. 연결 전 작업은 명확하게 실패 상태가 됩니다.
