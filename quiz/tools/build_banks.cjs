// Собирает банки вопросов для живого квиза из сайта. Запуск из корня репозитория:
//   node quiz/tools/build_banks.cjs
// 1) вопросы из страниц «מבחן» (*_test.html, массив QS) -> quiz/banks/tests/<папка>.js
//    графики (SVG) становятся отдельной картинкой вопроса;
// 2) счётчики вопросов всех источников -> quiz/banks/counts.js (экран учителя показывает их сразу).
// Если меняете вопросы в тестах или тренажёрах, запустите скрипт ещё раз.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'quiz', 'banks', 'tests');
fs.mkdirSync(OUT, { recursive: true });
const dirs = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name);
const topDirs = fs.readdirSync(ROOT).filter(d => /^\d\d_/.test(d) && fs.statSync(path.join(ROOT, d)).isDirectory());

function runQS(html, file) {
  const s = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(x => x.includes('const QS=['));
  if (!s) return null;
  const qsEnd = s.indexOf('\n];', s.indexOf('const QS=[')) + 3;
  const pm = s.match(/const PARTS\s*=\s*\{[\s\S]*?\};/);
  let code = s.slice(0, Math.max(qsEnd, pm ? pm.index + pm[0].length : 0)).replace(/^const (QS|PARTS)\s*=/mg, 'var $1=');
  const noop = () => ({});
  const ctx = { location: { search: '' }, URLSearchParams, console, localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, matchMedia: () => ({ matches: false }),
    document: { getElementById: noop, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} } };
  ctx.window = ctx;
  vm.runInNewContext(code + '\n;this.__QS=QS;this.__P=typeof PARTS!=="undefined"?PARTS:{};', ctx, { timeout: 3000, filename: file });
  return { qs: ctx.__QS, parts: ctx.__P };
}

