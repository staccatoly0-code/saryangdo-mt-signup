'use strict';

// 여기만 채우면 돼요. ENDPOINT가 비어 있으면 데모 모드(콘솔 출력 후 완료 화면).
const CONFIG = {
  ENDPOINT: 'https://script.google.com/macros/s/AKfycbyh5p6MsIx4C0XVhtB1cQ-6CEGuy0YjqgLy4Bb6mj9z7KsBaizPilHy8xIL_wlQ6Nax/exec',
  FEE: '○○만원',
  ACCOUNT: '추후 안내',
  REFUND: '추후 안내',
  MEET: '1/2(토) 오전 10:30 · 가오치항',
  STORAGE_KEY: 'saryangdo-mt-2027',
};

// 24px 라인 아이콘 (stroke 1.75, svg.i 스타일)
const svg = (d, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24">${d}</svg>`;
const level = n => svg([6, 10, 14, 18].map((x, i) => `<path${i < n ? '' : ' class="off"'} d="M${x} 19V${15 - i * 3.5}"/>`).join(''), 'lv');
const IC = {
  car: svg('<path d="M4 12.5l1.8-4.2A2 2 0 0 1 7.6 7h8.8a2 2 0 0 1 1.8 1.3l1.8 4.2M4 12.5h16V17H4zM7 17v1.5M17 17v1.5"/>'),
  bus: svg('<rect x="5" y="4" width="14" height="13" rx="2.5"/><path d="M5 11h14M8.5 14h.01M15.5 14h.01M7.5 17v2.5M16.5 17v2.5"/>'),
  pool: svg('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14a5.5 5.5 0 0 1 3 5"/>'),
  pin: svg('<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.25"/>'),
  anchor: svg('<circle cx="12" cy="5.5" r="2"/><path d="M12 7.5V20M8.5 11h7M5 13.5a7 7 0 0 0 14 0"/>'),
  cal: svg('<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
};
const SKILL = [
  { v: '처음이에요', icon: level(1) },
  { v: '몇 번 해봤어요', icon: level(2) },
  { v: '혼자서도 잘 잡아요', icon: level(3) },
  { v: '고수예요', icon: level(4) },
];
const SKILL_FROM = { '처음': '처음이에요', '몇 번 해봄': '몇 번 해봤어요', '자주 함': '혼자서도 잘 잡아요' };

const OWN_GEAR = '내 장비로 낚시할게요';
// when: 조건부 항목. 조건이 꺼지면 접히고 답도 지워져요. A의 키(=필드 id)와 key(전송 키)는 예전과 같아요.
const FIELDS = {
  name: { key: '이름', label: '이름', type: 'text', ph: '이름', ac: 'name', check: v => (v ? '' : '이름을 알려주세요') },
  gender: { key: '성별', label: '성별', hint: '보험 가입·방 배정용', type: 'choice', opts: [{ v: '남성' }, { v: '여성' }] },
  birth: { key: '출생연도', label: '출생연도', type: 'wheel', min: 1998, max: 2007, err: '출생연도를 골라주세요' },
  phone: { key: '연락처', label: '연락처', hint: '입금 안내를 문자로 보내드려요', type: 'tel', ph: '010-0000-0000',
    check: v => !v ? '연락처를 알려주세요' : !v.startsWith('010') ? '010으로 시작하는 번호를 입력해 주세요' : /^010-\d{4}-\d{4}$/.test(v) ? '' : '번호 11자리를 모두 입력해 주세요' },
  insta: { key: '인스타', label: '인스타 아이디', hint: '선정 안내는 인스타 DM으로 보내드려요', type: 'insta', ph: 'instagram_id',
    check: v => !v ? '인스타 아이디를 알려주세요' : /^[A-Za-z0-9._]{1,30}$/.test(v) ? '' : '영문, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있어요' },
  region: { key: '지역', label: '사는 지역', hint: '카풀 매칭에 참고해요', type: 'text', ph: '예: 부산 해운대구', ac: 'address-level2', max: 30,
    check: v => (v ? '' : '사는 지역을 적어주세요') },
  way: { key: '오는방법', label: '이동 수단', hint: '여러 개 골라도 돼요 · 1/2(토) 10:30 가오치항 집결', type: 'choice', multi: true,
    err: '이동 수단을 하나 이상 골라주세요', excl: ['자차', '대중교통'],
    opts: [{ v: '자차', sub: '직접 운전', icon: IC.car }, { v: '대중교통', sub: '버스·기차', icon: IC.bus }, { v: '카풀 희망', sub: '태워주세요', icon: IC.pool }] },
  carpool: { key: '카풀가능인원', label: '카풀 가능 인원', hint: '본인 제외, 0명도 괜찮아요', type: 'stepper', when: a => a.way?.includes('자차'), min: 0, max: 10, top: '10명 이상',
    err: '몇 명까지 태워줄 수 있는지 골라주세요' },
  drink: { key: '음주', label: '음주·주량', hint: '장보기 참고용, 강요는 없어요', type: 'choice', layout: 'grid',
    opts: [{ v: '안 마심', sub: '음료로 함께할게요' }, { v: '조금', sub: '소주 반 병 이하' }, { v: '적당히', sub: '소주 1병 내외' }, { v: '잘 마심', sub: '2병 이상' }] },
  friend: { key: '같이신청한친구', label: '같이 신청한 친구', hint: '선택 · 방이나 조를 붙여드려요', type: 'text', optional: true, ph: '예) 김바다, 이볼락' },
  // 라벨은 화면 제목과 겹쳐서 숨기고(스크린리더·확인 화면용으로만) 카드 세로 배치. main: 장비 있는 사람 쪽을 조금 더 눈에 띄게. t: 보이는 문구(저장값 v는 그대로)
  dusk: { key: '볼락낚시참여', label: '볼락 낚시', hideLabel: true, type: 'choice', layout: 'stack',
    opts: [{ v: OWN_GEAR, t: '내 장비로 낚시할게요!', sub: '루어대·릴 챙겨올게요', main: true }, { v: '장비는 없지만 구경할게요', t: '장비는 없지만 구경할게요!', sub: '옆에서 구경하고 얘기해요' }, { v: '이번엔 쉴게요', t: '숙소에서 레크레이션 할래용!' }] },
  bolakExp: { key: '볼락낚시경험', label: '볼락 낚시 실력은요?', rvLabel: '볼락 낚시 실력', type: 'choice', layout: 'grid', when: a => a.dusk === OWN_GEAR, opts: SKILL },
  consent: { label: '약관', type: 'consent' },
};

const SCREENS = [
  { name: '기본 정보', title: '기본 정보를 알려주세요', sub: '신청 확인과 보험 가입에 쓰여요', fields: ['name', 'gender', 'birth'] },
  { name: '연락', title: '연락받을 곳을 알려주세요', fields: ['phone', 'insta', 'region'] },
  { name: '참여', title: '어떻게 함께할지 알려주세요', fields: ['way', 'carpool', 'drink', 'friend'] },
  { name: '볼락', title: '밤에 볼락 낚시 하실 분?', sub: '볼락 낚시는 장비대여가 불가합니다!', fields: ['dusk', 'bolakExp'] },
  { name: '동의', title: '마지막으로\n확인해 주세요', fields: ['consent'] },
];
const INPUTS = new Set(['text', 'tel', 'insta']);

const TERMS = [
  { k: 'privacy', req: true, name: '개인정보 수집·이용 동의', rows: [
    ['수집 항목', '이름, 성별, 출생연도, 연락처, 인스타 아이디, 사는 지역, 신청 응답'],
    ['이용 목적', '참가 신청 확인·연락, 행사 운영, 보험 가입'],
    ['보유 기간', '행사 종료 후 3개월 뒤 파기'],
    ['거부 권리', '동의를 거부할 수 있지만, 거부하면 참가 신청을 할 수 없어요'],
  ] },
  { k: 'photo', req: false, name: '사진·영상 촬영 및 콘텐츠 사용 동의', rows: [
    ['내용', '행사 중 촬영된 사진·영상이 주최 측 SNS·홍보물에 사용될 수 있어요'],
    ['원치 않으면', '현장에서 말해주면 모자이크하거나 제외할게요'],
  ] },
  { k: 'pay', req: true, name: '참가비 입금 및 환불 규정 확인', rows: () => [
    ['참가비', CONFIG.FEE],
    ['입금 계좌', CONFIG.ACCOUNT],
    ['입금자명', '신청한 이름으로 입금해 주세요'],
    ['환불 규정', CONFIG.REFUND],
  ] },
];

/* ---------- 상태 ---------- */
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

let A = {};          // answers (필드 id → 값)
let cur = 'intro';   // 'intro' | 0~4 (화면 번호) | 'review' | 'done'
let editing = false; // 확인 화면에서 수정하러 들어온 경우
let view = null;     // { el, ctl, focus }
let busy = false;
let armed = false;   // popstate 가드
const isForm = () => typeof cur === 'number' || cur === 'review';

function load() {
  try { return JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || null; } catch { return null; }
}
function save() {
  try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify({ A, at: cur, editing })); } catch {}
}
// 예전 저장본은 at이 질문 id('phone' 등) → 그 질문이 있는 화면으로
// 복수 선택 항목: 예전 단일 문자열 → 배열, 목록에 없는 값은 버리고 옵션 순서로
const multiVal = (f, v) => f.opts.map(o => o.v).filter(x => (Array.isArray(v) ? v : [v]).includes(x));
// excl: 함께 고를 수 없는 값들. 둘 다 들어 있으면(예전 저장본) 추측하지 않고 모두 빼서 다시 고르게
const exclBoth = (f, v) => !!f.excl && Array.isArray(v) && f.excl.every(x => v.includes(x));
const exclClean = (f, v) => (exclBoth(f, v) ? v.filter(x => !f.excl.includes(x)) : v);
// 볼락: 예전 참여/불참 + 장비 → 새 카드 문구 (경험은 prune()이 정리)
function restore(a) {
  for (const id in FIELDS) if (FIELDS[id].multi && id in a) a[id] = exclClean(FIELDS[id], multiVal(FIELDS[id], a[id]));
  if (a.dusk === '불참') a.dusk = '이번엔 쉴게요';
  else if (a.dusk === '참여') a.dusk = a.gear === '없음, 대여 필요' ? '장비는 없지만 구경할게요' : OWN_GEAR;
  delete a.gear;
  if (a.bolakExp in SKILL_FROM) a.bolakExp = SKILL_FROM[a.bolakExp];
  else if (a.dusk === OWN_GEAR && a.exp in SKILL_FROM && !a.bolakExp) a.bolakExp = SKILL_FROM[a.exp];
  delete a.exp;
  // 연령 제한 전 저장본의 범위 밖 출생연도는 지우고 다시 고르게
  if (!(a.birth >= FIELDS.birth.min && a.birth <= FIELDS.birth.max)) delete a.birth;
  return a;
}
function resolveAt(at) {
  if (at === 'review' || SCREENS[at]) return at;
  return Math.max(0, SCREENS.findIndex(sc => sc.fields.includes(at)));
}
const visible = id => !FIELDS[id].when || !!FIELDS[id].when(A);
function prune() {
  for (const id in FIELDS) if (!visible(id)) delete A[id];
}
function errOf(id) {
  const f = FIELDS[id], v = A[id];
  if (!visible(id) || f.optional) return '';
  if (f.check) return f.check(v ?? '');
  if (f.type === 'consent') return v && v.privacy && v.pay ? '' : '필수 항목에 동의해 주세요';
  return v === undefined || v === '' || v.length === 0 || exclBoth(f, v) ? f.err || '하나를 골라주세요' : '';
}
const screenErrs = i => SCREENS[i].fields.map(id => [id, errOf(id)]).filter(e => e[1]);

