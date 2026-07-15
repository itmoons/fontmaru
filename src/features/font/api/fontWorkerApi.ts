import { supabase } from "../../../supabase";

const WORKER_URL = (
  import.meta.env.VITE_FONT_WORKER_URL ||
  (import.meta.env.PROD ? "/api" : "http://127.0.0.1:8080")
).replace(/\/$/, "");

export async function checkFontWorker(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(`${WORKER_URL}/health`, { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function wakeFontWorker(jobId: string): Promise<boolean> {
  try {
    const { data } = (await supabase?.auth.getSession()) ?? { data: null };
    const accessToken = data?.session?.access_token;
    if (!accessToken) return false;

    const response = await fetch(`${WORKER_URL}/v1/jobs/process`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ job_id: jobId }),
    });
    return response.ok;
  } catch (error) {
    // The worker also polls Supabase, so a temporary local connection failure
    // must not turn a successfully queued font job into a user-facing failure.
    console.warn("폰트 Worker 즉시 시작 요청을 보내지 못했습니다.", error);
    return false;
  }
}
