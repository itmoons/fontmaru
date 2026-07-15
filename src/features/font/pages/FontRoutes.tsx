import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileImage,
  FileText,
  Loader2,
  PenLine,
  RefreshCw,
  Save,
  Upload,
} from "lucide-react";
import { supabase } from "../../../supabase";
import {
  FONT_CHARACTERS,
  REQUIRED_CHARACTER_COUNT,
  TEMPLATE_PAGE_COUNT,
} from "../constants/fontCharacters";
import {
  createFontProject,
  getFontProject,
} from "../api/fontProjectApi";
import { listGlyphs, saveDrawnGlyph } from "../api/fontGlyphApi";
import { uploadSourcePage } from "../api/fontUploadApi";
import { queueFontGeneration } from "../api/fontJobApi";
import { wakeFontWorker } from "../api/fontWorkerApi";
import { listFontBuilds, signedBuildUrl } from "../api/fontBuildRepository";
import { useAsyncData } from "../hooks/useFontData";
import {
  progress,
  validateEnglishName,
  validateUpload,
} from "../utils/validation";
import type { CreationMethod, FontGlyph, FontProject } from "../types/font";
import "../font.css";
import "../auth.css";
import { AdvancedWritePage, GeneratePage, ResultPage, StylePage } from "./WorkflowPages";
import { LogoGalleryPage } from "./LogoGalleryPage";
import { JongseongDebugPage } from "./JongseongDebugPage";
import { PrecisionEditorPage } from "./PrecisionEditorPage";
import { StudioPage } from "./StudioPage";
import { FontLibraryPage } from "./FontLibraryPage";
import "../logo-gallery.css";
import { AuthControl } from "../components/AuthControl";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fm">
      <header>
        <Link to="/" className="fm-logo" aria-label="폰트마루 홈">
          <img src="/brand/fontmaru-logo.png" alt="폰트마루 - 내 손글씨로 만드는 나만의 폰트" />
        </Link>
        <nav>
          <Link to="/">서비스 소개</Link>
          <Link to="/font/library">내 폰트 보관함</Link>
          <Link to="/font/new">새 폰트 만들기</Link>
        </nav>
        <div className="fm-header-right">
          <AuthControl />
        </div>
      </header>
      {children}
    </div>
  );
}
function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="fm-notice">
      <AlertCircle />
      {children}
    </div>
  );
}
function Loading() {
  return (
    <div className="fm-center">
      <Loader2 className="spin" /> 불러오는 중...
    </div>
  );
}
function MethodIcon({ method }: { method: CreationMethod }) {
  return method === "template" ? (
    <FileText />
  ) : method === "draw" ? (
    <PenLine />
  ) : (
    <FileImage />
  );
}

