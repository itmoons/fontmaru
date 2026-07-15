import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Loader2,
  RefreshCw,
  Save,
} from "lucide-react";
import { supabase } from "../../../supabase";
import { FONT_CHARACTERS } from "../constants/fontCharacters";
import {
  HandwritingCanvas,
  type HandwritingCanvasHandle,
} from "../components/HandwritingCanvas";
import { CloverProgress } from "../components/CloverProgress";
import { saveGlyphInput } from "../api/glyphInputRepository";
import { getFontProject } from "../api/fontProjectApi";
import { listFontBuilds, signedBuildUrl } from "../api/fontBuildRepository";
import { checkFontWorker, wakeFontWorker } from "../api/fontWorkerApi";
import { useAsyncData } from "../hooks/useFontData";
import type {
  FontStyleSettings,
  HandwritingStroke,
} from "../types/handwriting";
import "../handwriting.css";
import "../workflow.css";
import "../generation-motion.css";

const DEFAULT_STYLE: FontStyleSettings = {
  weight: 50,
  roundness: 50,
  slant: 0,
  glyphScale: 100,
  letterSpacing: 0,
  lineHeight: 1.5,
  smoothing: 50,
  handwritingFidelity: 80,
};
export function AdvancedWritePage() {
  const { projectId = "" } = useParams();
  const nav = useNavigate();
  const canvas = useRef<HandwritingCanvasHandle>(null);
  const [index, setIndex] = useState(() =>
    Number(localStorage.getItem(`fontmaru:${projectId}:position`) || 0),
  );
  const [draft, setDraft] = useState<HandwritingStroke[]>([]);
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState("저장됨");
  const current = FONT_CHARACTERS[index];
  useEffect(() => {
    localStorage.setItem(`fontmaru:${projectId}:position`, String(index));
  }, [index, projectId]);
  const autosave = useCallback(
    (strokes: HandwritingStroke[]) => {
      setDraft(strokes);
      setStatus("임시 저장 중...");
      localStorage.setItem(
        `fontmaru:${projectId}:${current.unicode}`,
        JSON.stringify(strokes),
      );
      setStatus("브라우저에 임시 저장됨");
    },
    [projectId, current.unicode],
  );
  async function save() {
    if (!draft.length || !canvas.current) {
      setStatus("빈 글자는 저장할 수 없습니다.");
      return;
    }
    setStatus("Supabase에 저장 중...");
    try {
      await saveGlyphInput({
        projectId,
        character: current.character,
        unicode: current.unicode,
        strokes: draft,
        image: await canvas.current.exportPng(),
      });
      setSaved((s) => new Set(s).add(index));
      localStorage.removeItem(`fontmaru:${projectId}:${current.unicode}`);
      canvas.current.clear();
      setIndex((i) => Math.min(FONT_CHARACTERS.length - 1, i + 1));
      setStatus("저장 완료");
    } catch (e) {
      console.error(e);
      setStatus("저장에 실패했습니다. 네트워크 연결을 확인해 주세요.");
    }
  }
  return (
    <main className="fm fm-advanced">
      <header>
        <Link to={`/font/project/${projectId}`}>
          <ArrowLeft />
          프로젝트
        </Link>
        <CloverProgress
          value={Math.round((saved.size / FONT_CHARACTERS.length) * 100)}
        />
        <span>{status}</span>
      </header>
      <div className="fm-advanced-grid">
        <aside>
          <h3>대표 글자</h3>
          {FONT_CHARACTERS.map((g, i) => (
            <button
              key={g.unicode}
              className={`${i === index ? "active" : ""} ${saved.has(i) ? "done" : ""}`}
              onClick={() => setIndex(i)}
            >
              {saved.has(i) ? "✓" : g.character}
            </button>
          ))}
        </aside>
        <section>
          <span>
            {index + 1} / {FONT_CHARACTERS.length} ·{" "}
            {current.description || current.category}
          </span>
          <h1>‘{current.character}’를 자연스럽게 써주세요</h1>
          <HandwritingCanvas
            ref={canvas}
            character={current.character}
            previousCharacter={
              index ? FONT_CHARACTERS[index - 1].character : undefined
            }
            initialStrokes={
              JSON.parse(
                localStorage.getItem(
                  `fontmaru:${projectId}:${current.unicode}`,
                ) || "[]",
              ) as HandwritingStroke[]
            }
            onChange={autosave}
          />
          <div className="fm-actions">
            <button
              className="fm-secondary"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              이전
            </button>
            <button className="fm-primary" onClick={() => void save()}>
              <Save />
              저장하고 다음
            </button>
            <button
              className="fm-secondary"
              onClick={() => nav(`/font/${projectId}/style`)}
            >
              스타일 설정
              <ArrowRight />
            </button>
          </div>
        </section>
        <aside className="fm-guide">
          <h3>작성 가이드</h3>
          <p>회색 글자는 크기와 위치 참고용입니다.</p>
          <p>받침은 기준선 위에 여유를 두고 작성하세요.</p>
          <p>
            품질 검사는 저장 후 <b>검사 대기</b> 상태로 표시됩니다.
          </p>
        </aside>
      </div>
    </main>
  );
}

