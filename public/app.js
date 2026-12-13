(function () {
'use strict';

/* One script runs both pages. window.MODE is 'guest' (public page) or 'staff' (iPad). */
const MODE = window.MODE === 'staff' ? 'staff' : 'guest';
const POLL_MS = MODE === 'staff' ? 4000 : 15000;
const TABLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8];
const MIN_BOOKING_PARTY_LIMIT = 4;

/* ---------- text ---------- */
const I18N = {
ja: {
  open: '空席あり', few: '残りわずか', full: '満席',
  seatsLeft: n => `いまご案内できる席 ${n}席`, tablesFree: (f, a) => `空きテーブル ${f} / ${a}`, updatedAt: s => `更新 ${s}`,
  planTitle: '席の状況', free: '空席', soon: '予約済', busy: '利用中',
  seatsN: n => `${n}席`, peopleN: n => `${n}名`, tableN: n => `テーブル ${n}`,
  bookTitle: 'ご予約', bookLead: '日時と人数を選ぶと、席を自動でご用意します。',
  date: '日付', party: '人数', time: '時間', name: 'お名前', note: 'ご要望（任意）',
  submit: '予約する', sending: '送信中…', noSlots: 'この日は空いている時間がありません。人数や日付を変えてください。',
  today: '今日', tomorrow: '明日', prevMonth: '前の月', nextMonth: '次の月', loadingSlots: '空き状況を確認中…',
  doneTitle: 'ご予約を受け付けました', doneNote: 'ご来店をお待ちしております。', again: '別の予約をする', seatsLabel: '席',
  errName: 'お名前を入力してください', errTime: '時間を選んでください',
  errFull: '申し訳ありません。その時間は満席になりました。別の時間をお選びください。',
  errSave: '保存できませんでした。もう一度お試しください。', errNet: '通信できません。電波の良い場所でもう一度お試しください。',
  resTitle: '予約', resEmpty: '予約はまだありません', seat: '着席', cancelRes: '取消', seated: '着席済',
  addRes: '予約を追加', soundOn: '通知音 オン', soundOff: '通知音 オフ',
  newRes: r => `新しい予約 ${r.time} ${r.party}名 ${r.name}様`,
  partyNow: 'ご案内人数', startUse: '利用中にする', freeIt: '空席に戻す', close: '閉じる', capLabel: 'このテーブルの席数',
  seatRes: '予約のお客様を着席', reservedFor: r => `${r.time} ${r.name}様 ${r.party}名`,
  connecting: '接続中…', live: 'ライブ', offline: '未接続',
  slowNote: 'データに接続できません。表示が古い可能性があります。',
  notConfigured: 'サーバーの設定が完了していません。README の手順を確認してください。',
  pinTitle: 'スタッフ用ログイン', pinLabel: 'PINコード', pinGo: 'ログイン', pinBad: 'PINコードが違います',
  pinLocked: '失敗が続いたため、しばらくお待ちください（15分）', logout: 'ログアウト',
  schedBtn: '営業日の設定', schedTitle: '営業日の設定', pickDay: '変更したい日をタップしてください。',
  normalIs: '通常：', schedClosed: '休業', schedNormal: '通常どおり', schedClosedSet: '休業にする', schedCustom: '営業時間を変更・臨時営業',
  from: '開始', to: '終了', memo: 'メモ（スタッフのみ）', save: '保存', saved: '保存しました',
  lgOn: '通常営業', lgClosed: '休業に変更', lgCustom: '時間変更・臨時営業', lgOff: '通常休み',
  resCount: n => `この日は予約が${n}件あります。予約は自動では取り消されません。`,
  schedPause: 'オンライン予約を一時停止', pauseHelp: '急なトラブルのときに使います。再開するまでお客様は予約できません。スタッフは予約を追加できます。',
  pauseNow: 'いま停止する', resume: '再開', pausedBanner: 'オンライン予約は停止中です。', pausedNow: '停止中',
  guestPaused: 'ただいまオンライン予約を一時停止しています。お店へご連絡ください。'
},
en: {
  open: 'Seats available', few: 'Almost full', full: 'Full',
  seatsLeft: n => `${n} ${n === 1 ? 'seat' : 'seats'} available now`, tablesFree: (f, a) => `${f} of ${a} tables open`, updatedAt: s => `Updated ${s}`,
  planTitle: 'Floor plan', free: 'Open', soon: 'Reserved', busy: 'In use',
  seatsN: n => `${n} ${n === 1 ? 'seat' : 'seats'}`, peopleN: n => `${n} ${n === 1 ? 'guest' : 'guests'}`, tableN: n => `Table ${n}`,
  bookTitle: 'Reserve a table', bookLead: 'Pick a date, party size and time. We assign the seats for you.',
  date: 'Date', party: 'Party size', time: 'Time', name: 'Name', note: 'Requests (optional)',
  submit: 'Reserve', sending: 'Sending…', noSlots: 'No times are open on this day. Try another date or party size.',
  today: 'Today', tomorrow: 'Tomorrow', prevMonth: 'Previous month', nextMonth: 'Next month', loadingSlots: 'Checking availability…',
  doneTitle: 'Reservation received', doneNote: 'We look forward to seeing you.', again: 'Make another reservation', seatsLabel: 'Seats',
  errName: 'Enter your name', errTime: 'Choose a time',
  errFull: 'Sorry, that time just filled up. Please choose another.',
  errSave: 'Could not save. Please try again.', errNet: 'No connection. Please try again with a better signal.',
  resTitle: 'Reservations', resEmpty: 'No reservations yet', seat: 'Seat', cancelRes: 'Cancel', seated: 'Seated',
  addRes: 'Add reservation', soundOn: 'Alert sound on', soundOff: 'Alert sound off',
  newRes: r => `New reservation ${r.time}, ${r.party} ${r.party === 1 ? 'guest' : 'guests'}, ${r.name}`,
  partyNow: 'Party size', startUse: 'Mark in use', freeIt: 'Mark open', close: 'Close', capLabel: 'Seats at this table',
  seatRes: 'Seat the reservation', reservedFor: r => `${r.time} ${r.name}, ${r.party} ${r.party === 1 ? 'guest' : 'guests'}`,
  connecting: 'Connecting…', live: 'Live', offline: 'Offline',
  slowNote: 'Can\'t reach live data. What you see may be out of date.',
  notConfigured: 'The server is not set up yet. See the README for the steps.',
  pinTitle: 'Staff login', pinLabel: 'PIN code', pinGo: 'Log in', pinBad: 'Wrong PIN',
  pinLocked: 'Too many failed attempts. Please wait 15 minutes.', logout: 'Log out',
  schedBtn: 'Opening days', schedTitle: 'Opening days', pickDay: 'Tap a date to change it.',
  normalIs: 'Normal:', schedClosed: 'Closed', schedNormal: 'Normal hours', schedClosedSet: 'Closed', schedCustom: 'Open with custom hours',
  from: 'From', to: 'Until', memo: 'Note (staff only)', save: 'Save', saved: 'Saved',
  lgOn: 'Normally open', lgClosed: 'Closed by staff', lgCustom: 'Custom hours', lgOff: 'Normally closed',
  resCount: n => `${n} ${n === 1 ? 'reservation' : 'reservations'} already on this date. They are not cancelled automatically.`,
  schedPause: 'Pause online booking', pauseHelp: 'Use this for sudden problems. Customers cannot book until you resume. Staff can still add bookings.',
  pauseNow: 'Pause now', resume: 'Resume', pausedBanner: 'Online booking is paused.', pausedNow: 'Paused',
  guestPaused: 'Online booking is paused right now. Please contact the shop.'
}};
let lang = 'ja';
try { const s = localStorage.getItem('sb-lang'); if (s === 'ja' || s === 'en') lang = s; } catch (e) {}
const t = (k, ...a) => { const v = I18N[lang][k]; return typeof v === 'function' ? v(...a) : (v == null ? k : v); };

/* ---------- helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const locale = () => lang === 'ja' ? 'ja-JP' : 'en-US';
const utcNoon = key => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); };
const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const dowOf = key => utcNoon(key).getUTCDay();
const fmtMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
// [opens, closes] in minutes for a date, or null when closed. Staff overrides win over the weekly hours.
function hoursOf(key) {
  const ov = S.cfg.overrides && S.cfg.overrides[key];
  if (ov) return ov.c ? null : [ov.o, ov.e];
  const h = S.cfg.hours[dowOf(key)];
  return h ? [h[0] * 60, h[1] * 60] : null;
}

async function api(path, body) {
  const init = { credentials: 'same-origin', cache: 'no-store' };
  if (body !== undefined) { init.method = 'POST'; init.headers = { 'content-type': 'application/json' }; init.body = JSON.stringify(body); }
  const r = await fetch(path, init);
  let data = null;
  try { data = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; e.data = data; throw e; }
  return data;
}

/* ---------- state ---------- */
const S = { cfg: null, tables: [], summary: { free: 0, seats: 0, total: 8 }, res: [], serverNow: 0, skew: 0,
  ready: false, err: false, notConfigured: false, authed: true, sound: false, schedule: { paused: false, overrides: {} } };
let forms = [];
let F = { date: '', party: 2, time: '', name: '', note: '', cm: '' };
let last = {};
let seen = null;       // reservation ids the staff screen has already shown
let timer = null;
const nowMs = () => Date.now() + S.skew;

function fmtDate(key) {
  const base = new Intl.DateTimeFormat(locale(), { month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(utcNoon(key));
  if (S.cfg && key === S.cfg.today) return `${t('today')} ${base}`;
  if (S.cfg && key === addDays(S.cfg.today, 1)) return `${t('tomorrow')} ${base}`;
  return base;
}
const clock = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo' }).format(new Date(nowMs()));

/* ---------- loading data ---------- */
async function poll() {
  clearTimeout(timer);
  try {
    const d = await api(MODE === 'staff' ? '/api/staff/state' : '/api/availability');
    S.err = false; S.notConfigured = false; S.authed = true;
    const wasPaused = !!(S.cfg && S.cfg.paused);
    S.schedule = d.schedule || { paused: false, overrides: {} };
    S.skew = d.now - Date.now(); S.cfg = d.cfg; S.tables = d.tables || []; S.summary = d.summary; S.res = d.reservations || [];
    if (MODE === 'staff') detectNew();
    if (!S.ready) { S.ready = true; buildMain(); }
    else if (MODE === 'guest' && !!S.cfg.paused !== wasPaused) buildMain();
    else update();
    forms.forEach(f => f.reload());
  } catch (e) {
    if (e.status === 401 && MODE === 'staff') { S.authed = false; S.ready = false; showLogin(); return; }
    S.err = true;
    S.notConfigured = !!(e.data && e.data.error === 'not_configured');
    if (!S.ready) showStartupError(); else update();
  }
  timer = setTimeout(poll, POLL_MS);
}
function detectNew() {
  const ids = new Set(S.res.map(r => r.id));
  if (seen) S.res.forEach(r => { if (!seen.has(r.id) && r.source === 'guest' && r.status === 'confirmed') notifyNew(r); });
  seen = ids;
}
function showStartupError() {
  $('#main').innerHTML = `<p class="notice">${esc(S.notConfigured ? t('notConfigured') : t('slowNote'))}</p>`;
  const cn = $('#conn'); if (cn) { cn.className = 'conn off'; cn.textContent = t('offline'); }
}

/* ---------- rendering ---------- */
function setHTML(el, key, html) { if (el && last[key] !== html) { el.innerHTML = html; last[key] = html; } }
const tbl = n => S.tables.find(x => x.n === n) || { n, cap: 4, st: 'free', party: 0, r: null };

function statusHTML() {
  const s = S.summary;
  const key = s.level || 'open';
  const cls = key === 'open' ? 'st-free' : key === 'few' ? 'st-soon' : 'st-busy';
  const icon = key === 'full'
    ? '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    : '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  return `<div class="hero ${cls}"><div class="badge">${icon}</div><div>
    <h1>${esc(t(key))}</h1>
    <p class="seats">${esc(t('seatsLeft', s.seats))}</p>
    <p class="m">${MODE === 'staff' ? esc(t('tablesFree', s.free, s.total)) + ' · ' : ''}${esc(t('updatedAt', clock()))}</p></div></div>`;
}
function cell(n) {
  const x = tbl(n);
  const lab = t(x.st === 'free' ? 'free' : x.st === 'soon' ? 'soon' : 'busy');
  let sub = t('seatsN', x.cap);
  if (MODE === 'staff') {
    if (x.st === 'soon' && x.r) sub = x.r.time;
    else if (x.st === 'busy') sub = x.party ? t('peopleN', x.party) : '';
  }
  const inner = `<span class="n">${n}</span><span class="s">${esc(lab)}</span><span class="c">${esc(sub)}</span>`;
  const aria = esc(`${t('tableN', n)}, ${lab}${sub ? ', ' + sub : ''}`);
  return MODE === 'staff'
    ? `<button type="button" class="tbl st-${x.st}" data-t="${n}" aria-label="${aria}">${inner}</button>`
    : `<div class="tbl st-${x.st}" role="img" aria-label="${aria}">${inner}</div>`;
}
function planHTML() {
  const spiral = '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="30" cy="26" r="20"/><circle cx="30" cy="26" r="13"/><circle cx="30" cy="26" r="6"/><path d="M30 26l-4 14 8 10"/></svg>';
  return `<div class="planwrap"><div class="plan" role="group" aria-label="${esc(t('planTitle'))}">
    <div class="blk" style="grid-area:b1">${cell(2)}${cell(3)}</div>
    <div class="blk" style="grid-area:b2">${cell(4)}${cell(5)}</div>
    <div class="blk" style="grid-area:b3">${cell(6)}${cell(7)}</div>
    <div class="solo l" style="grid-area:t1">${cell(1)}</div>
    <div class="feat" style="grid-area:sp" aria-hidden="true">${spiral}</div>
    <div class="solo r" style="grid-area:t8">${cell(8)}</div>
  </div></div>
  <ul class="legend"><li class="st-free"><i></i>${esc(t('free'))}</li><li class="st-soon"><i></i>${esc(t('soon'))}</li><li class="st-busy"><i></i>${esc(t('busy'))}</li></ul>`;
}
function listHTML() {
  const rs = S.res.slice().sort((a, b) => a.start - b.start);
  if (!rs.length) return `<p class="empty">${esc(t('resEmpty'))}</p>`;
  let out = '', cur = '';
  for (const r of rs) {
    if (r.date !== cur) { if (cur) out += '</ul>'; cur = r.date; out += `<h3 class="dh">${esc(fmtDate(cur))}</h3><ul class="rvs">`; }
    const tb = r.tables.map(n => `<span class="tb">${n}</span>`).join(' ');
    out += `<li class="rv ${esc(r.status)}"><div class="rt">${esc(r.time)}</div>
      <div class="rb"><b>${esc(r.name)}</b> · ${esc(t('peopleN', r.party))} ${tb}
      ${r.note ? `<div class="sub">${esc(r.note)}</div>` : ''}</div>
      <div class="ra">${r.status === 'confirmed'
        ? `<button type="button" class="btn primary sm" data-act="seat" data-id="${esc(r.id)}">${esc(t('seat'))}</button>
           <button type="button" class="btn danger sm" data-act="cancel" data-id="${esc(r.id)}">${esc(t('cancelRes'))}</button>`
        : `<span class="hint">${esc(t('seated'))}</span>`}</div></li>`;
  }
  return out + '</ul>';
}

function buildChrome() {
  $('#lang').innerHTML = `<button type="button" data-lang="ja" aria-pressed="${lang === 'ja'}">JA</button><button type="button" data-lang="en" aria-pressed="${lang === 'en'}">EN</button>`;
  $('#lang').setAttribute('aria-label', lang === 'ja' ? '言語' : 'Language');
  document.documentElement.lang = lang;
  const lo = $('#logout'); if (lo) { lo.textContent = t('logout'); lo.hidden = !(MODE === 'staff' && S.authed && S.ready); }
  const sb = $('#schedbtn'); if (sb) { sb.textContent = t('schedBtn'); sb.hidden = !(MODE === 'staff' && S.authed && S.ready); }
}
function buildMain() {
  last = {}; forms = [];
  const main = $('#main');
  if (MODE === 'staff') {
    main.innerHTML = `<div id="notes"></div>
    <div class="staff">
      <div class="stack">
        <div id="status"></div>
        <section class="card"><div class="row sb"><h2>${esc(t('planTitle'))}</h2>
          <button type="button" class="btn sm" id="snd" aria-pressed="${S.sound}">${esc(t(S.sound ? 'soundOn' : 'soundOff'))}</button></div>
          <div id="plan"></div></section>
      </div>
      <section class="card"><div class="row sb"><h2>${esc(t('resTitle'))}</h2>
        <button type="button" class="btn primary sm" id="addres">${esc(t('addRes'))}</button></div>
        <div id="list"></div></section>
    </div>`;
  } else {
    main.innerHTML = `<div class="guest stack"><div id="notes"></div><div id="status"></div>
      <section class="card"><h2>${esc(t('bookTitle'))}</h2>${S.cfg.paused
        ? `<p class="notice">${esc(t('guestPaused'))}</p>`
        : `<p class="hint">${esc(t('bookLead'))}</p><div id="book"></div>`}</section></div>`;
    if (!S.cfg.paused) forms.push(buildForm($('#book'), { staff: false }));
  }
  buildChrome();
  update();
}
function update() {
  const cn = $('#conn');
  if (cn) { const off = S.err; cn.className = 'conn ' + (off ? 'off' : S.ready ? 'live' : ''); cn.textContent = off ? t('offline') : S.ready ? t('live') : t('connecting'); }
  if (!S.ready) return;
  setHTML($('#status'), 'status', statusHTML());
  setHTML($('#plan'), 'plan', planHTML());
  if (MODE === 'staff') setHTML($('#list'), 'list', listHTML());
  let notes = '';
  if (S.err) notes += `<p class="notice">${esc(t('slowNote'))}</p>`;
  if (MODE === 'staff' && S.schedule.paused) notes += `<p class="notice">${esc(t('pausedBanner'))} <button type="button" class="btn sm" id="resume">${esc(t('resume'))}</button></p>`;
  setHTML($('#notes'), 'notes', notes);
  forms.forEach(f => f.refresh());
}

/* ---------- staff login ---------- */
function showLogin() {
  clearTimeout(timer);
  closeSheet();
  buildChrome();
  $('#main').innerHTML = `<section class="card login"><h2>${esc(t('pinTitle'))}</h2>
    <form id="lf" class="bk" novalidate>
      <div class="f"><label for="pin">${esc(t('pinLabel'))}</label><input id="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="32"></div>
      <p class="err" id="lerr" role="alert"></p>
      <button class="btn primary" type="submit">${esc(t('pinGo'))}</button>
    </form></section>`;
  const pin = $('#pin'); if (pin) pin.focus();
  $('#lf').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#lerr'); err.textContent = '';
    const btn = $('#lf button[type=submit]'); btn.disabled = true;
    try {
      await api('/api/staff/login', { pin: $('#pin').value });
      S.authed = true; S.ready = false; seen = null; poll();
    } catch (ex) {
      err.textContent = ex.status === 401 ? t('pinBad') : ex.status === 429 ? t('pinLocked')
        : (ex.data && ex.data.error === 'not_configured') ? t('notConfigured') : t('errNet');
      btn.disabled = false; $('#pin').select();
    }
  });
}

/* ---------- booking form ---------- */
function buildForm(host, opts) {
  const today = S.cfg.today;
  const maxParty = Math.max(S.cfg.maxParty, MIN_BOOKING_PARTY_LIMIT);
  const horizon = addDays(today, S.cfg.horizonDays);
  const bookable = k => k >= today && k <= horizon && !!hoursOf(k);
  const nextBookable = () => { for (let i = 0; i <= S.cfg.horizonDays; i++) { const k = addDays(today, i); if (bookable(k)) return k; } return ''; };
  if (!F.date || !bookable(F.date)) F.date = nextBookable() || today;
  F.cm = F.date.slice(0, 7);
  F.time = '';
  if (F.party > maxParty) F.party = maxParty;
  const p = 'bk' + (opts.staff ? 's' : 'g');
  const slotsPath = opts.staff ? '/api/staff/slots' : '/api/slots';
  const bookPath = opts.staff ? '/api/staff/book' : '/api/book';
  host.innerHTML = `<form class="bk" novalidate>
    <div class="f"><div class="lg" id="${p}-dl">${esc(t('date'))}</div><div class="cal" id="${p}-cal" role="group" aria-labelledby="${p}-dl"></div><p class="hint" id="${p}-caldate"></p></div>
    <fieldset class="f"><legend>${esc(t('party'))}</legend><div class="chips" id="${p}-party">${Array.from({ length: maxParty }, (_, i) => i + 1).map(n => `<button type="button" data-p="${n}" aria-pressed="${n === F.party}" aria-label="${esc(t('peopleN', n))}">${n}</button>`).join('')}</div></fieldset>
    <fieldset class="f"><legend>${esc(t('time'))}</legend><div class="slots" id="${p}-slots"></div><p class="hint" id="${p}-hint"></p></fieldset>
    <div class="f"><label for="${p}-name">${esc(t('name'))}</label><input id="${p}-name" autocomplete="name" maxlength="40" value="${esc(F.name)}"></div>
    <div class="f"><label for="${p}-note">${esc(t('note'))}</label><input id="${p}-note" maxlength="200" value="${esc(F.note)}"></div>
    <p class="err" id="${p}-err" role="alert"></p>
    <button class="btn primary" type="submit">${esc(t('submit'))}</button>
  </form><div class="done" id="${p}-done" hidden></div>`;
  const form = $('form', host), slotsEl = $('#' + p + '-slots'), hint = $('#' + p + '-hint'), err = $('#' + p + '-err'), done = $('#' + p + '-done');
  const calEl = $('#' + p + '-cal'), calDate = $('#' + p + '-caldate');
  let times = null, seq = 0;

  const dayHours = key => { const h = hoursOf(key); return h ? `${fmtMin(h[0])}–${fmtMin(h[1])}` : ''; };
  function renderCal(focus) {
    const [y, m] = F.cm.split('-').map(Number);
    const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const lead = (firstDow - 2 + 7) % 7, days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const title = new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1, 12)));
    const wdf = new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' });
    const wd = Array.from({ length: 7 }, (_, i) => `<span class="wd">${esc(wdf.format(new Date(Date.UTC(2023, 0, 3 + i, 12))))}</span>`).join('');
    let cells = ''; for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const k = `${y}-${pad(m)}-${pad(d)}`;
      cells += `<button type="button" data-d="${k}" class="${k === today ? 'td' : ''}" aria-pressed="${k === F.date}" aria-label="${esc(fmtDate(k))}" ${bookable(k) ? '' : 'disabled'}>${d}</button>`;
    }
    const html = `<div class="cal-h"><button type="button" data-cm="-1" aria-label="${esc(t('prevMonth'))}" ${F.cm <= today.slice(0, 7) ? 'disabled' : ''}>‹</button><strong>${esc(title)}</strong><button type="button" data-cm="1" aria-label="${esc(t('nextMonth'))}" ${F.cm >= horizon.slice(0, 7) ? 'disabled' : ''}>›</button></div><div class="cal-g">${wd}${cells}</div>`;
    if (calEl.dataset.k !== html) { calEl.innerHTML = html; calEl.dataset.k = html; }
    calDate.textContent = `${fmtDate(F.date)} · ${dayHours(F.date)}`;
    if (focus) { const el = calEl.querySelector(focus); if (el) el.focus(); }
  }
  function refresh() {
    let html = '', any = false;
    if (times) {
      for (const s of times) {
        if (s.ok) any = true;
        html += `<button type="button" data-time="${s.t}" aria-pressed="${F.time === s.t && s.ok}" ${s.ok ? '' : 'disabled'}>${s.t}</button>`;
      }
      const sel = times.find(s => s.t === F.time); if (!sel || !sel.ok) F.time = '';
    }
    if (slotsEl.dataset.k !== html) { slotsEl.innerHTML = html; slotsEl.dataset.k = html; }
    hint.textContent = times === null ? t('loadingSlots') : any ? '' : t('noSlots');
  }
  async function reload() {
    if (!bookable(F.date)) {   // staff may have closed the chosen day since it was picked
      const nd = nextBookable();
      if (!nd) { times = []; renderCal(); refresh(); return; }
      F.date = nd; F.cm = nd.slice(0, 7); F.time = ''; times = null;
    }
    renderCal(); refresh();
    const my = ++seq;
    try {
      const d = await api(`${slotsPath}?date=${F.date}&party=${F.party}`);
      if (my !== seq) return;
      times = d.times; refresh();
    } catch (e) { if (e.status === 401 && opts.staff) { S.authed = false; showLogin(); } }
  }
  renderCal(); refresh(); reload();

  form.addEventListener('input', e => {
    const id = e.target.id || '';
    if (id.endsWith('-name')) F.name = e.target.value;
    else if (id.endsWith('-note')) F.note = e.target.value;
  });
  form.addEventListener('click', e => {
    const cm = e.target.closest('[data-cm]'), dd = e.target.closest('[data-d]');
    if (cm && !cm.disabled) {
      const [y, m] = F.cm.split('-').map(Number); const nd = new Date(Date.UTC(y, m - 1 + (+cm.dataset.cm), 1));
      F.cm = `${nd.getUTCFullYear()}-${pad(nd.getUTCMonth() + 1)}`; renderCal(`[data-cm="${cm.dataset.cm}"]`); return;
    }
    if (dd && !dd.disabled) { F.date = dd.dataset.d; F.time = ''; times = null; renderCal(`[data-d="${F.date}"]`); refresh(); reload(); return; }
    const pb = e.target.closest('[data-p]'), sb = e.target.closest('[data-time]');
    if (pb) { F.party = +pb.dataset.p; form.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', String(b === pb))); times = null; refresh(); reload(); }
    if (sb && !sb.disabled) { F.time = sb.dataset.time; slotsEl.dataset.k = ''; refresh(); err.textContent = ''; }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const name = F.name.trim();
    if (!name) { err.textContent = t('errName'); $('#' + p + '-name').focus(); return; }
    if (!F.time) { err.textContent = t('errTime'); return; }
    const btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = t('sending');
    try {
      const rec = await api(bookPath, { name, note: F.note.trim(), party: F.party, date: F.date, time: F.time });
      F.name = ''; F.note = ''; F.time = '';
      if (opts.staff) { closeSheet(); poll(); }
      else {
        form.hidden = true; done.hidden = false;
        done.innerHTML = `<h2>${esc(t('doneTitle'))}</h2><p><b>${esc(fmtDate(rec.date))} ${esc(rec.time)}</b> · ${esc(t('peopleN', rec.party))}</p><p>${esc(t('doneNote'))}</p><button type="button" class="btn" id="again">${esc(t('again'))}</button>`;
        $('#again', done).addEventListener('click', () => { buildMain(); });
        poll();
      }
    } catch (ex) {
      if (ex.status === 401 && opts.staff) { S.authed = false; showLogin(); return; }
      err.textContent = ex.status === 409 ? t('errFull') : ex.status ? t('errSave') : t('errNet');
      if (ex.status === 409) reload();
    } finally { btn.disabled = false; btn.textContent = t('submit'); }
  });
  return { host, refresh, reload };
}