// 단일 선택을 눌러 화면이 다 채워지면 300ms 뒤 다음으로. 화면에 단일 선택·동의만 있을 때만
// (입력칸·휠·스테퍼·복수 선택·선택 입력이 있는 화면은 직접 다음). 새 탭·화면 이동 시 취소.
// 방금 답한 항목이 화면의 마지막 항목일 때만: 볼락 첫 카드는 실력을 이미 골랐어도 넘어가지 않아요.
let auto = 0;
const onlyChoices = i => SCREENS[i].fields.filter(visible).every(id => FIELDS[id].type === 'consent' || (FIELDS[id].type === 'choice' && !FIELDS[id].multi));
function autoNext(id) {
  const v = view, i = cur;
  if (typeof i !== 'number' || !onlyChoices(i) || screenErrs(i).length || SCREENS[i].fields.filter(visible).pop() !== id) return;
  auto = setTimeout(() => { if (view === v && !busy) next(); }, 300);
}

/* ---------- 헤더·바 ---------- */
const bar = { primary: $('#primary'), secondary: $('#secondary'), msg: $('#barMsg') };

function updateHeader() {
  $('#top').hidden = !isForm();
  if (!isForm()) return;
  const n = SCREENS.length, rv = cur === 'review', k = rv ? n : cur + 1;
  $('#ringTxt').textContent = rv ? '확인' : `${k}/${n}`;
  $('#ringFg').style.strokeDashoffset = 119.38 * (1 - k / n);
  $('#secName').textContent = rv ? '입력 내용 확인' : SCREENS[cur].name;
  $('#secNext').textContent = rv ? '마지막 단계' : editing ? '수정 후 확인으로 돌아가요' : `다음: ${SCREENS[cur + 1]?.name || '확인'}`;
  $('#progressFill').style.transform = `scaleX(${k / n})`;
  $('#progress').setAttribute('aria-valuenow', Math.round((k / n) * 100));
}

