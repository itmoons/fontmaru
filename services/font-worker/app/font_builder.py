from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from .models import GeneratedGlyph
from .opentype import glyph_name
def build_test_ttf(characters:list[str],output:Path,family_name:str="Fontmaru Worker Test",postscript_name:str="FontmaruWorkerTest-Regular")->Path:
    """개발 검증 전용 폰트. 실제 AI 결과로 표시하거나 사용자에게 배포하지 않는다."""
    glyphs={}; metrics={}; cmap={}; order=[".notdef"]
    empty=TTGlyphPen(None);glyphs[".notdef"]=empty.glyph();metrics[".notdef"]=(1000,0)
    for char in characters:
        name=f"uni{ord(char):04X}"; pen=TTGlyphPen(None); pen.moveTo((160,120));pen.lineTo((840,120));pen.lineTo((840,820));pen.lineTo((160,820));pen.closePath();glyphs[name]=pen.glyph();metrics[name]=(1000,0);cmap[ord(char)]=name;order.append(name)
    fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap(cmap);fb.setupGlyf(glyphs);fb.setupHorizontalMetrics(metrics);fb.setupHorizontalHeader(ascent=900,descent=-100);fb.setupNameTable({"familyName":family_name,"styleName":"Regular","fullName":family_name,"psName":postscript_name,"version":"Version 0.1 Development Test","copyright":"Copyright Fontmaru user project","licenseDescription":"Development validation artifact. Not for distribution."});fb.setupOS2(sTypoAscender=900,sTypoDescender=-100,usWinAscent=900,usWinDescent=100);fb.setupPost();fb.setupMaxp();output.parent.mkdir(parents=True,exist_ok=True);fb.save(output);return output

def build_generated_ttf(generated:list[GeneratedGlyph],output:Path,family_name:str,postscript_name:str,weight_class:int=400)->Path:
    required=(".notdef",".null","nonmarkingreturn","space")
    glyphs={};metrics={};cmap={};order=list(required)
    for name,width in ((".notdef",1000),(".null",0),("nonmarkingreturn",0),("space",500)):
        pen=TTGlyphPen(None);glyphs[name]=pen.glyph();metrics[name]=(width,0)
    cmap[32]="space"
    for item in generated:
        name=glyph_name(item.character);pen=TTGlyphPen(None)
        for contour in item.contours:
            if len(contour)<3:continue
            points=[(float(x*800+100),float(880-y*800)) for x,y in contour];pen.moveTo(points[0])
            for point in points[1:]:pen.lineTo(point)
            pen.closePath()
        glyphs[name]=pen.glyph();metrics[name]=(item.metrics.advanceWidth,item.metrics.leftSideBearing);cmap[ord(item.character)]=name;order.append(name)
    styles={100:"Thin",200:"ExtraLight",300:"Light",400:"Regular",500:"Medium",600:"SemiBold",700:"Bold",800:"ExtraBold",900:"Black"};style=styles.get(weight_class,"Regular")
    fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap(cmap);fb.setupGlyf(glyphs);fb.setupHorizontalMetrics(metrics);fb.setupHorizontalHeader(ascent=900,descent=-100);fb.setupNameTable({"familyName":family_name,"styleName":style,"fullName":f"{family_name} {style}","psName":postscript_name,"version":"Version 1.0","licenseDescription":"Generated for the owning Fontmaru project."});fb.setupOS2(sTypoAscender=900,sTypoDescender=-100,usWinAscent=900,usWinDescent=100,usWeightClass=weight_class);fb.setupPost();fb.setupMaxp();output.parent.mkdir(parents=True,exist_ok=True);fb.save(output);return output

def validate_font_file(path:Path,required_codepoints:set[int]|None=None)->dict:
    from fontTools.ttLib import TTFont
    import unicodedata
    font=TTFont(path);cmap=font.getBestCmap();errors=[]
    required_tables={"head","hhea","maxp","OS/2","hmtx","cmap","glyf","loca","name","post"}
    missing_tables=sorted(required_tables-set(font.keys()))
    if missing_tables:errors.append("missing_tables:"+",".join(missing_tables))
    missing_glyphs=sorted({".notdef",".null","nonmarkingreturn","space"}-set(font.getGlyphOrder()))
    if missing_glyphs:errors.append("missing_glyphs:"+",".join(missing_glyphs))
    for required in {0x20,*(required_codepoints or set())}:
        if required not in cmap:errors.append(f"missing_unicode:U+{required:04X}")
    duplicates=len(cmap)!=len(set(cmap));
    if duplicates:errors.append("duplicate_unicode")
    invalid=[]
    for code,name in cmap.items():
        width=font["hmtx"][name][0]
        zero_width_allowed=unicodedata.category(chr(code)).startswith("M") or unicodedata.category(chr(code))=="Cf"
        if (width<=0 and not zero_width_allowed) or width>font["head"].unitsPerEm*4:invalid.append(f"U+{code:04X}")
    if invalid:errors.append(f"invalid_advance_width:{len(invalid)}")
    return {"valid":not errors,"errors":errors,"glyphCount":len(cmap),"unitsPerEm":font["head"].unitsPerEm}