export function StylePage() {
  const { projectId = "" } = useParams();
  const nav = useNavigate();
  const { data: p } = useAsyncData(
    () => getFontProject(projectId),
    [projectId],
  );
  const [style, setStyle] = useState(DEFAULT_STYLE);
  useEffect(() => {
    if (p?.style_settings)
      setStyle(p.style_settings as unknown as FontStyleSettings);
  }, [p]);
  async function save() {
    if (!supabase) return;
    await supabase
      .from("font_projects")
      .update({ style_settings: style })
      .eq("id", projectId);
    nav(`/font/${projectId}/generate`);
  }
  return (
    <main className="fm fm-narrow">
      <Link className="fm-back" to={`/font/project/${projectId}`}>
        <ArrowLeft />
        프로젝트
      </Link>
      <h1>폰트 스타일 조정</h1>
      <p>
        생성 모델에 전달할 스타일 값입니다. 실제 폰트 생성 전에는 제한된 입력
        글자 미리보기만 제공합니다.
      </p>
      <div
        className="fm-style-preview"
        style={{
          fontWeight: 300 + style.weight * 5,
          letterSpacing: `${style.letterSpacing / 10}px`,
          lineHeight: style.lineHeight,
          transform: `skewX(${style.slant}deg) scale(${style.glyphScale / 100})`,
        }}
      >
        안녕하세요, 나만의 글씨입니다.
        <br />
        가나다라마바사 ABC xyz 0123
      </div>
      <div className="fm-form">
        {Object.entries(style).map(([key, value]) => (
          <label key={key}>
            {key}
            <input
              type="range"
              min={key === "slant" ? -15 : 0}
              max={key === "lineHeight" ? 2 : 100}
              step={key === "lineHeight" ? 0.1 : 1}
              value={value}
              onChange={(e) =>
                setStyle({ ...style, [key]: Number(e.target.value) })
              }
            />
            <b>{value}</b>
          </label>
        ))}
        <button className="fm-primary wide" onClick={() => void save()}>
          <Save />
          스타일 저장
        </button>
      </div>
    </main>
  );
}

