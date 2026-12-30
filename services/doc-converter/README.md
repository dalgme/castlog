# 서류 PDF 변환 서비스 (doc-converter)

전문가 서류함에 올라온 **한글(hwp/hwpx)·오피스(doc/docx/ppt/pptx)** 파일을 PDF 로 바꿔 주는 작은 HTTP 서비스다.
Vercel 런타임에는 LibreOffice 를 둘 수 없어 별도 컨테이너로 돈다. 앱 쪽 호출·상태 관리는
`lib/experts/pdf-conversion.ts`, 판정 기록은 `docs/decisions/expert-document-replace-and-pdf.md`.

## 구성
| 파일 | 역할 |
| --- | --- |
| `server.py` | 표준 라이브러리만 쓰는 HTTP 서버. `POST /convert` → PDF, `GET /healthz` |
| `Dockerfile` | Debian + LibreOffice(Writer·Impress) + H2Orestart(한글 확장, v0.9.1 고정) + 한글 글꼴 + pyhwp(hwp 폴백) |

## 프로토콜
```
POST /convert
Authorization: Bearer <DOC_CONVERTER_SECRET>
Content-Type: application/octet-stream
X-Source-Ext: hwp | hwpx | doc | docx | ppt | pptx
<본문 = 원본 파일 바이트>

200 application/pdf            변환된 PDF
401                            비밀 불일치 (비밀이 비어 있으면 전부 거부)
413 / 415 / 422 / 503          용량 초과 / 미지원 확장자 / 변환 실패(사유 본문) / LibreOffice 없음
```
멀티파트를 쓰지 않는 이유: 파서 의존성을 없애고, 파일명(개인정보가 섞이기도 한다)을 서비스에 보내지 않기 위해서다.
변환기는 확장자만 안다. 파일은 요청 처리 중에만 임시 디렉터리에 있고 응답 직후 지운다. 접근 로그에도 남기지 않는다.

## 배포 (운영자 작업 — 코드 변경 없음)
1. 이미지 빌드: `docker build -t castlog-doc-converter services/doc-converter`
2. **국내 리전**(이력서는 개인정보 — `docs/decisions/tenant-data-residency.md`)의 컨테이너 호스팅에 올린다.
   예: Fly.io `nrt`(도쿄)는 국외이므로 피하고, NCP Cloud Run/Container, AWS ap-northeast-2 App Runner·ECS,
   GCP asia-northeast3 Cloud Run 중 하나. 메모리 1GB 이상, 동시 요청 2~4 면 충분하다(변환은 순차 처리 기준).
3. 환경변수: `DOC_CONVERTER_SECRET` (긴 임의 문자열), 선택 `DOC_CONVERTER_MAX_BYTES`(기본 25MB), `DOC_CONVERTER_TIMEOUT_SEC`(기본 120).
4. 네트워크: 앱(Vercel icn1) 에서만 닿도록 가능한 한 인바운드를 제한한다. 공개 URL 이어도 비밀 없이는 아무 일도 하지 않는다.
5. Vercel 프로젝트 환경변수에 `DOC_CONVERTER_URL=https://<서비스 주소>` 와 같은 `DOC_CONVERTER_SECRET` 을 넣고 재배포한다.
   → 그 순간부터 새 업로드는 자동 변환되고, 그동안 "PDF 변환 대기" 로 쌓인 건은 크론(`/api/cron/doc-conversions`, 10분)이 처리한다.

## 로컬 확인
```
DOC_CONVERTER_SECRET=localtest PORT=18080 python3 services/doc-converter/server.py
curl -sS http://127.0.0.1:18080/healthz
curl -sS -o out.pdf -w '%{http_code}\n' -X POST http://127.0.0.1:18080/convert \
  -H 'Authorization: Bearer localtest' -H 'Content-Type: application/octet-stream' \
  -H 'X-Source-Ext: docx' --data-binary @sample.docx
```
2026-12-30 개발 환경(LibreOffice 24.2 + H2Orestart 0.9.1)에서 docx·pptx → PDF, 401·415 응답을 확인했다.
**실제 hwp/hwpx 파일 변환은 배포 뒤 첫 업로드에서 확인해야 한다** (개발 환경에 개인정보가 없는 한글 표본 파일이 없었다).
H2Orestart 가 읽지 못하는 hwp 는 pyhwp(`hwp5odt`) 폴백으로 한 번 더 시도한다. hwpx 는 H2Orestart 만 지원한다.

## 한계
- 한글 전용 글꼴(함초롬 등)은 포함할 수 없어 나눔·Noto CJK 로 대체 렌더링된다. 글꼴이 달라 줄바꿈이 조금 다를 수 있다.
- 암호가 걸린 파일, 손상된 파일은 422 로 거부된다 — 앱은 3회 재시도 뒤 "PDF 로 직접 교체" 를 안내한다.
