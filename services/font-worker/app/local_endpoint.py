from pathlib import Path
from pydantic import BaseModel,Field
from fontTools.ttLib import TTFont
from .font_builder import validate_font_file

class LocalFontRequest(BaseModel):
    output_dir:str
    family_name:str=Field(min_length=1,max_length=80)
    postscript_name:str=Field(pattern=r"^[A-Za-z0-9-]+$")
    version:str="1.0-local-composite"
    requested_formats:list[str]=["ttf","woff2"]
    override_font_path:str|None=None
    weight_class:int=Field(default=400,ge=100,le=900)
class LocalFontResponse(BaseModel):
    engine:str="local-composite"
    files:dict[str,str]
    glyph_count:int
    limitations:list[str]

def generate_local_font(request:LocalFontRequest,base_font_path:Path)->LocalFontResponse:
    del base_font_path  # 사용자 윤곽만으로 완성하며 기본 폰트 글리프를 병합하지 않는다.
    if not request.override_font_path:raise RuntimeError("INSUFFICIENT_COMPONENT_COVERAGE:missing_override")
    font=TTFont(request.override_font_path);cmap=font.getBestCmap();hangul={code for code in cmap if 0xAC00<=code<=0xD7A3}
    if len(hangul)!=11172:raise RuntimeError(f"INSUFFICIENT_COMPONENT_COVERAGE:hangul={len(hangul)}")
    overridden=len(cmap)
    styles={100:"Thin",200:"ExtraLight",300:"Light",400:"Regular",500:"Medium",600:"SemiBold",700:"Bold",800:"ExtraBold",900:"Black"};style=styles.get(request.weight_class,"Regular")
    values={1:request.family_name,2:style,4:f"{request.family_name} {style}",5:f"Version {request.version}",6:request.postscript_name}
    for record in font["name"].names:
        if record.nameID in values:record.string=values[record.nameID].encode(record.getEncoding(),errors="replace")
    font["OS/2"].usWeightClass=request.weight_class
    out=Path(request.output_dir).resolve();out.mkdir(parents=True,exist_ok=True);files={}
    ttf=out/f"{request.postscript_name}.ttf";font.flavor=None;font.save(ttf);files["ttf"]=str(ttf)
    if "otf" in request.requested_formats:
        opentype=TTFont(ttf);opentype.flavor=None;otf=out/f"{request.postscript_name}.otf";opentype.save(otf);files["otf"]=str(otf)
    if "woff2" in request.requested_formats:
        web=TTFont(ttf);web.flavor="woff2";woff2=out/f"{request.postscript_name}.woff2";web.save(woff2);files["woff2"]=str(woff2)
    validation=validate_font_file(ttf,set(range(0xAC00,0xD7A4)))
    if not validation["valid"]:raise RuntimeError("FONT_VALIDATION_FAILED:"+",".join(validation["errors"]))
    return LocalFontResponse(files=files,glyph_count=len(font.getBestCmap()),limitations=[f"사용자 입력에서 규칙 기반으로 조합한 {overridden}개 글리프를 적용했습니다.","문맥별 자모 추정 결과는 원본 11,172자 필기와 같다고 보장할 수 없습니다.","품질 점수가 낮은 글자는 검토 후 직접 덮어쓰는 것을 권장합니다."])
