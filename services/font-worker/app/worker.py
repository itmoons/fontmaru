import asyncio
from datetime import datetime,timezone
from pathlib import Path
from supabase import create_client,Client
from .config import Settings
from .local_client import request_local_font
from .source_pipeline import extract_template_pdf,extract_template_page,image_bytes_to_mask,render_strokes
from .contextual_jamo_engine import build_contextual_override
from .image_processing import analyze_mask_quality
import cv2
import numpy as np
from .models import JobPayload,SourceGlyph,StyleSettings,normalize_weight_class
class FontWorker:
    def __init__(self,settings:Settings): self.settings=settings;self.db:Client=create_client(settings.supabase_url,settings.supabase_service_role_key)
    def update(self,job_id:str,**values): self.db.table("font_generation_jobs").update(values).eq("id",job_id).execute()
    def stage(self,job_id:str,name:str,progress:int,message:str):self.update(job_id,current_step=name,progress=progress,output_metadata={"message":message})
    def claim_next(self,job_id:str|None=None):
        query=self.db.table("font_generation_jobs").select("*").eq("status","queued")
        if job_id:query=query.eq("id",job_id)
        jobs=query.order("created_at").limit(1).execute().data
        if not jobs:return None
        job=jobs[0];result=self.db.table("font_generation_jobs").update({"status":"processing","worker_id":self.settings.font_worker_id,"locked_at":datetime.now(timezone.utc).isoformat(),"started_at":datetime.now(timezone.utc).isoformat(),"current_step":"uploaded"}).eq("id",job["id"]).eq("status","queued").execute();return job if result.data else None
    def process(self,job:dict):
        jid=job["id"]
        try:
            project=self.db.table("font_projects").select("*").eq("id",job["project_id"]).single().execute().data
            style=StyleSettings.model_validate(project.get("style_settings") or {})
            weight_class=normalize_weight_class(style.weight)
            rows=self.db.table("glyph_inputs").select("character,unicode_value,image_path,stroke_data,vector_data,glyph_metrics").eq("project_id",project["id"]).execute().data
            payload=JobPayload.model_validate(job.get("input_metadata") or {});sources=[SourceGlyph(**row) for row in rows]
            endpoint=self.settings.local_font_endpoint
            if not endpoint.startswith(("http://127.0.0.1","http://localhost")):raise RuntimeError("EXTERNAL_ENDPOINT_FORBIDDEN")
            if endpoint.startswith(("http://127.0.0.1","http://localhost")):
                self.stage(jid,"uploaded",5,"업로드 파일을 확인하고 있어요")
                output_dir=Path(self.settings.font_worker_temp_dir)/jid;output_dir.mkdir(parents=True,exist_ok=True);masks={};metrics={}
                pages=self.db.table("font_source_pages").select("page_number,storage_path,mime_type").eq("project_id",project["id"]).order("page_number").execute().data
                self.stage(jid,"detecting_template",10,"양식의 페이지와 정렬 마커를 찾고 있어요")
                downloaded=set()
                for page in pages:
                    if page["storage_path"] in downloaded:continue
                    downloaded.add(page["storage_path"]);content=self.db.storage.from_("font-projects").download(page["storage_path"])
                    if page.get("mime_type")=="application/pdf":masks.update(extract_template_pdf(content))
                    else:
                        image=cv2.imdecode(np.frombuffer(content,np.uint8),cv2.IMREAD_COLOR)
                        if image is None:raise RuntimeError("INVALID_SOURCE_PAGE")
                        masks.update(extract_template_page(image,int(page["page_number"])))
                self.stage(jid,"extracting_cells",22,"작성한 글자를 셀별로 나누고 있어요")
                for row in rows:
                    if row.get("image_path"):masks[row["character"]]=image_bytes_to_mask(self.db.storage.from_("font-source-private").download(row["image_path"]))
                    elif row.get("stroke_data"):masks[row["character"]]=render_strokes(row["stroke_data"])
                    metrics[row["character"]]=row.get("glyph_metrics") or {}
                if not masks:raise RuntimeError("NO_USER_GLYPH_SOURCES")
                self.db.table("font_projects").update({"completed_character_count":len(masks)}).eq("id",project["id"]).execute()
                if pages:self.db.table("font_glyphs").update({"status":"extracted"}).eq("project_id",project["id"]).execute()
                self.stage(jid,"validating_cells",32,"빈 칸과 잘린 글자를 확인하고 있어요")
                cell_rows=[]
                for index,(character,mask) in enumerate(masks.items()):
                    quality=analyze_mask_quality(mask);status=quality["status"];compact_index=max(0,index-540);cell_rows.append({"job_id":jid,"user_id":project["user_id"],"global_index":index,"character":character,"unicode_codepoint":ord(character),"page_number":46 if index>=540 else index//12+1,"row_index":compact_index//3 if index>=540 else index%12//3,"column_index":index%3,"status":status,"quality_score":quality["quality_score"],"metrics_json":quality,"error_reason":None if status=="valid" else status})
                if cell_rows:self.db.table("font_job_cells").upsert(cell_rows,on_conflict="job_id,global_index").execute()
                invalid_count=sum(1 for row in cell_rows if row["status"]!="valid")
                if invalid_count>max(20,len(cell_rows)*.2):raise RuntimeError(f"TOO_MANY_INVALID_CELLS:{invalid_count}")
                self.stage(jid,"normalizing",40,"손글씨 크기와 위치를 정리하고 있어요")
                self.stage(jid,"vectorizing",48,"손글씨 윤곽을 만들고 있어요")
                self.stage(jid,"extracting_components",58,"글자의 구성 요소를 분석하고 있어요")
                try:override_path,composition_report=build_contextual_override(masks,output_dir/"contextual-sources.ttf",metrics,style)
                except ValueError as coverage_error:
                    raise RuntimeError(f"INSUFFICIENT_COMPONENT_COVERAGE:{coverage_error}") from coverage_error
                self.stage(jid,"composing_hangul",72,"한글 글자를 조합하고 있어요")
                result=request_local_font(endpoint,output_dir=output_dir,family_name=project["display_name"],postscript_name=project["internal_name"],requested_formats=payload.requestedFormats,override_font_path=override_path,weight_class=weight_class)
                self.stage(jid,"building_font",84,"폰트 파일을 만들고 있어요");paths={}
                for format_name,file_path in result.files.items():
                    storage_path=f'{project["user_id"]}/{project["id"]}/builds/{jid}/{Path(file_path).name}'
                    with open(file_path,"rb") as handle:self.db.storage.from_("font-build-private").upload(storage_path,handle,file_options={"content-type":f"font/{format_name}","upsert":"true"})
                    paths[f"{format_name}_storage_path"]=storage_path
                self.stage(jid,"validating_font",94,"설치 가능한 폰트인지 확인하고 있어요")
                self.db.table("font_builds").upsert({"project_id":project["id"],"user_id":project["user_id"],"version":"1.2-basic444","status":"review_required",**paths,"validation_result":{"engine":result.engine,"composition":composition_report,"glyphCount":result.glyph_count,"invalidCellCount":invalid_count,"limitations":result.limitations}},on_conflict="project_id,version").execute()
                self.db.table("user_fonts").upsert({"project_id":project["id"],"user_id":project["user_id"],"font_family":project.get("font_family") or project["display_name"],"display_name":project["display_name"],"ttf_path":paths.get("ttf_storage_path"),"otf_path":paths.get("otf_storage_path"),"woff2_path":paths.get("woff2_storage_path"),"is_public":project.get("visibility")=="public"},on_conflict="user_id,project_id").execute()
                self.update(jid,status="review_required",progress=100,current_step="completed",output_metadata={"engine":result.engine,"limitations":result.limitations},completed_at=datetime.now(timezone.utc).isoformat());self.db.table("font_projects").update({"status":"review_required"}).eq("id",project["id"]).execute();return
            raise RuntimeError("INTERNAL_ERROR")
        except Exception as exc:
            code=str(exc).split(":",1)[0];messages={"TEMPLATE_PAGE_MISMATCH":"양식 페이지 수가 맞지 않습니다.","PAGE_MARKERS_NOT_FOUND":"페이지 모서리 마커를 찾지 못했습니다.","TOO_MANY_INVALID_CELLS":"확인이 필요한 글자가 너무 많습니다.","INCOMPLETE_JAMO_COVERAGE":"필수 자모 표본이 부족합니다.","INSUFFICIENT_COMPONENT_COVERAGE":"전체 한글을 조합하기 위한 필수 자모 표본이 부족합니다.","FONT_VALIDATION_FAILED":"폰트 파일 검증에 실패했습니다.","EXTERNAL_ENDPOINT_FORBIDDEN":"외부 생성 서버는 사용할 수 없습니다."};self.update(jid,status="failed",error_code=code,error_message=messages.get(code,"폰트 생성 중 오류가 발생했습니다. 오류 글자를 확인한 뒤 다시 시도해 주세요."),completed_at=datetime.now(timezone.utc).isoformat())
            self.db.table("font_projects").update({"status":"failed"}).eq("id",job["project_id"]).execute()
    async def run(self):
        while True:
            job=self.claim_next()
            if job:await asyncio.to_thread(self.process,job)
            await asyncio.sleep(self.settings.font_worker_poll_interval)