function NewProject() {
  const nav = useNavigate();
  const [query] = useSearchParams();
  const [method, setMethod] = useState<CreationMethod>(
    (query.get("method") as CreationMethod) || "template",
  );
  const [displayName, setDisplayName] = useState("");
  const [englishName, setEnglishName] = useState("");
  const [description, setDescription] = useState("");
  const [fontMode, setFontMode] = useState<"quick" | "full">("full");
  const [sampleMode, setSampleMode] = useState<"basic444" | "advanced" | "custom">("basic444");
  const [purpose, setPurpose] = useState("personal");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (!displayName.trim() || !validateEnglishName(englishName)) {
      setError("폰트 표시 이름과 올바른 영문 이름을 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const p = await createFontProject({
        displayName: displayName.trim(),
        englishName,
        creationMethod: method,
        purpose,
        visibility,
        description,
        mode: fontMode,
        sampleMode,
      });
      nav(`/font/new/${method}?project=${p.id}`);
    } catch (e) {
      console.error(e);
      setError(
        "프로젝트를 생성하지 못했습니다. 로그인과 중복 이름을 확인해 주세요.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Shell>
      <main className="fm-narrow">
        <Link className="fm-back" to="/font">
          <ArrowLeft /> 돌아가기
        </Link>
        <span className="fm-kicker">NEW FONT PROJECT</span>
        <h1>새 폰트 프로젝트</h1>
        <p>프로젝트 정보와 제작 방식을 선택해 주세요.</p>
        <div className="fm-form">
          <label>
            폰트 표시 이름
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="예: 지윤의 도장체"
            />
          </label>
          <label>
            영문 폰트 이름
            <input
              value={englishName}
              onChange={(e) => setEnglishName(e.target.value)}
              placeholder="JiyoonStamp"
            />
            <small>영문, 숫자, 하이픈만 사용할 수 있습니다.</small>
          </label>
          <label>
            폰트 설명
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="글씨의 특징과 사용 목적을 적어주세요" />
          </label>
          <label>
            생성 범위
            <select value={fontMode} onChange={(e) => setFontMode(e.target.value as "quick" | "full")}>
              <option value="quick">빠른 폰트 · 실사용 약 2,780자</option>
              <option value="full">전체 폰트 · 현대 한글 11,172자</option>
            </select>
          </label>
          <label>
            글자 수집 모드
            <select value={sampleMode} onChange={(e) => setSampleMode(e.target.value as "basic444" | "advanced" | "custom")}>
              <option value="basic444">기본 444자 · 권장</option>
              <option value="advanced">고급 · 문맥 표본 추가</option>
              <option value="custom">직접 입력 · 필요한 문자 선택</option>
            </select>
            <small>현재 PDF는 기본 444자와 선택한 숫자·영문·기호 페이지로 생성됩니다.</small>
          </label>
          <fieldset>
            <legend>제작 방식</legend>
            <div className="fm-method-select">
              {(["template", "draw", "upload"] as CreationMethod[]).map((m) => (
                <button
                  type="button"
                  className={method === m ? "active" : ""}
                  key={m}
                  onClick={() => setMethod(m)}
                >
                  <MethodIcon method={m} />
                  <b>
                    {m === "template"
                      ? "양식 작성"
                      : m === "draw"
                        ? "직접 쓰기"
                        : "이미지 업로드"}
                  </b>
                  {method === m && <Check />}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="fm-two">
            <label>
              사용 목적
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              >
                <option value="personal">개인용</option>
                <option value="commercial">상업용</option>
                <option value="website">웹사이트용</option>
                <option value="emoji">이모티콘용</option>
                <option value="other">기타</option>
              </select>
            </label>
            <label>
              공개 여부
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as "private" | "public")
                }
              >
                <option value="private">비공개</option>
                <option value="public">공개</option>
              </select>
            </label>
          </div>
          {error && <Notice>{error}</Notice>}
          <button
            className="fm-primary wide"
            disabled={saving}
            onClick={submit}
          >
            {saving ? <Loader2 className="spin" /> : <ArrowRight />} 프로젝트
            만들고 시작
          </button>
        </div>
      </main>
    </Shell>
  );
}

function WorkPage({ method }: { method: CreationMethod }) {
  const [q] = useSearchParams();
  const id = q.get("project");
  if (!id) return <Navigate to="/font/new" />;
  if (method === "draw") return <DrawWork projectId={id} />;
  return <UploadWork projectId={id} method={method} />;
}
function UploadWork({
  projectId,
  method,
}: {
  projectId: string;
  method: CreationMethod;
}) {
  const nav = useNavigate();
  const [page, setPage] = useState(1);
  const [states, setStates] = useState<
    Record<number, "uploading" | "done" | "error">
  >({});
  const [message, setMessage] = useState("");
  async function choose(files: FileList | null) {
    if (!files) return;
    for (let i = 0; i < files.length; i++) {
      const file = files[i],
        target = Math.min(TEMPLATE_PAGE_COUNT, page + i),
        err = validateUpload(file);
      if (err) {
        setMessage(err);
        continue;
      }
      if (file.type === "application/pdf") {
        try {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
          const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
          if (pdf.numPages !== TEMPLATE_PAGE_COUNT) {
            setMessage(`현재 양식은 ${TEMPLATE_PAGE_COUNT}페이지여야 합니다. 선택한 PDF는 ${pdf.numPages}페이지입니다.`);
            continue;
          }
          setStates(Object.fromEntries(Array.from({ length: TEMPLATE_PAGE_COUNT }, (_, index) => [index + 1, "uploading" as const])));
          await uploadSourcePage(projectId, 1, file);
          setStates(Object.fromEntries(Array.from({ length: TEMPLATE_PAGE_COUNT }, (_, index) => [index + 1, "done" as const])));
          setMessage(`${TEMPLATE_PAGE_COUNT}페이지 PDF를 모두 확인했습니다.`);
          continue;
        } catch (pdfError) {
          console.error(pdfError);
          setMessage("PDF를 읽지 못했습니다. 새 양식을 내려받아 다시 확인해 주세요.");
          continue;
        }
      }
      setStates((s) => ({ ...s, [target]: "uploading" }));
      try {
        await uploadSourcePage(projectId, target, file);
        setStates((s) => ({ ...s, [target]: "done" }));
      } catch (e) {
        console.error(e);
        setStates((s) => ({ ...s, [target]: "error" }));
        setMessage(
          "파일 업로드에 실패했습니다. 네트워크 연결을 확인한 뒤 다시 시도해 주세요.",
        );
      }
    }
  }
  return (
    <Shell>
      <main className="fm-work">
        <WorkHeader
          title={
            method === "template" ? "양식 페이지 업로드" : "글자 이미지 업로드"
          }
          done={Object.values(states).filter((x) => x === "done").length}
          total={
            method === "template"
              ? TEMPLATE_PAGE_COUNT
              : REQUIRED_CHARACTER_COUNT
          }
        />
        <div className="fm-work-grid">
          <aside>
            <h3>페이지 현황</h3>
            {Array.from({ length: TEMPLATE_PAGE_COUNT }, (_, i) => i + 1).map(
              (n) => (
                <button
                  className={page === n ? "active" : ""}
                  onClick={() => setPage(n)}
                  key={n}
                >
                  <span>{states[n] === "done" ? <Check /> : n}</span> {n}페이지{" "}
                  <small>{states[n] || "대기"}</small>
                </button>
              ),
            )}
          </aside>
          <section>
            <div className="fm-upload">
              <Upload />
              <h2>{page}페이지를 업로드하세요</h2>
              <p>JPG, JPEG, PNG, WEBP 또는 {TEMPLATE_PAGE_COUNT}페이지 PDF · 이미지당 최대 15MB</p>
              <label className="fm-primary">
                파일 선택
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  multiple
                  capture="environment"
                  onChange={(e) => void choose(e.target.files)}
                />
              </label>
            </div>
            {message && <Notice>{message}</Notice>}
            <div className="fm-actions">
              <a
                className="fm-secondary"
                href="/fontmaru-handwriting-template.pdf"
                download
              >
                <Download /> {TEMPLATE_PAGE_COUNT}페이지 양식 다운로드
              </a>
              <button
                className="fm-primary"
                onClick={() => nav(`/font/project/${projectId}`)}
              >
                프로젝트 현황 보기 <ArrowRight />
              </button>
            </div>
          </section>
        </div>
      </main>
    </Shell>
  );
}
function WorkHeader({
  title,
  done,
  total,
}: {
  title: string;
  done: number;
  total: number;
}) {
  return (
    <div className="fm-work-head">
      <div>
        <span>FONT PROJECT</span>
        <h1>{title}</h1>
      </div>
      <div>
        <b>
          {done} / {total}
        </b>
        <span>{total - done}개 남음</span>
        <div className="fm-bar">
          <i style={{ width: `${progress(done, total)}%` }} />
        </div>
      </div>
    </div>
  );
}

function DrawWork({ projectId }: { projectId: string }) {
  const {
    data: glyphs,
    loading,
    retry,
  } = useAsyncData(() => listGlyphs(projectId), [projectId]);
  const [idx, setIdx] = useState(0);
  const [guide, setGuide] = useState(true);
  const [size, setSize] = useState(8);
  const [saving, setSaving] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight")
        setIdx((i) => Math.min(REQUIRED_CHARACTER_COUNT - 1, i + 1));
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  function point(e: React.PointerEvent) {
    const r = canvas.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * 420) / r.width,
      y: ((e.clientY - r.top) * 420) / r.height,
    };
  }
  function start(e: React.PointerEvent) {
    drawing.current = true;
    const p = point(e),
      c = canvas.current!.getContext("2d")!;
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineWidth = size;
    c.lineCap = "round";
    c.strokeStyle = "#17342a";
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent) {
    if (!drawing.current) return;
    const p = point(e),
      c = canvas.current!.getContext("2d")!;
    c.lineTo(p.x, p.y);
    c.stroke();
  }
  function clear() {
    canvas.current?.getContext("2d")?.clearRect(0, 0, 420, 420);
  }
  async function save() {
    if (!glyphs?.[idx] || !canvas.current) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.current!.toBlob((b) => (b ? resolve(b) : reject()), "image/png"),
      );
      await saveDrawnGlyph(projectId, glyphs[idx], blob);
      clear();
      setIdx((i) => Math.min(REQUIRED_CHARACTER_COUNT - 1, i + 1));
      void retry();
    } finally {
      setSaving(false);
    }
  }
  if (loading)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  const current = FONT_CHARACTERS[idx];
  return (
    <Shell>
      <main className="fm-work">
        <WorkHeader
          title="브라우저에서 직접 쓰기"
          done={glyphs?.filter((g) => g.status !== "missing").length || 0}
          total={REQUIRED_CHARACTER_COUNT}
        />
        <div className="fm-draw-layout">
          <aside className="fm-glyph-list">
            {FONT_CHARACTERS.map((c, i) => (
              <button
                key={c.unicode}
                className={`${idx === i ? "active" : ""} ${glyphs?.[i]?.status !== "missing" ? "done" : ""}`}
                onClick={() => {
                  setIdx(i);
                  clear();
                }}
              >
                {glyphs?.[i]?.status !== "missing" ? <Check /> : c.character}
              </button>
            ))}
          </aside>
          <section>
            <h2>
              <em>‘{current.character}’</em>를 작성해 주세요
            </h2>
            <div className="fm-canvas">
              <canvas
                ref={canvas}
                width="420"
                height="420"
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={() => (drawing.current = false)}
              />
              {guide && <span>{current.character}</span>}
            </div>
            <div className="fm-tools">
              <label>
                <input
                  type="checkbox"
                  checked={guide}
                  onChange={(e) => setGuide(e.target.checked)}
                />{" "}
                가이드 표시
              </label>
              <label>
                펜 굵기{" "}
                <input
                  type="range"
                  min="3"
                  max="20"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                />
              </label>
              <button onClick={clear}>
                <RefreshCw /> 전체 지우기
              </button>
            </div>
            <div className="fm-actions">
              <button
                className="fm-secondary"
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
              >
                이전 글자
              </button>
              <button
                className="fm-primary"
                disabled={saving}
                onClick={() => void save()}
              >
                <Save /> 저장하고 다음
              </button>
            </div>
          </section>
        </div>
      </main>
    </Shell>
  );
}

