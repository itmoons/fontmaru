import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const workerDir = resolve(root, "services", "font-worker");
const python = process.platform === "win32"
  ? resolve(workerDir, ".venv", "Scripts", "python.exe")
  : resolve(workerDir, ".venv", "bin", "python");
const vite = resolve(root, "node_modules", "vite", "bin", "vite.js");
const children = [];

async function workerIsReady() {
  try {
    const response = await fetch("http://127.0.0.1:8080/health", {
      signal: AbortSignal.timeout(1200),
    });
    return response.ok;
  } catch {
    return false;
  }
}

if (!(await workerIsReady())) {
  if (!existsSync(python)) {
    console.error("폰트 생성 환경이 없습니다. services/font-worker의 가상환경을 먼저 준비해 주세요.");
    process.exit(1);
  }
  const worker = spawn(
    python,
    ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8080"],
    { cwd: workerDir, stdio: "inherit" },
  );
  children.push(worker);
}

const web = spawn(process.execPath, [vite, ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
});
children.push(web);

function stop(exitCode = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(exitCode);
}

web.on("exit", code => stop(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => stop());
}
