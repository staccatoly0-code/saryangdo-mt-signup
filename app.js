'use strict';

// 여기만 채우면 돼요. ENDPOINT가 비어 있으면 데모 모드(콘솔 출력 후 완료 화면).
const CONFIG = {
  ENDPOINT: '',
  FEE: '○○만원',
  ACCOUNT: '추후 안내',
  REFUND: '추후 안내',
  MEET: '1/2(토) 오전 10:30 · 가오치항',
  STORAGE_KEY: 'saryangdo-mt-2027',
};

const SECTIONS = ['기본 정보', '낚시', '이동·생활', '동의'];
// 24px 라인 아이콘 (stroke 1.75, svg.i 스타일)
const svg = (d, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24">${d}</svg>`;
const level = n => svg([7, 12, 17].map((x, i) => `<path${i < n ? '' : ' class="off"'} d="M${x} 19V${15 - i * 4.5}"/>`).join(''), 'lv');
const IC = {
  car: svg('<path d="M4 12.5l1.8-4.2A2 2 0 0 1 7.6 7h8.8a2 2 0 0 1 1.8 1.3l1.8 4.2M4 12.5h16V17H4zM7 17v1.5M17 17v1.5"/>'),
  bus: svg('<rect x="5" y="4" width="14" height="13" rx="2.5"/><path d="M5 11h14M8.5 14h.01M15.5 14h.01M7.5 17v2.5M16.5 17v2.5"/>'),
  pool: svg('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14a5.5 5.5 0 0 1 3 5"/>'),
  moon: svg('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>'),
  home: svg('<path d="M4 11l8-6.5 8 6.5M6 9.5V19h12V9.5M10 19v-4.5h4V19"/>'),
};
const EXP = [
  { v: '처음', sub: '낚싯대는 처음 잡아봐요', icon: level(1) },
  { v: '몇 번 해봄', sub: '해본 적은 있어요', icon: level(2) },
  { v: '자주 함', sub: '혼자서도 채비해요', icon: level(3) },
];

// when: 조건부 질문. 조건이 꺼지면 답도 지워져요.
const STEPS = [
  { id: 'name', key: '이름', label: '이름', sec: 0, type: 'text', title: '이름을 알려주세요', sub: '신청 확인과 보험 가입에 쓰여요', ph: '이름', ac: 'name',
    check: v => (v.trim() ? '' : '이름을 알려주세요') },
  { id: 'gender', key: '성별', label: '성별', sec: 0, type: 'choice', title: '성별을 골라주세요', sub: '숙소 배정에 참고할게요',
    opts: [{ v: '남성' }, { v: '여성' }] },
  { id: 'birth', key: '출생연도', label: '출생연도', sec: 0, type: 'wheel', title: '태어난 해를 알려주세요', min: 1998, max: 2006, def: 2002 },
  { id: 'phone', key: '연락처', label: '연락처', sec: 0, type: 'tel', title: '연락처를 알려주세요', sub: '입금 안내를 문자로 보내드려요', ph: '010-0000-0000',
    check: v => !v ? '연락처를 알려주세요' : !v.startsWith('010') ? '010으로 시작하는 번호를 입력해 주세요' : /^010-\d{4}-\d{4}$/.test(v) ? '' : '번호 11자리를 모두 입력해 주세요' },
  { id: 'insta', key: '인스타', label: '인스타', sec: 0, type: 'insta', title: '인스타 아이디를 알려주세요', sub: '단톡방 초대와 사진 공유에 쓸게요', ph: 'instagram_id',
    check: v => !v ? '인스타 아이디를 알려주세요' : /^[A-Za-z0-9._]{1,30}$/.test(v) ? '' : '영문, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있어요' },
  { id: 'region', key: '지역', label: '사는 지역', sec: 0, type: 'choice', grid: true, title: '어디에 살고 있나요?', sub: '카풀 매칭에 참고할게요',
    opts: ['서울', '경기·인천', '부산', '대구·경북', '울산·경남', '광주·전라', '대전·충청', '강원', '제주', '기타'].map(v => ({ v })) },
  { id: 'exp', key: '낚시경험', label: '낚시 경험', sec: 1, type: 'choice', title: '낚시해 본 적 있나요?', sub: '처음이어도 괜찮아요', opts: EXP },
  { id: 'dusk', key: '볼락낚시참여', label: '해질녘 볼락 낚시', sec: 1, type: 'choice', title: '해질녘 볼락 낚시,\n같이 할래요?', sub: '1일 차 저녁, 방파제에서 밤바다 낚시를 해요',
    opts: [{ v: '참여', sub: '방파제로 같이 갈게요', icon: IC.moon }, { v: '불참', sub: '숙소에서 쉴게요', icon: IC.home }] },
  { id: 'bolakExp', key: '볼락낚시경험', label: '볼락 낚시 경험', sec: 1, type: 'choice', when: a => a.dusk === '참여', title: '볼락 낚시는 해봤나요?', sub: '실력에 맞게 자리를 나눌게요', opts: EXP },
  { id: 'gear', key: '장비', label: '장비', sec: 1, type: 'choice', when: a => a.dusk === '참여', title: '낚시 장비가 있나요?', sub: '없으면 대여를 준비할게요',
    opts: [{ v: '루어대·채비 있음', sub: '다 챙겨갈게요' }, { v: '낚싯대만 있음', sub: '채비는 필요해요' }, { v: '없음, 대여 필요', sub: '빈손으로 갈게요' }] },
  { id: 'way', key: '오는방법', label: '오는 방법', sec: 2, type: 'choice', title: '가오치항까지\n어떻게 올 건가요?', sub: '1/2(토) 오전 10:30 집결, 각자 이동해요',
    opts: [{ v: '자차', sub: '직접 운전해서 갈게요', icon: IC.car }, { v: '대중교통', sub: '버스·기차로 갈게요', icon: IC.bus }, { v: '카풀 희망', sub: '차 있는 분과 같이 가고 싶어요', icon: IC.pool }] },
  { id: 'carpool', key: '카풀가능인원', label: '카풀 가능 인원', sec: 2, type: 'stepper', when: a => a.way === '자차', title: '몇 명까지\n태워줄 수 있나요?', sub: '본인 제외 인원이에요. 어려우면 0명도 괜찮아요.', min: 0, max: 4, def: 0 },
  { id: 'drink', key: '음주', label: '음주·주량', sec: 2, type: 'choice', title: '술은 어느 정도 마셔요?', sub: '장보기 양을 정할 때만 참고해요. 강요는 없어요.',
    opts: [{ v: '안 마심', sub: '음료로 함께할게요' }, { v: '조금', sub: '소주 반 병 이하' }, { v: '적당히', sub: '소주 1병 내외' }, { v: '잘 마심', sub: '2병 이상' }] },
  { id: 'friend', key: '같이신청한친구', label: '같이 신청한 친구', sec: 2, type: 'text', optional: true, title: '같이 신청한 친구가 있나요?', sub: '이름을 적어주면 방이나 조를 붙여드릴게요', ph: '예) 김바다, 이볼락' },
  { id: 'consent', label: '약관', sec: 3, type: 'consent', title: '마지막으로\n확인해 주세요' },
  { id: 'review', sec: 3, type: 'review', title: '입력한 내용을\n확인해 주세요', sub: '항목을 누르면 고칠 수 있어요' },
];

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
const ICON_CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const ICON_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

let A = {};          // answers
let cur = 'intro';   // current screen id
let editing = false; // 확인 화면에서 수정하러 들어온 경우
let view = null;     // { el, read, valid, focus }
let busy = false;
let armed = false;   // popstate 가드

function load() {
  try { return JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || null; } catch { return null; }
}
function save() {
  try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify({ A, at: cur, editing })); } catch {}
}
function prune() {
  for (const s of STEPS) if (s.when && !s.when(A)) delete A[s.id];
}
const flow = () => STEPS.filter(s => !s.when || s.when(A));
const stepOf = id => STEPS.find(s => s.id === id);

