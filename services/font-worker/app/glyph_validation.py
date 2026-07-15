from dataclasses import dataclass,field
from .models import GeneratedGlyph
@dataclass
class ValidationResult:status:str;score:int;errors:list[str]=field(default_factory=list);metrics:dict=field(default_factory=dict)
def validate_generated_glyph(glyph:GeneratedGlyph)->ValidationResult:
    errors=[];nodes=sum(len(c) for c in glyph.contours)
    if not glyph.contours:errors.append("empty")
    if any(len(c)<3 for c in glyph.contours):errors.append("open_or_small_path")
    points=[p for c in glyph.contours for p in c]
    if points:
        xs=[p[0] for p in points];ys=[p[1] for p in points];box=(min(xs),min(ys),max(xs),max(ys))
        if box[0]<0 or box[1]<0 or box[2]>1 or box[3]>1:errors.append("out_of_bounds")
        if box[2]-box[0]<.15 or box[3]-box[1]<.15:errors.append("too_small")
    else:box=None
    if nodes>1200:errors.append("too_many_nodes")
    if not 300<=glyph.metrics.advanceWidth<=2000:errors.append("invalid_advance_width")
    status="invalid" if "empty" in errors else "needs_review" if errors else "valid";score=max(0,100-len(errors)*20)
    return ValidationResult(status,score,errors,{"nodeCount":nodes,"boundingBox":box,"advanceWidth":glyph.metrics.advanceWidth})
