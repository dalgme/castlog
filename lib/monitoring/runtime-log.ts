/**
 * 서버 로그 자체 보관 — 서버가 console 로 남기는 줄을 우리 DB(public.runtime_logs)에도 남긴다.
 *
 * 왜: Vercel은 로그를 짧게만(부가 요금 없이 1일) 보여 준다. 앱이 직접 남기면 기간 제한이 없고 추가 요금도 없다.
 * 어떻게: console.error / warn / info / log 를 감싸 원래 출력은 그대로 하고, 사본을 모아 한 번에 저장한다.
 *
 * 원칙
 * - 요청을 늦추지 않는다: 저장은 응답 뒤(Vercel waitUntil)에 한다.
 * - 저장 실패는 조용히 삼킨다: 로그 때문에 앱이 멈추거나 저장 실패가 또 로그를 만들면 안 된다.
 * - 주민등록번호·휴대폰·이메일·키·토큰으로 보이는 값은 가리고 저장한다.
 * - 인스턴스당 1분 최대 줄 수를 둬서 오류 반복이 DB를 채우지 않게 한다. 넘친 줄 수는 따로 한 줄 남긴다.
 * - 못 남기는 것: 함수가 강제 종료된 경우(시간 초과·메모리 부족)의 Vercel 자체 문구.
 *
 * Node 서버와 Edge(미들웨어) 양쪽에서 돌아야 하므로 Node 전용 모듈을 import 하지 않는다.
 */

export type RuntimeLogSource = "function" | "middleware" | "browser";
type Level = "error" | "warn" | "info";
type LogRow = Record<string, string | number | null>;
type FetchLike = typeof fetch & { _nextOriginalFetch?: typeof fetch };
type RequestContext = {
  waitUntil?: (promise: Promise<unknown>) => void;
  url?: string;
  headers?: Record<string, string | undefined>;
};

const INSTALLED = Symbol.for("app.runtime-log.installed");
const VERCEL_CONTEXT = Symbol.for("@vercel/request-context");
const MAX_MESSAGE = 4000;
const MAX_ROWS_PER_MIN = 200;
const FLUSH_DELAY_MS = 100;
const SEND_TIMEOUT_MS = 5000;

const buffer: LogRow[] = [];
let pending: Promise<void> | null = null;
let windowStart = 0;
let windowCount = 0;
let dropped = 0;

const globals = globalThis as unknown as Record<symbol, unknown>;

function requestContext(): RequestContext | undefined {
  const holder = globals[VERCEL_CONTEXT] as { get?: () => RequestContext | undefined } | undefined;
  return holder?.get?.();
}

