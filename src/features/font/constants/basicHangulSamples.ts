import { composeHangul } from "../utils/hangul";
const REPRESENTATIVE_MEDIALS=[0,4,20,8,13,18,9,14,19] as const;
const FINAL_MEDIALS=[0,8,13] as const;
const COMPRESSION_MEDIALS=[0,8] as const;
const REPRESENTATIVE_FINALS=[4,8,16,17,21] as const;
export function getBasicHangulSampleCharacters(){const ordered:string[]=[];const seen=new Set<string>();const add=(value:string)=>{if(!seen.has(value)){seen.add(value);ordered.push(value)}};for(let initial=0;initial<19;initial++)for(const medial of REPRESENTATIVE_MEDIALS)add(composeHangul(initial,medial,0));for(let medial=0;medial<21;medial++)add(composeHangul(0,medial,0));for(const medial of FINAL_MEDIALS)for(let final=1;final<28;final++)add(composeHangul(0,medial,final));for(let initial=0;initial<19;initial++)for(const medial of COMPRESSION_MEDIALS)for(const final of REPRESENTATIVE_FINALS)add(composeHangul(initial,medial,final));return ordered}
export const getBasicHangulSampleText=()=>getBasicHangulSampleCharacters().join("");
export interface TemplateCell{character:string;globalIndex:number;row:number;column:number;unicode:string}
export interface TemplatePage{pageNumber:number;cells:TemplateCell[]}
export function getBasicHangulSamplePages(options:{columns?:number;rows?:number}={}):TemplatePage[]{const columns=options.columns??3,rows=options.rows??4,pageSize=columns*rows;return Array.from({length:Math.ceil(444/pageSize)},(_,pageIndex)=>({pageNumber:pageIndex+1,cells:getBasicHangulSampleCharacters().slice(pageIndex*pageSize,(pageIndex+1)*pageSize).map((character,offset)=>({character,globalIndex:pageIndex*pageSize+offset,row:Math.floor(offset/columns),column:offset%columns,unicode:`U+${character.codePointAt(0)!.toString(16).toUpperCase()}`}))}))}
export const validateBasicSampleCount=()=>{const values=getBasicHangulSampleCharacters();return values.length===444&&new Set(values).size===444};
export const BASIC_PUNCTUATION=[...`!"#$%&'()*+,-./:;<=>?@[\\]^_\`{|}~`];
export const KOREAN_SYMBOLS=[..."₩·…“”‘’〈〉《》「」『』【】※℃°"];