function ProjectDashboard() {
  const { projectId = "" } = useParams();
  const { data: p, loading } = useAsyncData(
    () => getFontProject(projectId),
    [projectId],
  );
  const { data: glyphs } = useAsyncData(
    () => listGlyphs(projectId),
    [projectId],
  );
  const nav = useNavigate();
  if (loading || !p)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  const completed = Math.max(
    glyphs?.filter((g) => g.status !== "missing").length || 0,
    p.completed_character_count || 0,
  );
  async function generate() {
    const {
      data: { user },
    } = await supabase!.auth.getUser();
    if (!user) return;
    if (completed < REQUIRED_CHARACTER_COUNT) {
      alert(`${REQUIRED_CHARACTER_COUNT - completed}자를 더 작성해야 합니다.`);
      return;
    }
    if (glyphs?.some((g) => g.status === "review_required")) {
      alert("검토가 필요한 글자를 먼저 확인해 주세요.");
      return;
    }
    const job = await queueFontGeneration({
      projectId,
      userId: user.id,
      requestedFormats: ["ttf", "otf", "woff2"],
      glyphSetVersion: "basic444-v1",
    });
    if (job?.id) await wakeFontWorker(job.id);
    alert("폰트 생성 서버 연결 대기 중입니다.");
  }
  return (
    <Shell>
      <main className="fm-main">
        <div className="fm-dashboard-head">
          <div>
            <span>{p.status}</span>
            <h1>{p.display_name}</h1>
            <p>
              {p.internal_name} · 마지막 저장{" "}
              {new Date(p.updated_at).toLocaleString("ko-KR")}
            </p>
          </div>
          <button className="fm-primary" onClick={() => void generate()}>
            <RefreshCw /> 폰트 생성 요청
          </button>
        </div>
        <div className="fm-stats">
          <article>
            <span>작성 완료</span>
            <b>
              {completed} / {REQUIRED_CHARACTER_COUNT}
            </b>
            <div className="fm-bar">
              <i
                style={{
                  width: `${progress(completed, REQUIRED_CHARACTER_COUNT)}%`,
                }}
              />
            </div>
          </article>
          <article>
            <span>업로드 페이지</span>
            <b>데이터 확인 / {TEMPLATE_PAGE_COUNT}</b>
          </article>
          <article>
            <span>검토 필요</span>
            <b>
              {glyphs?.filter((g) => g.status === "review_required").length ||
                0}
              자
            </b>
          </article>
        </div>
        <div className="fm-tabs">
          <button
            onClick={() =>
              nav(`/font/new/${p.creation_method}?project=${p.id}`)
            }
          >
            작성 현황
          </button>
          <button onClick={() => nav(`/font/project/${p.id}/review`)}>
            글자 검토
          </button>
          <button onClick={() => nav(`/font/${p.id}/editor`)}>
            정밀 편집
          </button>
          <button onClick={() => nav(`/font/${p.id}/style`)}>
            스타일·생성
          </button>
          <button onClick={() => nav(`/font/${p.id}/result`)}>
            다운로드
          </button>
        </div>
        <Notice>
          정밀 편집 데이터가 최종 원본입니다. 자동 보정은 직접 확인하고 승인하기
          전에는 원본 획·윤곽·메트릭을 변경하지 않습니다.
        </Notice>
      </main>
    </Shell>
  );
}

