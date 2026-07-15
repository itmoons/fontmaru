import json
from pathlib import Path
from urllib.request import Request,urlopen
from .local_endpoint import LocalFontResponse
def request_local_font(endpoint:str,*,output_dir:Path,family_name:str,postscript_name:str,requested_formats:list[str],override_font_path:Path|None=None,weight_class:int=400)->LocalFontResponse:
    body=json.dumps({"output_dir":str(output_dir.resolve()),"family_name":family_name,"postscript_name":postscript_name,"requested_formats":requested_formats,"override_font_path":str(override_font_path.resolve()) if override_font_path else None,"weight_class":weight_class}).encode()
    request=Request(endpoint,data=body,headers={"content-type":"application/json"},method="POST")
    with urlopen(request,timeout=300) as response:return LocalFontResponse.model_validate_json(response.read())
