from pathlib import Path
import json
import cv2
import fitz
import numpy as np
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from .image_processing import normalize_glyph,process_cell
from .sample_sets import BASIC_PUNCTUATION,get_basic_hangul_sample_characters,get_default_character_set

ROOT=Path(__file__).resolve().parents[3]
GROUPS=json.loads((ROOT/"config"/"font-character-groups.json").read_text(encoding="utf-8"))
LEGACY_CHARACTERS=GROUPS["hangul"]+list(GROUPS["uppercase"])+list(GROUPS["lowercase"])+list(GROUPS["number"])+list(GROUPS["symbol"])
CHARACTERS=get_default_character_set(include_english=True)
V1_CHARACTERS=get_basic_hangul_sample_characters()+list("0123456789")+BASIC_PUNCTUATION+list("₩·…“”‘’〈〉《》「」『』【】※℃°")+list("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")

def rectify_template_page(image:np.ndarray)->np.ndarray:
    gray=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY);_,threshold=cv2.threshold(gray,55,255,cv2.THRESH_BINARY_INV);contours,_=cv2.findContours(threshold,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);h,w=image.shape[:2];candidates=[]
    for contour in contours:
        x,y,cw,ch=cv2.boundingRect(contour);area=cv2.contourArea(contour)
        if area>image.shape[0]*image.shape[1]*.00004 and .65<cw/max(ch,1)<1.45:candidates.append(np.array([x+cw/2,y+ch/2],np.float32))
    if len(candidates)<4:raise ValueError("PAGE_MARKERS_NOT_FOUND")
    targets=[np.array([0,0]),np.array([w,0]),np.array([w,h]),np.array([0,h])];selected=[]
    for target in targets:
        point=min(candidates,key=lambda item:float(np.linalg.norm(item-target)))
        if any(np.array_equal(point,used) for used in selected):raise ValueError("PAGE_MARKERS_AMBIGUOUS")
        selected.append(point)
    destination=np.array([[18,18],[1172,18],[1172,1666],[18,1666]],np.float32);matrix=cv2.getPerspectiveTransform(np.array(selected,np.float32),destination);return cv2.warpPerspective(image,matrix,(1190,1684),borderValue=(255,255,255))

def render_strokes(strokes:list[dict],size:int=512)->np.ndarray:
    image=np.zeros((size,size),np.uint8)
    for stroke in strokes or []:
        points=stroke.get("points") or [];tool=stroke.get("tool","pen");width=max(1,round(float(stroke.get("width",8))*size/600))
        for first,second in zip(points,points[1:]):
            p1=(round(float(first["x"])*size),round(float(first["y"])*size));p2=(round(float(second["x"])*size),round(float(second["y"])*size))
            cv2.line(image,p1,p2,0 if tool=="eraser" else 255,width,cv2.LINE_AA)
    return image

def _page_image(page:fitz.Page,scale:float=3)->np.ndarray:
    pix=page.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False);return cv2.imdecode(np.frombuffer(pix.tobytes("png"),np.uint8),cv2.IMREAD_COLOR)

def extract_template_pdf(pdf_bytes:bytes)->dict[str,np.ndarray]:
    doc=fitz.open(stream=pdf_bytes,filetype="pdf")
    if len(doc)==46:characters,compact_last=CHARACTERS,True
    elif len(doc)==47:characters,compact_last=V1_CHARACTERS,False
    elif len(doc)==(len(LEGACY_CHARACTERS)+11)//12:characters,compact_last=LEGACY_CHARACTERS,False
    else:raise ValueError(f"TEMPLATE_PAGE_MISMATCH:{len(doc)}:supported=[8, 46, 47]")
    result={}
    for page_index,page in enumerate(doc):result.update(extract_template_page(_page_image(page),page_index+1,characters,compact_last and page_index==45))
    return result

def extract_template_page(image:np.ndarray,page_number:int,characters:list[str]|None=None,compact:bool=False)->dict[str,np.ndarray]:
    # A4 템플릿 좌표로 원근 보정된 스캔/렌더를 분할한다. 사진 원근 보정은 마커 검출 어댑터가 담당한다.
    characters=characters or CHARACTERS;image=rectify_template_page(image);h,w=image.shape[:2];sx=w/595.2756;sy=h/841.8898;result={}
    slot_count=18 if compact else 12
    page_start=540 if compact else (page_number-1)*12
    for slot in range(slot_count):
        index=page_start+slot
        if index>=len(characters):break
        col,row=slot%3,slot//3;x0=36+col*(167.76+10)+20;x1=36+col*(167.76+10)+167.76-20
        if compact:y0=120+row*104+26;y1=120+row*104+88
        else:y0=120+row*160+35;y1=120+row*160+135
        crop=image[round(y0*sy):round(y1*sy),round(x0*sx):round(x1*sx)];processed=process_cell(crop);result[characters[index]]=processed["final"]
    return result

def image_bytes_to_mask(data:bytes)->np.ndarray:return normalize_glyph(data)

def build_override_ttf(masks:dict[str,np.ndarray],output:Path,metrics_by_char:dict[str,dict]|None=None)->Path:
    metrics_by_char=metrics_by_char or {};glyphs={};metrics={};cmap={};order=[".notdef"];empty=TTGlyphPen(None);glyphs[".notdef"]=empty.glyph();metrics[".notdef"]=(1000,0)
    for character,mask in masks.items():
        contours,hierarchy=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE);pen=TTGlyphPen(None)
        if contours:
            points=np.vstack(contours).reshape(-1,2);bx,by,bw,bh=cv2.boundingRect(points);factor=min(760/max(bw,1),760/max(bh,1));ox=(1000-bw*factor)/2-bx*factor;oy=880+by*factor
            for index,contour in enumerate(contours):
                pts=contour.reshape(-1,2)
                if len(pts)<3:continue
                if hierarchy is not None and hierarchy[0][index][3]>=0:pts=pts[::-1]
                converted=[(float(x*factor+ox),float(oy-y*factor)) for x,y in pts];pen.moveTo(converted[0])
                for point in converted[1:]:pen.lineTo(point)
                pen.closePath()
        name=f"uni{ord(character):04X}";meta=metrics_by_char.get(character,{})
        glyphs[name]=pen.glyph();metrics[name]=(int(meta.get("advanceWidth",1000)),int(meta.get("leftSideBearing",0)));cmap[ord(character)]=name;order.append(name)
    fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap(cmap);fb.setupGlyf(glyphs);fb.setupHorizontalMetrics(metrics);fb.setupHorizontalHeader(ascent=900,descent=-150);fb.setupNameTable({"familyName":"Fontmaru User Sources","styleName":"Regular","fullName":"Fontmaru User Sources","psName":"FontmaruUserSources-Regular"});fb.setupOS2(sTypoAscender=900,sTypoDescender=-150,usWinAscent=900,usWinDescent=150);fb.setupPost();fb.setupMaxp();output.parent.mkdir(parents=True,exist_ok=True);fb.save(output);return output
