"""
캐스트로그 서류 PDF 변환 서비스 (services/doc-converter — 기획 지시 2026-12-30)

앱(lib/experts/pdf-conversion.ts)이 한글(hwp/hwpx)·오피스(doc/docx/ppt/pptx) 파일을 보내면
LibreOffice(+ H2Orestart 한글 확장)로 PDF 를 만들어 돌려준다.

프로토콜 (의도적으로 단순 — 멀티파트 없음):
  POST /convert
    Authorization: Bearer <DOC_CONVERTER_SECRET>
    Content-Type: application/octet-stream
    X-Source-Ext: hwp | hwpx | doc | docx | ppt | pptx
    (본문 = 원본 파일 바이트, 최대 MAX_BYTES)
  → 200 application/pdf (본문 = PDF)
  → 401 비밀 불일치 / 413 용량 초과 / 415 미지원 확장자 / 422 변환 실패(본문에 사유) / 503 변환기 없음
  GET /healthz → {"ok": true, "soffice": "...", "hwp": true|false}

보안·개인정보:
  * 파일은 요청 처리 동안만 임시 디렉터리에 있고 응답 직후 삭제된다. 로그에 파일명·본문을 남기지 않는다.
  * 공유 비밀 없이는 어떤 변환도 하지 않는다. 공개 인터넷에 둘 때는 앱 서버에서만 닿도록 네트워크를 좁힌다.
  * 서울 리전(또는 국내) 에 배치한다 — 이력서는 개인정보다 (docs/decisions/tenant-data-residency.md).

실행: DOC_CONVERTER_SECRET=... python3 server.py   (PORT 기본 8080)
"""

from __future__ import annotations

import hmac
import json
import os
import shutil
import subprocess
import sys
import tempfile
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8080"))
SECRET = os.environ.get("DOC_CONVERTER_SECRET", "")
MAX_BYTES = int(os.environ.get("DOC_CONVERTER_MAX_BYTES", str(25 * 1024 * 1024)))
SOFFICE_TIMEOUT = int(os.environ.get("DOC_CONVERTER_TIMEOUT_SEC", "120"))
ALLOWED_EXT = {"hwp", "hwpx", "doc", "docx", "ppt", "pptx"}
SOFFICE = shutil.which("soffice") or shutil.which("libreoffice")
HWP5ODT = shutil.which("hwp5odt")  # pyhwp — hwp 전용 폴백 (H2Orestart 가 못 읽을 때)


def log(message: str) -> None:
    sys.stderr.write(message + "\n")
    sys.stderr.flush()


def soffice_version() -> str:
    if not SOFFICE:
        return ""
    try:
        out = subprocess.run([SOFFICE, "--version"], capture_output=True, text=True, timeout=60)
        return out.stdout.strip().splitlines()[0] if out.stdout.strip() else ""
    except Exception:  # noqa: BLE001 — 상태 확인용
        return ""


def h2o_installed() -> bool:
    unopkg = shutil.which("unopkg")
    if not unopkg:
        return False
    try:
        out = subprocess.run([unopkg, "list", "--shared"], capture_output=True, text=True, timeout=60)
        return "H2Orestart" in out.stdout
    except Exception:  # noqa: BLE001
        return False


def run_soffice(src: str, outdir: str, target: str = "pdf") -> str | None:
    """LibreOffice 헤드리스 변환. 프로필을 요청마다 분리해 동시 요청이 서로를 잠그지 않게 한다."""
    profile = os.path.join(outdir, "lo-profile")
    cmd = [
        SOFFICE,
        "--headless",
        "--norestore",
        "--nologo",
        "--nolockcheck",
        f"-env:UserInstallation=file://{profile}",
        "--convert-to",
        target,
        "--outdir",
        outdir,
        src,
    ]
    try:
        subprocess.run(cmd, capture_output=True, timeout=SOFFICE_TIMEOUT, check=False)
    except subprocess.TimeoutExpired:
        return None
    base = os.path.splitext(os.path.basename(src))[0]
    produced = os.path.join(outdir, f"{base}.{target}")
    return produced if os.path.isfile(produced) and os.path.getsize(produced) > 0 else None


