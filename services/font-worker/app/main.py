import asyncio
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI,HTTPException,Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from .config import Settings
from .worker import FontWorker
from .local_endpoint import LocalFontRequest,LocalFontResponse,generate_local_font
@asynccontextmanager
async def lifespan(app:FastAPI):
    worker=FontWorker(Settings());app.state.worker=worker;task=asyncio.create_task(worker.run());yield;task.cancel()
app=FastAPI(title="Fontmaru Font Worker",lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",allow_methods=["GET","POST","OPTIONS"],allow_headers=["*"])
class JobWakeRequest(BaseModel):job_id:str
@app.get("/health")
def health():return {"status":"ok","service":"fontmaru-font-worker"}
@app.post("/v1/jobs/process")
async def process_job(payload:JobWakeRequest,request:Request):
    if request.client and request.client.host not in {"127.0.0.1","::1","localhost"}:raise HTTPException(403,"로컬 요청만 허용됩니다.")
    worker:FontWorker=request.app.state.worker
    job=await asyncio.to_thread(worker.claim_next,payload.job_id)
    if not job:return {"started":False,"job_id":payload.job_id,"message":"이미 처리 중이거나 대기 작업이 아닙니다."}
    asyncio.create_task(asyncio.to_thread(worker.process,job))
    return {"started":True,"job_id":payload.job_id}
@app.post("/v1/generate-font",response_model=LocalFontResponse)
def local_generate(payload:LocalFontRequest,request:Request):
    if request.client and request.client.host not in {"127.0.0.1","::1","localhost"}:raise HTTPException(403,"로컬 요청만 허용됩니다.")
    try:return generate_local_font(payload,Path(Settings().local_base_font_path))
    except FileNotFoundError as error:raise HTTPException(503,str(error)) from error
