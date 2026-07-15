import type { FontGenerationRequest, GlyphQualityResult } from "../types/font";
export interface FontProcessingService {
  analyzeSourcePage(path:string):Promise<GlyphQualityResult|null>;
  analyzeGlyph(path:string):Promise<GlyphQualityResult|null>;
  extractGlyphsFromPage(projectId:string,pageId:string):Promise<null>;
  requestGeneration(request:FontGenerationRequest):Promise<void>;
}
export const processingUnavailableMessage = "분석 기능 연결 필요";

