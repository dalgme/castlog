# 캐스트로그 서류 PDF 변환 서비스 (services/doc-converter/README.md 참조)
# LibreOffice(Writer·Impress) + H2Orestart(한글 hwp/hwpx 가져오기 확장) + 한글 글꼴 + pyhwp(hwp 폴백)
FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    LANG=ko_KR.UTF-8 \
    LC_ALL=C.UTF-8 \
    PORT=8080 \
    HOME=/tmp

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      libreoffice-writer libreoffice-impress libreoffice-java-common \
      default-jre-headless \
      fonts-noto-cjk fonts-nanum fonts-nanum-coding fonts-unfonts-core \
      python3 python3-pip \
      ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*

# 한글(hwp 5.0 / hwpx) 가져오기 확장 — 버전을 고정한다 (재현 가능한 빌드)
ARG H2ORESTART_VERSION=v0.9.1
RUN curl -fsSL -o /tmp/H2Orestart.oxt \
      "https://github.com/ebandal/H2Orestart/releases/download/${H2ORESTART_VERSION}/H2Orestart.oxt" \
 && unopkg add --shared /tmp/H2Orestart.oxt \
 && rm -f /tmp/H2Orestart.oxt \
 && unopkg list --shared | grep -q H2Orestart

# hwp 폴백 변환기 (H2Orestart 가 읽지 못하는 파일용) — hwp5odt → LibreOffice
RUN pip3 install --no-cache-dir --break-system-packages pyhwp

# 첫 실행 비용(프로필 생성·확장 등록)을 이미지 빌드 때 치른다
RUN soffice --headless --norestore --terminate_after_init >/dev/null 2>&1 || true

WORKDIR /app
COPY server.py /app/server.py

RUN useradd --system --home /tmp --shell /usr/sbin/nologin converter
USER converter

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s CMD curl -fsS http://127.0.0.1:${PORT}/healthz || exit 1
CMD ["python3", "/app/server.py"]
