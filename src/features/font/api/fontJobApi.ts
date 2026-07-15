import { supabase } from "../../../supabase";
import type { FontGenerationRequest } from "../types/font";
export async function queueFontGeneration(request:FontGenerationRequest){ if(!supabase) throw new Error("Supabase 환경변수가 필요합니다."); const {data,error}=await supabase.from("font_generation_jobs").insert({project_id:request.projectId,user_id:request.userId,job_type:"build_font",status:"queued",input_metadata:{requestedFormats:request.requestedFormats,glyphSetVersion:request.glyphSetVersion},current_step:"uploaded"}).select().single(); if(error) throw error; return data; }
