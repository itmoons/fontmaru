from dataclasses import dataclass
from typing import Literal
from .hangul import HangulDecomposition
VowelType=Literal["vertical","horizontal","mixed"]
@dataclass(frozen=True)
class Placement:x:float;y:float;scale_x:float;scale_y:float
@dataclass(frozen=True)
class HangulLayoutPreset:key:str;initial:Placement;medial:Placement;final:Placement|None
VERTICAL={0,1,2,3,4,5,6,7,20};HORIZONTAL={8,12,13,17,18}
PRESETS={
 "vertical-no-final":HangulLayoutPreset("vertical-no-final",Placement(.06,.08,.43,.84),Placement(.50,.06,.43,.86),None),
 "vertical-final":HangulLayoutPreset("vertical-final",Placement(.08,.06,.40,.61),Placement(.51,.05,.40,.63),Placement(.12,.72,.76,.23)),
 "horizontal-no-final":HangulLayoutPreset("horizontal-no-final",Placement(.17,.05,.66,.42),Placement(.10,.49,.80,.39),None),
 "horizontal-final":HangulLayoutPreset("horizontal-final",Placement(.19,.04,.62,.31),Placement(.12,.37,.76,.29),Placement(.12,.72,.76,.23)),
 "mixed-no-final":HangulLayoutPreset("mixed-no-final",Placement(.07,.06,.38,.83),Placement(.43,.06,.50,.84),None),
 "mixed-final":HangulLayoutPreset("mixed-final",Placement(.08,.04,.36,.63),Placement(.43,.04,.49,.64),Placement(.12,.72,.76,.23)),
}
def vowel_type(index:int)->VowelType:return "vertical" if index in VERTICAL else "horizontal" if index in HORIZONTAL else "mixed"
def select_layout(value:HangulDecomposition)->HangulLayoutPreset:return PRESETS[f'{vowel_type(value.jungseong_index)}-{"final" if value.has_jongseong else "no-final"}']
def final_type(index:int)->str:
    if index==0:return "none"
    return "compound" if index in {3,5,6,9,10,11,12,13,14,15,18} else "double" if index in {2,20} else "single"
def variant_keys(value:HangulDecomposition)->dict[str,str]:
    vowel=vowel_type(value.jungseong_index);final=final_type(value.jongseong_index)
    return {"initial":f"initial:{vowel}:{'with-final' if value.has_jongseong else 'open'}", "medial":f"medial:{vowel}:{'with-final' if value.has_jongseong else 'open'}", "final":f"final:{final}:{vowel}" if value.has_jongseong else ""}
