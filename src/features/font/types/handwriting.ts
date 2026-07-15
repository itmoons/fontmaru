export interface StrokePoint { x:number; y:number; pressure:number; timestamp:number }
export interface HandwritingStroke { id:string; points:StrokePoint[]; width:number; tool:"pen"|"eraser" }
export interface FontStyleSettings { weight:number; roundness:number; slant:number; glyphScale:number; letterSpacing:number; lineHeight:number; smoothing:number; handwritingFidelity:number }