/* ---------- 헤더·바 ---------- */
const bar = { primary: $('#primary'), secondary: $('#secondary'), msg: $('#barMsg') };

function updateHeader(step) {
  const show = !!step;
  $('#top').hidden = !show;
  if (!show) return;
  const f = flow();
  const i = f.indexOf(step);
  $('#ringTxt').textContent = `${step.sec + 1}/${SECTIONS.length}`;
  $('#ringFg').style.strokeDashoffset = 119.38 * (1 - (step.sec + 1) / SECTIONS.length);
  $('#secName').textContent = SECTIONS[step.sec];
  $('#secNext').textContent = `다음: ${SECTIONS[step.sec + 1] || '신청 완료'}`;
  const pct = Math.round(((i + 1) / f.length) * 100);
  $('#progressFill').style.transform = `scaleX(${pct / 100})`;
  $('#progress').setAttribute('aria-valuenow', pct);
}

function setBar(primary, secondary) {
  $('#bar').hidden = !primary;
  bar.primary.textContent = primary || '';
  bar.secondary.textContent = secondary || '';
  bar.secondary.hidden = !secondary;
  bar.msg.textContent = '';
}

function refreshDim() {
  bar.primary.classList.toggle('dim', !!(view && view.valid && !view.valid()));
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
    setTimeout(() => old.remove(), 450);
  }
  el.getBoundingClientRect(); // 시작 위치 확정
  requestAnimationFrame(() => { el.classList.remove('from-right', 'from-left'); el.style.opacity = ''; });
}

