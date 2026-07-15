def glyph_name(character:str)->str:
    code=ord(character)
    if character==" ":return "space"
    if "A"<=character<="Z" or "a"<=character<="z":return character
    return f"uni{code:04X}"
def font_coordinates(image_x:float,image_y:float,scale:float,offset_x:float,baseline:float)->tuple[float,float]:return image_x*scale+offset_x,baseline-image_y*scale
