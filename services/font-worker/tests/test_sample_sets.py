from app.sample_sets import get_basic_hangul_sample_characters,get_basic_hangul_sample_pages,validate_basic_sample_count
from app.hangul import decompose_hangul
def test_basic_set_exactly_444_unique():values=get_basic_hangul_sample_characters();assert len(values)==444;assert len(set(values))==444;assert validate_basic_sample_count()
def test_basic_set_context_coverage():values=[decompose_hangul(c) for c in get_basic_hangul_sample_characters()];assert {v.choseong_index for v in values}==set(range(19));assert {v.jungseong_index for v in values}==set(range(21));assert {v.jongseong_index for v in values if v.jongseong_index}==set(range(1,28))
def test_page_mapping_is_stable():cells=[c for p in get_basic_hangul_sample_pages() for c in p["cells"]];assert [c["global_index"] for c in cells]==list(range(444))