/* ---------- staff sheets ---------- */
let prevFocus = null;
function closeSheet() {
  const root = $('#sheetRoot'); if (!root) return;
  root.innerHTML = '';
  forms = forms.filter(f => f.host.isConnected);
  if (prevFocus && prevFocus.focus) prevFocus.focus();
  prevFocus = null;
}
function openSheet(build) {
  if (!prevFocus) prevFocus = document.activeElement;
  const root = $('#sheetRoot');
  root.innerHTML = `<div class="backdrop" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sh-body"></div></div>`;
  build($('.sh-body', root));
  const f = root.querySelector('button:not([data-close]),input,select'); if (f) f.focus();
}
async function staffCall(path, body) {
  try { await api(path, body); await poll(); return true; }
  catch (e) { if (e.status === 401) { S.authed = false; showLogin(); } else toast(e.status ? t('errSave') : t('errNet'), 'err'); return false; }
}
function openTable(n) {
  openSheet(host => {
    const x = tbl(n);
    let pick = x.st === 'soon' && x.r ? Math.min(x.r.party, x.cap) : Math.min(2, x.cap);
    const label = t(x.st === 'free' ? 'free' : x.st === 'soon' ? 'soon' : 'busy');
    host.innerHTML = `<div class="sh-head"><h2 id="sh-title">${esc(t('tableN', n))}</h2><button type="button" class="x" data-close aria-label="${esc(t('close'))}">×</button></div>
      <p class="chip st-${x.st}">${esc(label)}</p>
      ${x.st === 'soon' && x.r ? `<div class="rvbox"><p><b>${esc(t('reservedFor', x.r))}</b></p><button type="button" class="btn primary" data-do="seatres">${esc(t('seatRes'))}</button></div>` : ''}
      ${x.st === 'busy'
        ? `<p>${esc(x.party ? t('peopleN', x.party) : '')}</p><button type="button" class="btn primary" data-do="free">${esc(t('freeIt'))}</button>`
        : `<div class="f"><div class="lg">${esc(t('partyNow'))}</div><div class="chips">${Array.from({ length: x.cap }, (_, k) => k + 1).map(k => `<button type="button" data-sp="${k}" aria-pressed="${k === pick}">${k}</button>`).join('')}</div></div>
           <button type="button" class="btn primary" data-do="use">${esc(t('startUse'))}</button>`}
      <div class="f"><div class="lg">${esc(t('capLabel'))}</div><div class="stepper"><button type="button" data-do="cap-" aria-label="−">−</button><output>${x.cap}</output><button type="button" data-do="cap+" aria-label="+">+</button></div></div>`;
    host.addEventListener('click', async ev => {
      const sp = ev.target.closest('[data-sp]');
      if (sp) { pick = +sp.dataset.sp; host.querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-pressed', String(b === sp))); return; }
      const d = ev.target.closest('[data-do]'); if (!d || d.disabled) return;
      d.disabled = true;
      const a = d.dataset.do;
      if (a === 'use') { if (await staffCall('/api/staff/table', { n, action: 'use', party: pick })) closeSheet(); else d.disabled = false; }
      else if (a === 'free') { if (await staffCall('/api/staff/table', { n, action: 'free' })) closeSheet(); else d.disabled = false; }
      else if (a === 'seatres' && x.r) { if (await staffCall('/api/staff/reservation', { id: x.r.id, action: 'seat' })) closeSheet(); else d.disabled = false; }
      else if (a === 'cap-' || a === 'cap+') {
        const nc = Math.max(1, Math.min(8, tbl(n).cap + (a === 'cap+' ? 1 : -1)));
        if (await staffCall('/api/staff/table', { n, action: 'cap', cap: nc })) { prevFocus = prevFocus; openTable(n); } else d.disabled = false;
      }
    });
  });
}
function openSchedule() {
  openSheet(host => {
    const today = S.cfg.today, horizon = addDays(today, S.cfg.horizonDays);
    let cm = today.slice(0, 7), sel = '', mode = 'normal', op = 16 * 60, cl = 23 * 60, note = '';
    host.innerHTML = `<div class="sh-head"><h2 id="sh-title">${esc(t('schedTitle'))}</h2><button type="button" class="x" data-close aria-label="${esc(t('close'))}">×</button></div>
      <div id="sc-pause"></div>
      <div class="sc-grid"><div><div class="cal" id="sc-cal"></div>
      <ul class="legend"><li class="st-free"><i></i>${esc(t('lgOn'))}</li><li class="st-busy"><i></i>${esc(t('lgClosed'))}</li><li class="st-soon"><i></i>${esc(t('lgCustom'))}</li><li><i style="border-style:dashed;border-color:var(--line);background:transparent"></i>${esc(t('lgOff'))}</li></ul></div>
      <div id="sc-edit"></div></div>`;
    host.closest('.sheet').classList.add('wide');
    const ovOf = k => (S.schedule.overrides || {})[k];
    const stateOf = k => { const o = ovOf(k); return o ? (o.closed ? 'closed' : 'custom') : (S.cfg.hours[dowOf(k)] ? 'on' : 'off'); };

    function drawPause() {
      const p = S.schedule.paused;
      $('#sc-pause').innerHTML = `<div class="rvbox pausebox"><div><p><b>${esc(t('schedPause'))}</b>${p ? ` <span class="chip st-busy">${esc(t('pausedNow'))}</span>` : ''}</p>
        <p class="hint">${esc(t('pauseHelp'))}</p></div>
        <button type="button" class="btn ${p ? 'primary' : 'danger'}" data-sc="pause">${esc(p ? t('resume') : t('pauseNow'))}</button></div>`;
    }
    function drawCal() {
      const [y, m] = cm.split('-').map(Number);
      const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
      const lead = (firstDow - 2 + 7) % 7, days = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const title = new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1, 12)));
      const wdf = new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' });
      const wd = Array.from({ length: 7 }, (_, i) => `<span class="wd">${esc(wdf.format(new Date(Date.UTC(2023, 0, 3 + i, 12))))}</span>`).join('');
      let cells = ''; for (let i = 0; i < lead; i++) cells += '<span></span>';
      for (let d = 1; d <= days; d++) {
        const k = `${y}-${pad(m)}-${pad(d)}`;
        const ok = k >= today && k <= horizon;
        cells += `<button type="button" data-sd="${k}" data-s="${ok ? stateOf(k) : ''}" class="${k === today ? 'td' : ''}" aria-pressed="${k === sel}" aria-label="${esc(fmtDate(k))}" ${ok ? '' : 'disabled'}>${d}</button>`;
      }
      $('#sc-cal').innerHTML = `<div class="cal-h"><button type="button" data-scm="-1" aria-label="${esc(t('prevMonth'))}" ${cm <= today.slice(0, 7) ? 'disabled' : ''}>‹</button><strong>${esc(title)}</strong><button type="button" data-scm="1" aria-label="${esc(t('nextMonth'))}" ${cm >= horizon.slice(0, 7) ? 'disabled' : ''}>›</button></div><div class="cal-g">${wd}${cells}</div>`;
    }
    const opts = (from, to, cur) => { let o = ''; for (let m = from; m <= to; m += 30) o += `<option value="${m}" ${m === cur ? 'selected' : ''}>${fmtMin(m)}</option>`; return o; };
    function drawEdit() {
      const box = $('#sc-edit');
      if (!sel) { box.innerHTML = `<p class="hint">${esc(t('pickDay'))}</p>`; return; }
      box.dataset.has = '1';
      const w = S.cfg.hours[dowOf(sel)];
      const normal = w ? `${fmtMin(w[0] * 60)}–${fmtMin(w[1] * 60)}` : t('schedClosed');
      const n = S.res.filter(r => r.date === sel).length;
      const mb = (m, label) => `<button type="button" class="btn sm" data-m="${m}" aria-pressed="${mode === m}">${esc(label)}</button>`;
      box.innerHTML = `<h3 class="dh">${esc(fmtDate(sel))}</h3>
        <p class="hint">${esc(t('normalIs'))} ${esc(normal)}</p>
        <div class="row" role="group">${mb('normal', t('schedNormal'))}${mb('closed', t('schedClosedSet'))}${mb('custom', t('schedCustom'))}</div>
        ${mode === 'custom' ? `<div class="sc-row"><div class="f"><label for="sc-op">${esc(t('from'))}</label><select id="sc-op">${opts(600, 1410, op)}</select></div>
          <div class="f"><label for="sc-cl">${esc(t('to'))}</label><select id="sc-cl">${opts(630, 1440, cl)}</select></div></div>` : ''}
        ${mode !== 'normal' ? `<div class="f"><label for="sc-note">${esc(t('memo'))}</label><input id="sc-note" maxlength="60" value="${esc(note)}"></div>` : ''}
        ${n && mode !== 'normal' ? `<p class="notice">${esc(t('resCount', n))}</p>` : ''}
        <button type="button" class="btn primary" data-sc="save">${esc(t('save'))}</button>`;
    }
    function pick(k) {
      sel = k;
      const o = ovOf(k), w = S.cfg.hours[dowOf(k)];
      if (o) { mode = o.closed ? 'closed' : 'custom'; op = o.closed ? (w ? w[0] * 60 : 960) : o.open; cl = o.closed ? (w ? w[1] * 60 : 1380) : o.close; note = o.note || ''; }
      else { mode = 'normal'; op = w ? w[0] * 60 : 960; cl = w ? w[1] * 60 : 1380; note = ''; }
      drawCal(); drawEdit();
    }
    drawPause(); drawCal(); drawEdit();

    host.addEventListener('input', e => { if (e.target.id === 'sc-note') note = e.target.value; });
    host.addEventListener('change', e => {
      if (e.target.id === 'sc-op') { op = +e.target.value; if (cl <= op) cl = Math.min(1440, op + 60); drawEdit(); }
      if (e.target.id === 'sc-cl') cl = +e.target.value;
    });
    host.addEventListener('click', async e => {
      const sd = e.target.closest('[data-sd]'), sm = e.target.closest('[data-scm]'), md = e.target.closest('[data-m]'), act = e.target.closest('[data-sc]');
      if (sm && !sm.disabled) { const [y, m] = cm.split('-').map(Number); const nd = new Date(Date.UTC(y, m - 1 + (+sm.dataset.scm), 1)); cm = `${nd.getUTCFullYear()}-${pad(nd.getUTCMonth() + 1)}`; drawCal(); return; }
      if (sd && !sd.disabled) { pick(sd.dataset.sd); return; }
      if (md) { mode = md.dataset.m; drawEdit(); return; }
      if (!act || act.disabled) return;
      act.disabled = true;
      if (act.dataset.sc === 'pause') {
        await staffCall('/api/staff/schedule', { action: 'pause', paused: !S.schedule.paused });
        drawPause(); return;
      }
      let ok;
      if (mode === 'normal') ok = await staffCall('/api/staff/schedule', { action: 'clear', date: sel });
      else if (mode === 'closed') ok = await staffCall('/api/staff/schedule', { action: 'set', date: sel, closed: true, note });
      else ok = await staffCall('/api/staff/schedule', { action: 'set', date: sel, closed: false, open: op, close: cl, note });
      if (ok) toast(t('saved'));
      drawCal(); drawEdit(); drawPause();
    });
  });
}
function openAdd() {
  openSheet(host => {
    host.innerHTML = `<div class="sh-head"><h2 id="sh-title">${esc(t('addRes'))}</h2><button type="button" class="x" data-close aria-label="${esc(t('close'))}">×</button></div><div id="addhost"></div>`;
    forms.push(buildForm($('#addhost', host), { staff: true }));
  });
}

