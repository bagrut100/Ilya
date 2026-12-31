/**
 * Результаты учеников с сайта → эта Google Таблица.
 * Вставить целиком в «Расширения → Apps Script» таблицы, запустить setup() один раз,
 * затем «Начать развертывание → Новое развертывание → Веб-приложение».
 * Подробно: results/SETUP_RU.md в репозитории сайта.
 *
 * Сайт присылает только: код ученика, тему (название страницы), режим, балл, максимум,
 * пояснение, адрес страницы и случайный id. Имён сайт не знает: они только в листе «Ученики».
 */

const SHEET_RESULTS = 'Результаты';
const SHEET_STUDENTS = 'Ученики';
const SHEET_GRADES = 'Оценки';

const MAX_PER_CODE_PER_HOUR = 40;   // защита от случайного или нарочного «спама» одним кодом
const MAX_TOTAL_PER_HOUR = 1500;    // общий предел строк в час

/* ---------- приём результатов ---------- */

function doGet() {
  return ContentService.createTextOutput('OK: сервис результатов работает. Ученики отправляют результаты с сайта.');
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, err: 'bad' }); }

  const code = normCode_(d.code);
  if (!/^[\u05D0-\u05EAA-Z0-9-]{2,20}$/.test(code)) return out_({ ok: false, err: 'code' });
  const id = String(d.id || '').replace(/[^a-f0-9]/g, '').slice(0, 40);

  const cache = CacheService.getScriptCache();
  if (id && cache.get('id:' + id)) return out_({ ok: true, dup: true });   // повторная отправка той же попытки
  const nCode = Number(cache.get('n:' + code) || 0);
  const nAll = Number(cache.get('n:*') || 0);
  if (nCode >= MAX_PER_CODE_PER_HOUR || nAll >= MAX_TOTAL_PER_HOUR) return out_({ ok: false, err: 'rate' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return out_({ ok: false, err: 'busy' });
  try {
    if (id && cache.get('id:' + id)) return out_({ ok: true, dup: true });
    const ss = SpreadsheetApp.getActive();
    const codes = readCodes_(ss);
    if (codes.size && !codes.has(code)) return out_({ ok: false, err: 'unknown' });

    const sh = ss.getSheetByName(SHEET_RESULTS);
    if (!sh) return out_({ ok: false, err: 'setup' });
    const score = clampNum_(d.score), max = clampNum_(d.max);
    const row = [new Date(), code, txt_(d.topic, 120), txt_(d.mode, 60), score, max,
      max > 0 ? score / max : '', txt_(d.detail, 200), txt_(d.page, 200), id];
    const last = sh.getRange('B:B').getValues().filter(String).length;   // строка 1 = заголовок
    sh.getRange(last + 1, 1, 1, row.length).setValues([row]);

    if (id) cache.put('id:' + id, '1', 21600);
    cache.put('n:' + code, String(nCode + 1), 3600);
    cache.put('n:*', String(nAll + 1), 3600);
  } finally {
    lock.releaseLock();
  }
  return out_({ ok: true });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function normCode_(s) {
  return String(s || '').trim().replace(/[\s_]+/g, '').replace(/[‐-―−־]/g, '-').toUpperCase();
}
function clampNum_(x) {
  const n = Number(x);
  return isFinite(n) ? Math.max(0, Math.min(100000, Math.round(n * 100) / 100)) : 0;
}
function txt_(s, n) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
  return /^[=+\-@]/.test(s) ? "'" + s : s;   // никаких формул из присланного текста
}
function readCodes_(ss) {
  const sh = ss.getSheetByName(SHEET_STUDENTS);
  const set = new Set();
  if (!sh || sh.getLastRow() < 2) return set;
  sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(r => { const c = normCode_(r[0]); if (c) set.add(c); });
  return set;
}

/* ---------- меню в таблице ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Результаты сайта')
    .addItem('Создать коды для новых учеников', 'makeCodes')
    .addItem('Пересоздать листы (setup)', 'setup')
    .addToUi();
}

/* Для строк листа «Ученики», где есть имя и класс, но нет кода, создаёт код вида יא2-07-394.
   Последние три цифры случайные, чтобы код соседа нельзя было угадать. */
function makeCodes() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_STUDENTS);
  if (!sh || sh.getLastRow() < 2) return;
  const rng = sh.getRange(2, 1, sh.getLastRow() - 1, 3), v = rng.getValues();
  const used = new Set(v.map(r => normCode_(r[0])).filter(String));
  const perClass = {};
  const clsKey = x => String(x || '').replace(/[^\u05D0-\u05EAA-Za-z0-9]/g, '').slice(0, 6) || 'X';
  v.forEach(r => { if (normCode_(r[0])) { const k = clsKey(r[2]); perClass[k] = (perClass[k] || 0) + 1; } });
  let made = 0;
  v.forEach(r => {
    if (normCode_(r[0]) || !String(r[1]).trim()) return;
    const cls = clsKey(r[2]);
    perClass[cls] = (perClass[cls] || 0) + 1;
    let c;
    do { c = normCode_(cls + '-' + ('0' + perClass[cls]).slice(-2) + '-' + (100 + Math.floor(Math.random() * 900))); } while (used.has(c));
    used.add(c); r[0] = c; made++;
  });
  rng.setValues(v);
  SpreadsheetApp.getActive().toast('Создано кодов: ' + made);
}