// CSS for drawings: rules that mention svg, with var(--x) resolved
function svgCss(html) {
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const vars = {}; const root = css.match(/:root\s*\{([^}]*)\}/);
  if (root) root[1].replace(/--([\w-]+)\s*:\s*([^;]+);?/g, (_, k, v) => { vars[k] = v.trim(); });
  const rules = [];
  css.replace(/([^{}]+)\{([^{}]*)\}/g, (_, sel, body) => {
    sel = sel.trim(); if (!/\bsvg\b/.test(sel) || /@/.test(sel)) return;
    body = body.replace(/var\(--([\w-]+)\)/g, (m, k) => vars[k] || '#cbd5e1').replace(/font:\s*([0-9]+)\s+([0-9.]+px)\s+[^;]+/g, 'font-weight:$1;font-size:$2;font-family:Arial,sans-serif');
    body = body.replace(/Heebo,?/g, '');
    rules.push(sel + '{' + body + '}');
  });
  return rules.join('');
}
const attr = (s, a) => { const m = s.match(new RegExp('\\s' + a + '="([^"]*)"')); return m ? m[1] : null; };
function size(svg) {
  let w = +attr(svg.slice(0, svg.indexOf('>')), 'width'), h = +attr(svg.slice(0, svg.indexOf('>')), 'height');
  if (!w || !h) { const vb = (attr(svg.slice(0, svg.indexOf('>')), 'viewBox') || '0 0 300 190').split(/\s+/).map(Number); w = w || vb[2]; h = h || vb[3]; }
  return [w, h];
}
const escXml = s => String(s).replace(/&(?!\w+;|#\d+;)/g, '&amp;');
function compose(items, css) {
  const CAP = 22, GAP = 12, MAXW = 640;
  let x = 0, y = 0, rowH = 0, W = 0; const placed = [];
  for (const it of items) {
    const [w, h] = size(it.svg); const ch = it.cap ? CAP : 0;
    if (x > 0 && x + w > MAXW) { x = 0; y += rowH + GAP; rowH = 0; }
    placed.push({ ...it, x, y, w, h, ch }); x += w + GAP; rowH = Math.max(rowH, h + ch); W = Math.max(W, x - GAP);
  }
  const H = y + rowH;
  // 3 px of white around everything, so the frames' strokes are not cut at the edges
  const P = 3;
  let out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (W + 2 * P) + '" height="' + (H + 2 * P) + '" viewBox="' + -P + ' ' + -P + ' ' + (W + 2 * P) + ' ' + (H + 2 * P) + '" direction="ltr"><style>' + css +
    '.cap{font:700 14px Arial,sans-serif;fill:#1d2433}</style><rect x="' + -P + '" y="' + -P + '" width="' + (W + 2 * P) + '" height="' + (H + 2 * P) + '" fill="#ffffff"/>';
  for (const p of placed) {
    if (p.cap) out += '<text class="cap" x="' + (p.x + p.w / 2) + '" y="' + (p.y + 15) + '" text-anchor="middle" direction="rtl">' + escXml(p.cap) + '</text>';
    const inner = p.svg.replace(/^<svg/, '<svg x="' + p.x + '" y="' + (p.y + p.ch) + '"');
    out += '<rect x="' + p.x + '" y="' + (p.y + p.ch) + '" width="' + p.w + '" height="' + p.h + '" rx="8" fill="#fbfcfe" stroke="#cbd5e1"/>' + inner;
  }
  out += '</svg>';
  return 'data:image/svg+xml;base64,' + Buffer.from(out, 'utf8').toString('base64');
}
function splitVisual(t, css) {
  const items = [];
  t = t.replace(/<div class="gx">([\s\S]*?<\/figure>)\s*<\/div>/g, (_, inner) => {
    for (const m of inner.matchAll(/<figure>\s*(?:<figcaption>([\s\S]*?)<\/figcaption>)?\s*(<svg[\s\S]*?<\/svg>)\s*<\/figure>/g))
      items.push({ cap: (m[1] || '').replace(/<[^>]+>/g, ''), svg: m[2] });
    return ' ';
  });
  t = t.replace(/<svg[\s\S]*?<\/svg>/g, m => { items.push({ cap: '', svg: m }); return ' '; });
  t = t.replace(/<div class="[\w ]*">\s*<\/div>/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return { t, img: items.length ? compose(items, css) : '' };
}

const counts = {};
let total = 0, withImg = 0;
for (const top of topDirs) for (const unit of dirs(top)) {
  const rel = top + '/' + unit;
  const tb = path.join(ROOT, rel, 'trainer_bank.js');
  if (fs.existsSync(tb)) { const c = {}; c.window = c; vm.runInNewContext(fs.readFileSync(tb, 'utf8'), c); counts['u:' + rel] = c.TRAINER_BANK.q.length; }
  const test = fs.readdirSync(path.join(ROOT, rel)).find(f => /_test\.html$/.test(f));
  if (!test) continue;
  const html = fs.readFileSync(path.join(ROOT, rel, test), 'utf8');
  const r = runQS(html, rel + '/' + test); if (!r) continue;
  const css = svgCss(html);
  const qs = [];
  for (const x of r.qs) {
    if (!x || !x.t || !Array.isArray(x.o) || x.o.length < 2 || !(x.c >= 0 && x.c < x.o.length)) continue;
    const v = splitVisual(x.t, css);
    if (v.t.length > 3900) { console.warn('skip long', rel, v.t.slice(0, 60)); continue; }
    if (v.img) withImg++;
    qs.push({ p: x.p || '', q: v.t, a: x.o, c: x.c, e: x.e || '', img: v.img });
  }
  fs.writeFileSync(path.join(OUT, unit + '.js'), '// נוצר אוטומטית מ-' + rel + '/' + test + ' על ידי quiz/tools/build_banks.cjs. לא לערוך ידנית.\n' +
    'window.QUIZ_TEST = ' + JSON.stringify({ parts: r.parts, q: qs }) + ';\n');
  counts['t:' + rel] = qs.length; total += qs.length;
}
// believe topics
const bctx = { BELIEVE: [] }; bctx.window = bctx;
for (const f of fs.readdirSync(path.join(ROOT, 'believe', 'topics'))) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'believe', 'topics', f), 'utf8'), bctx);
for (const t of bctx.BELIEVE) counts['b:' + t.id] = t.q.length;
fs.writeFileSync(path.join(ROOT, 'quiz', 'banks', 'counts.js'), '// נוצר אוטומטית על ידי quiz/tools/build_banks.cjs\nwindow.QUIZ_COUNTS = ' + JSON.stringify(counts, null, 0) + ';\n');
console.log('test questions:', total, 'with drawing:', withImg, 'sources counted:', Object.keys(counts).length);
