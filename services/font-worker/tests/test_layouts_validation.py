from app.hangul import decompose_hangul
from app.hangul_layouts import select_layout,variant_keys
from app.glyph_validation import validate_generated_glyph
from app.models import GeneratedGlyph,GlyphMetrics
from app.opentype import font_coordinates,glyph_name
from app.font_builder import build_generated_ttf,validate_font_file
from app.contextual_jamo_engine import adjust_mask_weight
from fontTools.ttLib import TTFont
import cv2
import numpy as np
def test_six_layout_presets():
    assert select_layout(decompose_hangul("가")).key=="vertical-no-final"
    assert select_layout(decompose_hangul("각")).key=="vertical-final"
    assert select_layout(decompose_hangul("고")).key=="horizontal-no-final"
    assert select_layout(decompose_hangul("공")).key=="horizontal-final"
    assert select_layout(decompose_hangul("과")).key=="mixed-no-final"
    assert select_layout(decompose_hangul("관")).key=="mixed-final"
def test_variant_selection_keeps_final_context():
    keys=variant_keys(decompose_hangul("값"));assert keys["initial"].endswith("with-final");assert "compound" in keys["final"]
def test_opentype_mapping_and_coordinates():
    assert glyph_name("각")=="uniAC01";assert glyph_name("A")=="A";assert glyph_name(" ")=="space";assert font_coordinates(10,20,2,5,800)==(25,760)
def test_validation_rules():
    invalid=GeneratedGlyph(character="각",unicode_value="U+AC01",contours=[],source="composite");assert validate_generated_glyph(invalid).status=="invalid"
    valid=GeneratedGlyph(character="각",unicode_value="U+AC01",contours=[[ (.1,.1),(.9,.1),(.9,.9),(.1,.9) ]],source="composite",metrics=GlyphMetrics(advanceWidth=1000));assert validate_generated_glyph(valid).status=="valid"
def test_font_builder_adds_required_space(tmp_path):
    glyph=GeneratedGlyph(character="각",unicode_value="U+AC01",contours=[[ (.1,.1),(.9,.1),(.9,.9),(.1,.9) ]],source="composite")
    path=build_generated_ttf([glyph],tmp_path/"font.ttf","Build Test","BuildTest-Regular");result=validate_font_file(path,{ord("각")});assert result["valid"];assert result["glyphCount"]==2
def test_weight_changes_real_outline_pixels():
    mask=np.zeros((512,512),np.uint8);cv2.rectangle(mask,(120,120),(392,392),255,12)
    thin=adjust_mask_weight(mask,200);regular=adjust_mask_weight(mask,400);bold=adjust_mask_weight(mask,800)
    assert np.count_nonzero(thin)<np.count_nonzero(regular)<np.count_nonzero(bold)
def test_font_builder_writes_opentype_weight(tmp_path):
    glyph=GeneratedGlyph(character="각",unicode_value="U+AC01",contours=[[ (.1,.1),(.9,.1),(.9,.9),(.1,.9) ]],source="composite")
    path=build_generated_ttf([glyph],tmp_path/"bold.ttf","Build Test","BuildTest-Bold",700)
    assert TTFont(path)["OS/2"].usWeightClass==700
