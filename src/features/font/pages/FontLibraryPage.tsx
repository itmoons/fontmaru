import { useEffect, useRef, useState } from "react";
import { Download, Heart, Loader2, Type } from "lucide-react";
import { Link } from "react-router-dom";
import { AuthControl } from "../components/AuthControl";
import { getUserFontDownloadUrl, getUserFontUrl, listUserFonts, toggleFavorite, type UserFont } from "../api/userFontRepository";
import { useAsyncData } from "../hooks/useFontData";
import "../library.css";

const SAMPLE = "오늘도 나답게 천천히\n각 값 읽 삶 넓 꽃 좋\nABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789";
export function FontLibraryPage() {
  const { data: fonts, loading, error, retry } = useAsyncData(listUserFonts, []);
  const [selected, setSelected] = useState<UserFont | null>(null);
  const [family, setFamily] = useState("sans-serif");
  const [text, setText] = useState(SAMPLE);
  const [size, setSize] = useState(42);
  const previewRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!selected) return;
    let face: FontFace | undefined;
    void getUserFontUrl(selected).then(async url => {
      const name = `fontmaru-library-${selected.id}`;
      face = new FontFace(name, `url(${JSON.stringify(url)})`);
      await face.load(); document.fonts.add(face); setFamily(name);
      if (previewRef.current) previewRef.current.scrollTop = 0;
    }).catch(console.error);
    return () => { if (face) document.fonts.delete(face); };
  }, [selected]);
  async function download(path: string | null) { if (path) location.href = await getUserFontDownloadUrl(path); }
  return <main className="fm fm-library">
    <header><Link className="fm-logo" to="/" aria-label="폰트마루 홈"><img src="/brand/fontmaru-logo.png" alt="폰트마루 - 내 손글씨로 만드는 나만의 폰트" /></Link><b>내 폰트 보관함</b><div className="fm-header-right"><Link to="/font/new">새 폰트 만들기</Link><AuthControl /></div></header>
    <section className="fm-library-body">
      <div className="fm-library-title"><span>MY FONT LIBRARY</span><h1>저장된 내 폰트</h1><p>생성이 완료된 폰트는 계정에 안전하게 보관됩니다.</p></div>
      {loading ? <Loader2 className="spin" /> : error ? <p>{error}</p> : fonts?.length ? <>
        <div className="fm-library-grid">{fonts.map(font => <article className={selected?.id === font.id ? "active" : ""} key={font.id} onClick={() => setSelected(font)}><Type /><div><h3>{font.display_name}</h3><p>{font.font_family}</p><small>{new Date(font.created_at).toLocaleDateString("ko-KR")}</small></div><button aria-label="즐겨찾기" onClick={event => { event.stopPropagation(); void toggleFavorite(font.id, !font.is_favorite).then(retry); }}><Heart fill={font.is_favorite ? "currentColor" : "none"} /></button></article>)}</div>
        {selected && <div className="fm-library-preview"><div><label>크기 <input type="range" min="20" max="90" value={size} onChange={event => setSize(Number(event.target.value))} />{size}px</label></div><textarea ref={previewRef} value={text} onChange={event => setText(event.target.value)} style={{ fontFamily: family, fontSize: size }} /><footer>{[["TTF", selected.ttf_path], ["OTF", selected.otf_path], ["WOFF2", selected.woff2_path]].map(([format, path]) => <button key={format} disabled={!path} onClick={() => void download(path)}><Download />{format} 다운로드</button>)}</footer></div>}
      </> : <div className="fm-empty"><Type /><h3>저장된 폰트가 없습니다</h3><Link className="fm-primary" to="/font/new">첫 폰트 만들기</Link></div>}
    </section>
  </main>;
}
