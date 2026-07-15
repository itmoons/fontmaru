import { supabase } from "../../../supabase";
export interface UserFont {id:string;project_id:string;font_family:string;display_name:string;ttf_path:string|null;otf_path:string|null;woff2_path:string|null;is_favorite:boolean;last_used_at:string|null;created_at:string}
export async function listUserFonts(){if(!supabase)return[];const {data,error}=await supabase.from("user_fonts").select("*").order("last_used_at",{ascending:false,nullsFirst:false});if(error)throw error;return data as UserFont[]}
export async function getUserFontUrl(font:UserFont){if(!supabase||!font.woff2_path)throw new Error("WOFF2 파일이 없습니다.");const {data,error}=await supabase.storage.from("font-build-private").createSignedUrl(font.woff2_path,300);if(error)throw error;return data.signedUrl}
export async function getUserFontDownloadUrl(path:string){if(!supabase)throw new Error("Supabase 환경변수가 필요합니다.");const {data,error}=await supabase.storage.from("font-build-private").createSignedUrl(path,300,{download:true});if(error)throw error;return data.signedUrl}
export async function markFontUsed(id:string){if(!supabase)return;await supabase.from("user_fonts").update({last_used_at:new Date().toISOString()}).eq("id",id)}
export async function toggleFavorite(id:string,value:boolean){if(!supabase)return;await supabase.from("user_fonts").update({is_favorite:value}).eq("id",id)}
