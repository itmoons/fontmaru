from pathlib import Path
import json
import cv2
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
import sys
sys.stdout.reconfigure(encoding="utf-8")

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"services"/"font-worker"))
from app.hangul import decompose_hangul
from app.image_processing import foreground_ratio,normalize_glyph,split_hangul_regions

TEST_CHARS="각 간 갈 감 갑 값 갓 갔 강 갖 갗 갘 같 갚 갛 읽 삶 넓 꽃 좋".split()
FONT_PATH=ROOT/"public"/"fontmaru-user-test.ttf"
SOURCE_DIR=ROOT/"output"/"glyphs"
OUT=ROOT/"public"/"debug"/"jongseong";OUT.mkdir(parents=True,exist_ok=True)
font=TTFont(FONT_PATH);cmap=font.getBestCmap();glyph_set=font.getGlyphSet();pil_font=ImageFont.truetype(str(FONT_PATH),190)
report=[]
for char in TEST_CHARS:
    d=decompose_hangul(char);prefix=f"u{ord(char):04X}"
    candidates=list(SOURCE_DIR.glob(f"*-{char}.png"));source_missing=not candidates
    if candidates: source_bytes=candidates[0].read_bytes();raw=cv2.imdecode(np.frombuffer(source_bytes,np.uint8),cv2.IMREAD_GRAYSCALE);cv2.imwrite(str(OUT/f"{prefix}-01-original.png"),raw);encoded=cv2.imencode(".png",raw)[1].tobytes();normalized=normalize_glyph(encoded)
    else:
        raw=np.full((512,512),255,np.uint8);cv2.putText(raw,"SOURCE MISSING",(45,260),cv2.FONT_HERSHEY_SIMPLEX,1,0,2);cv2.imwrite(str(OUT/f"{prefix}-01-original.png"),raw);normalized=np.zeros((512,512),np.uint8)
    cv2.imwrite(str(OUT/f"{prefix}-02-normalized.png"),normalized)
    regions=split_hangul_regions(normalized,d)
    component_canvas=np.zeros((512,512),np.uint8);component_canvas[:317,:256]=cv2.resize(regions["choseong"],(256,317));component_canvas[:317,256:]=cv2.resize(regions["jungseong"],(256,317));component_canvas[317:,:]=cv2.resize(regions["jongseong"],(512,195));cv2.imwrite(str(OUT/f"{prefix}-03-components.png"),component_canvas)
    rendered=Image.new("RGB",(512,512),"white");draw=ImageDraw.Draw(rendered);box=draw.textbbox((0,0),char,font=pil_font);draw.text(((512-(box[2]-box[0]))/2,(512-(box[3]-box[1]))/2-box[1]),char,font=pil_font,fill="#183326");rendered.save(OUT/f"{prefix}-04-font.png")
    glyph_name=cmap.get(ord(char));glyph=glyph_set[glyph_name] if glyph_name else None;bounds=glyph.boundingBox() if glyph and hasattr(glyph,"boundingBox") else None
    if glyph_name and "glyf" in font:
        raw_glyph=font["glyf"][glyph_name];component_count=len(raw_glyph.components) if raw_glyph.isComposite() else 1;contour_count=raw_glyph.numberOfContours if not raw_glyph.isComposite() else component_count;y_min=getattr(raw_glyph,"yMin",None);y_max=getattr(raw_glyph,"yMax",None)
    else:component_count=0;contour_count=0;y_min=None;y_max=None
    advance=font["hmtx"][glyph_name][0] if glyph_name else None
    row={"character":char,"unicode":f"U+{ord(char):04X}","choseongIndex":d.choseong_index,"jungseongIndex":d.jungseong_index,"jongseongIndex":d.jongseong_index,"jongseong":d.jongseong,"contourCount":contour_count,"jongseongPixelRatio":foreground_ratio(regions["jongseong"]),"boundingBox":bounds,"glyphComponentCount":component_count,"advanceWidth":advance,"yMin":y_min,"yMax":y_max,"sourceMissing":source_missing}
    report.append(row);print(json.dumps(row,ensure_ascii=False))
(OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
