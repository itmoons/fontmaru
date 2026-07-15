from pathlib import Path
import json
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
TEST = ROOT / "public" / "fontmaru-user-test.ttf"
BASE = Path(r"C:\Windows\Fonts\NotoSansKR-VF.ttf")
GROUPS = json.loads((ROOT / "config" / "font-character-groups.json").read_text(encoding="utf-8"))
HANGUL_SAMPLES = GROUPS["hangul"]

hand = TTFont(TEST)
base_var = TTFont(BASE)
base = instantiateVariableFont(base_var, {"wght": 400}, inplace=False)
hand_set, hand_cmap = hand.getGlyphSet(), hand.getBestCmap()
base_cmap = base.getBestCmap()
factor = base["head"].unitsPerEm / hand["head"].unitsPerEm

for char in HANGUL_SAMPLES:
    code = ord(char)
    if code not in hand_cmap or code not in base_cmap:
        continue
    target_name = base_cmap[code]
    pen = TTGlyphPen(base.getGlyphSet())
    transformed = TransformPen(pen, (factor, 0, 0, factor, 0, 0))
    hand_set[hand_cmap[code]].draw(transformed)
    base["glyf"][target_name] = pen.glyph()

name_values = {
    1: "Fontmaru Full Preview",
    2: "Regular",
    4: "Fontmaru Full Preview Regular",
    6: "FontmaruFullPreview-Regular",
}
for record in base["name"].names:
    if record.nameID in name_values:
        record.string = name_values[record.nameID].encode(record.getEncoding(), errors="replace")
base.save(TEST)
print(f"full coverage font created: {len(base.getBestCmap())} characters")
