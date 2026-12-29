// Pure helpers shared by the teacher and student screens (no DOM state, testable in Node).
(function (root) {
  const BASE = 500, SPEED = 500, GRACE = 1500;
  // points for one answer; streak = streak length including this answer
  function points(ok, ms, limitMs, streak) {
    if (!ok) return 0;
    const speed = Math.round(SPEED * Math.max(0, Math.min(1, 1 - ms / limitMs)));
    const bonus = streak >= 2 ? 100 * Math.min(streak - 1, 3) : 0;
    return BASE + speed + bonus;
  }
  // grade one raw answer {c, at}; start = server time the question was shown to this player
  function grade(ans, start, limitMs, correct) {
    if (!ans) return null;
    const ms = start ? Math.max(0, ans.at - start) : limitMs;
    const late = ms > limitMs + GRACE;
    return { c: ans.c, ok: !late && ans.c === correct, ms: Math.min(ms, limitMs + GRACE), late };
  }
  // totals from per-question results {i: {ok, ms, c}}; questions are counted in index order
  function totals(res, limits) {
    let score = 0, streak = 0, best = 0, correct = 0, n = 0, time = 0;
    const out = {};
    Object.keys(res || {}).map(Number).sort((a, b) => a - b).forEach(i => {
      const r = res[i]; n++; time += r.ms || 0;
      if (r.ok) { streak++; correct++; best = Math.max(best, streak); } else streak = 0;
      const pts = points(r.ok, r.ms, limits[i] || 30000, streak);
      score += pts; out[i] = Object.assign({}, r, { pts, streak });
    });
    return { score, streak, best, correct, n, time, res: out };
  }
  // ranking: score, then correct answers, then total time; equal score+correct share a place
  function rank(rows) {
    const s = rows.slice().sort((a, b) => b.score - a.score || b.correct - a.correct || a.time - b.time || String(a.name).localeCompare(String(b.name)));
    s.forEach((r, i) => { r.place = i && s[i - 1].score === r.score && s[i - 1].correct === r.correct ? s[i - 1].place : i + 1; });
    return s;
  }
  function shuffle(a, rnd) { rnd = rnd || Math.random; a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // deterministic RNG from a string (per-player question order in self-paced mode)
  function seeded(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function order(uid, n) { return shuffle([...Array(n).keys()], seeded(uid)); }
  // prepare a game from chosen questions: shuffle options (not for true/false), return public questions + secret key
  function build(questions, opts) {
    const qs = [], key = [];
    questions.forEach(x => {
      let idx = x.a.map((_, i) => i);
      if (opts.shuffleAnswers && x.type !== 'tf') idx = shuffle(idx);
      qs.push({ q: x.q, a: idx.map(i => x.a[i]), type: x.type || 'mc', t: x.t || opts.t, img: x.img || '', e: x.e || '' });
      key.push(idx.indexOf(x.c));
    });
    return { qs, key };
  }
  // Firebase may hand back arrays as objects {0:…,1:…}
  const list = x => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.keys(x).sort((a, b) => a - b).map(k => x[k]) : []);
  const questions = x => list(x).map(q => Object.assign({}, q, { a: list(q && q.a) }));
  const code = () => String(100000 + Math.floor(Math.random() * 900000));
  function csv(rows, nq) {
    const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['מקום', 'שם', 'ניקוד', 'נכונות', 'ענה על', 'אחוז הצלחה', 'רצף הכי ארוך'];
    for (let i = 0; i < nq; i++) head.push('ש' + (i + 1));
    const lines = [head.map(esc).join(',')];
    rows.forEach(r => {
      const line = [r.place, r.name, r.score, r.correct, r.n, r.n ? Math.round(100 * r.correct / r.n) + '%' : '', r.best];
      for (let i = 0; i < nq; i++) { const x = r.res && r.res[i]; line.push(!x ? '' : x.ok ? '✓ ' + (x.ms / 1000).toFixed(1) + 's' : x.c === -1 ? '–' : '✗'); }
      lines.push(line.map(esc).join(','));
    });
    return '\ufeff' + lines.join('\r\n');
  }
  // per-question results for the review after a game: rows = players with .res, nOpts[i] = number of answers of question i
  function stats(rows, nOpts, correct) {
    return nOpts.map((na, qi) => {
      const counts = Array(na).fill(0); let ok = 0, ans = 0, ms = 0;
      rows.forEach(r => {
        const x = r.res && r.res[qi]; if (!x || !(x.c >= 0)) return;
        ans++; ms += x.ms || 0; if (x.c < na) counts[x.c]++; if (x.ok) ok++;
      });
      const n = rows.length, k = correct[qi];
      let wrong = -1; counts.forEach((c, i) => { if (i !== k && c > 0 && (wrong < 0 || c > counts[wrong])) wrong = i; });
      return { qi, n, ans, ok, counts, pct: n ? Math.round(100 * ok / n) : 0, avgMs: ans ? Math.round(ms / ans) : 0, wrong, none: n - ans };
    });
  }
  root.QuizCore = { stats, list, questions, points, grade, totals, rank, shuffle, seeded, order, build, code, csv, GRACE };
})(typeof window !== 'undefined' ? window : globalThis);
