// 사량도 볼락 낚시 MT 신청 → 구글 시트 저장
// 시트에서 확장 프로그램 > Apps Script 에 붙여넣고 웹 앱으로 배포하세요.

const SHEET_NAME = '신청';
const HEADERS = ['접수시각', '이름', '성별', '출생연도', '연락처', '인스타', '사는 지역', '낚시 경험', '오는 방법', '카풀 가능 인원', '음주·주량', '같이 신청한 친구', '해질녘 볼락 낚시', '볼락 낚시 경험', '장비', '개인정보 동의', '촬영 동의', '입금·환불 확인'];
const KEYS = ['제출시각', '이름', '성별', '출생연도', '연락처', '인스타', '지역', '낚시경험', '오는방법', '카풀가능인원', '음주', '같이신청한친구', '볼락낚시참여', '볼락낚시경험', '장비', '개인정보동의', '촬영동의', '입금환불확인'];

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'bad_json' });
  }
  if (data.website) return json({ ok: true }); // 허니팟: 봇이면 저장하지 않고 성공 응답
  if (!String(data.이름 || '').trim() || !String(data.연락처 || '').trim()) return json({ ok: false, error: 'missing_fields' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet();
    const row = KEYS.map(k => {
      const v = data[k] === undefined || data[k] === null ? '' : String(data[k]).slice(0, 200);
      if (k === '제출시각') return new Date();
      if (k === '연락처' || k === '인스타') return "'" + v; // 앞자리 0·@ 그대로 텍스트로
      return /^[=+\-@]/.test(v) ? "'" + v : v; // 수식 삽입 방지
    });
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

function doGet() {
  return json({ ok: true });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
