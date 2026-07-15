from dataclasses import dataclass
HANGUL_BASE=0xAC00;HANGUL_END=0xD7A3
CHOSEONG=list("ᄀᄁᄂᄃᄄᄅᄆᄇᄈᄉᄊᄋᄌᄍᄎᄏᄐᄑᄒ")
JUNGSEONG=list("ᅡᅢᅣᅤᅥᅦᅧᅨᅩᅪᅫᅬᅭᅮᅯᅰᅱᅲᅳᅴᅵ")
JONGSEONG=[""]+list("ᆨᆩᆪᆫᆬᆭᆮᆯᆰᆱᆲᆳᆴᆵᆶᆷᆸᆹᆺᆻᆼᆽᆾᆿᇀᇁᇂ")
@dataclass(frozen=True)
class HangulDecomposition:
    character:str;code_point:int;choseong_index:int;jungseong_index:int;jongseong_index:int;choseong:str;jungseong:str;jongseong:str|None
    @property
    def has_jongseong(self):return self.jongseong_index>0
def decompose_hangul(character:str)->HangulDecomposition:
    code=ord(character); 
    if not HANGUL_BASE<=code<=HANGUL_END:raise ValueError("NOT_MODERN_HANGUL")
    index=code-HANGUL_BASE;cho=index//588;jung=(index%588)//28;jong=index%28
    return HangulDecomposition(character,code,cho,jung,jong,CHOSEONG[cho],JUNGSEONG[jung],JONGSEONG[jong] or None)
def compose_hangul(choseong_index:int,jungseong_index:int,jongseong_index:int=0)->str:
    if not(0<=choseong_index<19 and 0<=jungseong_index<21 and 0<=jongseong_index<28):raise ValueError("INVALID_JAMO_INDEX")
    return chr(HANGUL_BASE+(choseong_index*21+jungseong_index)*28+jongseong_index)

def layout_component_contours(decomposition:HangulDecomposition,choseong_contours:list,jungseong_contours:list,jongseong_contours:list|None=None)->list[list[tuple[float,float]]]:
    """설정 모듈의 문맥별 preset으로 자모 윤곽을 배치한다."""
    from .hangul_layouts import select_layout
    preset=select_layout(decomposition)
    def place(contours,box):
        return [[(box.x+px*box.scale_x,box.y+py*box.scale_y) for px,py in contour] for contour in contours]
    result=place(choseong_contours,preset.initial)+place(jungseong_contours,preset.medial)
    if decomposition.has_jongseong:
        if not jongseong_contours:raise ValueError(f"MISSING_JONGSEONG_COMPONENT:{decomposition.character}:{decomposition.jongseong_index}")
        result+=place(jongseong_contours,preset.final)
    return result