export function GeneratePage() {
  const { projectId = "" } = useParams();
  const [job, setJob] = useState<{
    id: string;
    status: string;
    progress: number;
    current_step: string | null;
    error_message: string | null;
  } | null>(null);
  const [workerState, setWorkerState] = useState<"checking" | "online" | "offline">("checking");
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState("");

  const refreshWorker = useCallback(async () => {
    setWorkerState("checking");
    const online = await checkFontWorker();
    setWorkerState(online ? "online" : "offline");
    return online;
  }, []);

  useEffect(() => {
    void refreshWorker();
    const timer = window.setInterval(() => void refreshWorker(), 10000);
    return () => window.clearInterval(timer);
  }, [refreshWorker]);

  useEffect(() => {
    if (!supabase) return;
    let timer: number;
    let cancelled = false;
    const load = async () => {
      const { data, error: loadError } = await supabase!
        .from("font_generation_jobs")
        .select("id,status,progress,current_step,error_message")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!cancelled) {
        if (loadError) setError("생성 작업 상태를 불러오지 못했습니다.");
        else setJob(data);
        timer = window.setTimeout(load, 3000);
      }
    };
    void load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [projectId]);

  useEffect(() => {
    if (workerState === "online" && job?.status === "queued") {
      void wakeFontWorker(job.id);
    }
  }, [job?.id, job?.status, workerState]);

  async function create() {
    if (!supabase || registering) return;
    setError("");
    setRegistering(true);
    try {
      const online = await refreshWorker();
      if (!online) {
        setError("폰트 생성 서버에 연결할 수 없습니다. 개발 서버와 생성 워커를 함께 실행한 뒤 다시 확인해 주세요.");
        return;
      }
      const { data, error: invokeError } = await supabase.functions.invoke(
        "create-font-job",
        { body: { projectId, requestedFormats: ["ttf", "otf", "woff2"] } },
      );
      if (invokeError) throw invokeError;
      if (!data?.jobId) throw new Error("생성 작업 번호를 받지 못했습니다.");
      const startedPromise = wakeFontWorker(data.jobId);
      setJob({
        id: data.jobId,
        status: data.status,
        progress: 0,
        current_step: "uploaded",
        error_message: null,
      });
      void startedPromise.then((started) => {
        if (!started) {
          setError("작업은 등록됐지만 생성 서버를 바로 시작하지 못했습니다. 연결 상태를 다시 확인해 주세요.");
        }
      });
    } catch (caught) {
      console.error(caught);
      setError(caught instanceof Error ? caught.message : "생성 작업을 등록하지 못했습니다.");
    } finally {
      setRegistering(false);
    }
  }

  const stages = [
    ["uploaded", "업로드 파일 확인"],
    ["detecting_template", "양식과 정렬 마커 확인"],
    ["extracting_cells", "손글씨 칸 분리"],
    ["validating_cells", "빈 칸과 잘린 글자 확인"],
    ["normalizing", "글씨 크기와 위치 정리"],
    ["vectorizing", "손글씨 윤곽 생성"],
    ["extracting_components", "글자 구성 요소 정리"],
    ["composing_hangul", "한글 글자 조합"],
    ["building_font", "폰트 파일 제작"],
    ["validating_font", "설치 가능 여부 확인"],
  ] as const;
  const completed = job?.status === "review_required" || job?.status === "completed";
  const processing = job?.status === "processing" || job?.status === "queued";
  const currentStageLabel =
    stages.find(([code]) => code === job?.current_step)?.[1] ??
    (job?.current_step === "completed" ? "폰트 생성 완료" : job?.current_step);
  const flow = [
    { number: "01", title: "손글씨 준비", description: "PDF 또는 직접 쓴 글자", state: "done" },
    { number: "02", title: "스타일 확인", description: "굵기·기울기 설정", state: "done" },
    { number: "03", title: "폰트 생성", description: processing ? "생성 진행 중" : completed ? "생성 완료" : job?.status === "failed" ? "확인 필요" : "작업 등록 전", state: processing ? "active" : completed ? "done" : job?.status === "failed" ? "error" : "current" },
    { number: "04", title: "미리보기·다운로드", description: completed ? "확인 가능" : "생성 후 진행", state: completed ? "current" : "waiting" },
  ];

  return (
    <main className="fm fm-narrow fm-generate-page">
      <Link className="fm-back" to={`/font/${projectId}/style`}>
        <ArrowLeft />
        스타일 설정
      </Link>
      <div className="fm-generate-heading">
        <span>FONT MAKING</span>
        <h1>내 손글씨를 폰트 파일로 만들어요</h1>
        <p>준비한 글자를 확인한 뒤 TTF, OTF, WOFF2 파일을 차례로 만듭니다.</p>
      </div>

      <ol className="fm-generation-flow" aria-label="폰트 제작 순서">
        {flow.map(item => (
          <li className={item.state} key={item.number}>
            <b>{item.number}</b>
            <span><strong>{item.title}</strong><small>{item.description}</small></span>
          </li>
        ))}
      </ol>

      <div className={`fm-worker-status ${workerState}`}>
        <i />
        <span>
          <b>{workerState === "online" ? "생성 서버 연결됨" : workerState === "offline" ? "생성 서버 연결 안 됨" : "생성 서버 확인 중"}</b>
          <small>{workerState === "online" ? "폰트 생성 작업을 시작할 수 있습니다." : workerState === "offline" ? "작업을 등록해도 진행되지 않으므로 먼저 연결을 복구해 주세요." : "잠시만 기다려 주세요."}</small>
        </span>
        {workerState === "offline" && <button type="button" onClick={() => void refreshWorker()}><RefreshCw />다시 확인</button>}
      </div>

      {job ? (
        <section className="fm-generation">
          <div className="fm-generation-summary">
            <span>현재 작업</span>
            <b>{currentStageLabel || (job.status === "queued" ? "작업 시작 대기" : "생성 상태 확인 중")}</b>
            <small>{job.progress}% · {job.status}</small>
          </div>
          <CloverProgress value={job.progress} />
          <div
            className={`fm-generation-motion stage-${job.current_step || "waiting"}`}
            role="img"
            aria-label="PDF의 손글씨를 읽고 한글을 조합해 폰트 파일로 만드는 과정"
          >
            <div className="fm-motion-paper">
              <span>가</span><span>각</span><span>A</span><span>7</span>
              <i />
            </div>
            <div className="fm-motion-flow" aria-hidden="true">→</div>
            <div className="fm-motion-jamo" aria-hidden="true">
              <span>ㅎ</span><span>ㅏ</span><span>ㄴ</span>
            </div>
            <div className="fm-motion-flow" aria-hidden="true">→</div>
            <div className="fm-motion-font" aria-hidden="true">
              <strong>한</strong><b>FONT</b><small>TTF · OTF · WOFF2</small>
            </div>
          </div>
          <p className="fm-motion-caption">양식 확인 → 손글씨 추출 → 한글 조합 → 폰트 파일 완성</p>
          <div className="fm-stage-list">
            {stages.map(([code, label], index) => {
              const currentIndex = stages.findIndex(([stageCode]) => stageCode === job.current_step);
              const state = code === job.current_step ? "active" : currentIndex > index || completed ? "done" : "";
              return <div className={state} key={code}><i>{state === "done" ? "✓" : String(index + 1).padStart(2, "0")}</i><span>{label}</span></div>;
            })}
          </div>
          {job.status === "failed" && (
            <div className="fm-generation-failed">
              <b>생성을 완료하지 못했습니다.</b>
              <p>{job.error_message || "입력한 글자와 양식을 확인한 뒤 다시 시도해 주세요."}</p>
              <button className="fm-primary" disabled={workerState !== "online" || registering} onClick={() => void create()}>
                <RefreshCw /> 다시 생성
              </button>
            </div>
          )}
          {completed && (
            <Link className="fm-primary wide" to={`/font/${projectId}/result`}>
              내 폰트 확인하기 <ArrowRight />
            </Link>
          )}
        </section>
      ) : (
        <section className="fm-generation-ready">
          <span>준비 완료</span>
          <h2>폰트 파일 생성을 시작할까요?</h2>
          <p>생성하는 동안 이 화면을 닫아도 작업은 계속됩니다.</p>
          <button className="fm-primary wide" disabled={workerState !== "online" || registering} onClick={() => void create()}>
            <RefreshCw className={registering ? "spin" : ""} />
            {registering ? "작업 등록 중" : "폰트 생성 시작"}
          </button>
        </section>
      )}
      {error && <p className="fm-error fm-generation-error">{error}</p>}
    </main>
  );
}

