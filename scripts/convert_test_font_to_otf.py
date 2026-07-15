from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
source = TTFont(ROOT / "public" / "fontmaru-user-test.ttf")
order = source.getGlyphOrder()
glyph_set = source.getGlyphSet()
cmap = source.getBestCmap()
metrics = {name: source["hmtx"][name] for name in order}
char_strings = {}
for name in order:
    pen = T2CharStringPen(metrics[name][0], glyph_set)
    glyph_set[name].draw(pen)
    char_strings[name] = pen.getCharString(private=None, globalSubrs=None)

fb = FontBuilder(1000, isTTF=False)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(cmap)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=900, descent=-100)
fb.setupNameTable({"familyName":"Fontmaru User Test","styleName":"Regular","uniqueFontIdentifier":"FontmaruUserTest-Regular-OTF","fullName":"Fontmaru User Test","psName":"FontmaruUserTest-Regular"})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-100, usWinAscent=900, usWinDescent=100)
fb.setupPost()
fb.setupCFF("FontmaruUserTest-Regular", {"FullName":"Fontmaru User Test","FamilyName":"Fontmaru User Test","Weight":"Regular"}, char_strings, {})
fb.save(ROOT / "public" / "fontmaru-user-test.otf")
print("created public/fontmaru-user-test.otf")