function setBar(primary, secondary) {
  $('#bar').hidden = !primary;
  bar.primary.textContent = primary || '';
  bar.secondary.textContent = secondary || '';
  bar.secondary.hidden = !secondary;
  bar.msg.textContent = '';
}

function refreshDim() {
  bar.primary.classList.toggle('dim', typeof cur === 'number' && screenErrs(cur).length > 0);
}

/* ---------- 화면 전환 ---------- */
function mount(el, dir) {
  const stage = $('#stage');
  const old = stage.querySelector('.screen:not(.leaving)');
  el.classList.add('screen');
  if (dir && !reduced) el.classList.add(dir > 0 ? 'from-right' : 'from-left');
  else if (dir) el.style.opacity = '0';
  stage.appendChild(el);
  if (old) {
    old.classList.add('leaving', dir < 0 ? 'to-right' : 'to-left');
    if (reduced) old.style.opacity = '0';
    old.setAttribute('aria-hidden', 'true');
    old.inert = true;
    setTimeout(() => old.remove(), 450);
  }
  el.getBoundingClientRect(); // 시작 위치 확정
  requestAnimationFrame(() => { el.classList.remove('from-right', 'from-left'); el.style.opacity = ''; });
}

// field: 확인 화면에서 누른 항목 → 그 항목으로 스크롤·포커스
function show(id, dir = 1, field) {
  clearTimeout(auto);
  cur = id;
  view = id === 'intro' ? renderIntro() : id === 'done' ? renderDone() : id === 'review' ? renderReview() : renderScreen(id);
  updateHeader();
  mount(view.el, dir);
  refreshDim();
  if (isForm()) save(); // 인트로·완료 화면은 이어쓰기 위치를 덮어쓰지 않음
  const v = view;
  setTimeout(() => {
    if (view !== v) return;
    if (field && v.ctl?.[field]) { reveal(boxOf(field)); v.ctl[field].focus(); }
    else v.focus?.();
  }, reduced ? 50 : 430);
}

function next() {
  if (busy) return;
  if (cur === 'review') return submit();
  const errs = screenErrs(cur);
  if (errs.length) return fail(errs);
  if (editing || cur === SCREENS.length - 1) return toReview();
  show(cur + 1, 1);
}

// 모든 화면이 채워졌으면 확인 화면으로, 아니면 처음 빈 화면으로 (예전 저장본·수정 중 대비)
function toReview() {
  const bad = SCREENS.findIndex((_, i) => screenErrs(i).length);
  if (bad < 0) { editing = false; return show('review', 1); }
  const errs = screenErrs(bad);
  show(bad, cur === 'review' || bad < cur ? -1 : 1, errs[0][0]);
  fail(errs);
}

// 수정 중에도 이전은 이전 화면으로 가요 (입력값은 바로 저장되므로 잃지 않음). 확인으로는 주 버튼으로만 돌아가요.
function prev() {
  if (busy) return;
  if (cur === 'intro' || cur === 'done') return;
  if (cur === 'review') return show(SCREENS.length - 1, -1);
  show(cur === 0 ? 'intro' : cur - 1, -1);
}

const boxOf = id => view.el.querySelector(`.f[data-f="${id}"]`);

function fail(errs) {
  for (const [id, msg] of errs) {
    const box = boxOf(id);
    box.classList.add('bad');
    box.querySelector('.err').textContent = msg;
    box.querySelector('input.ti')?.setAttribute('aria-invalid', 'true');
  }
  const [id] = errs[0], first = boxOf(id);
  reveal(first);
  view.ctl[id].focus();
  if (!reduced) { first.classList.remove('shake'); void first.offsetWidth; first.classList.add('shake'); }
}
function clearErr(id) {
  const box = view && view.ctl && boxOf(id);
  if (box) { box.classList.remove('bad'); box.querySelector('.err').textContent = ''; box.querySelector('input.ti')?.removeAttribute('aria-invalid'); }
  bar.msg.textContent = '';
}

