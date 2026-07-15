import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Cloud,
  Download,
  Eraser,
  FileUp,
  Leaf,
  Loader2,
  MousePointer2,
  PenLine,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import FontRoutes from "./features/font/pages/FontRoutes";
import { StudioPage } from "./features/font/pages/StudioPage";
import { FONT_CHARACTERS, TEMPLATE_PAGE_COUNT } from "./features/font/constants/fontCharacters";
import { createFontProject } from "./features/font/api/fontProjectApi";
import { uploadSourcePage } from "./features/font/api/fontUploadApi";
import { supabase } from "./supabase";
import { AuthControl } from "./features/font/components/AuthControl";
import { wakeFontWorker } from "./features/font/api/fontWorkerApi";

const hangulSamples = [
  "가",
  "나",
  "다",
  "라",
  "마",
  "바",
  "사",
  "아",
  "자",
  "차",
  "카",
  "타",
  "파",
  "하",
  "고",
  "노",
  "도",
  "로",
  "모",
  "보",
  "소",
  "오",
  "조",
  "초",
  "코",
  "토",
  "포",
  "호",
  "구",
  "누",
  "두",
  "루",
  "무",
  "부",
  "수",
  "우",
  "주",
  "추",
  "쿠",
  "투",
  "푸",
  "후",
  "기",
  "니",
  "디",
  "리",
  "미",
  "비",
  "시",
  "이",
  "지",
  "치",
  "키",
  "티",
  "피",
  "히",
];
const latinUpper = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const latinLower = [..."abcdefghijklmnopqrstuvwxyz"];
const numbers = [..."0123456789"];
const symbols = [...".,!?;:'\"()[]{}+-=*/@#%&_<>₩~"];
const legacyChars = [
  ...hangulSamples,
  ...latinUpper,
  ...latinLower,
  ...numbers,
  ...symbols,
];
const chars = FONT_CHARACTERS.map((item) => item.character);
const templatePages = TEMPLATE_PAGE_COUNT;

function Logo() {
  return (
    <a className="logo" href="#top" aria-label="폰트마루 홈">
      <img src="/brand/fontmaru-logo.png" alt="폰트마루 - 내 손글씨로 만드는 나만의 폰트" />
    </a>
  );
}

function App() {
  const { pathname } = useLocation();

  if (pathname === "/font") return <Navigate to="/" replace />;
  if (pathname === "/studio" || pathname === "/editor") return <StudioPage />;
  if (pathname.startsWith("/font/")) return <FontRoutes />;
  return <LandingPage />;
}

