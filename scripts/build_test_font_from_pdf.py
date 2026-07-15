from pathlib import Path
import argparse
import json
import cv2
import fitz
import numpy as np
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("--output", type=Path, default=ROOT / "public" / "fontmaru-user-test.ttf")
args = parser.parse_args()
SOURCE = args.source
OUT = args.output
GLYPH_DIR = ROOT / "output" / "glyphs"
GROUPS = json.loads((ROOT / "config" / "font-character-groups.json").read_text(encoding="utf-8"))
CHARS = GROUPS["hangul"] + list(GROUPS["uppercase"]) + list(GROUPS["lowercase"]) + list(GROUPS["number"]) + list(GROUPS["symbol"])
PAGE_COUNT = (len(CHARS) + 11) // 12

GLYPH_DIR.mkdir(parents=True, exist_ok=True)
doc = fitz.open(SOURCE)
assert len(doc) == PAGE_COUNT, f"문자 매니페스트 {len(CHARS)}자 기준 {PAGE_COUNT}페이지가 필요하지만 입력 PDF는 {len(doc)}페이지입니다."
glyphs, metrics, cmap = {}, {}, {}

empty = TTGlyphPen(None); glyphs[".notdef"] = empty.glyph(); metrics[".notdef"] = (1000, 0)
scale = 3.0
for page_no, page in enumerate(doc):
    pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
    img = cv2.imdecode(np.frombuffer(pix.tobytes("png"), np.uint8), cv2.IMREAD_COLOR)
    for n in range(12):
        idx = page_no * 12 + n
        if idx >= len(CHARS):
            continue
        col, row = n % 3, n // 3
        x0 = int((36 + col * (167.76 + 10) + 20) * scale)
        x1 = int((36 + col * (167.76 + 10) + 167.76 - 20) * scale)
        y0 = int((120 + row * 160 + 35) * scale)
        y1 = int((120 + row * 160 + 150 - 15) * scale)
        crop = img[y0:y1, x0:x1]
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        mask = np.where(gray < 65, 255, 0).astype(np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        cv2.imwrite(str(GLYPH_DIR / f"{idx+1:02d}-{CHARS[idx]}.png"), mask)
        contours, hierarchy = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
        pen = TTGlyphPen(None)
        if contours:
            points = np.vstack(contours).reshape(-1, 2)
            bx, by, bw, bh = cv2.boundingRect(points)
            factor = min(720 / max(bw, 1), 720 / max(bh, 1))
            ox = (1000 - bw * factor) / 2 - bx * factor
            oy = 120 + bh * factor + by * factor
            for ci, contour in enumerate(contours):
                pts = contour.reshape(-1, 2)
                if len(pts) < 3: continue
                if hierarchy is not None and hierarchy[0][ci][3] >= 0: pts = pts[::-1]
                converted = [(float(x * factor + ox), float(oy - y * factor)) for x, y in pts]
                pen.moveTo(converted[0])
                for point in converted[1:]: pen.lineTo(point)
                pen.closePath()
        name = f"uni{ord(CHARS[idx]):04X}"
        glyphs[name] = pen.glyph(); metrics[name] = (1000, 0); cmap[ord(CHARS[idx])] = name

order = [".notdef"] + [cmap[ord(c)] for c in CHARS]
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=900, descent=-100); fb.setupNameTable({"familyName":"Fontmaru User Test","styleName":"Regular","uniqueFontIdentifier":"FontmaruUserTest-Regular","fullName":"Fontmaru User Test","psName":"FontmaruUserTest-Regular"})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-100, usWinAscent=900, usWinDescent=100); fb.setupPost(); fb.setupMaxp()
OUT.parent.mkdir(parents=True, exist_ok=True); fb.save(OUT)
print(f"created {OUT} with {len(cmap)} recognized glyphs")