// 화면 안에서 node가 하단 바(키보드 포함)에 가리지 않게 스크롤
function reveal(node) {
  const sc = node && node.closest('.screen');
  if (!sc) return;
  const r = node.getBoundingClientRect(), s = sc.getBoundingClientRect();
  const bottom = Math.min(s.bottom, $('#bar').hidden ? s.bottom : $('#bar').getBoundingClientRect().top + 16);
  if (r.top >= s.top + 8 && r.bottom <= bottom - 8) return;
  const top = sc.scrollTop + r.top - s.top - Math.max(16, (bottom - s.top - r.height) / 2);
  sc.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
}

// 답이 바뀔 때마다: 저장, 조건부 항목 펼침/접힘, 오류 지우기
function changed(id) {
  clearTimeout(auto);
  prune(); save();
  if (!view || !view.ctl || !(id in view.ctl)) return;
  clearErr(id);
  view.el.querySelectorAll('.cond').forEach(c => {
    const fid = c.dataset.for, on = visible(fid);
    if (on === c.classList.contains('open')) return;
    c.classList.toggle('open', on);
    c.inert = !on;
    if (on) setTimeout(() => reveal(c), reduced ? 0 : 420);
    else { view.ctl[fid].reset?.(); clearErr(fid); }
  });
  refreshDim();
}

/* ---------- 화면 렌더 ---------- */
function renderScreen(i) {
  const sc = SCREENS[i];
  setBar(editing ? '확인으로 돌아가기' : '다음', '이전');
  const el = document.createElement('section');
  el.className = 'form';
  el.dataset.step = i + 1;
  el.setAttribute('aria-labelledby', `h-s${i}`);
  el.innerHTML = `
    <h1 class="q-title" id="h-s${i}" tabindex="-1">${esc(sc.title)}</h1>
    ${sc.sub ? `<p class="q-sub">${esc(sc.sub)}</p>` : ''}
    <div class="q-body"></div>`;
  const body = el.querySelector('.q-body'), ctl = {};
  for (const id of sc.fields) {
    const f = FIELDS[id];
    const box = document.createElement('div');
    box.className = 'f';
    box.dataset.f = id;
    const tag = INPUTS.has(f.type) ? `label for="i-${id}"` : 'div';
    box.innerHTML = `${f.type === 'consent' ? '' : `<${tag} class="f-label${f.hideLabel ? ' sr' : ''}" id="l-${id}">${esc(f.label)}${f.hint ? ` <small>${esc(f.hint)}</small>` : ''}</${tag.split(' ')[0]}>`}
      <div class="ctl"></div><p class="err" id="e-${id}" aria-live="polite"></p>`;
    ctl[id] = CTRL[f.type](box.querySelector('.ctl'), id, f);
    if (f.when) {
      const c = document.createElement('div');
      c.className = `cond${visible(id) ? ' open' : ''}`;
      c.dataset.for = id;
      c.inert = !visible(id);
      c.appendChild(document.createElement('div')).appendChild(box);
      body.appendChild(c);
    } else body.appendChild(box);
  }
  // 마지막 입력칸의 Enter는 다음 화면으로 가니 키보드에도 '완료'로
  const ins = el.querySelectorAll('input.ti');
  if (ins.length) ins[ins.length - 1].enterKeyHint = 'done';
  return { el, ctl, focus: () => el.querySelector('.q-title').focus({ preventScroll: true }) };
}