/* ---------- alerts ---------- */
let actx = null;
function beep() {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [880, 1175].forEach((fr, k) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = fr; o.connect(g); g.connect(actx.destination);
      const t0 = actx.currentTime + k * 0.18;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      o.start(t0); o.stop(t0 + 0.18);
    });
  } catch (e) {}
}
function toast(msg, kind, ms) {
  const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms || 6000);
}
function notifyNew(r) { toast(t('newRes', r), 'new', 15000); beep(); }

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const lb = e.target.closest('[data-lang]');
  if (lb) {
    lang = lb.dataset.lang; try { localStorage.setItem('sb-lang', lang); } catch (x) {}
    closeSheet();
    if (MODE === 'staff' && !S.authed) showLogin(); else if (S.ready) buildMain(); else buildChrome();
    return;
  }
  if (e.target.closest('[data-close]')) { closeSheet(); return; }
  const tb = e.target.closest('[data-t]'); if (tb && MODE === 'staff') { openTable(+tb.dataset.t); return; }
  if (e.target.closest('#addres')) { openAdd(); return; }
  if (e.target.closest('#schedbtn')) { openSchedule(); return; }
  if (e.target.closest('#resume')) { await staffCall('/api/staff/schedule', { action: 'pause', paused: false }); return; }
  if (e.target.closest('#logout')) { try { await fetch('/api/staff/login', { method: 'DELETE', credentials: 'same-origin' }); } catch (x) {} S.authed = false; S.ready = false; showLogin(); return; }
  if (e.target.closest('#snd')) {
    S.sound = !S.sound; const b = $('#snd'); b.setAttribute('aria-pressed', String(S.sound)); b.textContent = t(S.sound ? 'soundOn' : 'soundOff');
    if (S.sound) beep();
    return;
  }
  const act = e.target.closest('[data-act]');
  if (act) { act.disabled = true; await staffCall('/api/staff/reservation', { id: act.dataset.id, action: act.dataset.act }); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheetRoot') && $('#sheetRoot').firstChild) closeSheet(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.authed) poll(); });

// Keep the iPad awake while the staff screen is open.
async function keepAwake() {
  try { if (MODE === 'staff' && 'wakeLock' in navigator && !document.hidden) await navigator.wakeLock.request('screen'); } catch (e) {}
}
document.addEventListener('visibilitychange', keepAwake);

buildChrome();
keepAwake();
poll();
})();