function show(id, dir = 1) {
  cur = id;
  const step = stepOf(id);
  view = id === 'intro' ? renderIntro() : id === 'done' ? renderDone() : renderStep(step);
  updateHeader(step);
  document.body.classList.toggle('in-form', !!step);
  mount(view.el, dir);
  refreshDim();
  if (step) save(); // 인트로·완료 화면은 이어쓰기 위치를 덮어쓰지 않음
  setTimeout(() => view && view.focus && view.focus(), reduced ? 50 : 430);
}

function next() {
  if (busy) return;
  const step = stepOf(cur);
  if (cur === 'review') return submit();
  const v = view.read();
  const err = step.check ? step.check(v) : view.valid && !view.valid() ? view.error : '';
  if (err) return fail(err);
  A[step.id] = v;
  prune();
  const f = flow();
  const rest = f.slice(f.indexOf(step) + 1);
  // 수정 중이면 아직 답하지 않은 질문(새로 켜진 조건부 질문)만 거치고 확인 화면으로
  const to = editing ? rest.find(s => A[s.id] === undefined) || stepOf('review') : rest[0];
  if (to.id === 'review') editing = false;
  show(to.id, 1);
}

function prev() {
  if (busy) return;
  if (cur === 'intro' || cur === 'done') return;
  const f = flow();
  const i = f.findIndex(s => s.id === cur);
  if (i <= 0) show('intro', -1);
  else show(f[i - 1].id, -1);
}

function fail(msg) {
  const err = view.el.querySelector('.err');
  if (err) err.textContent = msg; else bar.msg.textContent = msg;
  view.el.querySelector('.field')?.classList.add('bad');
  const target = view.el.querySelector('.field, .cards, .wheel, .terms');
  if (target && !reduced) { target.classList.remove('shake'); void target.offsetWidth; target.classList.add('shake'); }
}
function clearErr() {
  const err = view && view.el.querySelector('.err');
  if (err) err.textContent = '';
  view && view.el.querySelector('.field')?.classList.remove('bad');
  bar.msg.textContent = '';
}

/* ---------- 질문 렌더 ---------- */
function shell(step, body) {
  const el = document.createElement('section');
  el.setAttribute('aria-labelledby', `h-${step.id}`);
  el.innerHTML = `
    <h1 class="q-title" id="h-${step.id}" tabindex="-1">${esc(step.title)}</h1>
    ${step.sub ? `<p class="q-sub">${esc(step.sub)}</p>` : ''}
    <div class="q-body">${body}</div>`;
  return el;
}

