from pathlib import Path
import cv2
import numpy as np
import pytest
from app.source_pipeline import build_override_ttf,render_strokes,rectify_template_page
from app.local_endpoint import LocalFontRequest,generate_local_font
BASE=Path(r"C:\Windows\Fonts\NotoSansKR-VF.ttf")
def test_stroke_json_becomes_non_empty_mask():
    mask=render_strokes([{"tool":"pen","width":10,"points":[{"x":.2,"y":.2},{"x":.8,"y":.8}]}]);assert mask.shape==(512,512);assert np.count_nonzero(mask)>100
def test_partial_user_glyph_never_falls_back_to_base_font(tmp_path:Path):
    mask=np.zeros((512,512),np.uint8);cv2.rectangle(mask,(100,100),(410,410),255,18)
    override=build_override_ttf({"각":mask},tmp_path/"override.ttf",{"각":{"advanceWidth":777,"leftSideBearing":33}})
    if not BASE.exists():return
    with pytest.raises(RuntimeError,match="INSUFFICIENT_COMPONENT_COVERAGE"):
        generate_local_font(LocalFontRequest(output_dir=str(tmp_path/"result"),family_name="Input Based",postscript_name="InputBased",requested_formats=["ttf"],override_font_path=str(override)),BASE)
def test_corner_markers_rectify_page():
    image=np.full((900,650,3),255,np.uint8)
    for point in [(22,22),(628,22),(628,878),(22,878)]:cv2.rectangle(image,(point[0]-8,point[1]-8),(point[0]+8,point[1]+8),(0,0,0),-1)
    result=rectify_template_page(image);assert result.shape[:2]==(1684,1190)
