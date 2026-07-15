import type { GlyphAssistSuggestion,PrecisionGlyphData } from "../types/glyphEditor";
export interface GlyphAssistService { analyze(character:string,data:PrecisionGlyphData):Promise<GlyphAssistSuggestion[]> }
export class DisabledGlyphAssistService implements GlyphAssistService { async analyze(){return []} }
export const glyphAssistService:GlyphAssistService=new DisabledGlyphAssistService();
