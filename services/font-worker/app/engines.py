from abc import ABC, abstractmethod
from .models import GeneratedGlyph, SourceGlyph, StyleSettings
class GlyphGenerationEngine(ABC):
    @abstractmethod
    def generate(self,source_glyphs:list[SourceGlyph],target_characters:list[str],style_settings:StyleSettings)->list[GeneratedGlyph]: ...
class CompositeGlyphEngine(GlyphGenerationEngine):
    """자소 추출/배치 알고리즘 연결점. MVP에서는 입력되지 않은 문자를 성공으로 위조하지 않는다."""
    def generate(self,source_glyphs:list[SourceGlyph],target_characters:list[str],style_settings:StyleSettings)->list[GeneratedGlyph]:
        available={g.character:g for g in source_glyphs}; missing=[c for c in target_characters if c not in available]
        if missing: raise RuntimeError(f"COMPOSITE_ENGINE_INCOMPLETE:{len(missing)}")
        return [GeneratedGlyph(character=c,unicode_value=f"U+{ord(c):04X}",contours=[],source="input") for c in target_characters]
class AIGlyphGenerationEngine(GlyphGenerationEngine):
    def __init__(self,endpoint:str|None): self.endpoint=endpoint
    def generate(self,source_glyphs:list[SourceGlyph],target_characters:list[str],style_settings:StyleSettings)->list[GeneratedGlyph]:
        if not self.endpoint: raise RuntimeError("AI_MODEL_NOT_CONFIGURED")
        raise NotImplementedError("AI model adapter must implement authenticated inference.")