const CTRL = {
  text: (slot, id, f) => inputCtl(slot, id, v => v, v => v.trim(),
    `<input class="ti" id="i-${id}" type="text" maxlength="${f.max || 40}" placeholder="${esc(f.ph)}" autocomplete="${f.ac || 'off'}" enterkeyhint="next" aria-describedby="e-${id}">`),
  tel: (slot, id, f) => inputCtl(slot, id, formatPhone, v => v,
    `<input class="ti" id="i-${id}" type="tel" inputmode="numeric" autocomplete="tel" maxlength="17" placeholder="${esc(f.ph)}" enterkeyhint="next" aria-describedby="e-${id}">`),
  insta: (slot, id, f) => inputCtl(slot, id, v => v.replace(/^@+/, '').replace(/\s/g, ''), v => v,
    `<span class="prefix" aria-hidden="true">@</span><input class="ti" id="i-${id}" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" maxlength="31" placeholder="${esc(f.ph)}" enterkeyhint="next" aria-describedby="e-${id}">`),
  choice(slot, id, f) {
    const lay = f.layout || 'seg', val = A[id];
    slot.innerHTML = `
      <div class="opts ${lay}" role="${f.multi ? 'group' : 'radiogroup'}" aria-labelledby="l-${id}" aria-describedby="e-${id}" style="--n:${f.opts.length}">
        ${f.opts.map((o, i) => `
          <button class="opt${o.main ? ' main' : ''}" type="button" role="${f.multi ? 'checkbox' : 'radio'}" aria-checked="${f.multi ? !!val?.includes(o.v) : o.v === val}" tabindex="${f.multi || (val ? o.v === val : i === 0) ? 0 : -1}" data-v="${esc(o.v)}">
            ${f.multi ? `<span class="tick">${ICON_CHECK}</span>` : ''}${o.icon ? `<span class="ic" aria-hidden="true">${o.icon}</span>` : ''}<b>${esc(o.t || o.v)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}
          </button>`).join('')}
      </div>`;
    const opts = [...slot.querySelectorAll('.opt')];
    if (f.multi) {
      // 체크박스처럼 각각 토글, 탭으로 이동
      slot.querySelector('.opts').addEventListener('click', e => {
        const c = e.target.closest('.opt');
        if (!c) return;
        const on = c.getAttribute('aria-checked') !== 'true';
        c.setAttribute('aria-checked', on);
        if (on && f.excl?.includes(c.dataset.v)) opts.forEach(o => { if (o !== c && f.excl.includes(o.dataset.v)) o.setAttribute('aria-checked', false); });
        A[id] = multiVal(f, opts.filter(o => o.getAttribute('aria-checked') === 'true').map(o => o.dataset.v));
        changed(id);
      });
      return { focus: () => opts[0].focus({ preventScroll: true }) };
    }
    const mark = v => opts.forEach((c, i) => {
      const on = c.dataset.v === v;
      c.setAttribute('aria-checked', on);
      c.tabIndex = on || (!v && i === 0) ? 0 : -1;
    });
    const group = slot.querySelector('.opts');
    group.addEventListener('click', e => {
      const c = e.target.closest('.opt');
      if (!c) return;
      A[id] = c.dataset.v; mark(A[id]); changed(id); autoNext(id);
    });
    group.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = opts.indexOf(document.activeElement);
      opts[(i + d + opts.length) % opts.length].focus();
    });
    return { focus: () => (opts.find(c => c.tabIndex === 0) || opts[0]).focus({ preventScroll: true }), reset: () => mark(undefined) };
  },
  wheel(slot, id, f) {
    const years = [undefined]; // 맨 위는 '선택': 직접 고르기 전에는 값을 넣지 않아요
    for (let y = f.max; y >= f.min; y--) years.push(y);
    slot.innerHTML = `
      <div class="wheel" role="spinbutton" tabindex="0" aria-labelledby="l-${id}" aria-valuemin="${f.min}" aria-valuemax="${f.max}">
        <div class="wheel-list">${years.map(y => `<div class="wheel-item" data-v="${y ?? ''}" aria-hidden="true">${y ?? '선택'}</div>`).join('')}</div>
      </div>`;
    const wheel = slot.querySelector('.wheel'), list = slot.querySelector('.wheel-list');
    const items = [...list.children];
    const H = 44;
    let idx = Math.max(0, years.indexOf(A[id]));
    let raf = 0;
    const paint = () => {
      raf = 0;
      const top = list.scrollTop;
      idx = Math.min(years.length - 1, Math.max(0, Math.round(top / H)));
      items.forEach((it, i) => {
        const d = Math.min(Math.abs(i * H - top) / H, 2);
        it.style.opacity = Math.max(.2, 1 - d * .5);
        it.style.transform = `scale(${1 - d * .1})`;
        it.classList.toggle('on', i === idx);
      });
      const y = years[idx];
      if (y) wheel.setAttribute('aria-valuenow', y); else wheel.removeAttribute('aria-valuenow');
      wheel.setAttribute('aria-valuetext', y ? `${y}년` : '선택 안 함');
      if (A[id] !== y) { if (y) A[id] = y; else delete A[id]; changed(id); }
    };
    const go = (i, smooth = true) => list.scrollTo({ top: Math.max(0, Math.min(years.length - 1, i)) * H, behavior: smooth && !reduced ? 'smooth' : 'auto' });
    list.addEventListener('scroll', () => { raf ||= requestAnimationFrame(paint); }, { passive: true });
    list.addEventListener('click', e => { const it = e.target.closest('.wheel-item'); if (it && !dragged) go(items.indexOf(it)); });
    wheel.addEventListener('keydown', e => {
      const m = { ArrowUp: -1, ArrowDown: 1, PageUp: -3, PageDown: 3 }[e.key];
      if (m) { e.preventDefault(); go(idx + m); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(years.length - 1); }
    });
    // 데스크톱 마우스 드래그 (터치·휠은 기본 스크롤 + 스냅)
    let dragY = null, startTop = 0, dragged = false;
    list.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      dragY = e.clientY; startTop = list.scrollTop; dragged = false;
      list.style.scrollSnapType = 'none'; list.setPointerCapture(e.pointerId);
    });
    list.addEventListener('pointermove', e => {
      if (dragY === null) return;
      if (Math.abs(e.clientY - dragY) > 4) dragged = true;
      list.scrollTop = startTop - (e.clientY - dragY);
    });
    const end = () => {
      if (dragY === null) return;
      dragY = null; list.style.scrollSnapType = '';
      go(Math.round(list.scrollTop / H));
      setTimeout(() => { dragged = false; }, 0);
    };
    list.addEventListener('pointerup', end);
    list.addEventListener('pointercancel', end);
    requestAnimationFrame(() => { go(idx, false); paint(); });
    return { focus: () => wheel.focus({ preventScroll: true }) };
  },
  // 처음엔 비어 있어요(–명). 직접 골라야 다음으로 넘어가요.
  stepper(slot, id, f) {
    slot.innerHTML = `
      <div class="stepper">
        <button class="step-btn" type="button" data-d="-1" aria-label="한 명 줄이기">−</button>
        <output aria-live="polite" aria-labelledby="l-${id}"></output>
        <button class="step-btn" type="button" data-d="1" aria-label="한 명 늘리기">+</button>
      </div>`;
    let n = A[id] === f.top ? f.max : A[id];
    const out = slot.querySelector('output'), [minus, plus] = slot.querySelectorAll('button');
    const paint = () => {
      out.innerHTML = `${n ?? '–'}<small>${n === f.max && f.top ? '명 이상' : '명'}</small>`;
      minus.disabled = n !== undefined && n <= f.min;
      plus.disabled = n !== undefined && n >= f.max;
    };
    slot.querySelector('.stepper').addEventListener('click', e => {
      const b = e.target.closest('button[data-d]');
      if (!b) return;
      const d = Number(b.dataset.d);
      n = n === undefined ? (d > 0 ? 1 : 0) : Math.min(f.max, Math.max(f.min, n + d));
      A[id] = n === f.max && f.top ? f.top : n; paint(); changed(id);
      out.classList.remove('bump'); void out.offsetWidth; out.classList.add('bump');
    });
    paint();
    return { focus: () => plus.focus({ preventScroll: true }), reset: () => { n = undefined; paint(); } };
  },
  consent(slot, id) {
    const c = { privacy: false, photo: false, pay: false, ...A[id] };
    slot.innerHTML = `
      <label class="check all"><input type="checkbox" data-all><span class="box">${ICON_CHECK}</span>전체 동의</label>
      <div class="terms">
        ${TERMS.map(t => `
          <div class="term">
            <div class="term-row">
              <label class="check"><input type="checkbox" data-k="${t.k}" ${c[t.k] ? 'checked' : ''}><span class="box">${ICON_CHECK}</span>
                <span><span class="tag ${t.req ? '' : 'optional'}">[${t.req ? '필수' : '선택'}]</span>${esc(t.name)}</span></label>
              <button class="more" type="button" aria-expanded="false" aria-controls="d-${t.k}">보기${ICON_DOWN}</button>
            </div>
            <div class="detail" id="d-${t.k}"><div><dl>
              ${(typeof t.rows === 'function' ? t.rows() : t.rows).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
            </dl></div></div>
          </div>`).join('')}
      </div>`;
    const all = slot.querySelector('[data-all]');
    const boxes = [...slot.querySelectorAll('[data-k]')];
    const sync = () => { all.checked = boxes.every(b => b.checked); };
    const set = () => { A[id] = { ...c }; sync(); changed(id); };
    all.addEventListener('change', () => { boxes.forEach(b => { b.checked = all.checked; c[b.dataset.k] = all.checked; }); set(); autoNext(id); });
    boxes.forEach(b => b.addEventListener('change', () => { c[b.dataset.k] = b.checked; set(); }));
    slot.querySelectorAll('.more').forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open);
      slot.querySelector(`#${b.getAttribute('aria-controls')}`).classList.toggle('open', open);
    }));
    sync();
    return { focus: () => all.focus({ preventScroll: true }) };
  },
};