/** 개인정보·키로 보이는 값을 가린다 */
export function maskLogText(text: string): string {
  return text
    .replace(/\beyJ[\w-]{8,}\.[\w-]+\.[\w-]*/g, "[token]")
    .replace(/\b(?:sb_secret|sb_publishable|sk|pk|rk|re|ghp|gho|vcp)[-_][\w-]{16,}/g, "[key]")
    .replace(/\bBearer\s+[\w.~+/=-]{8,}/gi, "Bearer [token]")
    .replace(/([?&](?:token|code|key|secret|password|access_token|refresh_token)=)[^&\s"']+/gi, "$1[masked]")
    .replace(/\b(\d{6})[-\s]?[1-8]\d{6}\b/g, "$1-*******")
    .replace(/(?:\+82[-\s]?|\b0)1[016789][-\s]?\d{3,4}[-\s]?\d{4}\b/g, "01*-****-****")
    .replace(/\b([\w.+-]{1,2})[\w.+-]*@([\w-]+\.[\w.-]+)/g, "$1***@$2");
}

function stringify(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Error) {
    const extra: Record<string, unknown> = {};
    for (const key of ["code", "status", "digest"]) {
      const field = (value as unknown as Record<string, unknown>)[key];
      if (field !== undefined) extra[key] = field;
    }
    const head = value.stack || `${value.name}: ${value.message}`;
    return Object.keys(extra).length > 0 ? `${head} ${JSON.stringify(extra)}` : head;
  }
  if (typeof value === "object" && value !== null) {
    const seen = new WeakSet<object>();
    try {
      return JSON.stringify(value, (_key, item: unknown) => {
        if (typeof item === "bigint") return String(item);
        if (item instanceof Error) return `${item.name}: ${item.message}`;
        if (typeof item === "object" && item !== null) {
          if (seen.has(item)) return "[circular]";
          seen.add(item);
        }
        return item;
      });
    } catch {
      return "[object]";
    }
  }
  return String(value);
}

function format(args: unknown[]): string {
  const rest = [...args];
  let text = "";
  if (typeof rest[0] === "string" && rest.length > 1) {
    const template = rest.shift() as string;
    text = template.replace(/%[sdifjoOc]/g, (token) => {
      if (rest.length === 0) return token;
      const value = rest.shift();
      return token === "%c" ? "" : stringify(value);
    });
  }
  const tail = rest.map(stringify).join(" ");
  const joined = text && tail ? `${text} ${tail}` : text || tail;
  // 터미널 색상 코드와 저장할 수 없는 문자를 뺀다
  return joined.replace(/\u001b\[[0-9;]*m/g, "").replace(/\u0000/g, "").trim();
}

function pathOf(url: string | undefined): string | null {
  if (!url) return null;
  const path = url.replace(/^https?:\/\/[^/]+/, "").split(/[?#]/)[0] || "/";
  return maskLogText(path).slice(0, 300);
}

/**
 * 기록 표에 넣는다. 서비스 키는 서버에서만 쓰이고, 표는 RLS 로 막혀 있어 다른 경로로는 읽거나 쓸 수 없다.
 * Next 가 감싼 fetch 를 쓰면 정적 화면이 동적으로 바뀔 수 있어 원래 fetch 를 쓴다.
 */
export async function insertLogRows(table: "runtime_logs" | "login_attempts", rows: LogRow[]): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const send = (globalThis.fetch as FetchLike)._nextOriginalFetch ?? globalThis.fetch;
  try {
    await send(`${url}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: key,
        authorization: `Bearer ${key}`,
        prefer: "return=minimal",
      },
      body: JSON.stringify(rows),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  } catch {
    // 저장 실패는 삼킨다
  }
}

async function flush(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, FLUSH_DELAY_MS));
  pending = null;
  const rows = buffer.splice(0, buffer.length);
  if (dropped > 0) {
    rows.push(baseRow("warn", "function", `[runtime-log] 1분 한도를 넘어 ${dropped}줄을 저장하지 않음`));
    dropped = 0;
  }
  if (rows.length > 0) await insertLogRows("runtime_logs", rows);
}

function baseRow(level: Level, source: RuntimeLogSource, message: string): LogRow {
  const context = requestContext();
  return {
    id: crypto.randomUUID(),
    logged_at: new Date().toISOString(),
    level,
    source,
    path: pathOf(context?.url),
    message: message.slice(0, MAX_MESSAGE),
    request_id: context?.headers?.["x-vercel-id"]?.slice(0, 200) ?? null,
    deployment_id: process.env.VERCEL_DEPLOYMENT_ID ?? null,
    region: process.env.VERCEL_REGION ?? null,
    branch: process.env.VERCEL_GIT_COMMIT_REF ?? null,
    environment: process.env.VERCEL_ENV ?? null,
    origin: "app",
  };
}

function enqueue(row: LogRow): void {
  const now = Date.now();
  if (now - windowStart >= 60_000) {
    windowStart = now;
    windowCount = 0;
  }
  if (windowCount >= MAX_ROWS_PER_MIN) {
    dropped += 1;
    return;
  }
  windowCount += 1;
  buffer.push(row);
  pending ??= flush().catch(() => {});
  requestContext()?.waitUntil?.(pending);
}

/** 로그 한 줄을 직접 남긴다 (브라우저 오류 보고 등). path 를 주면 요청 경로 대신 쓴다. */
export function writeRuntimeLog(level: Level, source: RuntimeLogSource, message: string, path?: string | null): void {
  try {
    if (!process.env.VERCEL_ENV) return;
    const row = baseRow(level, source, maskLogText(message));
    if (path !== undefined) row.path = path === null ? null : pathOf(path);
    enqueue(row);
  } catch {
    // 로그 저장 실패는 앱에 영향을 주지 않는다
  }
}

/** console 을 감싼다. 서버 인스턴스마다 한 번만 적용되고, Vercel 밖(로컬 개발·빌드)에서는 아무것도 하지 않는다. */
export function installRuntimeLog(source: "function" | "middleware"): void {
  if (typeof process === "undefined" || !process.env.VERCEL_ENV) return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (globals[INSTALLED]) return;
  globals[INSTALLED] = true;

  const methods: [keyof Pick<Console, "error" | "warn" | "info" | "log">, Level][] = [
    ["error", "error"],
    ["warn", "warn"],
    ["info", "info"],
    ["log", "info"],
  ];
  for (const [method, level] of methods) {
    const original = console[method].bind(console);
    console[method] = (...args: unknown[]) => {
      original(...args);
      try {
        const message = format(args);
        if (message) writeRuntimeLog(level, source, message);
      } catch {
        // 로그 저장 실패는 앱에 영향을 주지 않는다
      }
    };
  }
}
