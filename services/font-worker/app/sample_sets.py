from .hangul import compose_hangul
REPRESENTATIVE_MEDIALS=(0,4,20,8,13,18,9,14,19);FINAL_MEDIALS=(0,8,13);COMPRESSION_MEDIALS=(0,8);REPRESENTATIVE_FINALS=(4,8,16,17,21)
def get_basic_hangul_sample_characters()->list[str]:
    ordered=[];seen=set()
    def add(value):
        if value not in seen:seen.add(value);ordered.append(value)
    for initial in range(19):
        for medial in REPRESENTATIVE_MEDIALS:add(compose_hangul(initial,medial,0))
    for medial in range(21):add(compose_hangul(0,medial,0))
    for medial in FINAL_MEDIALS:
        for final in range(1,28):add(compose_hangul(0,medial,final))
    for initial in range(19):
        for medial in COMPRESSION_MEDIALS:
            for final in REPRESENTATIVE_FINALS:add(compose_hangul(initial,medial,final))
    return ordered
def get_basic_hangul_sample_text():return "".join(get_basic_hangul_sample_characters())
def get_basic_hangul_sample_pages(columns=3,rows=4):
    values=get_basic_hangul_sample_characters();size=columns*rows;return [{"page_number":page+1,"cells":[{"character":char,"global_index":page*size+offset,"row":offset//columns,"column":offset%columns,"unicode":f"U+{ord(char):04X}"} for offset,char in enumerate(values[page*size:(page+1)*size])]} for page in range((len(values)+size-1)//size)]
def validate_basic_sample_count():values=get_basic_hangul_sample_characters();return len(values)==444 and len(set(values))==444
BASIC_PUNCTUATION=list("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~")
KOREAN_SYMBOLS=list("₩·…“”‘’〈〉《》「」『』【】※℃°")
def get_default_character_set(include_english=True):
    values=get_basic_hangul_sample_characters()+list("0123456789")+BASIC_PUNCTUATION+KOREAN_SYMBOLS
    if include_english:values+=list("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    return values
