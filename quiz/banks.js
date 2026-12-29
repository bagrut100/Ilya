// מאגרי שאלות לקוויז החי. Источники вопросов:
//  1) тренажёры «מושגים» из учебных единиц (trainer_bank.js, первый вариант всегда правильный);
//  2) «מאמין / לא מאמין» (believe/topics/*.js) как вопросы «נכון / לא נכון»;
//  3) вопросы из тестов единиц (quiz/banks/tests, собираются скриптом quiz/tools/build_banks.cjs);
//  4) свои наборы в quiz/banks/my_questions.js (формат описан там).
(function () {
  const G = { gen: 'כללי', mech: 'מכניקה', elec: 'חשמל ומגנטיות', opt: 'אופטיקה וגלים', lab: 'מעבדה', mod: 'אטום וגרעין', mid: 'חטיבת ביניים' };
  // נושאים לפי תחום. לכל נושא עד שלושה מקורות:
  //   u = תרגול מושגים (trainer_bank.js), t = שאלות המבחן של היחידה (*_test.html, נבנה ל-quiz/banks/tests),
  //   b = מאמין / לא מאמין (believe/topics).
  const TOPICS = [
    [G.gen, 'גרפים בפיזיקה', '00_General/00_1_graphs', ['graphs']],
    [G.mech, 'קינמטיקה וזריקות', '01_Mechanics/01_1_kinematics', ['kin', 'proj']],
    [G.mech, 'כוחות וחוקי ניוטון', '01_Mechanics/01_3_forces', ['newton']],
    [G.mech, 'תנועה מעגלית קצובה', '01_Mechanics/01_4_circular_motion', ['circ']],
    [G.mech, 'עבודה ואנרגיה', '01_Mechanics/01_5_energy', ['en']],
    [G.mech, 'מתקף ותנע', '01_Mechanics/01_6_momentum', ['mom']],
    [G.mech, 'כבידה ולוויינים', '01_Mechanics/01_7_gravitation', ['grav']],
    [G.mech, 'תנועה הרמונית פשוטה', '01_Mechanics/01_8_harmonic_motion', ['shm']],
    [G.elec, 'אלקטרוסטטיקה', '02_Electricity/02_1_electrostatics', ['es']],
    [G.elec, 'זרם חשמלי', '02_Electricity/02_2_current', ['cur']],
    [G.elec, 'מגנטיות', '02_Electricity/02_3_magnetism', ['mag']],
    [G.elec, 'השראה אלקטרומגנטית', '02_Electricity/02_4_induction', ['ind']],
    [G.elec, 'קיבול וקבלים', '02_Electricity/02_5_capacitors', ['cap']],
    [G.elec, 'טעינה ופריקה של קבל', '02_Electricity/02_6_rc_circuits', ['rc']],
    [G.opt, 'אור, התפשטות וצללים', '03_Optic/03_1_light', ['light']],
    [G.opt, 'החזרה ומראות', '03_Optic/03_2_mirrors', ['mirrors']],
    [G.opt, 'שבירת האור וחוק סנל', '03_Optic/03_3_refraction', ['refr']],
    [G.opt, 'עדשות', '03_Optic/03_4_lenses', ['lenses']],
    [G.opt, 'נפיצת אור וצבעים', '03_Optic/03_5_dispersion', ['disp']],
    [G.opt, 'גלים', '03_Optic/03_6_waves', ['waves']],
    [G.opt, 'התאבכות', '03_Optic/03_7_interference', ['interf']],
    [G.opt, 'עקיפה וסריג', '03_Optic/03_8_diffraction', ['diffr']],
    [G.lab, 'ניסויי מעבדה', '04_Lab/04_1_experiments', ['lab']],
    [G.mod, 'מבנה האטום ומודל בוהר', '06_Modern/06_1_atom', ['atom']],
    [G.mod, 'הגרעין ורדיואקטיביות', '06_Modern/06_2_nucleus', ['nucleus']],
    [G.mid, 'מסה ומשקל', '05_Middle_school/05_1_mass_weight', ['mid_mass']],
    [G.mid, 'מושגים בסיסיים', '05_Middle_school/05_2_basics', ['mid_basics']],
    [G.mid, 'אנרגיה מכנית', '05_Middle_school/05_3_mechanical_energy', ['mid_mech']],
    [G.mid, 'אנרגיה תרמית', '05_Middle_school/05_4_thermal_energy', ['mid_thermal']],
    [G.mid, 'אנרגיה חשמלית', '05_Middle_school/05_5_electric_energy', ['mid_elec']],
    [G.mid, 'אנרגיה גרעינית', '05_Middle_school/05_6_nuclear_energy', ['mid_nuclear']],
    [G.mid, 'קינמטיקה (ט)', '05_Middle_school/05_7_kinematics', ['mid_kin']],
  ];
  const CNT = () => window.QUIZ_COUNTS || {};
  const count = id => CNT()[id] == null ? null : CNT()[id];
  function topics() {
    return TOPICS.map(([group, name, path, bel]) => ({
      group, name,
      u: count('u:' + path) != null ? 'u:' + path : null,
      t: count('t:' + path) != null ? 't:' + path : null,
      b: bel.map(id => 'b:' + id).filter(id => count(id) != null),
    }));
  }
  const loadScript = src => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => rej(new Error('לא נטען: ' + src)); document.head.appendChild(s);
  });
  let chain = Promise.resolve(); // trainer banks share one global, so load them one at a time
  const cache = {};
  function loadUnit(path) {
    return chain = chain.then(async () => {
      window.TRAINER_BANK = undefined;
      await loadScript('../' + path + '/trainer_bank.js');
      const B = window.TRAINER_BANK;
      return B.q.map(x => ({ type: 'mc', q: x.q, a: x.o.slice(), c: 0, e: x.e || '', part: B.parts && B.parts[x.p] || '' }));
    });
  }
  function loadTest(path) {
    return chain = chain.then(async () => {
      window.QUIZ_TEST = undefined;
      await loadScript('banks/tests/' + path.split('/').pop() + '.js?v=20261229t');
      const B = window.QUIZ_TEST;
      return B.q.map(x => ({ type: 'mc', q: x.q, a: x.a.slice(), c: x.c, e: x.e || '', img: x.img || '', part: B.parts && B.parts[x.p] || '' }));
    });
  }
  async function loadBelieve(id) {
    window.BELIEVE = window.BELIEVE || [];
    if (!window.BELIEVE.find(t => t.id === id)) await loadScript('../believe/topics/' + id + '.js');
    const T = window.BELIEVE.find(t => t.id === id);
    return T.q.map(x => ({ type: 'tf', q: x.s, a: ['נכון', 'לא נכון'], c: x.t ? 0 : 1, e: x.e || '' }));
  }
  window.QUIZ_BANKS = window.QUIZ_BANKS || [];
  const KIND = { u: '📘 מושגים', t: '📝 מבחן', b: '🤔 נכון / לא נכון' };
  function sources() {
    const out = window.QUIZ_BANKS.map((b, i) => ({ id: 'my:' + i, kind: 'my', name: b.name, group: b.group || 'השאלות שלי', n: (b.questions || []).length }));
    // sets made in the question editor of this browser
    if (window.QuizMy) QuizMy.list().forEach(s => out.push({ id: 'loc:' + s.id, kind: 'my', name: '✏️ ' + s.name, group: 'השאלות שלי', n: s.questions.length }));
    topics().forEach(tp => {
      if (tp.u) out.push({ id: tp.u, kind: 'u', name: tp.name + ' · ' + KIND.u, group: tp.group, n: count(tp.u) });
      if (tp.t) out.push({ id: tp.t, kind: 't', name: tp.name + ' · ' + KIND.t, group: tp.group, n: count(tp.t) });
      tp.b.forEach(id => out.push({ id, kind: 'b', name: tp.name + ' · ' + KIND.b, group: tp.group, n: count(id) }));
    });
    return out;
  }
  async function load(id) {
    if (cache[id] && !/^loc:/.test(id)) return cache[id];
    const [k, rest] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    let qs;
    if (k === 'u') qs = await loadUnit(rest);
    else if (k === 'b') qs = await loadBelieve(rest);
    else if (k === 't') qs = await loadTest(rest);
    else qs = ((k === 'loc' ? (window.QuizMy && QuizMy.get(rest) || { questions: [] }) : window.QUIZ_BANKS[+rest]).questions || []).map(x => ({
      type: x.a.length === 2 && /^נכון$/.test(x.a[0]) ? 'tf' : 'mc', q: x.q, a: x.a.slice(), c: x.c || 0,
      e: x.e || '', img: x.img || '', t: x.t || 0 }));
    return cache[id] = qs.filter(x => x.q && x.a && x.a.length >= 2 && x.c >= 0 && x.c < x.a.length);
  }
  window.QuizBanks = { sources, topics, count, load, KIND };
})();