function renderStep(step) {
  setBar(step.id === 'review' ? '신청하기' : '다음', '이전');
  const r = RENDER[step.type](step, A[step.id]);
  r.focus = r.focus || (() => r.el.querySelector('.q-title').focus({ preventScroll: true }));
  return r;
}

const RENDER = {
  text(step, val = '') {
    const el = shell(step, `
      <label class="field">
        <input type="text" maxlength="40" placeholder="${esc(step.ph)}" ${step.ac ? `autocomplete="${step.ac}"` : 'autocomplete="off"'} enterkeyhint="next" aria-labelledby="h-${step.id}" aria-describedby="e-${step.id}">
      </label>
      <p class="err" id="e-${step.id}" aria-live="polite"></p>
      ${step.optional ? '<button class="btn link skip" type="button">없으면 건너뛰기</button>' : ''}`);
    return inputView(el, step, val, v => v, v => v.trim());
  },
  tel(step, val = '') {
    const el = shell(step, `
      <label class="field"><input type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="${esc(step.ph)}" enterkeyhint="next" aria-labelledby="h-${step.id}" aria-describedby="e-${step.id}"></label>
      <p class="err" id="e-${step.id}" aria-live="polite"></p>`);
    return inputView(el, step, val, formatPhone, v => v);
  },
  insta(step, val = '') {
    const el = shell(step, `
      <label class="field"><span class="prefix" aria-hidden="true">@</span>
        <input type="text" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" maxlength="31" placeholder="${esc(step.ph)}" enterkeyhint="next" aria-labelledby="h-${step.id}" aria-describedby="e-${step.id}">
      </label>
      <p class="err" id="e-${step.id}" aria-live="polite"></p>`);
    return inputView(el, step, val, v => v.replace(/^@+/, '').replace(/\s/g, ''), v => v);
  },
  choice(step, val) {
    const el = shell(step, `
      <div class="cards ${step.grid ? 'grid' : ''}" role="radiogroup" aria-labelledby="h-${step.id}">
        ${step.opts.map((o, i) => `
          <button class="card" type="button" role="radio" aria-checked="${o.v === val}" tabindex="${(val ? o.v === val : i === 0) ? 0 : -1}" data-v="${esc(o.v)}">
            ${o.icon ? `<span class="ic" aria-hidden="true">${o.icon}</span>` : ''}
            ${step.grid ? esc(o.v) : `<span class="tx"><b>${esc(o.v)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>`}
            <span class="ck" aria-hidden="true">${ICON_CHECK}</span>
          </button>`).join('')}
      </div>
      <p class="err" aria-live="polite"></p>`);
    let picked = val;
    const cards = [...el.querySelectorAll('.card')];
    const pick = card => {
      picked = card.dataset.v;
      cards.forEach(c => { c.setAttribute('aria-checked', c === card); c.tabIndex = c === card ? 0 : -1; });
      A[step.id] = picked; prune(); save();
      clearErr(); refreshDim();
      const here = cur;
      setTimeout(() => { if (cur === here && !busy) next(); }, 350);
    };
    el.querySelector('.cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) pick(c); });
    el.querySelector('.cards').addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = cards.indexOf(document.activeElement);
      cards[(i + d + cards.length) % cards.length].focus();
    });
    return { el, read: () => picked, valid: () => !!picked, error: '하나를 골라주세요',
      focus: () => (cards.find(c => c.tabIndex === 0) || cards[0]).focus({ preventScroll: true }) };
  },
  wheel(step, val) {
    const years = [];
    for (let y = step.max; y >= step.min; y--) years.push(y);
    const el = shell(step, `
      <div class="wheel" role="spinbutton" tabindex="0" aria-labelledby="h-${step.id}" aria-valuemin="${step.min}" aria-valuemax="${step.max}">
        <div class="wheel-list">${years.map(y => `<div class="wheel-item" data-v="${y}" aria-hidden="true">${y}</div>`).join('')}</div>
      </div>
      <p class="wheel-hint" aria-hidden="true"></p>`);
    const wheel = el.querySelector('.wheel'), list = el.querySelector('.wheel-list'), hint = el.querySelector('.wheel-hint');
    const items = [...list.children];
    const H = 56;
    let idx = Math.max(0, years.indexOf(val || step.def));
    let raf = 0;
    const paint = () => {
      raf = 0;
      const top = list.scrollTop;
      idx = Math.min(years.length - 1, Math.max(0, Math.round(top / H)));
      items.forEach((it, i) => {
        const d = Math.min(Math.abs(i * H - top) / H, 3);
        it.style.opacity = Math.max(.12, 1 - d * .36);
        it.style.transform = `scale(${1 - d * .1})`;
        it.classList.toggle('on', i === idx);
      });
      const y = years[idx];
      wheel.setAttribute('aria-valuenow', y);
      wheel.setAttribute('aria-valuetext', `${y}년`);
      hint.textContent = `행사일 기준 만 ${2026 - y}세`;
    };
    const go = (i, smooth = true) => list.scrollTo({ top: Math.max(0, Math.min(years.length - 1, i)) * H, behavior: smooth && !reduced ? 'smooth' : 'auto' });
    list.addEventListener('scroll', () => { raf ||= requestAnimationFrame(paint); }, { passive: true });
    list.addEventListener('click', e => { const it = e.target.closest('.wheel-item'); if (it && !dragged) go(items.indexOf(it)); });
    wheel.addEventListener('keydown', e => {
      const m = { ArrowUp: -1, ArrowDown: 1, PageUp: -3, PageDown: 3 }[e.key];
      if (m) { e.preventDefault(); go(idx + m); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(years.length - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); next(); }
    });
    // 데스크톱 마우스 드래그 (터치는 기본 스크롤 + 스냅)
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
    return { el, read: () => years[idx], focus: () => wheel.focus({ preventScroll: true }) };
  },
  stepper(step, val) {
    let n = val ?? step.def;
    const el = shell(step, `
      <div class="stepper">
        <button type="button" data-d="-1" aria-label="한 명 줄이기">−</button>
        <output aria-live="polite" aria-labelledby="h-${step.id}"></output>
        <button type="button" data-d="1" aria-label="한 명 늘리기">+</button>
      </div>`);
    const out = el.querySelector('output'), [minus, plus] = el.querySelectorAll('button');
    const paint = () => {
      out.innerHTML = `${n}<small>명</small>`;
      minus.disabled = n <= step.min; plus.disabled = n >= step.max;
    };
    el.querySelector('.stepper').addEventListener('click', e => {
      const b = e.target.closest('button[data-d]');
      if (!b) return;
      n = Math.min(step.max, Math.max(step.min, n + Number(b.dataset.d)));
      paint();
      out.classList.remove('bump'); void out.offsetWidth; out.classList.add('bump');
    });
    paint();
    return { el, read: () => n, focus: () => plus.focus({ preventScroll: true }) };
  },
  consent(step, val) {
    const c = { privacy: false, photo: false, pay: false, ...val };
    const el = shell(step, `
      <label class="check all"><input type="checkbox" data-all><span class="box">${ICON_CHECK}</span>전체 동의하기</label>
      <div class="terms">
        ${TERMS.map(t => `
          <div class="term">
            <div class="term-row">
              <label class="check"><input type="checkbox" data-k="${t.k}" ${c[t.k] ? 'checked' : ''}><span class="box">${ICON_CHECK}</span>
                <span><span class="tag ${t.req ? '' : 'opt'}">[${t.req ? '필수' : '선택'}]</span>${esc(t.name)}</span></label>
              <button class="more" type="button" aria-expanded="false" aria-controls="d-${t.k}">보기${ICON_DOWN}</button>
            </div>
            <div class="detail" id="d-${t.k}"><div><dl>
              ${(typeof t.rows === 'function' ? t.rows() : t.rows).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
            </dl></div></div>
          </div>`).join('')}
      </div>
      <p class="err" aria-live="polite"></p>`);
    const all = el.querySelector('[data-all]');
    const boxes = [...el.querySelectorAll('[data-k]')];
    const sync = () => { all.checked = boxes.every(b => b.checked); refreshDim(); };
    all.addEventListener('change', () => { boxes.forEach(b => { b.checked = all.checked; c[b.dataset.k] = all.checked; }); A.consent = { ...c }; save(); clearErr(); sync(); });
    boxes.forEach(b => b.addEventListener('change', () => { c[b.dataset.k] = b.checked; A.consent = { ...c }; save(); clearErr(); sync(); }));
    el.querySelectorAll('.more').forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open);
      el.querySelector(`#${b.getAttribute('aria-controls')}`).classList.toggle('open', open);
    }));
    sync();
    return { el, read: () => ({ ...c }), valid: () => c.privacy && c.pay, error: '필수 항목에 동의해 주세요', focus: () => all.focus({ preventScroll: true }) };
  },
  review(step) {
    const rows = flow().filter(s => s.key);
    const el = shell(step, `
      <ul class="review">
        ${rows.map(s => `<li><button type="button" data-id="${s.id}"><span class="k">${esc(s.label)}</span><span class="v">${esc(display(s))}</span>${ICON_CHEV}</button></li>`).join('')}
      </ul>
      <p class="err" aria-live="polite"></p>`);
    el.querySelector('.review').addEventListener('click', e => {
      const b = e.target.closest('button[data-id]');
      if (b) { editing = true; show(b.dataset.id, -1); }
    });
    return { el, read: () => null };
  },
};

