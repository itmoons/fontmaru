from typing import Any, Literal
from pydantic import BaseModel
class StyleSettings(BaseModel):
    weight:int=50; roundness:int=50; slant:int=0; glyphScale:int=100; letterSpacing:int=0; lineHeight:float=1.5; smoothing:int=50; handwritingFidelity:int=80
class GlyphMetrics(BaseModel):
    advanceWidth:int=1000;leftSideBearing:int=80;rightSideBearing:int=80;baseline:int=0;ascender:int=850;descender:int=-150;xHeight:int=500;scaleX:float=1;scaleY:float=1;translateX:float=0;translateY:float=0;slant:float=0
class SourceGlyph(BaseModel):
    character:str; unicode_value:str; image_path:str|None=None; stroke_data:list[dict[str,Any]]|None=None;vector_data:list[dict[str,Any]]|None=None;glyph_metrics:GlyphMetrics=GlyphMetrics()
class GeneratedGlyph(BaseModel):
    character:str; unicode_value:str; contours:list[list[tuple[float,float]]]; source:Literal["input","composite","ai"];metrics:GlyphMetrics=GlyphMetrics()
class JobPayload(BaseModel):
    requestedFormats:list[Literal["ttf","otf","woff2"]]=["ttf"]; glyphSetVersion:str="basic444-v1"

def normalize_weight_class(value:int|float)->int:
    """Accept legacy 0-100 style values and OpenType 100-900 values."""
    numeric=float(value)
    if numeric<=100:
        # Existing projects used 50 as their neutral, Regular value.
        numeric=400+(numeric-50)*6
    return int(max(100,min(900,round(numeric/100)*100)))
