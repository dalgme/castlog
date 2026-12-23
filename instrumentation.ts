/**
 * 서버 기동 훅 — 서버 로그를 자체 DB(runtime_logs)에도 남긴다.
 * 미들웨어(Edge)는 middleware.ts 에서 따로 켠다.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installRuntimeLog } = await import("./lib/monitoring/runtime-log");
    installRuntimeLog("function");
  }
}
