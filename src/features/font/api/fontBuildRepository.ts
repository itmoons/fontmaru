import { supabase } from "../../../supabase";
export async function listFontBuilds(projectId:string){if(!supabase)return[];const {data,error}=await supabase.from("font_builds").select("*").eq("project_id",projectId).order("created_at",{ascending:false});if(error)throw error;return data||[]}
export async function signedBuildUrl(path:string,expiresIn=300){if(!supabase)throw new Error("Supabase 환경변수가 필요합니다.");const {data,error}=await supabase.storage.from("font-build-private").createSignedUrl(path,expiresIn);if(error)throw error;return data.signedUrl}