/* ---------- создание листов ---------- */

function setup() {
  const ss = SpreadsheetApp.getActive();

  const res = ss.getSheetByName(SHEET_RESULTS) || ss.insertSheet(SHEET_RESULTS);
  res.getRange('A1:K1').setValues([['Дата', 'Код', 'Тема', 'Режим', 'Балл', 'Из', '%', 'Подробно', 'Страница', 'ID', 'Имя']]).setFontWeight('bold');
  // Имя подставляется формулой из листа «Ученики» и видно только в этой таблице
  res.getRange('K1').setFormula("={\"Имя\"; ARRAYFORMULA(IF(B2:B=\"\",, IFERROR(VLOOKUP(UPPER(B2:B), {UPPER('" + SHEET_STUDENTS + "'!A2:A), '" + SHEET_STUDENTS + "'!B2:B}, 2, FALSE), \"? нет в списке\")))}");
  res.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm');
  res.getRange('G:G').setNumberFormat('0%');
  res.setFrozenRows(1);
  res.setColumnWidth(3, 260);

  const st = ss.getSheetByName(SHEET_STUDENTS) || ss.insertSheet(SHEET_STUDENTS);
  if (st.getRange('A1').getValue() === '') {
    st.getRange('A1:C1').setValues([['Код', 'Имя', 'Класс']]).setFontWeight('bold');
    st.getRange('E1').setValue('Заполни имя и класс, затем меню «Результаты сайта → Создать коды». Этот лист никуда не отправляется.');
  }
  st.setFrozenRows(1);
  st.getRange('A:A').setNumberFormat('@');

  const gr = ss.getSheetByName(SHEET_GRADES) || ss.insertSheet(SHEET_GRADES);
  gr.clear();
  gr.getRange('A1').setValue('Тема (пусто = все темы):').setFontWeight('bold');
  gr.getRange('B1').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(res.getRange('C2:C'), true).setAllowInvalid(true).build());
  gr.getRange('C1').setValue('← выбери тему из списка или оставь пустым');
  gr.getRange('A3:H3').setValues([['Код', 'Имя', 'Класс', 'Отправок', 'Средний %', 'Лучший %', 'Последняя', 'Оценка 0–100']]).setFontWeight('bold');
  const R = "'" + SHEET_RESULTS + "'!", S = "'" + SHEET_STUDENTS + "'!";
  const T = 'IF($B$1="","*",$B$1)';
  gr.getRange('A4').setFormula('=IFERROR(FILTER(' + S + 'A2:C, ' + S + 'A2:A<>""), "")');
  gr.getRange('D4').setFormula('=MAP(A4:A, LAMBDA(c, IF(c="",, COUNTIFS(' + R + 'B:B, c, ' + R + 'C:C, ' + T + '))))');
  gr.getRange('E4').setFormula('=MAP(A4:A, D4:D, LAMBDA(c, n, IF(OR(c="", n=0),, AVERAGEIFS(' + R + 'G:G, ' + R + 'B:B, c, ' + R + 'C:C, ' + T + '))))');
  gr.getRange('F4').setFormula('=MAP(A4:A, D4:D, LAMBDA(c, n, IF(OR(c="", n=0),, MAXIFS(' + R + 'G:G, ' + R + 'B:B, c, ' + R + 'C:C, ' + T + '))))');
  gr.getRange('G4').setFormula('=MAP(A4:A, D4:D, LAMBDA(c, n, IF(OR(c="", n=0),, MAXIFS(' + R + 'A:A, ' + R + 'B:B, c, ' + R + 'C:C, ' + T + '))))');
  gr.getRange('H4').setFormula('=MAP(F4:F, LAMBDA(p, IF(p="",, ROUND(p*100))))');
  gr.getRange('E4:F').setNumberFormat('0%');
  gr.getRange('G4:G').setNumberFormat('dd.mm.yyyy');
  gr.setFrozenRows(3);

  ['Лист1', 'Sheet1', 'גיליון1'].forEach(n => { const s = ss.getSheetByName(n); if (s && s.getLastRow() === 0 && ss.getSheets().length > 3) ss.deleteSheet(s); });
  ss.setActiveSheet(st);
  SpreadsheetApp.getActive().toast('Листы готовы: ' + [SHEET_RESULTS, SHEET_STUDENTS, SHEET_GRADES].join(', '));
}
