from app.hangul import HANGUL_BASE,HANGUL_END,compose_hangul,decompose_hangul,layout_component_contours
def test_required_jongseong_examples():
    assert decompose_hangul("각").jongseong_index==1
    assert decompose_hangul("값").jongseong_index==18
    assert decompose_hangul("좋").jongseong_index==27
def test_all_modern_hangul_roundtrip():
    for code in range(HANGUL_BASE,HANGUL_END+1):
        value=decompose_hangul(chr(code));assert compose_hangul(value.choseong_index,value.jungseong_index,value.jongseong_index)==chr(code)
def test_jongseong_component_is_never_dropped():
    square=[[(0,0),(1,0),(1,1),(0,1)]]
    for char in ["각","값","읽","삶","넓","꽃","좋"]:
        contours=layout_component_contours(decompose_hangul(char),square,square,square)
        assert len(contours)==3
        assert min(y for x,y in contours[-1])>=.70
