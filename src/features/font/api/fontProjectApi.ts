import { supabase } from "../../../supabase";
import { FONT_CHARACTERS, REQUIRED_CHARACTER_COUNT } from "../constants/fontCharacters";
import type { CreationMethod, FontProject } from "../types/font";
import { ensureAuthenticatedUser } from "./fontAuth";

async function userId(){ const {data,error}=await supabase!.auth.getUser(); if(error||!data.user) throw new Error("로그인이 필요합니다."); return data.user.id; }
export async function listFontProjects(){ if(!supabase) return []; const uid=await userId(); const {data,error}=await supabase.from("font_projects").select("*").eq("user_id",uid).is("deleted_at",null).order("updated_at",{ascending:false}); if(error) throw error; return data as FontProject[]; }
export async function getFontProject(id:string){ if(!supabase) throw new Error("Supabase 환경변수가 필요합니다."); const {data,error}=await supabase.from("font_projects").select("*").eq("id",id).single(); if(error) throw error; return data as FontProject; }
export async function createFontProject(input:{displayName:string;englishName:string;creationMethod:CreationMethod;purpose:string;visibility:"private"|"public";description?:string;mode?:"quick"|"full";sampleMode?:"basic444"|"advanced"|"custom"}){
  if(!supabase) throw new Error("Supabase 환경변수가 필요합니다."); const uid=(await ensureAuthenticatedUser()).id; const suffix=crypto.randomUUID().slice(0,4).toUpperCase();
  const internalName=`Fontmaru-${input.englishName}-${suffix}`; const {data,error}=await supabase.from("font_projects").insert({user_id:uid,display_name:input.displayName,english_name:input.englishName,internal_name:internalName,font_family:input.displayName,subfamily:"Regular",full_name:`${input.displayName} Regular`,postscript_name:internalName,font_version:"1.0",description:input.description||null,mode:input.mode||"full",sample_mode:input.sampleMode||"basic444",character_set_id:"quick558-v2",template_version:"FM-QUICK558-V2",creation_method:input.creationMethod,purpose:input.purpose,visibility:input.visibility,status:"collecting",required_character_count:REQUIRED_CHARACTER_COUNT,units_per_em:1000,ascender:800,descender:-200,line_gap:0}).select().single(); if(error) throw error;
  const rows=FONT_CHARACTERS.map(c=>({project_id:data.id,user_id:uid,character_index:c.index,character:c.character,unicode_value:c.unicode,category:c.category,source_type:input.creationMethod,status:"missing"})); const glyphResult=await supabase.from("font_glyphs").insert(rows); if(glyphResult.error) throw glyphResult.error; return data as FontProject;
}
export async function deleteFontProject(id:string){ if(!supabase) return; const {error}=await supabase.from("font_projects").update({deleted_at:new Date().toISOString()}).eq("id",id); if(error) throw error; }