function inputCtl(slot, id, fmt, out, html) {
  slot.innerHTML = `<label class="field">${html}</label>`;
  const input = slot.querySelector('input');
  input.value = fmt(String(A[id] ?? ''));
  input.addEventListener('input', () => {
    const v = fmt(input.value);
    if (v !== input.value) input.value = v;
    A[id] = out(v); changed(id);
  });
  return { focus: () => input.focus({ preventScroll: true }) };
}

// 자동완성·붙여넣기의 +82 10-… 은 010-… 으로
function formatPhone(v) {
  const d = v.replace(/\D/g, '').replace(/^82(?=1)/, '0').slice(0, 11);
  return d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

// 카풀 인원: 숫자는 'N명', 맨 위 값은 이미 '10명 이상' 문자열
const people = v => (typeof v === 'number' ? `${v}명` : v);

function display(id) {
  const v = A[id];
  if (id === 'insta') return `@${v}`;
  if (id === 'carpool') return `${people(v)} (본인 제외)`;
  if (id === 'birth') return `${v}년`;
  if (id === 'friend') return v || '없음';
  if (id === 'way') return (v || []).join(', ');
  if (id === 'drink') return { 조금: '조금 (소주 반 병 이하)', 적당히: '적당히 (소주 1병 내외)', '잘 마심': '잘 마심 (2병 이상)' }[v] || v;
  if (id === 'dusk') { const o = FIELDS.dusk.opts.find(o => o.v === v); return o ? o.t || o.v : v ?? ''; }
  return v ?? '';
}

/* ---------- 입력 내용 확인 ---------- */
function renderReview() {
  setBar('제출하기', '이전');
  const row = (f, k, v) => `<div data-f="${f}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
  const rows = sc => sc.fields.filter(visible).map(id => row(id, FIELDS[id].rvLabel || FIELDS[id].label, display(id))).join('');
  const el = document.createElement('section');
  el.className = 'review';
  el.setAttribute('aria-labelledby', 'h-review');
  el.innerHTML = `
    <h1 class="q-title" id="h-review" tabindex="-1">입력 내용을\n확인해 주세요</h1>
    <p class="q-sub">고칠 곳이 있으면 수정을 눌러주세요</p>
    <div class="q-body rv">
      ${SCREENS.map((sc, i) => sc.fields[0] === 'consent' ? '' : `
        <article class="rv-card" data-screen="${esc(sc.name)}" data-i="${i}" style="--d:${i}">
          <header><h2>${esc(sc.name)}</h2><button class="rv-edit" type="button" aria-label="${esc(sc.name)} 수정">수정</button></header>
          <dl>${rows(sc)}</dl>
        </article>`).join('')}
    </div>`;
  // 카드 어디를 눌러도 그 화면으로 (누른 줄의 항목으로 스크롤)
  el.querySelector('.rv').addEventListener('click', e => {
    const card = e.target.closest('.rv-card');
    if (!card) return;
    editing = true;
    show(Number(card.dataset.i), -1, e.target.closest('[data-f]')?.dataset.f);
  });
  return { el, focus: () => el.querySelector('h1').focus({ preventScroll: true }) };
}

/* ---------- 인트로·완료 ---------- */
// 밤바다 장면: 달, 사량도 윗섬·아랫섬과 사량대교, 불 켠 낚싯배. 글자 없이 그림만(스크린리더·inner_text에 안 잡히게).
// 좁은 화면은 좌우가 잘리므로 중요한 것은 x 80~400 안에 둬요.
const SCENE = `<div class="scene" aria-hidden="true"><svg viewBox="0 0 480 200" preserveAspectRatio="xMidYMax slice">
  <g class="star"><circle cx="30" cy="24" r=".8" opacity=".4"/><circle cx="74" cy="58" r=".7" opacity=".3"/><circle cx="102" cy="18" r="1" opacity=".55"/><circle cx="128" cy="84" r=".7" opacity=".3"/><circle cx="160" cy="40" r=".9" opacity=".45"/><circle cx="196" cy="72" r=".6" opacity=".3"/><circle cx="222" cy="20" r="1.1" opacity=".6"/><circle cx="258" cy="52" r=".7" opacity=".35"/><circle cx="284" cy="90" r=".6" opacity=".25"/><circle cx="296" cy="14" r=".8" opacity=".4"/><circle cx="384" cy="82" r=".7" opacity=".3"/><circle cx="402" cy="30" r="1" opacity=".5"/><circle cx="440" cy="60" r=".8" opacity=".35"/><circle cx="462" cy="22" r=".7" opacity=".3"/></g>
  <path class="moon" d="M330 26a17 17 0 1 0 16 22 13 13 0 0 1-16-22z"/>
  <path class="far" d="M40 132c18-5 30-12 46-13 14-1 22 6 36 8 10 1 18 4 26 5zM396 132c10-4 18-9 30-9 10 0 18 5 30 9z"/>
  <path class="bridge" d="M204 126h53M221 131v-17M240 131v-17M221 114l-10 12M221 114l9.5 12M240 114l-9.5 12M240 114l10 12"/>
  <path class="isle" d="M92 132l14-6 10-9 7 2 9-12 6 3 8-11 7 5 6-4 9 9 8-2 10 10 9 3 12 8 10 4zM248 132l10-5 9-8 8 3 10-10 7 4 9-5 8 8 10 2 9 6 12 3 12 2z"/>
  <path class="horizon" d="M0 132.5h480"/>
  <path class="ripple" d="M96 142h22M236 140h28M52 150h16M204 152h18M284 149h14M388 145h24M110 172h14M226 168h20M398 164h16M60 184h10M252 188h14"/>
  <path class="glint" d="M320 140h26M326 146h17M321 153h21M329 160h12M324 168h15M331 177h8M328 187h9"/>
  <g class="boat"><path d="M138 156h34l-5 7h-24z"/><path d="M150 156v-6h10v6z"/><path d="M155 150v-9"/><path class="rod" d="M169 155l17-12v17"/></g>
  <g class="lamp"><circle cx="155" cy="139.5" r="5" opacity=".16"/><circle cx="155" cy="139.5" r="1.8"/><path d="M151 168h8" opacity=".6"/><path d="M152.5 173h5" opacity=".4"/><path d="M154 179h3" opacity=".25"/><circle cx="84" cy="131" r="1" opacity=".7"/><circle cx="376" cy="131" r="1" opacity=".7"/></g>
</svg></div>`;
const factIc = k => `<span class="ic" aria-hidden="true">${IC[k]}</span>`;
function renderIntro() {
  const saved = Object.keys(A).length > 0;
  setBar(saved ? '이어서 작성하기' : '시작하기', saved ? '처음부터' : '');
  const el = document.createElement('section');
  el.className = view ? 'intro' : 'intro first'; // 등장 연출은 첫 로드에만
  el.setAttribute('aria-labelledby', 'h-intro');
  el.innerHTML = `
    ${SCENE}
    <h1 class="poster-title" id="h-intro" tabindex="-1"><span class="big">사량도</span><span class="sub">낚시 MT</span></h1>
    <p class="poster-date"><b>2027. 1. 2 토 – 1. 3 일</b> · 1박 2일</p>
    <dl class="facts">
      <div><dt>${factIc('pin')}장소</dt><dd>사량도<small>경남 통영</small></dd></div>
      <div><dt>${factIc('pool')}모집</dt><dd>40명 · 20~28세</dd></div>
      <div><dt>${factIc('anchor')}집결</dt><dd>1/2(토) 오전 10:30 · 가오치항<small>각자 이동, 카풀은 매칭해 드려요</small></dd></div>
      <div><dt>${factIc('cal')}신청 기간</dt><dd>12/1 – 12/19</dd></div>
    </dl>
    <p class="intro-note">1분이면 끝나요. 작성 중인 내용은 자동 저장돼요.</p>
    <p class="intro-note">${ASK}</p>`;
  return { el, read: () => null, focus: () => el.querySelector('h1').focus({ preventScroll: true }) };
}

const IG = id => `<a href="https://www.instagram.com/${id}/" target="_blank" rel="noopener noreferrer">`;
const ASK = `문의는 ${IG('waterfield.mag')}인스타 DM</a>으로`;
function renderDone() {
  setBar('', '');
  const el = document.createElement('section');
  el.className = 'done';
  el.setAttribute('aria-labelledby', 'h-done');
  el.innerHTML = `
    <div class="done-badge" aria-hidden="true"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="24"/><path d="M19 28.5l6 6 12-13"/></svg></div>
    <h1 class="q-title" id="h-done" tabindex="-1">신청이 접수됐어요</h1>
    <p class="done-msg"><b>12월 26일</b> 중으로 선정된 분들께만 개인 DM을 보내드려요.</p>
    <p class="done-msg follow">⚠️ ${IG('urud_6o2')}@urud_6o2</a> ${IG('waterfield.mag')}@waterfield.mag</a> 계정을 꼭 팔로우해 주세요. 팔로우하지 않으면 초대장이 메시지 요청함으로 넘어가서 확인하기 어려울 수 있어요!</p>
    <p class="done-msg ask">${ASK}</p>
    ${SCENE}`;
  setTimeout(celebrate, 250);
  return { el, read: () => null, focus: () => el.querySelector('h1').focus({ preventScroll: true }) };
}


/* ---------- 제출 ---------- */
function payload() {
  const g = id => (visible(id) && A[id] !== undefined ? A[id] : '');
  const c = A.consent || {};
  return {
    이름: g('name'), 성별: g('gender'), 출생연도: g('birth'), 연락처: g('phone'), 인스타: g('insta'), 지역: g('region'),
    낚시경험: g('bolakExp'), 오는방법: display('way'), 카풀가능인원: visible('carpool') ? people(g('carpool')) : '',
    음주: display('drink'), 같이신청한친구: g('friend'),
    볼락낚시참여: g('dusk'), 볼락낚시경험: g('bolakExp'), 장비: A.dusk === OWN_GEAR ? '있음' : '',
    개인정보동의: c.privacy ? 'Y' : 'N', 촬영동의: c.photo ? 'Y' : 'N', 입금환불확인: c.pay ? 'Y' : 'N',
    제출시각: new Date().toISOString(), userAgent: navigator.userAgent, website: $('#hp').value,
  };
}

async function submit() {
  if (busy) return;
  for (const id in FIELDS) if (A[id]) A[id] = exclClean(FIELDS[id], A[id]);
  prune();
  if (SCREENS.some((_, i) => screenErrs(i).length)) return toReview();
  busy = true;
  bar.primary.setAttribute('aria-busy', 'true');
  bar.primary.textContent = '보내는 중';
  bar.msg.textContent = '';
  const data = payload();
  try {
    if ($('#hp').value) {
      await sleep(800); // 봇: 성공한 척
    } else if (!CONFIG.ENDPOINT) {
      await sleep(800);
      console.info('[데모 모드] 신청 데이터', data);
    } else {
      const res = await fetch(CONFIG.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
      if (!res.ok && res.type !== 'opaque') throw new Error(`HTTP ${res.status}`);
      const j = await res.json().catch(() => null);
      if (j && j.ok === false) throw new Error(j.error || 'rejected');
    }
    A = {}; editing = false;
    try { localStorage.removeItem(CONFIG.STORAGE_KEY); } catch {}
    busy = false;
    show('done', 1);
  } catch (e) {
    console.warn('신청 전송 실패', e);
    busy = false;
    bar.primary.textContent = '다시 제출하기';
    bar.msg.textContent = '전송이 잠깐 실패했어요. 입력한 내용은 그대로 있으니 다시 눌러주세요.';
  } finally {
    bar.primary.removeAttribute('aria-busy');
  }
}

/* ---------- 축하 효과 ---------- */
function celebrate() {
  if (reduced) return;
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  const colors = ['#8ccbff', '#ffffff', '#c3cedd', '#b4ddff'];
  const ps = Array.from({ length: 40 }, (_, i) => ({
    x: W / 2 + (Math.random() - .5) * W * .3, y: H * .38,
    vx: (Math.random() - .5) * 14 * dpr, vy: (-Math.random() * 14 - 6) * dpr,
    r: (Math.random() * 4 + 3) * dpr, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
    c: colors[i % colors.length], kind: i % 4 === 0 ? 'bubble' : 'bit',
  }));
  const t0 = performance.now();
  const frame = t => {
    const life = (t - t0) / 2600;
    ctx.clearRect(0, 0, W, H);
    if (life >= 1) return;
    ctx.globalAlpha = Math.min(1, (1 - life) * 2);
    for (const p of ps) {
      p.vy += .32 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'bubble') { ctx.strokeStyle = p.c; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.stroke(); }
      else { ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 4, p.r * 2, p.r / 2); }
      ctx.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ---------- 이벤트 ---------- */
bar.primary.addEventListener('click', () => {
  if (cur === 'intro') return start(false);
  next();
});
bar.secondary.addEventListener('click', () => {
  if (cur === 'intro') return start(true);
  prev();
});

// Enter: 이 화면의 다음 입력칸으로, 마지막 칸이면 다음
$('#stage').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches('input.ti')) return;
  e.preventDefault();
  const ins = [...view.el.querySelectorAll('input.ti')].filter(x => !x.closest('[inert]'));
  const to = ins[ins.indexOf(e.target) + 1];
  if (to) to.focus(); else next();
});
// 포커스된 입력칸이 키보드·하단 바에 가리지 않게
$('#stage').addEventListener('focusin', e => {
  if (e.target.matches('input.ti')) setTimeout(() => reveal(e.target.closest('.f')), 300);
});

function start(fresh) {
  let at = 0;
  if (fresh) { A = {}; editing = false; }
  else {
    const s = load();
    if (s) { at = resolveAt(s.at); editing = !!s.editing && at !== 'review'; }
    // 복원하면서 비워진 항목이 앞 화면에 있으면 그 화면부터
    const bad = SCREENS.findIndex((_, i) => screenErrs(i).length);
    if (typeof at === 'number' && bad >= 0 && bad < at) at = bad;
  }
  if (!armed) { history.pushState({ form: 1 }, ''); armed = true; }
  if (at === 'review') return toReview(); // 예전 저장본에 빈 항목이 있으면 그 화면으로
  show(at, 1);
}

// 브라우저 뒤로가기 → 이전 화면
addEventListener('popstate', () => {
  armed = false;
  const dlg = $('#closeDialog');
  if (dlg.open) dlg.close();
  if (cur === 'intro') return;
  if (cur === 'done') return show('intro', -1);
  prev();
  if (cur !== 'intro') { history.pushState({ form: 1 }, ''); armed = true; }
});

$('#closeBtn').addEventListener('click', () => { clearTimeout(auto); $('#closeDialog').showModal(); });
$('#closeDialog').addEventListener('click', e => {
  const dlg = e.currentTarget;
  if (e.target === dlg) return dlg.close(); // 바깥 클릭
  const b = e.target.closest('button');
  if (!b) return;
  dlg.close();
  if (b.value === 'leave') { editing = false; show('intro', -1); }
});

// 키보드가 올라오면 하단 바를 위로
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop))}px`);
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
}

// 바 높이(오류 문구 포함)만큼 화면 아래 여백 확보
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--bar-h', `${e.target.offsetHeight}px`)).observe($('#bar'));

/* ---------- 시작 ---------- */
const saved = load();
if (saved && saved.A) { A = restore(saved.A); prune(); }
show('intro', 0);
