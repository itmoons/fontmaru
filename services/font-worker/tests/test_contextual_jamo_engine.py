from pathlib import Path
import json
import cv2
import numpy as np
from app.contextual_jamo_engine import ContextualJamoEngine, build_contextual_override
from app.models import GeneratedGlyph, GlyphMetrics
from app.hangul import decompose_hangul
from app.hangul_layouts import select_layout
ROOT=Path(__file__).resolve().parents[3]
def _sample_mask(character:str):
    image=np.zeros((512,512),np.uint8);value=decompose_hangul(character);preset=select_layout(value)
    for placement in [preset.initial,preset.medial,preset.final]:
        if not placement:continue
        x0=round((placement.x+.15*placement.scale_x)*512);y0=round((placement.y+.15*placement.scale_y)*512);x1=round((placement.x+.85*placement.scale_x)*512);y1=round((placement.y+.85*placement.scale_y)*512);cv2.rectangle(image,(x0,y0),(x1,y1),255,8)
    return image
def test_96_samples_cover_all_jamo_and_generate_contexts():
    groups=json.loads((ROOT/"config"/"font-character-groups.json").read_text(encoding="utf-8"));masks={c:_sample_mask(c) for c in groups["hangul"]};engine=ContextualJamoEngine();missing=engine.learn(masks);assert missing=={"initial":[],"medial":[],"final":[]}
    for character in ["가","각","과","관","값","읽","휠"]:
        glyph=engine.generate_character(character);assert glyph.contours;assert glyph.metrics.advanceWidth==1000

def test_directly_written_hangul_replaces_composed_glyph(monkeypatch,tmp_path):
    import app.contextual_jamo_engine as module
    composite=GeneratedGlyph(character="각",unicode_value="U+AC01",contours=[[(.1,.1),(.2,.1),(.2,.2)]],source="composite",metrics=GlyphMetrics())
    class FakeEngine:
        def learn(self,masks):return {"initial":[],"medial":[],"final":[]}
        def generate_all(self):return [composite]
    captured={}
    monkeypatch.setattr(module,"ContextualJamoEngine",FakeEngine)
    monkeypatch.setattr(module,"build_generated_ttf",lambda glyphs,output,*args:captured.setdefault("glyphs",glyphs) or output)
    mask=np.zeros((256,256),np.uint8);cv2.rectangle(mask,(30,30),(220,220),255,10)
    _,report=build_contextual_override({"각":mask},tmp_path/"font.ttf")
    glyph=next(item for item in captured["glyphs"] if item.character=="각")
    assert glyph.source=="input"
    assert glyph.contours!=composite.contours
    assert report["engine"]=="contextual-jamo-v2"
    assert report["directSourceGlyphs"]==1