export function ResultPage() {
  const { projectId = "" } = useParams();
  const nav = useNavigate();
  const { data: builds, loading } = useAsyncData(
    () => listFontBuilds(projectId),
    [projectId],
  );
  const { data: project, loading: projectLoading } = useAsyncData(
    () => getFontProject(projectId),
    [projectId],
  );
  const [downloading, setDownloading] = useState("");
  const [previewText, setPreviewText] = useState("오늘도 나답게 천천히\n각 값 읽 삶 넓 꽃 좋\nABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789");
  const [fontSize, setFontSize] = useState(46);
  const [fontWeight, setFontWeight] = useState(400);
  const [savedWeight, setSavedWeight] = useState(400);
  const [previewFamily, setPreviewFamily] = useState("");
  const [fontName, setFontName] = useState("");
  const [creator, setCreator] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const build = builds?.[0] as Record<string, string> | undefined;
  const metadataPending = project?.description === "metadata_pending";
  useEffect(() => {
    if (!project) return;
    const storedWeight = Number(project.style_settings?.weight || 400);
    const normalizedWeight = storedWeight <= 100 ? 400 : storedWeight;
    setFontWeight(normalizedWeight);
    setSavedWeight(normalizedWeight);
    if (!metadataPending) {
      setFontName(project.display_name || "");
      setCreator((project.copyright || "").replace(/^Copyright\s*/i, ""));
    }
  }, [project, metadataPending]);
  useEffect(() => {
    const path = build?.woff2_storage_path || build?.ttf_storage_path;
    if (!path) return;
    let disposed = false;
    let face: FontFace | undefined;
    void signedBuildUrl(path, 600).then(async (url) => {
      const name = `FontmaruResult-${projectId.replace(/-/g, "")}`;
      face = new FontFace(name, `url(${JSON.stringify(url)})`);
      const loaded = await face.load();
      if (!disposed) { document.fonts.add(loaded); setPreviewFamily(name); }
    }).catch(console.error);
    return () => { disposed = true; if (face) document.fonts.delete(face); };
  }, [build?.woff2_storage_path, build?.ttf_storage_path, projectId]);
  async function download(path: string) {
    setDownloading(path);
    try {
      location.href = await signedBuildUrl(path);
    } finally {
      setDownloading("");
    }
  }
  async function confirmMetadata() {
    if (!supabase || !project) return;
    if (!fontName.trim()) { setFormError("폰트 이름을 입력해 주세요."); return; }
    setSaving(true); setFormError("");
    try {
      const maker = creator.trim() || "Fontmaru 사용자";
      const { error: updateError } = await supabase.from("font_projects").update({
        display_name: fontName.trim(),
        font_family: fontName.trim(),
        full_name: `${fontName.trim()} Regular`,
        copyright: `Copyright ${maker}`,
        description: `${maker} 제작`,
        style_settings: { ...(project.style_settings || {}), weight: fontWeight },
      }).eq("id", projectId);
      if (updateError) throw updateError;
      const { data: jobData, error: jobError } = await supabase.functions.invoke("create-font-job", {
        body: { projectId, requestedFormats: ["ttf", "otf", "woff2"] },
      });
      if (jobError) throw jobError;
      if (jobData?.jobId) await wakeFontWorker(jobData.jobId);
      nav(`/font/${projectId}/generate`);
    } catch (error) {
      console.error(error);
      setFormError("폰트 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally { setSaving(false); }
  }
  async function rebuildWithWeight() {
    if (!supabase || !project || fontWeight === savedWeight) return;
    setSaving(true); setFormError("");
    try {
      const { error: updateError } = await supabase.from("font_projects").update({
        style_settings: { ...(project.style_settings || {}), weight: fontWeight },
      }).eq("id", projectId);
      if (updateError) throw updateError;
      const { data: jobData, error: jobError } = await supabase.functions.invoke("create-font-job", {
        body: { projectId, requestedFormats: ["ttf", "otf", "woff2"] },
      });
      if (jobError) throw jobError;
      if (jobData?.jobId) await wakeFontWorker(jobData.jobId);
      nav(`/font/${projectId}/generate`);
    } catch (error) {
      console.error(error);
      setFormError("굵기를 적용하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally { setSaving(false); }
  }
  if (loading || projectLoading)
    return (
      <main className="fm fm-narrow">
        <Loader2 className="spin" />
      </main>
    );
  return (
    <main className="fm fm-result-page">
      <Link className="fm-back" to="/font/library">
        <ArrowLeft />
        내 폰트 보관함
      </Link>
      <div className="fm-result-heading"><span>FONT READY</span><h1>내 손글씨 폰트를 확인해 보세요</h1><p>먼저 실제 문장을 입력해 보고, 마음에 들면 이름을 정한 뒤 다운로드하세요.</p></div>
      {!build ? (
        <div className="fm-empty">
          <RefreshCw />
          <h3>아직 완성된 빌드가 없습니다</h3>
          <p>Python Worker가 빌드와 검증을 완료하면 다운로드할 수 있습니다.</p>
        </div>
      ) : (
        <>
          <section className="fm-result-card fm-result-preview">
            <div className="fm-result-card-head"><span><b>1</b><strong>글씨 확인</strong></span><label>크기 <input type="range" min="24" max="84" value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))} /> {fontSize}px</label></div>
            <textarea value={previewText} onChange={(event) => setPreviewText(event.target.value)} style={{fontFamily:previewFamily ? `'${previewFamily}'` : undefined,fontSize,WebkitTextStroke:fontWeight>savedWeight ? `${Math.min(2,(fontWeight-savedWeight)/250)}px currentColor` : undefined}} />
            <small>{previewFamily ? "업로드한 PDF로 만든 실제 폰트가 적용되었습니다." : "폰트를 불러오고 있습니다..."}</small>
            <div className="fm-weight-control">
              <div><strong>글씨 굵기</strong><span>{fontWeight} · {fontWeight <= 300 ? "얇게" : fontWeight <= 500 ? "보통" : fontWeight <= 700 ? "굵게" : "아주 굵게"}</span></div>
              <input aria-label="글씨 굵기" type="range" min="100" max="900" step="100" value={fontWeight} onChange={(event) => setFontWeight(Number(event.target.value))} />
              <div className="fm-weight-presets">{[300,400,500,700,900].map((weight) => <button type="button" className={fontWeight===weight ? "active" : ""} onClick={() => setFontWeight(weight)} key={weight}>{weight}</button>)}</div>
              {!metadataPending && <button className="fm-primary fm-weight-apply" disabled={saving || fontWeight===savedWeight} onClick={() => void rebuildWithWeight()}>{saving ? <Loader2 className="spin" /> : <RefreshCw />}{fontWeight===savedWeight ? "현재 굵기 적용됨" : `${fontWeight} 굵기로 다시 만들기`}</button>}
              <small>선택한 굵기는 글자 윤곽에 실제로 적용됩니다. 얇게 설정한 결과는 다시 만들기가 끝난 뒤 정확히 확인할 수 있습니다.</small>
            </div>
            {formError && !metadataPending && <p className="fm-error">{formError}</p>}
          </section>
          {metadataPending ? (
            <section className="fm-result-card fm-result-meta">
              <div className="fm-result-card-head"><span><b>2</b><strong>폰트 정보 입력</strong></span><small>미리보기 확인 후 입력하는 마지막 단계입니다.</small></div>
              <div className="fm-result-fields">
                <label>폰트 이름<input value={fontName} onChange={(event) => setFontName(event.target.value)} placeholder="예: 나의 초록 손글씨" /></label>
                <label>만든 사람 <small>선택</small><input value={creator} onChange={(event) => setCreator(event.target.value)} placeholder="예: 홍길동" /></label>
              </div>
              {formError && <p className="fm-error">{formError}</p>}
              <button className="fm-primary wide" disabled={saving} onClick={() => void confirmMetadata()}>{saving ? <Loader2 className="spin" /> : <Save />} {saving ? "다운로드 파일을 준비하고 있어요..." : "이 이름으로 다운로드 준비"}</button>
              <p className="fm-muted">입력한 이름을 폰트 파일 내부에 적용하기 위해 마지막으로 한 번 정리합니다.</p>
            </section>
          ) : (
            <section className="fm-result-card">
              <div className="fm-result-card-head"><span><b>2</b><strong>{project?.display_name}</strong></span><small>{project?.copyright}</small></div>
            </section>
          )}
          {!metadataPending && <section className="fm-result-card">
            <div className="fm-result-card-head"><span><b>3</b><strong>다운로드</strong></span><small>필요한 형식을 선택하세요.</small></div>
            <div className="fm-downloads">
              {[["TTF", "ttf_storage_path"],["OTF", "otf_storage_path"],["WOFF2", "woff2_storage_path"]].map(([label,key]) => <button disabled={!build[key] || Boolean(downloading)} onClick={() => void download(build[key])} key={key}><Download /><b>{label}</b><span>{label === "TTF" ? "문서·일반 설치" : label === "OTF" ? "디자인·출판" : "웹사이트 적용"}</span></button>)}
            </div>
          </section>}
        </>
      )}
    </main>
  );
}