def convert(data: bytes, ext: str, workdir: str) -> tuple[bytes | None, str]:
    src = os.path.join(workdir, f"source.{ext}")
    with open(src, "wb") as fh:
        fh.write(data)

    pdf = run_soffice(src, workdir, "pdf")
    if pdf is None and ext == "hwp" and HWP5ODT:
        # 폴백: pyhwp 로 ODT 를 만든 뒤 LibreOffice 로 PDF
        odt = os.path.join(workdir, "source.odt")
        try:
            subprocess.run([HWP5ODT, "--output", odt, src], capture_output=True, timeout=SOFFICE_TIMEOUT, check=False)
        except subprocess.TimeoutExpired:
            odt = ""
        if odt and os.path.isfile(odt) and os.path.getsize(odt) > 0:
            pdf = run_soffice(odt, workdir, "pdf")
    if pdf is None:
        return None, "변환기가 PDF 를 만들지 못했습니다 (암호가 걸렸거나 손상된 파일, 또는 지원하지 않는 버전)."
    with open(pdf, "rb") as fh:
        out = fh.read()
    if not out.startswith(b"%PDF-"):
        return None, "변환 결과가 PDF 가 아닙니다."
    return out, ""


class Handler(BaseHTTPRequestHandler):
    server_version = "castlog-doc-converter/1.0"

    def log_message(self, fmt: str, *args) -> None:  # noqa: ANN002 — 기본 접근 로그 억제(파일명 노출 방지)
        return

    def _send(self, status: int, body: bytes, content_type: str = "text/plain; charset=utf-8") -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _authorized(self) -> bool:
        if not SECRET:
            return False
        header = self.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return False
        return hmac.compare_digest(header[7:].strip(), SECRET)

    def do_GET(self) -> None:  # noqa: N802
        if self.path.rstrip("/") in ("/healthz", ""):
            payload = {"ok": bool(SOFFICE), "soffice": soffice_version(), "hwp": h2o_installed() or bool(HWP5ODT), "secret_configured": bool(SECRET)}
            self._send(200 if SOFFICE else 503, json.dumps(payload).encode("utf-8"), "application/json")
            return
        self._send(404, b"not found")

    def do_POST(self) -> None:  # noqa: N802
        if self.path.rstrip("/") != "/convert":
            self._send(404, b"not found")
            return
        if not self._authorized():
            self._send(401, b"unauthorized")
            return
        if not SOFFICE:
            self._send(503, "LibreOffice 가 설치되지 않았습니다.".encode("utf-8"))
            return
        ext = (self.headers.get("X-Source-Ext", "") or "").strip().lower().lstrip(".")
        if ext not in ALLOWED_EXT:
            self._send(415, f"지원하지 않는 확장자: {ext or '(없음)'}".encode("utf-8"))
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0:
            self._send(400, "본문이 비어 있습니다.".encode("utf-8"))
            return
        if length > MAX_BYTES:
            self._send(413, f"용량 초과 ({length} > {MAX_BYTES})".encode("utf-8"))
            return
        data = self.rfile.read(length)

        workdir = tempfile.mkdtemp(prefix=f"conv-{uuid.uuid4().hex}-")
        try:
            pdf, reason = convert(data, ext, workdir)
        finally:
            shutil.rmtree(workdir, ignore_errors=True)
        if pdf is None:
            log(f"convert failed ext={ext} size={length}")
            self._send(422, reason.encode("utf-8"))
            return
        self._send(200, pdf, "application/pdf")


def main() -> None:
    if not SECRET:
        log("WARNING: DOC_CONVERTER_SECRET 이 비어 있어 모든 /convert 요청을 거부합니다.")
    if not SOFFICE:
        log("WARNING: soffice 를 찾지 못했습니다 — /convert 는 503 을 돌려줍니다.")
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    log(f"doc-converter listening on :{PORT} (soffice={'yes' if SOFFICE else 'no'}, hwp5odt={'yes' if HWP5ODT else 'no'})")
    server.serve_forever()


if __name__ == "__main__":
    main()
