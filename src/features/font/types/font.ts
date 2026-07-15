export type FontCharacterCategory = "hangul" | "uppercase" | "lowercase" | "number" | "symbol";
export interface FontCharacterDefinition { index:number; character:string; unicode:string; category:FontCharacterCategory; page:number; orderInPage:number; description?:string }
export type CreationMethod = "template" | "draw" | "upload";
export type ProjectStatus = "draft"|"collecting"|"reviewing"|"ready"|"queued"|"processing"|"review_required"|"completed"|"failed"|"cancelled";
export type GlyphStatus = "missing"|"uploaded"|"extracting"|"extracted"|"review_required"|"approved"|"rejected";
export interface FontProject { id:string; user_id:string; display_name:string; english_name:string; internal_name:string; creation_method:CreationMethod; status:ProjectStatus; purpose:string|null; visibility:"private"|"public"; description?:string|null; copyright?:string|null; required_character_count:number; completed_character_count:number; style_settings?:Record<string,number>; created_at:string; updated_at:string }
export interface FontGlyph { id:string; project_id:string; user_id:string; character_index:number; character:string; unicode_value:string; category:FontCharacterCategory; source_type:string; source_storage_path:string|null; status:GlyphStatus; quality_score:number|null; quality_issues:string[]|null; updated_at:string }
export interface FontSourcePage { id:string; project_id:string; user_id:string; page_number:number; storage_path:string; original_filename:string|null; mime_type:string|null; file_size:number|null; upload_status:string; created_at:string }
export interface GlyphQualityResult { score:number; issues:Array<"empty"|"blurred"|"cropped"|"too_light"|"too_dark"|"out_of_bounds"|"guide_not_removed"|"low_contrast"> }
export interface FontGenerationRequest { projectId:string; userId:string; requestedFormats:Array<"ttf"|"otf"|"woff2">; glyphSetVersion:string }