function inputView(el, step, val, fmt, out) {
  const input = el.querySelector('input');
  input.value = fmt(String(val ?? ''));
  input.addEventListener('input', () => {
    const f = fmt(input.value);
    if (f !== input.value) input.value = f;
    clearErr(); refreshDim();
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); next(); } });
  el.querySelector('.skip')?.addEventListener('click', () => { input.value = ''; next(); });
  return {
    el,
    read: () => out(input.value),
    valid: () => step.optional || !step.check(out(input.value)),
    focus: () => input.focus({ preventScroll: true }),
  };
}

function formatPhone(v) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

function display(s) {
  const v = A[s.id];
  if (s.id === 'insta') return `@${v}`;
  if (s.id === 'carpool') return `${v}명 (본인 제외)`;
  if (s.id === 'birth') return `${v}년`;
  if (s.id === 'friend') return v || '없음';
  if (s.id === 'drink') return { 조금: '조금 (소주 반 병 이하)', 적당히: '적당히 (소주 1병 내외)', '잘 마심': '잘 마심 (2병 이상)' }[v] || v;
  return v ?? '';
}

/* ---------- 인트로·완료 ---------- */
function renderIntro() {
  const saved = Object.keys(A).length > 0;
  setBar(saved ? '이어서 작성하기' : '시작하기', saved ? '처음부터' : '');
  const el = document.createElement('section');
  el.className = 'intro';
  el.setAttribute('aria-labelledby', 'h-intro');
  el.innerHTML = `
    <p class="eyebrow">2027 겨울 MT · 참가 신청</p>
    <h1 class="poster-title" id="h-intro" tabindex="-1"><span class="big">사량도</span><span class="sub">볼락 낚시 MT</span></h1>
    <p class="poster-date"><b>2027. 1. 2 토 – 1. 3 일</b> · 1박 2일</p>
    <dl class="facts">
      <div><dt>장소</dt><dd>사량도<small>경남 통영</small></dd></div>
      <div><dt>모집</dt><dd>40명<small>20~28세</small></dd></div>
      <div><dt>집결</dt><dd>1/2(토) 오전 10:30 · 가오치항<small>각자 이동, 카풀은 매칭해 드려요</small></dd></div>
      <div><dt>신청 기간</dt><dd>12/1 – 12/19</dd></div>
    </dl>
    <p class="intro-note">2분 정도 걸려요. 작성 중인 내용은 자동 저장됩니다.</p>`;
  return { el, read: () => null, focus: () => el.querySelector('h1').focus({ preventScroll: true }) };
}

