import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface RequestBody { projectId:string; requestedFormats:Array<"ttf"|"otf"|"woff2"> }
interface ResponseBody { jobId:string; projectId:string; status:"queued" }
const cors={"access-control-allow-origin":"*","access-control-allow-headers":"authorization, x-client-info, apikey, content-type"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json",...cors}});

Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 try{
  const auth=req.headers.get("authorization"); if(!auth)return json({message:"로그인이 필요합니다."},401);
  const userClient=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}}});
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:{user}}=await userClient.auth.getUser(); if(!user)return json({message:"인증이 만료되었습니다."},401);
  const body=await req.json() as RequestBody; if(!body.projectId||!body.requestedFormats?.length)return json({message:"잘못된 요청입니다."},400);
  const {data:project}=await admin.from("font_projects").select("id,user_id,required_character_count,completed_character_count,status,template_version,character_set_id").eq("id",body.projectId).eq("user_id",user.id).is("deleted_at",null).maybeSingle();
  if(!project)return json({message:"프로젝트를 찾을 수 없거나 접근 권한이 없습니다."},404);
  if(project.completed_character_count<project.required_character_count){const {count}=await admin.from("font_source_pages").select("id",{count:"exact",head:true}).eq("project_id",project.id).eq("upload_status","uploaded");if(!count)return json({message:`필수 글자 ${project.required_character_count-project.completed_character_count}자가 남았거나 작성된 PDF가 없습니다.`},409);}
  const {data:active}=await admin.from("font_generation_jobs").select("id,project_id,status").eq("project_id",project.id).in("status",["queued","processing"]).maybeSingle();
  if(active)return json({jobId:active.id,projectId:project.id,status:"queued"} satisfies ResponseBody);
  const {data:job,error}=await admin.from("font_generation_jobs").insert({project_id:project.id,user_id:user.id,job_type:"build_font",status:"queued",progress:0,current_step:"uploaded",template_version:project.template_version,character_set_id:project.character_set_id,input_metadata:{requestedFormats:body.requestedFormats,glyphSetVersion:"basic444-v1"}}).select("id").single(); if(error)throw error;
  await admin.from("font_projects").update({status:"queued"}).eq("id",project.id);
  return json({jobId:job.id,projectId:project.id,status:"queued"} satisfies ResponseBody,201);
 }catch(error){console.error(error);return json({message:"폰트 생성 요청 중 오류가 발생했습니다."},500)}
});
