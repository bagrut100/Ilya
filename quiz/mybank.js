// השאלות שלי – the teacher's own question sets, kept in this browser (localStorage).
// They can be saved to a file and loaded on another computer, or turned into banks/my_questions.js for the site.
(function () {
  const KEY = 'quiz-my-sets';
  const read = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  // throws when the browser storage is full (big pictures)
  const write = a => localStorage.setItem(KEY, JSON.stringify(a));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const str = (v, max) => String(v == null ? '' : v).slice(0, max);
  // one question in a safe, known shape
  function clean(x) {
    if (!x || typeof x !== 'object') return null;
    const a = (Array.isArray(x.a) ? x.a : []).map(v => str(v, 400)).filter(v => v.trim()).slice(0, 4);
    const q = { q: str(x.q, 3900), a, c: Math.max(0, Math.min(a.length - 1, +x.c || 0)), e: str(x.e, 3000) };
    if (x.img && /^(https:\/\/|data:image\/(svg\+xml|png|jpeg|webp|gif);base64,)/.test(x.img)) q.img = String(x.img);
    if (+x.t >= 5 && +x.t <= 300) q.t = +x.t;
    return (q.q.trim() || q.img) && a.length >= 2 ? q : null;
  }
  function cleanSet(s) {
    return { id: str(s.id, 40) || newId(), name: str(s.name, 80).trim() || 'סט ללא שם', questions: (Array.isArray(s.questions) ? s.questions : []).map(clean).filter(Boolean), updated: +s.updated || Date.now() };
  }
  const list = () => read();
  const get = id => read().find(s => s.id === id) || null;
  function save(set) {
    const a = read(), k = a.findIndex(s => s.id === set.id);
    set.updated = Date.now();
    if (k < 0) a.push(set); else a[k] = set;
    write(a); return set;
  }
  const create = name => save({ id: newId(), name: name || 'סט חדש', questions: [] });
  const remove = id => write(read().filter(s => s.id !== id));
  // a copy of a site question, to change it without touching the site's own files
  function copyToEdited(q) {
    const NAME = 'שאלות שערכתי';
    const set = read().find(s => s.name === NAME) || create(NAME);
    const c = clean({ q: q.q, a: q.a, c: q.c, e: q.e, img: q.img, t: q.t });
    if (!c) return null;
    set.questions.push(c); save(set);
    return { set: set.id, i: set.questions.length - 1 };
  }
  const exportJSON = () => JSON.stringify({ kind: 'quiz-my-sets', v: 1, saved: new Date().toISOString(), sets: read() }, null, 1);
  // returns how many sets were added; a set with the same id is replaced only when the file is newer
  function importJSON(text) {
    const d = JSON.parse(text);
    const sets = (d && d.kind === 'quiz-my-sets' && Array.isArray(d.sets)) ? d.sets : null;
    if (!sets) throw new Error('not a question file');
    const a = read(); let added = 0, replaced = 0;
    sets.map(cleanSet).forEach(s => {
      const k = a.findIndex(x => x.id === s.id);
      if (k < 0) { a.push(s); added++; } else if (s.updated > (a[k].updated || 0)) { a[k] = s; replaced++; }
    });
    write(a); return { added, replaced };
  }
  // the same sets as a file for the site (quiz/banks/my_questions.js), so every computer sees them
  function bankJs() {
    let out = '// השאלות שלי – נוצר מעורך השאלות (' + new Date().toISOString().slice(0, 10) + ').\n';
    read().forEach(s => {
      out += 'QUIZ_BANKS.push(' + JSON.stringify({ name: s.name, group: 'השאלות שלי', questions: s.questions }, null, 1) + ');\n';
    });
    return out;
  }
  const bytes = () => (localStorage.getItem(KEY) || '').length * 2;
  window.QuizMy = { list, get, save, create, remove, clean, copyToEdited, exportJSON, importJSON, bankJs, bytes, newId };
})();
