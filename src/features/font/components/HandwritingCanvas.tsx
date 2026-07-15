import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  Eraser,
  PenLine,
  Redo2,
  RotateCcw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { HandwritingStroke, StrokePoint } from "../types/handwriting";

export interface HandwritingCanvasHandle {
  exportPng(): Promise<Blob>;
  getStrokes(): HandwritingStroke[];
  clear(): void;
}
interface Props {
  character: string;
  initialStrokes?: HandwritingStroke[];
  previousCharacter?: string;
  onChange?(strokes: HandwritingStroke[]): void;
  autosaveDelay?: number;
}
export const HandwritingCanvas = forwardRef<HandwritingCanvasHandle, Props>(
  function HandwritingCanvas(
    {
      character,
      initialStrokes = [],
      previousCharacter,
      onChange,
      autosaveDelay = 800,
    },
    ref,
  ) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const active = useRef<HandwritingStroke | null>(null);
    const [strokes, setStrokes] = useState<HandwritingStroke[]>(initialStrokes);
    const [redo, setRedo] = useState<HandwritingStroke[]>([]);
    const [tool, setTool] = useState<"pen" | "eraser">("pen");
    const [width, setWidth] = useState(8);
    const [zoom, setZoom] = useState(1);
    const [guide, setGuide] = useState(true);
    const draw = useCallback(() => {
      const c = canvas.current;
      if (!c) return;
      const dpr = devicePixelRatio || 1;
      c.width = 600 * dpr;
      c.height = 600 * dpr;
      const ctx = c.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, 600, 600);
      ctx.save();
      ctx.scale(zoom, zoom);
      for (const stroke of strokes) {
        if (stroke.points.length < 2) continue;
        ctx.beginPath();
        ctx.globalCompositeOperation =
          stroke.tool === "eraser" ? "destination-out" : "source-over";
        ctx.strokeStyle = "#183326";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 0; i < stroke.points.length; i++) {
          const p = stroke.points[i],
            x = p.x * 600,
            y = p.y * 600;
          if (i === 0) ctx.moveTo(x, y);
          else {
            ctx.lineWidth = stroke.width * (0.45 + p.pressure * 0.75);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
          }
        }
      }
      ctx.restore();
    }, [strokes, zoom]);
    useEffect(draw, [draw]);
    useEffect(() => {
      const timer = setTimeout(() => onChange?.(strokes), autosaveDelay);
      return () => clearTimeout(timer);
    }, [strokes, autosaveDelay, onChange]);
    useEffect(() => {
      setStrokes(initialStrokes);
      setRedo([]);
    }, [character]);
    function point(e: React.PointerEvent): StrokePoint {
      const r = canvas.current!.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
        y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
        pressure: e.pressure || 0.5,
        timestamp: Date.now(),
      };
    }
    function down(e: React.PointerEvent) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = {
        id: crypto.randomUUID(),
        points: [point(e)],
        width,
        tool,
      };
    }
    function move(e: React.PointerEvent) {
      if (!active.current) return;
      e.preventDefault();
      active.current.points.push(point(e));
      setStrokes([...strokes, active.current]);
    }
    function up() {
      if (!active.current) return;
      setStrokes((s) => [
        ...s.filter((x) => x.id !== active.current!.id),
        active.current!,
      ]);
      active.current = null;
      setRedo([]);
    }
    const clear = () => {
      setStrokes([]);
      setRedo([]);
    };
    const undo = () =>
      setStrokes((s) => {
        const last = s[s.length - 1];
        if (!last) return s;
        setRedo((r) => [...r, last]);
        return s.slice(0, -1);
      });
    const redoStroke = () =>
      setRedo((r) => {
        const last = r[r.length - 1];
        if (!last) return r;
        setStrokes((s) => [...s, last]);
        return r.slice(0, -1);
      });
    useImperativeHandle(
      ref,
      () => ({
        getStrokes: () => strokes,
        clear,
        exportPng: () =>
          new Promise((resolve, reject) =>
            canvas.current!.toBlob(
              (blob) =>
                blob ? resolve(blob) : reject(new Error("빈 캔버스입니다.")),
              "image/png",
            ),
          ),
      }),
      [strokes],
    );
    return (
      <div className="hw">
        <div className="hw-stage">
          <div className="hw-guides">
            {guide && (
              <>
                <span>{character}</span>
                <i />
                <b />
              </>
            )}
            {previousCharacter && <em>{previousCharacter}</em>}
            <canvas
              ref={canvas}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            />
          </div>
        </div>
        <div className="hw-tools">
          <button
            className={tool === "pen" ? "active" : ""}
            onClick={() => setTool("pen")}
          >
            <PenLine />펜
          </button>
          <button
            className={tool === "eraser" ? "active" : ""}
            onClick={() => setTool("eraser")}
          >
            <Eraser />
            지우개
          </button>
          <button disabled={!strokes.length} onClick={undo}>
            <Undo2 />
            실행 취소
          </button>
          <button disabled={!redo.length} onClick={redoStroke}>
            <Redo2 />
            다시 실행
          </button>
          <button onClick={clear}>
            <RotateCcw />
            전체 지우기
          </button>
          <label>
            굵기
            <input
              type="range"
              min="3"
              max="22"
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
            />
          </label>
          <button onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}>
            <ZoomOut />
          </button>
          <button onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}>
            <ZoomIn />
          </button>
          <label>
            <input
              type="checkbox"
              checked={guide}
              onChange={(e) => setGuide(e.target.checked)}
            />
            가이드
          </label>
        </div>
      </div>
    );
  },
);
