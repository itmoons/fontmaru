import type { FontCharacterDefinition, FontCharacterCategory } from "../types/font";
import { BASIC_PUNCTUATION, getBasicHangulSampleCharacters, KOREAN_SYMBOLS } from "./basicHangulSamples";

const groups: Array<[FontCharacterCategory, string[]]> = [
  ["hangul", getBasicHangulSampleCharacters()],
  ["uppercase", [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]],
  ["lowercase", [..."abcdefghijklmnopqrstuvwxyz"]],
  ["number", [..."0123456789"]],
  ["symbol", [...BASIC_PUNCTUATION, ...KOREAN_SYMBOLS]],
];

export const FONT_CHARACTERS: FontCharacterDefinition[] = groups.flatMap(([category, characters]) =>
  characters.map((character) => ({ character, category })),
).map((item, index) => ({
  ...item,
  index,
  unicode: `U+${item.character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`,
  page: index < 540 ? Math.floor(index / 12) + 1 : 46,
  orderInPage: index < 540 ? index % 12 : index - 540,
  description: item.category !== "hangul" ? item.category : index < 171 ? "초성 문맥 171자" : index < 183 ? "중성 추가 문맥" : index < 264 ? "종성 27종·3방향" : "초성·종성 압축 문맥",
}));

export const REQUIRED_CHARACTER_COUNT = FONT_CHARACTERS.length;
export const TEMPLATE_PAGE_COUNT = 46;
