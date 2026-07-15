import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .config import Settings
from .local_endpoint import LocalFontRequest, LocalFontResponse, generate_local_font
from .worker import FontWorker


@asynccontextmanager
async def lifespan(app: FastAPI):
    worker = FontWorker(Settings())
    app.state.worker = worker

    if os.getenv("VERCEL"):
        yield
        return

    task = asyncio.create_task(worker.run())
    try:
        yield
    finally:
        task.cancel()


app = FastAPI(title="Fontmaru Font Worker", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class JobWakeRequest(BaseModel):
    job_id: str


def authenticated_user_id(request: Request, worker: FontWorker) -> str:
    authorization = request.headers.get("authorization", "")
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "로그인이 필요합니다.")

    try:
        response = worker.db.auth.get_user(authorization.removeprefix("Bearer ").strip())
        user = response.user
    except Exception as error:
        raise HTTPException(401, "로그인 정보가 올바르지 않습니다.") from error

    if not user:
        raise HTTPException(401, "로그인 정보가 올바르지 않습니다.")
    return str(user.id)


@app.get("/health")
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "fontmaru-font-worker"}


@app.post("/v1/jobs/process")
@app.post("/api/v1/jobs/process")
async def process_job(payload: JobWakeRequest, request: Request):
    worker: FontWorker = request.app.state.worker
    user_id = authenticated_user_id(request, worker)

    rows = await asyncio.to_thread(
        lambda: worker.db.table("font_generation_jobs")
        .select("id,user_id,status")
        .eq("id", payload.job_id)
        .limit(1)
        .execute()
        .data
    )
    if not rows or str(rows[0]["user_id"]) != user_id:
        raise HTTPException(404, "생성 작업을 찾을 수 없습니다.")

    job = await asyncio.to_thread(worker.claim_next, payload.job_id)
    if not job:
        return {
            "started": False,
            "job_id": payload.job_id,
            "message": "이미 처리 중이거나 대기 중인 작업이 아닙니다.",
        }

    await asyncio.to_thread(worker.process, job)
    return {"started": True, "job_id": payload.job_id}


@app.post("/v1/generate-font", response_model=LocalFontResponse)
def local_generate(payload: LocalFontRequest, request: Request):
    if request.client and request.client.host not in {"127.0.0.1", "::1", "localhost"}:
        raise HTTPException(403, "로컬 요청만 허용합니다.")
    try:
        return generate_local_font(payload, Path(Settings().local_base_font_path))
    except FileNotFoundError as error:
        raise HTTPException(503, str(error)) from error
