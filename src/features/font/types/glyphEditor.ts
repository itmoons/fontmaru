import type { HandwritingStroke } from "./handwriting";
export interface GlyphMetrics { advanceWidth:number; leftSideBearing:number; rightSideBearing:number; baseline:number; ascender:number; descender:number; xHeight:number; scaleX:number; scaleY:number; translateX:number; translateY:number; slant:number }
export interface VectorNode { id:string; x:number; y:number; type:"line"|"curve"; smooth:boolean }
export interface VectorContour { id:string; closed:boolean; nodes:VectorNode[] }
export interface PrecisionGlyphData { strokes:HandwritingStroke[]; contours:VectorContour[]; metrics:GlyphMetrics; editingMode:"stroke"|"outline" }
export interface GlyphAssistSuggestion { id:string; kind:"smooth"|"center"|"normalize-weight"|"fix-baseline"; label:string; confidence:number; previewData:Partial<PrecisionGlyphData>; reasons:string[] }
export const DEFAULT_GLYPH_METRICS:GlyphMetrics={advanceWidth:1000,leftSideBearing:80,rightSideBearing:80,baseline:0,ascender:850,descender:-150,xHeight:500,scaleX:1,scaleY:1,translateX:0,translateY:0,slant:0};
