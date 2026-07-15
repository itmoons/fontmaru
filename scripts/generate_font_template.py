from pathlib import Path
import json
import sys
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
import argparse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"services"/"font-worker"))
from app.sample_sets import get_default_character_set
OUTPUTS = [ROOT / "public" / "fontmaru-handwriting-template.pdf", ROOT / "output" / "pdf" / "fontmaru-handwriting-template.pdf"]
CHARS = get_default_character_set(include_english=True)
PAGE_COUNT = 46
parser=argparse.ArgumentParser()
parser.add_argument("--job-id",default="anonymous")
parser.add_argument("--user-id",default="anonymous")
parser.add_argument("--character-set-id",default="basic444-v1")
args=parser.parse_args()
pdfmetrics.registerFont(TTFont("Malgun", r"C:\Windows\Fonts\malgun.ttf"))
for output in OUTPUTS:
    output.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(output), pagesize=A4); width, height = A4
    green, ink, soft, pale = map(HexColor, ["#287A49", "#17342A", "#DCE7DD", "#F3F8EF"])
    for page in range(PAGE_COUNT):
        c.setFillColor(HexColor("#183326"))
        for mx,my in [(18,18),(width-32,18),(18,height-32),(width-32,height-32)]: c.rect(mx,my,14,14,fill=1,stroke=0)
        c.setFillColor(green); c.roundRect(36, height-76, 30, 30, 9, fill=1, stroke=0)
        c.setFillColor("white"); c.setFont("Malgun",14); c.drawCentredString(51,height-66,"잎")
        c.setFillColor(ink); c.setFont("Malgun",18); c.drawString(76,height-64,"내 손글씨 폰트 만들기")
        c.setFillColor(HexColor("#708078")); c.setFont("Malgun",8.5); c.drawRightString(width-36,height-61,f"{page+1} / {PAGE_COUNT}")
        c.setFillColor(HexColor("#EAF4ED")); c.roundRect(36,height-105,width-72,23,7,fill=1,stroke=0)
        c.setFillColor(green); c.setFont("Malgun",8.5); c.drawString(48,height-97,"① 회색 글자 위에   ② 검은 펜으로 한 번만   ③ 칸 밖으로 나가지 않게 써주세요")
        c.setFillColor(HexColor("#718078")); c.setFont("Malgun",6.3); c.drawRightString(width-42,height-115,"검은 모서리 네모는 인식 표시입니다. 가리지 마세요.")
        compact = page == PAGE_COUNT - 1
        mx, top = 36, height-120
        gap, cell_h = (6,98) if compact else (10,150)
        cell_w=(width-mx*2-10*2)/3
        slot_count = 18 if compact else 12
        page_start = 540 if compact else page*12
        for n in range(slot_count):
            idx, col, row = page_start+n, n%3, n//3; x=mx+col*(cell_w+10); y=top-(row+1)*cell_h-row*gap
            if idx >= len(CHARS):
                continue
            c.setFillColor("white"); c.setStrokeColor(soft); c.roundRect(x,y,cell_w,cell_h,10,fill=1,stroke=1)
            badge_h = 16 if compact else 19
            c.setFillColor(pale); c.roundRect(x+8,y+cell_h-badge_h-8,25,badge_h,7,fill=1,stroke=0)
            c.setFillColor(green); c.setFont("Malgun",7 if compact else 8); c.drawCentredString(x+20.5,y+cell_h-badge_h-2,str(idx+1))
            c.setFillColor(HexColor("#52665A")); c.setFont("Malgun",6 if compact else 7); c.drawRightString(x+cell_w-9,y+cell_h-20,f"‘{CHARS[idx]}’ 따라 쓰기")
            c.setFillColor(HexColor("#C1C9C3"));c.setFont("Malgun",4.5);c.drawString(x+9,y+5,f"{idx+1:03d} · U+{ord(CHARS[idx]):04X}")
            guide_y = y + (39 if compact else 62)
            c.setStrokeColor(HexColor("#D4DDD5")); c.setDash(2,3); c.line(x+cell_w/2,y+10,x+cell_w/2,y+cell_h-30); c.line(x+10,guide_y,x+cell_w-10,guide_y); c.setDash()
            c.setFillColor(HexColor("#E1E7E1")); c.setFont("Malgun",36 if compact else 52); c.drawCentredString(x+cell_w/2,y+(30 if compact else 49),CHARS[idx])
        c.setFillColor(HexColor("#77877F")); c.setFont("Malgun",7.5); c.drawString(36,22,"작성 완료 후 46쪽 전체를 페이지 순서대로 하나의 PDF로 저장해 주세요."); c.drawRightString(width-36,22,"fontmaru · 손글씨 양식"); c.showPage()
    c.save()
