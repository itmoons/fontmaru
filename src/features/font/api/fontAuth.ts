import { supabase } from "../../../supabase";

export async function ensureAuthenticatedUser() {
  if (!supabase) throw new Error("Supabase 환경변수가 설정되지 않았습니다.");
  const current = await supabase.auth.getUser();
  if (current.data.user) return current.data.user;
  const anonymous = await supabase.auth.signInAnonymously();
  if (anonymous.error || !anonymous.data.user) {
    const detail = anonymous.error?.message || "사용자 세션을 만들 수 없습니다.";
    throw new Error(`익명 로그인을 시작하지 못했습니다: ${detail}`);
  }
  return anonymous.data.user;
}
