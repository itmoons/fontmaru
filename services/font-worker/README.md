# Fontmaru worker

The worker claims queued jobs using the Supabase service role, loads private glyph inputs, runs the local rule-based Hangul composition engine, and reports real stages.

The endpoint defaults to `LOCAL_FONT_ENDPOINT=http://127.0.0.1:8080/v1/generate-font` and rejects non-loopback addresses. `LOCAL_BASE_FONT_PATH` points to an OFL-licensed local font used only as an OpenType table container; all 11,172 Hangul glyph outlines are replaced by the user's locally composed outlines. No external AI, OCR, or font-generation API is called.

```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt
uvicorn app.main:app --reload --port 8080
pytest
```
