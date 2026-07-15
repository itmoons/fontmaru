import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "../../../supabase";
import "../auth.css";
import "../auth-enhanced.css";

export function AuthControl() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [open]);
  if (!supabase) return <span className="fm-muted">Supabase 미설정</span>;
  const permanent = user && !user.is_anonymous;
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (user?.is_anonymous) {
        const { error } = await supabase!.auth.updateUser({ email, password });
        if (error) throw error;
        setMessage("확인 메일을 보냈습니다. 확인하면 현재 작업이 계정에 연결됩니다.");
      } else if (mode === "login") {
        const { error } = await supabase!.auth.signInWithPassword({ email, password });
        if (error) throw error; setOpen(false);
      } else {
        const { error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/font/library` } });
        if (error) throw error; setMessage("가입 확인 메일을 보냈습니다.");
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "인증에 실패했습니다."); }
    finally { setBusy(false); }
  }
  return <div className="fm-auth-wrap" ref={wrapRef}>
    <button
      className={`fm-auth fm-auth-trigger ${user?.is_anonymous ? "guest" : permanent ? "member" : ""}`}
      aria-expanded={open}
      aria-haspopup="menu"
      onClick={() => setOpen(!open)}
    >
      <i><UserRound /></i>
      <span>{permanent ? "내 계정" : user?.is_anonymous ? "작업 저장" : "로그인"}</span>
      <ChevronDown className="fm-auth-chevron" />
    </button>
    {open && permanent && <div className="fm-account-menu" role="menu">
      <div className="fm-account-profile">
        <i><UserRound /></i>
        <span><b>내 계정</b><small>{user.email}</small></span>
      </div>
      <Link role="menuitem" to="/font/library" onClick={() => setOpen(false)}>내 폰트 보관함</Link>
      <Link role="menuitem" to="/font/new" onClick={() => setOpen(false)}>새 폰트 만들기</Link>
      <button type="button" className="fm-account-logout" onClick={() => void supabase!.auth.signOut().then(() => setOpen(false))}><LogOut />로그아웃</button>
    </div>}
    {open && !permanent && <form onSubmit={submit}>
      <span className="fm-auth-kicker">FONTMARU ACCOUNT</span>
      <b>{user?.is_anonymous ? "현재 작업을 안전하게 저장하세요" : mode === "login" ? "다시 만나서 반가워요" : "폰트마루 계정 만들기"}</b>
      <p>{user?.is_anonymous ? "계정에 연결하면 다른 기기에서도 프로젝트와 폰트를 확인할 수 있어요." : "내 프로젝트와 완성된 폰트를 한곳에서 관리하세요."}</p>
      <label>이메일<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></label>
      <label>비밀번호<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="6자 이상 입력" /></label>
      {message && <small className="fm-auth-message">{message}</small>}
      <button className="fm-primary" disabled={busy}>{busy ? "처리 중..." : user?.is_anonymous ? "작업과 계정 연결" : mode === "login" ? "로그인" : "회원가입"}</button>
      {!user?.is_anonymous && <button type="button" className="fm-auth-switch" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? "처음이라면 회원가입" : "이미 계정이 있다면 로그인"}</button>}
    </form>}
  </div>;
}