let doneName = '';
function renderDone() {
  setBar('', '');
  const el = document.createElement('section');
  el.className = 'done';
  el.setAttribute('aria-labelledby', 'h-done');
  el.innerHTML = `
    <div class="done-badge" aria-hidden="true"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="24"/><path d="M19 28.5l6 6 12-13"/></svg></div>
    <h1 class="q-title" id="h-done" tabindex="-1">신청이 접수됐어요</h1>
    <p class="q-sub">${esc(doneName)}님, 사량도 밤바다에서 만나요</p>
    <dl class="next-steps">
      <div><dt>참가비</dt><dd>${esc(CONFIG.FEE)}</dd></div>
      <div><dt>입금 계좌</dt><dd>${esc(CONFIG.ACCOUNT)}</dd></div>
      <div><dt>입금자명</dt><dd>${esc(doneName)}</dd></div>
      <div><dt>집결</dt><dd>${esc(CONFIG.MEET)}</dd></div>
    </dl>
    <p class="done-msg">입금 안내는 문자로 보내드려요.<br>궁금한 점은 단톡방에서 편하게 물어봐 주세요.</p>`;
  setTimeout(celebrate, 250);
  return { el, read: () => null, focus: () => el.querySelector('h1').focus({ preventScroll: true }) };
}