function LandingPage() {
  const [studio, setStudio] = useState(false);
  const [mode, setMode] = useState<"draw" | "upload">("upload");
  if (studio)
    return (
      <Studio mode={mode} setMode={setMode} close={() => setStudio(false)} />
    );
  return (
    <div id="top">
      <header>
        <Logo />
        <nav>
          <a href="#how">만드는 방법</a>
          <a href="#examples">폰트 미리보기</a>
          <a href="#faq">도움말</a>
        </nav>
        <div className="header-actions">
          <button className="small-primary" onClick={() => setStudio(true)}>
            폰트 만들기
          </button>
          <AuthControl />
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <PenLine size={15} /> 내 글씨를 세상에 하나뿐인 폰트로
            </div>
            <h1>
              몇 글자만 쓰면,
              <br />
              <em>모든 한글</em>이 됩니다.
            </h1>
            <p>
              종이에 쓰거나 화면에 바로 그려보세요. 글씨의 모양과 흐름을 살펴
              11,172자의 한글 폰트로 정성껏 완성해 드려요.
            </p>
            <div className="hero-buttons">
              <button
                className="primary"
                onClick={() => {
                  setMode("upload");
                  setStudio(true);
                }}
              >
                PDF로 폰트 만들기 <ArrowRight size={18} />
              </button>
              <a href="#how" className="secondary">
                어떻게 만드나요?
              </a>
            </div>
            <div className="trust">
              <span>
                <Check /> 설치 없이 바로
              </span>
              <span>
                <Check /> 작업 자동 저장
              </span>
              <span>
                <Check /> 3가지 파일 자동 생성
              </span>
            </div>
          </div>
          <div className="hero-card">
            <div className="paper-dots" />
            <div className="paper-top">
              <span>나의 첫 번째 폰트</span>
              <span className="live">
                <i /> 글씨 살피는 중
              </span>
            </div>
            <div className="writing">
              오늘도 나답게,
              <br />한 글자씩 천천히.
            </div>
            <div className="baseline" />
            <div className="mini-progress">
              <span>글씨 특징을 배우고 있어요</span>
              <b>72%</b>
              <div>
                <i />
              </div>
            </div>
            <div className="float-card fc1">
              <span>
                <PenLine />
              </span>
              <b>한글+영문</b>
              <small>숫자·기호까지 한 번에</small>
            </div>
            <div className="float-card fc2">
              <span>
                <Check />
              </span>
              <b>11,172자</b>
              <small>자동으로 완성</small>
            </div>
          </div>
        </section>

        <section className="choice">
          <div className="section-head">
            <span>내게 편한 방법으로</span>
            <h2>어떻게 글씨를 입력할까요?</h2>
            <p>태블릿이 없어도 괜찮아요. 종이와 펜만 있으면 충분합니다.</p>
          </div>
          <div className="choice-grid">
            <button
              className="choice-card green"
              onClick={() => {
                setMode("upload");
                setStudio(true);
              }}
            >
              <div className="choice-icon">
                <FileUp />
              </div>
              <span className="badge">추천</span>
              <h3>작성한 PDF 올리기</h3>
              <p>
                양식에 손글씨를 쓴 뒤 PDF 한 파일로 올리세요. 나머지는 자동으로
                처리합니다.
              </p>
              <b>
                PDF 업로드 <ChevronRight />
              </b>
              <div className="sheet">
                <i>가</i><i>나</i><i>다</i><i>라</i>
              </div>
            </button>
            <button
              className="choice-card cream"
              onClick={() => {
                setMode("draw");
                setStudio(true);
              }}
            >
              <div className="choice-icon">
                <PenLine />
              </div>
              <h3>화면에 직접 쓰기</h3>
              <p>
                태블릿이나 펜이 있다면 화면에서 한 글자씩 입력할 수 있습니다.
                시간이 더 필요한 고급 방식입니다.
              </p>
              <b>
                직접 입력 시작 <ChevronRight />
              </b>
              <div className="scribble">가나다</div>
            </button>
          </div>
        </section>

        <section id="how" className="how">
          <div className="section-head light">
            <span>딱 세 단계면 충분해요</span>
            <h2>손글씨가 폰트가 되는 과정</h2>
          </div>
          <div className="steps">
            <article>
              <strong>01</strong>
              <div className="step-visual pick">
                <MousePointer2 />
                <span>그리기</span>
                <span>업로드</span>
              </div>
              <h3>원하는 방식을 골라요</h3>
              <p>화면에 직접 쓰거나 인쇄 양식을 이용하세요.</p>
            </article>
            <article>
              <strong>02</strong>
              <div className="step-visual glyphs">
                가 <i>나</i> 다
              </div>
              <h3>필수 글자를 정성껏 써요</h3>
              <p>한글 특징과 영문·숫자·기호 모양을 함께 분석해요.</p>
            </article>
            <article>
              <strong>03</strong>
              <div className="step-visual result">
                <Check /> 폰트 완성!
              </div>
              <h3>내 폰트를 확인해요</h3>
              <p>미리보기에서 확인하고 파일로 내려받으세요.</p>
            </article>
          </div>
        </section>

        <section id="examples" className="preview">
          <div className="preview-side">
            <span>완성 후에는</span>
            <h2>
              어떤 문장이든
              <br />내 글씨로.
            </h2>
            <p>
              메모, 다이어리, 카드, 영상 자막까지. 나만의 온기가 담긴 글씨를
              어디서든 사용하세요.
            </p>
            <div className="tags">
              <i>#일기</i>
              <i>#편지</i>
              <i>#굿즈</i>
              <i>#SNS</i>
            </div>
          </div>
          <div className="postcards">
            <div className="post p1">
              <small>오늘의 기록</small>
              <b>
                좋아하는 마음은
                <br />
                자꾸만 자란다.
              </b>
              <span>2026. 07. 11</span>
            </div>
            <div className="post p2">
              <Leaf />
              <b>
                행운은 늘<br />
                가까이에 있어
              </b>
              <span>from. 나의 손글씨</span>
            </div>
          </div>
        </section>
        <section id="faq" className="cta">
          <div>
            <Leaf />
            <h2>내 글씨, 폰트로 간직해 볼까요?</h2>
            <p>첫 3글자는 회원가입 없이 바로 써볼 수 있어요.</p>
          </div>
          <button className="primary" onClick={() => setStudio(true)}>
            무료로 시작하기 <ArrowRight />
          </button>
        </section>
      </main>
      <footer>
        <Logo />
        <p>누구나 쉽게 만드는 나만의 한글 폰트</p>
        <span>© 2026 Fontmaru</span>
      </footer>
    </div>
  );
}

