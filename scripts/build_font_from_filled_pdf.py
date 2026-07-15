from pathlib import Path
import argparse
import sys
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/"services"/"font-worker"))
from app.source_pipeline import extract_template_pdf
from app.contextual_jamo_engine import build_contextual_override
from app.local_endpoint import LocalFontRequest,generate_local_font

parser=argparse.ArgumentParser(description="작성된 Fontmaru PDF에서 프로젝트별 로컬 폰트를 생성합니다.")
parser.add_argument("pdf",type=Path);parser.add_argument("--family",default="Fontmaru PDF Test");parser.add_argument("--postscript",default="FontmaruPdfTest");parser.add_argument("--output",type=Path,default=ROOT/"output"/"fonts"/"pdf-test");parser.add_argument("--base-font",type=Path,default=Path(r"C:\Windows\Fonts\NotoSansKR-VF.ttf"));args=parser.parse_args()
args.output.mkdir(parents=True,exist_ok=True);masks=extract_template_pdf(args.pdf.read_bytes());override,report=build_contextual_override(masks,args.output/"user-contextual-override.ttf");result=generate_local_font(LocalFontRequest(output_dir=str(args.output),family_name=args.family,postscript_name=args.postscript,requested_formats=["ttf","woff2"],override_font_path=str(override)),args.base_font)
print({"input":str(args.pdf),"extracted":len(masks),"composition":report,"files":result.files,"limitations":result.limitations})