/* ---------- 제출 ---------- */
function payload() {
  const on = new Set(flow().map(s => s.id));
  const g = id => (on.has(id) && A[id] !== undefined ? A[id] : '');
  const c = A.consent || {};
  return {
    이름: g('name'), 성별: g('gender'), 출생연도: g('birth'), 연락처: g('phone'), 인스타: g('insta'), 지역: g('region'),
    낚시경험: g('exp'), 오는방법: g('way'), 카풀가능인원: on.has('carpool') ? `${g('carpool')}명` : '',
    음주: display(stepOf('drink')), 같이신청한친구: g('friend'),
    볼락낚시참여: g('dusk'), 볼락낚시경험: g('bolakExp'), 장비: g('gear'),
    개인정보동의: c.privacy ? 'Y' : 'N', 촬영동의: c.photo ? 'Y' : 'N', 입금환불확인: c.pay ? 'Y' : 'N',
    제출시각: new Date().toISOString(), userAgent: navigator.userAgent, website: $('#hp').value,
  };
}

async function submit() {
  if (busy) return;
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
    doneName = data.이름;
    A = {}; editing = false;
    try { localStorage.removeItem(CONFIG.STORAGE_KEY); } catch {}
    busy = false;
    show('done', 1);
  } catch (e) {
    console.warn('신청 전송 실패', e);
    busy = false;
    bar.primary.textContent = '다시 신청하기';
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

function start(fresh) {
  let at = 'name';
  if (fresh) { A = {}; editing = false; }
  else {
    const s = load();
    if (s && s.at && stepOf(s.at)) { at = s.at; editing = !!s.editing; }
  }
  if (!armed) { history.pushState({ form: 1 }, ''); armed = true; }
  show(at, 1);
}

// 브라우저 뒤로가기 → 이전 질문
addEventListener('popstate', () => {
  armed = false;
  const dlg = $('#closeDialog');
  if (dlg.open) dlg.close();
  if (cur === 'intro') return;
  if (cur === 'done') return show('intro', -1);
  prev();
  if (cur !== 'intro') { history.pushState({ form: 1 }, ''); armed = true; }
});

$('#closeBtn').addEventListener('click', () => $('#closeDialog').showModal());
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

/* ---------- 시작 ---------- */
const saved = load();
if (saved && saved.A) { A = saved.A; prune(); }
show('intro', 0);
