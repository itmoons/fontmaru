from pathlib import Path
import cv2,numpy as np
from fontTools.ttLib import TTFont
from app.image_processing import normalize_glyph,split_hangul_regions,foreground_ratio,process_cell
from app.hangul import decompose_hangul
from app.font_builder import build_test_ttf,build_generated_ttf
from app.models import GeneratedGlyph
from app.hangul import decompose_hangul,layout_component_contours
def test_normalize_glyph():
    image=np.full((200,200),255,np.uint8);cv2.line(image,(40,30),(160,170),0,12);ok,encoded=cv2.imencode(".png",image);assert ok;result=normalize_glyph(encoded.tobytes());assert result.shape==(512,512);assert result.max()==255
def test_build_validation_font(tmp_path:Path):
    path=build_test_ttf(["가","A","1"],tmp_path/"test.ttf");font=TTFont(path);assert set(map(ord,["가","A","1"])).issubset(font.getBestCmap())
def test_jongseong_region_is_preserved():
    mask=np.zeros((100,100),np.uint8);mask[75:92,25:75]=255
    regions=split_hangul_regions(mask,decompose_hangul("각"))
    assert foreground_ratio(regions["jongseong"])>0.1
    assert np.count_nonzero(regions["jongseong"])==np.count_nonzero(mask)
def test_colored_guides_are_removed_but_black_ink_remains():
    image=np.full((220,220,3),255,np.uint8);cv2.line(image,(0,110),(219,110),(210,230,210),2);cv2.line(image,(70,40),(150,180),(5,5,5),10)
    result=process_cell(image);assert result["metadata"]["status"]=="valid";assert np.count_nonzero(result["final"])>100
def test_built_glyph_keeps_final_component(tmp_path:Path):
    square=[[(0,0),(1,0),(1,1),(0,1)]];generated=[]
    for char in ["각","값","읽","삶","넓","꽃","좋"]:
        generated.append(GeneratedGlyph(character=char,unicode_value=f"U+{ord(char):04X}",contours=layout_component_contours(decompose_hangul(char),square,square,square),source="composite"))
    path=build_generated_ttf(generated,tmp_path/"jong.ttf","Jong Test","JongTest-Regular");font=TTFont(path)
    for char in ["각","값","읽","삶","넓","꽃","좋"]:
        glyph=font["glyf"][font.getBestCmap()[ord(char)]];assert glyph.numberOfContours==3;assert glyph.yMin<300;assert font["hmtx"][font.getBestCmap()[ord(char)]][0]==1000