function ReviewPage() {
  const { projectId = "" } = useParams();
  const { data: glyphs, loading } = useAsyncData(
    () => listGlyphs(projectId),
    [projectId],
  );
  const [filter, setFilter] = useState("all");
  if (loading)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  const items = (glyphs || []).filter((g) =>
    filter === "all" || filter === "missing"
      ? filter === "all" || g.status === "missing"
      : g.category === filter,
  );
  return (
    <Shell>
      <main className="fm-main">
        <Link className="fm-back" to={`/font/project/${projectId}`}>
          <ArrowLeft /> 프로젝트
        </Link>
        <div className="fm-title">
          <div>
            <span>GLYPH REVIEW</span>
            <h1>글자 추출 결과 검토</h1>
          </div>
        </div>
        <div className="fm-filters">
          {[
            "all",
            "missing",
            "hangul",
            "uppercase",
            "lowercase",
            "number",
            "symbol",
          ].map((f) => (
            <button
              className={filter === f ? "active" : ""}
              onClick={() => setFilter(f)}
              key={f}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="fm-review-grid">
          {items.map((g) => (
            <GlyphCard key={g.id} glyph={g} />
          ))}
        </div>
      </main>
    </Shell>
  );
}
function GlyphCard({ glyph }: { glyph: FontGlyph }) {
  return (
    <article>
      <b>{glyph.character}</b>
      <span>{glyph.unicode_value}</span>
      <small className={glyph.status}>
        {glyph.status === "missing" ? "누락" : glyph.status}
      </small>
      <p>
        {glyph.quality_score == null
          ? "검사 대기"
          : "품질 " + glyph.quality_score}
      </p>
      <button disabled>분석 기능 연결 필요</button>
    </article>
  );
}
function PreviewPage() {
  const { projectId = "" } = useParams();
  const { data: p, loading } = useAsyncData(
    () => getFontProject(projectId),
    [projectId],
  );
  const { data: builds, loading: buildsLoading, retry } = useAsyncData(
    () => listFontBuilds(projectId),
    [projectId],
  );
  const [previewText, setPreviewText] = useState("안녕하세요. 업로드한 PDF로 만든 나만의 손글씨 폰트입니다.\n오늘도 나답게 천천히 써 내려가요.\n각 값 읽 삶 넓 꽃 좋 ABC abc 0123456789");
  const [fontSize, setFontSize] = useState(44);
  const [fontFamily, setFontFamily] = useState("");
  const [fontError, setFontError] = useState("");
  const build = builds?.[0] as Record<string, string> | undefined;
  useEffect(() => {
    if (build || buildsLoading) return;
    const timer = window.setTimeout(() => void retry(), 5000);
    return () => window.clearTimeout(timer);
  }, [build, buildsLoading, retry]);
  useEffect(() => {
    const path = build?.woff2_storage_path || build?.ttf_storage_path;
    if (!path) return;
    let disposed = false;
    let face: FontFace | undefined;
    setFontError("");
    void signedBuildUrl(path, 600).then((url) => {
      const family = `FontmaruPreview-${projectId.replace(/-/g, "")}`;
      face = new FontFace(family, `url(${JSON.stringify(url)})`);
      return face.load().then((loaded) => ({ family, loaded }));
    }).then(({ family, loaded }) => {
      if (disposed) return;
      document.fonts.add(loaded);
      setFontFamily(family);
    }).catch((error) => {
      console.error(error);
      if (!disposed) setFontError("생성된 폰트를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
    });
    return () => {
      disposed = true;
      if (face) document.fonts.delete(face);
    };
  }, [build?.woff2_storage_path, build?.ttf_storage_path, projectId]);
  if (loading || !p)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  return (
    <Shell>
      <main className="fm-narrow">
        <Link className="fm-back" to={`/font/project/${projectId}`}>
          <ArrowLeft /> 프로젝트
        </Link>
        <h1>폰트 미리보기</h1>
        {!build ? (
          <div className="fm-empty">
            {buildsLoading ? <Loader2 className="spin" /> : <RefreshCw />}
            <h3>업로드한 PDF를 폰트로 만들고 있습니다</h3>
            <p>
              현재 상태: {p.status}. 생성이 끝나면 이 페이지에서 자동으로
              사용자 폰트를 불러옵니다.
            </p>
          </div>
        ) : (
          <section className="fm-live-preview">
            <div className="fm-preview-toolbar">
              <div><b>{p.display_name}</b><span>업로드한 PDF에서 생성된 실제 폰트</span></div>
              <label>글자 크기 <input type="range" min="20" max="96" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} /><b>{fontSize}px</b></label>
            </div>
            {!fontFamily && !fontError && <p className="fm-muted"><Loader2 className="spin" /> 폰트를 불러오고 있어요...</p>}
            {fontError && <p className="fm-error">{fontError}</p>}
            <textarea aria-label="생성된 내 폰트 미리보기" value={previewText} onChange={(e) => setPreviewText(e.target.value)} style={{ fontFamily: fontFamily ? `'${fontFamily}'` : undefined, fontSize }} />
            <div className="fm-preview-footer"><span>{previewText.replace(/\s/g, "").length}자 입력</span><Link to={`/font/${projectId}/result`}>폰트 다운로드 <ArrowRight /></Link></div>
          </section>
        )}
      </main>
    </Shell>
  );
}
export default function FontRoutes() {
  return (
    <Routes>
      <Route path="/font/new" element={<NewProject />} />
      <Route path="/font/:projectId/write" element={<AdvancedWritePage />} />
      <Route path="/font/:projectId/style" element={<StylePage />} />
      <Route path="/font/:projectId/generate" element={<GeneratePage />} />
      <Route path="/font/:projectId/result" element={<ResultPage />} />
      <Route path="/font/:projectId/editor" element={<PrecisionEditorPage />} />
      <Route path="/font/dev/logos" element={<LogoGalleryPage />} />
      {import.meta.env.DEV && <Route path="/font/dev/jongseong" element={<JongseongDebugPage />} />}
      <Route path="/font/studio" element={<StudioPage />} />
      <Route path="/font/library" element={<FontLibraryPage />} />
      <Route path="/font/new/template" element={<WorkPage method="template" />} />
      <Route path="/font/new/draw" element={<WorkPage method="draw" />} />
      <Route path="/font/new/upload" element={<WorkPage method="upload" />} />
      <Route path="/font/project/:projectId" element={<ProjectDashboard />} />
      <Route path="/font/project/:projectId/review" element={<ReviewPage />} />
    </Routes>
  );
}
