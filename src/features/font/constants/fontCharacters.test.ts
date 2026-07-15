import { describe, expect, it } from "vitest";
import { FONT_CHARACTERS, REQUIRED_CHARACTER_COUNT, TEMPLATE_PAGE_COUNT } from "./fontCharacters";

describe("font character set", () => {
  it("contains exactly 558 unique characters", () => {
    expect(REQUIRED_CHARACTER_COUNT).toBe(558);
    expect(new Set(FONT_CHARACTERS.map(c => c.index)).size).toBe(558);
    expect(new Set(FONT_CHARACTERS.map(c => c.unicode)).size).toBe(558);
  });
  it("has correct category counts and pages", () => {
    const count = (category:string) => FONT_CHARACTERS.filter(c => c.category === category).length;
    expect(count("hangul")).toBe(444); expect(count("uppercase")).toBe(26); expect(count("lowercase")).toBe(26); expect(count("number")).toBe(10); expect(count("symbol")).toBe(52);
    expect(TEMPLATE_PAGE_COUNT).toBe(46);
    expect(FONT_CHARACTERS[FONT_CHARACTERS.length - 1]?.page).toBe(46);
  });
  it("covers all 27 Hangul final consonants", () => {
    const finals = FONT_CHARACTERS.filter(c => c.category === "hangul")
      .map(c => (c.character.codePointAt(0)! - 0xac00) % 28)
      .filter(value => value > 0);
    expect(new Set(finals).size).toBe(27);
    expect(new Set(finals)).toEqual(new Set(Array.from({ length: 27 }, (_, i) => i + 1)));
  });
});
