# 사량도 볼락 낚시 MT 참가 신청

빌드 없는 정적 페이지 (HTML/CSS/바닐라 JS). Render 정적 사이트, publish path `./`.

- `index.html`, `styles.css`, `app.js` — 신청 페이지
- `apps-script.gs` — 구글 시트 저장용 Apps Script (연결 방법은 `SETUP.md`)

설정은 `app.js` 맨 위 `CONFIG` 하나만 고치면 돼요.

| 키 | 내용 |
|---|---|
| `ENDPOINT` | Apps Script 웹 앱 URL. 비워두면 데모 모드(콘솔에만 출력) |
| `FEE` / `ACCOUNT` / `REFUND` | 참가비, 입금 계좌, 환불 규정 |
| `MEET` | 완료 화면의 집결 안내 |

로컬 실행: `python3 -m http.server` → http://localhost:8000
