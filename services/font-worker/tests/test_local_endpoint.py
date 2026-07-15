from pathlib import Path
import pytest
from app.local_endpoint import LocalFontRequest,generate_local_font
BASE=Path(r"C:\Windows\Fonts\NotoSansKR-VF.ttf")
@pytest.mark.skipif(not BASE.exists(),reason="local OFL base font is not installed")
def test_local_endpoint_refuses_base_font_fallback(tmp_path:Path):
    with pytest.raises(RuntimeError,match="INSUFFICIENT_COMPONENT_COVERAGE"):
        generate_local_font(LocalFontRequest(output_dir=str(tmp_path),family_name="Fontmaru Local Test",postscript_name="FontmaruLocalTest",requested_formats=["ttf"]),BASE)
