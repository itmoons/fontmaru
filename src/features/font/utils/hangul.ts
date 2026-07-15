export const HANGUL_BASE = 0xac00;
export const HANGUL_END = 0xd7a3;
export const CHOSEONG = [..."ᄀᄁᄂᄃᄄᄅᄆᄇᄈᄉᄊᄋᄌᄍᄎᄏᄐᄑᄒ"];
export const JUNGSEONG = [..."ᅡᅢᅣᅤᅥᅦᅧᅨᅩᅪᅫᅬᅭᅮᅯᅰᅱᅲᅳᅴᅵ"];
export const JONGSEONG = ["",..."ᆨᆩᆪᆫᆬᆭᆮᆯᆰᆱᆲᆳᆴᆵᆶᆷᆸᆹᆺᆻᆼᆽᆾᆿᇀᇁᇂ"];
export interface HangulDecomposition { character:string; codePoint:number; choseongIndex:number; jungseongIndex:number; jongseongIndex:number; choseong:string; jungseong:string; jongseong:string|null; hasJongseong:boolean }
export function decomposeHangul(character:string):HangulDecomposition{
 const codePoint=character.codePointAt(0); if(codePoint===undefined||codePoint<HANGUL_BASE||codePoint>HANGUL_END)throw new Error("현대 한글 완성형 문자가 아닙니다.");
 const syllableIndex=codePoint-HANGUL_BASE; const choseongIndex=Math.floor(syllableIndex/588); const jungseongIndex=Math.floor((syllableIndex%588)/28); const jongseongIndex=syllableIndex%28;
 return {character,codePoint,choseongIndex,jungseongIndex,jongseongIndex,choseong:CHOSEONG[choseongIndex],jungseong:JUNGSEONG[jungseongIndex],jongseong:jongseongIndex?JONGSEONG[jongseongIndex]:null,hasJongseong:jongseongIndex>0};
}
export function composeHangul(choseongIndex:number,jungseongIndex:number,jongseongIndex=0){if(choseongIndex<0||choseongIndex>=19||jungseongIndex<0||jungseongIndex>=21||jongseongIndex<0||jongseongIndex>=28)throw new RangeError("한글 자모 인덱스 범위를 벗어났습니다.");return String.fromCodePoint(HANGUL_BASE+(choseongIndex*21+jungseongIndex)*28+jongseongIndex)}
export const classifyJongseong=(index:number):"none"|"single"|"cluster"=>index===0?"none":[3,5,6,9,10,11,12,13,14,15,18].includes(index)?"cluster":"single";