function Studio({
  mode,
  setMode,
  close,
}: {
  mode: "draw" | "upload";
  setMode: (m: "draw" | "upload") => void;
  close: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [uploadStatus, setUploadStatus] = useState("");
  const [startingProject, setStartingProject] = useState(false);
  const [uploadedProjectId, setUploadedProjectId] = useState("");
  const remaining = chars.length - done.length;
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#18352a";
    ctx.lineWidth = 8;
  }, [idx, mode]);
  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * canvas.current!.width) / r.width,
      y: ((e.clientY - r.top) * canvas.current!.height) / r.height,
    };
  };
  const start = (e: React.PointerEvent) => {
    drawing.current = true;
    const p = pos(e),
      ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const p = pos(e),
      ctx = canvas.current!.getContext("2d")!;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const clear = () =>
    canvas.current?.getContext("2d")?.clearRect(0, 0, 420, 420);
  const save = () => {
    if (!done.includes(idx)) setDone([...done, idx]);
    clear();
    if (idx < chars.length - 1) setIdx(idx + 1);
  };
  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    setUploadStatus("양식을 확인하고 있어요...");
    const pages: string[] = [];
    const selectedFiles = Array.from(files);
    for (const file of selectedFiles) {
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        if (pdf.numPages !== templatePages) {
          setUploadStatus(`새 양식 PDF는 ${templatePages}페이지여야 해요. 현재 ${pdf.numPages}페이지예요.`);
          continue;
        }
        for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          const page = await pdf.getPage(pageNo);
          const viewport = page.getViewport({ scale: 1.35 });
          const preview = document.createElement("canvas");
          preview.width = viewport.width;
          preview.height = viewport.height;
          const context = preview.getContext("2d")!;
          await page.render({ canvasContext: context, viewport }).promise;
          pages.push(preview.toDataURL("image/jpeg", 0.9));
        }
      } else {
        pages.push(URL.createObjectURL(file));
      }
    }
    const next = [...uploaded, ...pages].slice(0, templatePages);
    setUploaded(next);
    setSourceFiles(selectedFiles);
    setUploadStatus(next.length === templatePages ? `${templatePages}페이지를 확인했습니다. 지금 자동으로 폰트를 만들고 있어요.` : `${next.length}장을 인식했어요.`);
    if (next.length === templatePages) void startUploadedProject(selectedFiles);
  };
  async function startUploadedProject(files: File[] = sourceFiles) {
    if (!files.length || startingProject) return;
    if (!supabase) { setUploadStatus("Supabase 환경변수를 확인해 주세요."); return; }
    setStartingProject(true);
    try {
      const resolvedName = "미리보기용 손글씨";
      let projectId = uploadedProjectId;
      if (!projectId) {
        const project = await createFontProject({ displayName: resolvedName, englishName: `UserFont${Date.now()}`, creationMethod: "template", purpose: "personal", visibility: "private", description: "metadata_pending", mode: "full" });
        for (let index = 0; index < files.length; index++) await uploadSourcePage(project.id, files[index].type === "application/pdf" ? 1 : index + 1, files[index]);
        projectId = project.id;
        setUploadedProjectId(project.id);
      }
      setUploadStatus("폰트 생성 작업을 등록하고 있어요...");
      const request = await supabase.functions.invoke("create-font-job", { body: { projectId, requestedFormats: ["ttf", "otf", "woff2"] } });
      if (request.error) throw new Error(`생성 작업 등록 실패: ${request.error.message}`);
      if (request.data?.jobId) await wakeFontWorker(request.data.jobId);
      window.location.href = `/font/${projectId}/generate`;
    } catch (error) {
      console.error(error);
      const detail = error instanceof Error ? error.message : "알 수 없는 오류";
      setUploadStatus(`${uploadedProjectId ? "폰트 생성 요청" : "프로젝트 생성"}에 실패했습니다: ${detail}. 버튼을 다시 누르면 같은 작업에서 재시도합니다.`);
    } finally { setStartingProject(false); }
  }
  return (
    <div className="studio">
      <aside>
        <Logo />
        <div className="studio-progress">
          <span>{mode === "draw" ? "직접 입력 진행률" : "PDF 준비 상태"}</span>
          <b>
            {mode === "draw"
              ? `${done.length} / ${chars.length}`
              : uploaded.length === templatePages
                ? "업로드 완료"
                : "파일을 선택해 주세요"}
          </b>
          <small>
            {mode === "draw"
              ? `${remaining}글자 남았어요`
              : uploaded.length === templatePages
                ? "이제 폰트 이름만 확인하면 됩니다"
                : "작성한 PDF 한 개면 충분합니다"}
          </small>
          <div>
            <i
              style={{
                width: `${mode === "draw" ? (done.length / chars.length) * 100 : (uploaded.length / templatePages) * 100}%`,
              }}
            />
          </div>
        </div>
        <nav>
          <button
            className={mode === "upload" ? "active" : ""}
            onClick={() => setMode("upload")}
          >
            <Upload /> PDF로 만들기 <small>추천</small>
          </button>
          <button
            className={mode === "draw" ? "active" : ""}
            onClick={() => setMode("draw")}
          >
            <PenLine /> 화면에 직접 쓰기
          </button>
        </nav>
        <div className="save-note">
          <Cloud /> 작업 내용은
          <br />
          자동으로 저장돼요
        </div>
      </aside>
      <section className="studio-main">
        <header>
          <div>
            <span>새 폰트 만들기</span>
            <b>{mode === "draw" ? "화면에 직접 쓰기" : "PDF 한 파일로 폰트 만들기"}</b>
          </div>
          {mode === "upload" && (
            <ol className="studio-stepper" aria-label="폰트 제작 단계">
              <li className="active"><i>1</i>PDF 업로드</li>
              <li className={uploaded.length === templatePages ? "active" : ""}><i>2</i>자동 제작</li>
              <li><i>3</i>미리보기</li>
              <li><i>4</i>이름·다운로드</li>
            </ol>
          )}
          <button onClick={close}>
            <X />
          </button>
        </header>
        {mode === "draw" ? (
          <div className="workspace">
            <div className="work-title">
              <span>{idx + 1}번째 글자</span>
              <h1>
                <em>‘{chars[idx]}’</em>를 따라 써주세요
              </h1>
              <p>회색 글자를 가이드 삼아 자연스럽게 써보세요.</p>
            </div>
            <div className="canvas-wrap">
              <canvas
                ref={canvas}
                width="420"
                height="420"
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={() => (drawing.current = false)}
              />
              <span>{chars[idx]}</span>
              <i className="guide-v" />
              <i className="guide-h" />
            </div>
            <div className="canvas-actions">
              <button onClick={clear}>
                <Eraser /> 지우기
              </button>
              <button onClick={clear}>
                <RotateCcw /> 다시 쓰기
              </button>
            </div>
            <button className="primary next" onClick={save}>
              이 글자 저장하기 <ArrowRight />
            </button>
            <div className="char-strip">
              {chars.slice(0, 8).map((c, i) => (
                <button
                  key={c}
                  className={i === idx ? "now" : done.includes(i) ? "done" : ""}
                  onClick={() => {
                    clear();
                    setIdx(i);
                  }}
                >
                  {done.includes(i) ? <Check /> : c}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="upload-work">
            <div className="work-title">
              <span>가장 쉬운 제작 방법</span>
              <h1>작성한 PDF 한 파일만 올려주세요</h1>
              <p>46페이지를 따로 올릴 필요가 없습니다. 하나의 PDF를 자동으로 읽고 바로 제작합니다.</p>
            </div>
            {!uploaded.length && (
              <div className="upload-guide">
                <div><b>1</b><span><strong>46쪽 양식 받기</strong><small>양식을 내려받아 인쇄합니다.</small></span></div>
                <div><b>2</b><span><strong>회색 글자 따라 쓰기</strong><small>검은 펜으로 회색 글자 위에 씁니다.</small></span></div>
                <div><b>3</b><span><strong>PDF 한 개로 저장</strong><small>46쪽을 순서대로 스캔해 올립니다.</small></span></div>
              </div>
            )}
            <label className="dropzone">
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf,.pdf"
                multiple
                onChange={(e) => onFiles(e.target.files)}
              />
              <Upload />
              <h3>{uploaded.length ? "다른 PDF로 바꾸기" : "PDF 파일 선택"}</h3>
              <p>클릭하거나 파일을 이곳에 끌어놓으세요 · PDF 30MB 이하</p>
            </label>
            {uploadStatus && <p className="upload-status"><Check /> {uploadStatus}</p>}
            <div className="thumbs">
              {uploaded.slice(0, 3).map((u, i) => (
                <div key={u}>
                  <img src={u} />
                  <span>{i + 1}장</span>
                </div>
              ))}
              {uploaded.length > 3 && <div className="thumb-summary">+{uploaded.length - 3}<small>페이지</small></div>}
            </div>
            {uploaded.length === templatePages && (
              <div className="font-export auto-start-card">
                {startingProject ? <Loader2 className="spin" /> : <Check />}
                <div><b>{startingProject ? "PDF 확인 완료" : "자동 제작이 멈췄습니다"}</b><span>{startingProject ? "이름 입력 없이 바로 미리보기용 폰트를 만들고 있습니다." : "아래 버튼을 누르면 같은 PDF로 다시 시작합니다."}</span></div>
                {!startingProject && <button className="primary" onClick={() => void startUploadedProject()}>다시 시작</button>}
              </div>
            )}
            <a
              className="secondary download"
              href="/fontmaru-handwriting-template.pdf"
              download
            >
              <Download /> 빈 양식 PDF 다운로드
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
export default App;
