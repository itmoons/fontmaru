from dataclasses import dataclass
from pathlib import Path
import cv2
import numpy as np
from .hangul import HANGUL_BASE,HANGUL_END,decompose_hangul,layout_component_contours
from .hangul_layouts import HangulLayoutPreset,select_layout,variant_keys
from .models import GeneratedGlyph,GlyphMetrics,StyleSettings,normalize_weight_class
from .font_builder import build_generated_ttf

@dataclass
class VariantEntry:variant_key:str;contours:list[list[tuple[float,float]]];source_character:str

def _normalize_mask(mask:np.ndarray,size:int=256)->np.ndarray:
    points=cv2.findNonZero(mask)
    if points is None:return np.zeros((size,size),np.uint8)
    x,y,w,h=cv2.boundingRect(points);crop=mask[y:y+h,x:x+w];scale=min((size*.84)/max(w,1),(size*.84)/max(h,1));resized=cv2.resize(crop,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA);out=np.zeros((size,size),np.uint8);oy=(size-resized.shape[0])//2;ox=(size-resized.shape[1])//2;out[oy:oy+resized.shape[0],ox:ox+resized.shape[1]]=resized;return out

def mask_to_contours(mask:np.ndarray,min_area_ratio:float=.0005)->list[list[tuple[float,float]]]:
    mask=_normalize_mask(mask);contours,hierarchy=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE);result=[]
    for index,contour in enumerate(contours):
        if cv2.contourArea(contour)<mask.size*min_area_ratio:continue
        epsilon=max(1.0,cv2.arcLength(contour,True)*.004);points=cv2.approxPolyDP(contour,epsilon,True).reshape(-1,2)
        if len(points)<3:continue
        if hierarchy is not None and hierarchy[0][index][3]>=0:points=points[::-1]
        result.append([(float(x/(mask.shape[1]-1)),float(y/(mask.shape[0]-1))) for x,y in points])
    return result

def adjust_mask_weight(mask:np.ndarray,weight:int|float)->np.ndarray:
    """Change the real glyph outline weight without scaling the glyph."""
    weight_class=normalize_weight_class(weight)
    if weight_class==400:return mask.copy()
    # At 512px, a radius of 1-6px gives useful variation while preserving counters.
    distance=(weight_class-400)/500 if weight_class>400 else (weight_class-400)/300
    radius=max(1,min(6,round(abs(distance)*6)))
    kernel=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(radius*2+1,radius*2+1))
    if weight_class>400:return cv2.dilate(mask,kernel,iterations=1)
    thinned=cv2.erode(mask,kernel,iterations=1)
    # Very thin source strokes must never disappear completely.
    if np.count_nonzero(thinned)<max(24,np.count_nonzero(mask)*.08):
        smaller=max(1,radius//2)
        kernel=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(smaller*2+1,smaller*2+1))
        thinned=cv2.erode(mask,kernel,iterations=1)
    return thinned if np.count_nonzero(thinned) else mask.copy()

def _crop_placement(mask:np.ndarray,placement)->np.ndarray:
    square=cv2.resize(mask,(512,512),interpolation=cv2.INTER_AREA);x0=max(0,round(placement.x*512));y0=max(0,round(placement.y*512));x1=min(512,round((placement.x+placement.scale_x)*512));y1=min(512,round((placement.y+placement.scale_y)*512));return square[y0:y1,x0:x1]

class ContextualJamoEngine:
    def __init__(self):self.bank:dict[tuple[str,int],list[VariantEntry]]={}
    def _add(self,role:str,index:int,key:str,mask:np.ndarray,source:str):
        contours=mask_to_contours(mask)
        if contours:self.bank.setdefault((role,index),[]).append(VariantEntry(key,contours,source))
    def learn(self,masks:dict[str,np.ndarray]):
        for character,mask in masks.items():
            if not(HANGUL_BASE<=ord(character)<=HANGUL_END):continue
            value=decompose_hangul(character);preset=select_layout(value);keys=variant_keys(value)
            self._add("initial",value.choseong_index,keys["initial"],_crop_placement(mask,preset.initial),character)
            self._add("medial",value.jungseong_index,keys["medial"],_crop_placement(mask,preset.medial),character)
            if value.has_jongseong and preset.final:self._add("final",value.jongseong_index,keys["final"],_crop_placement(mask,preset.final),character)
        missing={"initial":[i for i in range(19) if ("initial",i) not in self.bank],"medial":[i for i in range(21) if ("medial",i) not in self.bank],"final":[i for i in range(1,28) if ("final",i) not in self.bank]}
        return missing
    def _select(self,role:str,index:int,key:str)->VariantEntry:
        entries=self.bank.get((role,index),[])
        if not entries:raise ValueError(f"MISSING_JAMO_SOURCE:{role}:{index}")
        return next((entry for entry in entries if entry.variant_key==key),entries[0])
    def generate_character(self,character:str)->GeneratedGlyph:
        value=decompose_hangul(character);keys=variant_keys(value);initial=self._select("initial",value.choseong_index,keys["initial"]);medial=self._select("medial",value.jungseong_index,keys["medial"]);final=self._select("final",value.jongseong_index,keys["final"]) if value.has_jongseong else None
        contours=layout_component_contours(value,initial.contours,medial.contours,final.contours if final else None)
        return GeneratedGlyph(character=character,unicode_value=f"U+{ord(character):04X}",contours=contours,source="composite",metrics=GlyphMetrics(advanceWidth=1000,leftSideBearing=50,rightSideBearing=50))
    def generate_all(self)->list[GeneratedGlyph]:return [self.generate_character(chr(code)) for code in range(HANGUL_BASE,HANGUL_END+1)]

def build_contextual_override(masks:dict[str,np.ndarray],output:Path,metrics_by_char:dict[str,dict]|None=None,style_settings:StyleSettings|dict|None=None)->tuple[Path,dict]:
    style=style_settings if isinstance(style_settings,StyleSettings) else StyleSettings.model_validate(style_settings or {})
    weight_class=normalize_weight_class(style.weight)
    weighted_masks={character:adjust_mask_weight(mask,weight_class) for character,mask in masks.items()}
    engine=ContextualJamoEngine();missing=engine.learn(weighted_masks)
    if any(missing.values()):raise ValueError(f"INCOMPLETE_JAMO_COVERAGE:{missing}")
    # Build every modern Hangul syllable from contextual jamo variants first,
    # then replace characters that the user actually wrote with their original
    # contours. Re-composing a source syllable made final consonants look clipped
    # and needlessly changed the user's handwriting.
    generated_by_character={glyph.character:glyph for glyph in engine.generate_all()}
    metrics_by_char=metrics_by_char or {};direct_source_glyphs=0
    for character,mask in weighted_masks.items():
        contours=mask_to_contours(mask)
        if contours:
            generated_by_character[character]=GeneratedGlyph(character=character,unicode_value=f"U+{ord(character):04X}",contours=contours,source="input",metrics=GlyphMetrics.model_validate(metrics_by_char.get(character) or {}))
            direct_source_glyphs+=1
    generated=list(generated_by_character.values())
    return build_generated_ttf(generated,output,"Fontmaru Contextual Sources","FontmaruContextualSources-Regular",weight_class),{"engine":"contextual-jamo-v2","generatedHangul":11172,"sourceMasks":len(masks),"directSourceGlyphs":direct_source_glyphs,"weightClass":weight_class,"missing":missing}
