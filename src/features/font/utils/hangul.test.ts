import { describe,expect,it } from "vitest";
import { composeHangul,decomposeHangul,HANGUL_BASE,HANGUL_END } from "./hangul";
describe("Hangul decomposition",()=>{
 it("decomposes jongseong examples exactly",()=>{expect(decomposeHangul("각")).toMatchObject({choseongIndex:0,jungseongIndex:0,jongseongIndex:1,jongseong:"ᆨ"});expect(decomposeHangul("값").jongseongIndex).toBe(18);expect(decomposeHangul("좋").jongseongIndex).toBe(27)});
 it("round-trips all 11,172 modern Hangul syllables",()=>{for(let code=HANGUL_BASE;code<=HANGUL_END;code++){const d=decomposeHangul(String.fromCodePoint(code));expect(composeHangul(d.choseongIndex,d.jungseongIndex,d.jongseongIndex)).toBe(String.fromCodePoint(code))}});
});
