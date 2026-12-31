/* Site-wide search. One line on a page adds it:
     <script src="../../search/search.js" defer></script>
   _tools/build_search.py adds that line to the pages and rebuilds search/index.json.
   A page with <div id="site-search"></div> gets a search bar there; other pages get a round 🔍 button.
   Shortcuts: Ctrl+K (or ⌘K) and "/" open the search, Esc closes it.
   Every page also gets a small 🔗 button that copies the page's link (handy in the installed web app,
   which has no address bar). Pages with no search (simulations, labs, timed tests, apps) load
     <script src="../../search/search.js" data-link-only defer></script>
   and get only the 🔗 button.
   Next to 🔗 there is a 🏫 button that shares the page to Google Classroom (Google's share page:
   the teacher picks the account, the class and assignment / material there). */
(function () {
  // A step shown inside a learning unit (a frame of our own site): the unit page has the search.
  // A frame on another site (Moodle, Google Sites) still gets it.
  try { if (window.parent !== window && window.parent.location.host === location.host) return; } catch (e) { }
  if (window.__siteSearch) return;
  window.__siteSearch = true;

  var script = document.currentScript;
  var LINK_ONLY = !!(script && script.hasAttribute('data-link-only'));
  var ROOT = script ? new URL('../', script.src) : new URL('/', location.href);
  var INDEX_URL = new URL('search/index.json', ROOT).href;
  var MAX = 30;

  /* Russian and English words -> Hebrew words on the site. Keys are word starts (stems). */
  var DICT = {
    // electricity
    'кирхгоф': 'קירכהוף|קירכוף', 'kirchhoff': 'קירכהוף|קירכוף', 'kirchof': 'קירכהוף|קירכוף',
    'ом': 'אוהם|אום', 'ома': 'אוהם|אום', 'ohm': 'אוהם|אום', 'закон': 'חוק', 'law': 'חוק', 'законы': 'חוקי',
    'ток': 'זרם', 'тока': 'זרם', 'current': 'זרם', 'напряж': 'מתח', 'voltage': 'מתח', 'сопротивл': 'התנגדות', 'resist': 'התנגדות|נגד',
    'резистор': 'נגד', 'эдс': 'כא"מ|כאמ', 'emf': 'כא"מ|כאמ', 'мощност': 'הספק', 'power': 'הספק', 'кпд': 'נצילות', 'efficien': 'נצילות',
    'цеп': 'מעגל', 'circuit': 'מעגל', 'последоват': 'טור', 'series': 'טור', 'параллел': 'מקביל', 'parallel': 'מקביל',
    'амперметр': 'אמפרמטר|אמפרמטר', 'ammeter': 'אמפרמטר', 'вольтметр': 'וולטמטר|וולטמר', 'voltmeter': 'וולטמטר',
    'потенциометр': 'פוטנציומטר', 'potentiometer': 'פוטנציומטר', 'уитстон': 'וויטסטון|גשר', 'wheatstone': 'וויטסטון|גשר', 'мост': 'גשר',
    'гальванометр': 'גלוונומטר', 'galvanometer': 'גלוונומטר', 'лампа': 'נורה|נורות', 'лампоч': 'נורה|נורות', 'bulb': 'נורה|נורות', 'lamp': 'נורה',
    'внутренн': 'פנימית', 'internal': 'פנימית', 'клемм': 'הדקים', 'terminal': 'הדקים', 'провод': 'תיל|מוליך', 'wire': 'תיל',
    'заряд': 'מטען', 'charge': 'מטען|טעינה', 'кулон': 'קולון', 'coulomb': 'קולון', 'электростат': 'אלקטרוסטטיקה', 'electrostat': 'אלקטרוסטטיקה',
    'пол': 'שדה', 'field': 'שדה', 'потенциал': 'פוטנציאל', 'potential': 'פוטנציאל', 'эквипотенц': 'שווי פוטנציאל|שווה פוטנציאל',
    'конденсатор': 'קבל|קיבול', 'capacitor': 'קבל|קיבול', 'емкост': 'קיבול', 'ёмкост': 'קיבול', 'capacit': 'קיבול|קבל', 'диэлектр': 'דיאלקטרי', 'dielectric': 'דיאלקטרי',
    'rc': 'rc|קבוע זמן', 'разряд': 'פריקה', 'discharg': 'פריקה', 'зарядк': 'טעינה', 'charging': 'טעינה',
    'магнит': 'מגנט', 'magnet': 'מגנט', 'лоренц': 'לורנץ', 'lorentz': 'לורנץ', 'соленоид': 'סליל', 'solenoid': 'סליל', 'катушк': 'סליל', 'coil': 'סליל',
    'спектрометр': 'ספקטרומטר', 'spectrometer': 'ספקטרומטר', 'селектор': 'בורר מהירויות', 'selector': 'בורר מהירויות',
    'индукц': 'השראה', 'induct': 'השראה', 'фарадей': 'פאראדיי|פרדיי', 'faraday': 'פאראדיי|פרדיי', 'ленц': 'לנץ', 'lenz': 'לנץ',
    'поток': 'שטף', 'flux': 'שטף', 'генератор': 'גנרטור|מחולל', 'generator': 'גנרטור|מחולל', 'рельс': 'מסילות', 'rail': 'מסילות', 'стерж': 'מוט', 'rod': 'מוט',
    'электрон': 'אלקטרון', 'electron': 'אלקטרון', 'протон': 'פרוטון', 'proton': 'פרוטון', 'нейтрон': 'נויטרון|נייטרון', 'neutron': 'נויטרון|נייטרון',
    // mechanics
    'кинемат': 'קינמטיקה', 'kinemat': 'קינמטיקה', 'скорост': 'מהירות', 'velocit': 'מהירות', 'speed': 'מהירות', 'ускорен': 'תאוצה', 'acceler': 'תאוצה',
    'перемещ': 'העתק', 'displacement': 'העתק', 'путь': 'דרך', 'свободн': 'נפילה חופשית', 'free fall': 'נפילה חופשית', 'падени': 'נפילה', 'fall': 'נפילה',
    'бросок': 'זריקה', 'брос': 'זריקה', 'projectile': 'זריקה|בליסטיקה', 'throw': 'זריקה', 'горизонт': 'אופקית|אופקי', 'horizontal': 'אופקית|אופקי',
    'вертикал': 'אנכית|אנכי', 'vertical': 'אנכית|אנכי', 'график': 'גרף|גרפים', 'graph': 'גרף|גרפים', 'наклон': 'שיפוע|משופע', 'slope': 'שיפוע', 'площад': 'שטח',
    'сил': 'כוח|כוחות', 'force': 'כוח|כוחות', 'ньютон': 'ניוטון', 'newton': 'ניוטון', 'трени': 'חיכוך', 'friction': 'חיכוך', 'натяж': 'מתיחות', 'tension': 'מתיחות',
    'плоскост': 'מישור', 'incline': 'מישור משופע|משופע', 'нормальн': 'נורמלי|נורמל', 'вес': 'משקל', 'weight': 'משקל', 'масс': 'מסה', 'mass': 'מסה', 'атвуд': 'אטווד', 'atwood': 'אטווד',
    'кругов': 'מעגלית', 'circular': 'מעגלית', 'центростр': 'צנטריפטלי|רדיאלית', 'centripet': 'צנטריפטלי|רדיאלית', 'центробеж': 'צנטריפוגלי', 'centrifug': 'צנטריפוגלי',
    'период': 'זמן מחזור|מחזור', 'period': 'זמן מחזור|מחזור', 'частот': 'תדירות', 'frequen': 'תדירות', 'петл': 'לולאה', 'loop': 'לולאה|לולאת', 'поворот': 'פנייה', 'turn': 'פנייה',
    'работ': 'עבודה', 'work': 'עבודה', 'энерги': 'אנרגיה|אנרגיית', 'energy': 'אנרגיה|אנרגיית', 'кинетич': 'קינטית', 'kinetic': 'קינטית', 'потенциальн': 'פוטנציאלית|גובה',
    'сохранен': 'שימור', 'conserv': 'שימור', 'пружин': 'קפיץ', 'spring': 'קפיץ', 'гук': 'הוק', 'hooke': 'הוק',
    'импульс': 'תנע|מתקף', 'momentum': 'תנע', 'impulse': 'מתקף', 'столкнов': 'התנגשות', 'collision': 'התנגשות', 'удар': 'התנגשות|מתקף', 'взрыв': 'פיצוץ', 'explos': 'פיצוץ',
    'гравитац': 'כבידה', 'gravit': 'כבידה', 'тяготен': 'כבידה', 'спутник': 'לוויין|לוויינים', 'satellite': 'לוויין|לוויינים', 'кеплер': 'קפלר', 'kepler': 'קפלר',
    'орбит': 'מסלול', 'orbit': 'מסלול', 'геостац': 'גיאוסטציונרי', 'geostation': 'גיאוסטציונרי', 'планет': 'כוכב לכת|כוכבי לכת', 'planet': 'כוכב לכת|כוכבי לכת', 'луна': 'ירח', 'moon': 'ירח',
    'гармонич': 'הרמונית', 'harmonic': 'הרמונית', 'колебан': 'תנודה|תנודות|הרמונית', 'oscillat': 'תנודה|הרמונית', 'маятник': 'מטוטלת', 'pendulum': 'מטוטלת', 'амплитуд': 'משרעת|אמפליטודה', 'amplitude': 'משרעת|אמפליטודה',
    // optics, waves
    'свет': 'אור', 'light': 'אור', 'тень': 'צל', 'shadow': 'צל', 'затмен': 'ליקוי', 'eclipse': 'ליקוי', 'зеркал': 'מראה|מראות', 'mirror': 'מראה|מראות', 'отражен': 'החזרה', 'reflect': 'החזרה',
    'преломлен': 'שבירה', 'refract': 'שבירה', 'снелл': 'סנל', 'snell': 'סנל', 'показател': 'מקדם שבירה', 'полное внутр': 'החזרה פנימית', 'критическ': 'קריטית', 'critical': 'קריטית',
    'линз': 'עדשה|עדשות', 'lens': 'עדשה|עדשות', 'фокус': 'מוקד', 'focal': 'מוקד', 'focus': 'מוקד', 'увеличен': 'הגדלה', 'magnif': 'הגדלה', 'диоптр': 'דיופטר', 'diopter': 'דיופטר',
    'призм': 'מנסרה|מנסרות', 'prism': 'מנסרה|מנסרות', 'дисперс': 'נפיצה', 'dispersion': 'נפיצה', 'радуг': 'קשת', 'rainbow': 'קשת', 'цвет': 'צבע|צבעים', 'colo': 'צבע|צבעים',
    'волн': 'גל|גלים', 'wave': 'גל|גלים', 'длин': 'אורך גל', 'wavelength': 'אורך גל', 'стоячая': 'גל עומד', 'standing': 'גל עומד|עומד', 'стояч': 'עומד', 'струн': 'מיתר', 'string': 'מיתר', 'импульсы': 'פולס|פולסים', 'pulse': 'פולס|פולסים',
    'интерфер': 'התאבכות', 'interfer': 'התאבכות', 'юнг': 'יאנג', 'young': 'יאנג', 'дифракц': 'עקיפה', 'diffract': 'עקיפה', 'решетк': 'סריג', 'решётк': 'סריג', 'grating': 'סריג', 'щел': 'סדק|סדקים', 'slit': 'סדק|סדקים',
    // modern
    'атом': 'אטום', 'atom': 'אטום', 'бор': 'בוהר', 'bohr': 'בוהר', 'резерфорд': 'רתרפורד', 'rutherford': 'רתרפורד', 'томсон': 'תומסון', 'thomson': 'תומסון', 'фотон': 'פוטון', 'photon': 'פוטון',
    'спектр': 'ספקטרום', 'spectr': 'ספקטרום', 'уровн': 'רמות|רמת', 'level': 'רמות|רמת', 'ионизац': 'יינון', 'ioniz': 'יינון', 'возбужд': 'עירור', 'excit': 'עירור', 'бройл': 'דה־ברויי|ברויי', 'broglie': 'ברויי', 'водород': 'מימן', 'hydrogen': 'מימן',
    'фотоэфф': 'פוטואלקטרי', 'photoelec': 'פוטואלקטרי', 'ядр': 'גרעין|גרעינים', 'nucle': 'גרעין|גרעינית', 'радиоактив': 'רדיואקטיב', 'radioactiv': 'רדיואקטיב', 'распад': 'התפרקות|מחצית חיים', 'decay': 'התפרקות|דעיכה',
    'полураспад': 'מחצית חיים', 'half': 'מחצית חיים', 'альфа': 'אלפא|α', 'alpha': 'אלפא|α', 'бета': 'בטא|β', 'beta': 'בטא|β', 'гамма': 'גמא|γ', 'gamma': 'גמא|γ',
    'делени': 'ביקוע', 'fission': 'ביקוע', 'синтез': 'היתוך', 'fusion': 'היתוך', 'дефект': 'חוסר מסה', 'энергия связи': 'אנרגיית קשר', 'связи': 'קשר', 'binding': 'אנרגיית קשר', 'изотоп': 'איזוטופ', 'isotop': 'איזוטופ', 'реактор': 'כור', 'reactor': 'כור',
    // middle school, heat
    'тепл': 'חום|תרמית', 'heat': 'חום|תרמית', 'thermal': 'תרמית', 'температур': 'טמפרטורה', 'temperat': 'טמפרטורה', 'плотност': 'צפיפות', 'density': 'צפיפות', 'плавлен': 'התכה', 'melt': 'התכה', 'кипен': 'רתיחה', 'boil': 'רתיחה',
    'единиц': 'יחידות', 'unit': 'יחידות|יחידה', 'измерен': 'מדידה', 'measur': 'מדידה', 'погрешн': 'שגיאות|שגיאה', 'error': 'שגיאות|טעות', 'приставк': 'תחיליות', 'prefix': 'תחיליות', 'тормож': 'עצירה|בלימה', 'braking': 'עצירה|בלימה',
    // site words
    'багрут': 'בגרות', 'bagrut': 'בגרות', 'экзамен': 'בגרות|מבחן', 'exam': 'בגרות|מבחן', 'тест': 'מבחן', 'test': 'מבחן', 'решени': 'פתרון|פתרונות', 'solution': 'פתרון|פתרונות',
    'формул': 'נוסחאות|נוסחה', 'formula': 'נוסחאות|נוסחה', 'карточ': 'כרטיסיות', 'flashcard': 'כרטיסיות', 'симуляц': 'סימולציה', 'simulat': 'סימולציה', 'лаборат': 'מעבדה', 'lab': 'מעבדה',
    'эксперимент': 'ניסוי|ניסויים', 'experiment': 'ניסוי|ניסויים', 'опыт': 'ניסוי', 'конструктор': 'בונה פתרון', 'builder': 'בונה פתרון', 'тренаж': 'תרגול|מאמן', 'практик': 'תרגול', 'practice': 'תרגול',
    'задач': 'תרגיל|שאלה', 'exercise': 'תרגיל', 'вопрос': 'שאלה|שאלות', 'question': 'שאלה|שאלות', 'игр': 'משחק', 'game': 'משחק', 'квиз': 'חידון', 'quiz': 'חידון', 'гонк': 'מרוץ', 'race': 'מרוץ',
    'конспект': 'סיכום', 'summary': 'סיכום', 'итог': 'סיכום', 'совет': 'טיפים', 'tips': 'טיפים', 'ловушк': 'מלכודות|מלכודת', 'trap': 'מלכודות|מלכודת', 'домашн': 'שיעורי בית', 'homework': 'שיעורי בית'
  };
  /* Hebrew spellings that differ on the site or between people */
  var HEB = {
    'קירכוף': 'קירכהוף', 'קירכהוף': 'קירכוף', 'אום': 'אוהם', 'אוהם': 'אום', 'פרדיי': 'פאראדיי', 'פאראדיי': 'פרדיי', 'פרדי': 'פאראדיי',
    'נויטרון': 'נייטרון', 'נייטרון': 'נויטרון', 'לווין': 'לוויין', 'לויין': 'לוויין', 'ויטסטון': 'וויטסטון', 'וויטסטון': 'ויטסטון', 'וולטמר': 'וולטמטר',
    'כאמ': 'כא"מ', 'דהברויי': 'ברויי', 'בור': 'בוהר', 'צנטריפטלית': 'צנטריפטלי', 'קולומב': 'קולון', 'הוק': 'הוק'
  };

  /* ---------- text helpers ---------- */
  var FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[\u0591-\u05C7]/g, '')
      .replace(/[ךםןףץ]/g, function (c) { return FINALS[c]; })
      .replace(/ё/g, 'е')
      .replace(/[״"׳'`]/g, '')
      .replace(/[\s\-–—־_.,:;!?()\[\]{}·\/\\|<>=+*←→›«»]+/g, ' ')
      .trim();
  }
  function loose(s) { return s.replace(/[והיא]/g, ''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var DKEYS = Object.keys(DICT).sort(function (a, b) { return b.length - a.length; });

  // A token -> the strings to look for (all normalized)
  function alternatives(tok) {
    var alts = [tok];
    if (/[a-zа-я]/.test(tok)) {
      // the longest word start that the token begins with ("полураспад" is not "пол"); else words that start with the token
      var hit = [], best = 0;
      DKEYS.forEach(function (k) {
        if (k.indexOf(' ') >= 0) return;
        if (tok === k || (k.length >= 3 && tok.indexOf(k) === 0)) {
          if (k.length > best) { best = k.length; hit = [k]; } else if (k.length === best) hit.push(k);
        }
      });
      if (!hit.length && tok.length >= 4) hit = DKEYS.filter(function (k) { return k.indexOf(tok) === 0; });
      hit.forEach(function (k) {
        DICT[k].split('|').forEach(function (h) { var n = norm(h); if (alts.indexOf(n) < 0) alts.push(n); });
      });
    } else if (HEB[tok]) {
      alts.push(norm(HEB[tok]));
    }
    return alts;
  }

  /* ---------- index ---------- */
  var PHRASE = '', docs = null, loading = null, VOCAB = [], POST = {}, wcache = {};
  function load() {
    if (loading) return loading;
    loading = fetch(INDEX_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
      POST = data.w || {};
      VOCAB = Object.keys(POST);
      wcache = {};
      docs = data.docs.map(function (d, i) {
        var o = { d: d, i: i };
        o.t = norm(d.t); o.a = norm(d.a || ''); o.ds = norm(d.d || ''); o.s = norm(d.s || ''); o.k = norm(d.k || '');
        o.x = norm(d.x || '');
        o.p = (d.p || []).map(function (p) { return { h: norm(p[0]), x: norm(p[2] || ''), raw: p }; });
        o.all = [o.t, o.a, o.ds, o.s, o.k, o.x].concat(o.p.map(function (p) { return p.h + ' ' + p.x; })).join(' \u0001 ');
        o.lall = loose(o.all);
        return o;
      });
      return docs;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  // Short words (3 letters or fewer) must stand as a word, maybe after one prefix letter (ב, ה, ו, ל, מ, ש, כ),
  // so that "אום" doesn't match inside other words.
  function inside(hay, n) {
    if (n.length > 3) return hay.indexOf(n) >= 0;
    var i = hay.indexOf(n);
    while (i >= 0) {
      var b = hay[i - 1], a = hay[i + n.length];
      var startOk = i === 0 || b === ' ' || (/[הובלמשכ]/.test(b) && (i === 1 || hay[i - 2] === ' '));
      if (startOk && (a === undefined || a === ' ' || /\d/.test(n) || !/[\u05D0-\u05EA]/.test(n))) return true;
      i = hay.indexOf(n, i + 1);
    }
    return false;
  }
  // Entries whose full text holds the word (from the word list: every word of every page, also deep in the page)
  function decode(str) {
    var out = [], n = 0;
    str.split('.').forEach(function (g) { n += parseInt(g, 36); out.push(n); });
    return out;
  }
  function wordDocs(alt) {
    if (wcache[alt]) return wcache[alt];
    var res = null;
    alt.split(' ').forEach(function (piece) {
      if (!piece) return;
      var set = {};
      VOCAB.forEach(function (w) {
        var ok = piece.length > 3 ? w.indexOf(piece) >= 0 :
          (w === piece || (w.length === piece.length + 1 && /[הובלמשכ]/.test(w[0]) && w.slice(1) === piece));
        if (ok) decode(POST[w]).forEach(function (n) { set[n] = 1; });
      });
      if (res === null) res = set;
      else { var both = {}; Object.keys(set).forEach(function (k) { if (res[k]) both[k] = 1; }); res = both; }
    });
    return (wcache[alt] = res || {});
  }
  function hasWordStart(hay, n) {
    var i = hay.indexOf(n);
    while (i >= 0) {
      if (i === 0 || hay[i - 1] === ' ') return true;
      i = hay.indexOf(n, i + 1);
    }
    return false;
  }
  function fieldScore(hay, alts, w) {
    var best = 0;
    for (var i = 0; i < alts.length; i++) {
      var n = alts[i], f = i === 0 ? 1 : 0.9;
      if (!n || !inside(hay, n)) continue;
      var s = w * f * (hasWordStart(hay, n) ? 1.5 : 1);
      if (s > best) best = s;
    }
    return best;
  }

  function search(q) {
    var nq = norm(q);
    if (!nq) return [];
    var toks = nq.split(' ').filter(function (t) { return t.length >= 2 || /\d/.test(t); });
    if (!toks.length) toks = [nq];
    var sets = toks.map(alternatives);
    PHRASE = toks.length > 1 ? toks.join(' ') : '';
    var res = run(sets, false);
    if (!res.length) {   // try without a one-letter Hebrew prefix (ה, ו, ב, ל, מ, ש, כ)
      var changed = false;
      var sets2 = sets.map(function (alts, i) {
        var t = toks[i];
        if (/^[הובלמשכ][\u05D0-\u05EA]{3,}$/.test(t)) { changed = true; return alts.concat(alternatives(t.slice(1))); }
        return alts;
      });
      if (changed) res = run(sets2, false);
      if (!res.length) res = run(sets2, true);
    }
    return res;
  }

  function run(sets, isLoose) {
    var out = [];
    if (isLoose) sets = sets.map(function (alts) {
      return alts.map(loose).filter(function (a) { return a.length >= 3; });
    });
    if (sets.some(function (a) { return !a.length; })) return out;
    docs.forEach(function (o) {
      var hay = isLoose ? o.lall : o.all, score = 0;
      for (var i = 0; i < sets.length; i++) {
        var alts = sets[i], ok = false;
        for (var j = 0; j < alts.length; j++) if (inside(hay, alts[j]) || (!isLoose && wordDocs(alts[j])[o.i])) { ok = true; break; }
        if (!ok) return;
      }
      var L = isLoose ? loose : function (s) { return s; };
      sets.forEach(function (alts) {
        score += Math.max(fieldScore(L(o.t), alts, 10), fieldScore(L(o.a), alts, 6),
          fieldScore(L(o.s), alts, 4), fieldScore(L(o.ds), alts, 3), fieldScore(L(o.k), alts, 3), fieldScore(L(o.x), alts, 1)) || 0.8;
      });
      var subs = [], head = L(o.t + ' ' + o.a);
      o.p.forEach(function (p) {
        var s = 0, hits = 0, inHead = 0, covered = 0, h = L(p.h);
        sets.forEach(function (alts) {
          var hs = fieldScore(h, alts, 3), a = Math.max(hs, fieldScore(L(p.x), alts, 1));
          if (a) hits++;
          if (hs) inHead++;
          if (hs || fieldScore(head, alts, 1)) covered++;
          s += a;
        });
        if (!hits || !p.raw[1]) return;
        // the whole question sits in this heading (the page title may hold the rest, e.g. "בגרות 2018 שאלה 3")
        var exact = inHead && covered === sets.length;
        subs.push({ p: p.raw, s: s + (hits === sets.length ? 5 : 0) + (exact ? 20 : 0), exact: exact });
      });
      subs.sort(function (a, b) { return b.s - a.s; });
      if (subs.length && subs[0].exact) subs = subs.filter(function (x) { return x.exact; });
      if (subs.length) score += subs[0].exact && sets.length > 1 ? 20 : Math.min(subs[0].s, 8);
      if (o.d.k === 'יחידה מלאה') score += 1.5;
      if (PHRASE && !isLoose) {   // the words stand together, as typed
        if (o.t.indexOf(PHRASE) >= 0 || o.a.indexOf(PHRASE) >= 0) score += 12;
        else if (o.p.some(function (p) { return p.h.indexOf(PHRASE) >= 0; })) score += 8;
        else if (o.ds.indexOf(PHRASE) >= 0 || o.x.indexOf(PHRASE) >= 0) score += 3;
      }
      out.push({ o: o, score: score, subs: subs.slice(0, 3), sets: sets });
    });
    out.sort(function (a, b) { return b.score - a.score || a.o.d.t.length - b.o.d.t.length; });
    return out.slice(0, MAX);
  }

  /* ---------- highlighting ---------- */
  var VAR = { 'כ': '[כך]', 'מ': '[מם]', 'נ': '[נן]', 'פ': '[פף]', 'צ': '[צץ]', 'е': '[её]' };
  function rx(alt) {
    var parts = [];
    for (var i = 0; i < alt.length; i++) {
      var c = alt[i];
      if (c === ' ') { parts.push('[\\s\\-–—־_.,:;·]+'); continue; }
      parts.push((VAR[c] || c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) + '[\u0591-\u05C7״"׳\']*');
    }
    try { return new RegExp(parts.join(''), 'i'); } catch (e) { return null; }
  }
  function marks(text, sets, isTitle) {
    var res = esc(text), all = [];
    sets.forEach(function (alts) { alts.forEach(function (a) { if (a && a.length >= 2) all.push(a); }); });
    all.sort(function (a, b) { return b.length - a.length; });
    var ranges = [];
    all.forEach(function (a) {
      var r = rx(a); if (!r) return;
      var g = new RegExp(r.source, 'gi'), m;
      while ((m = g.exec(text)) && m[0].length) ranges.push([m.index, m.index + m[0].length]);
    });
    if (!ranges.length) return isTitle ? res : null;
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
    });
    return { ranges: merged };
  }
  function highlight(text, sets) {
    var m = marks(text, sets, true);
    if (!m || !m.ranges) return esc(text);
    var out = '', pos = 0;
    m.ranges.forEach(function (r) { out += esc(text.slice(pos, r[0])) + '<mark>' + esc(text.slice(r[0], r[1])) + '</mark>'; pos = r[1]; });
    return out + esc(text.slice(pos));
  }
  function snippet(text, sets) {
    if (!text) return '';
    var m = marks(text, sets, false);
    if (!m || !m.ranges) return '';
    var start = Math.max(0, m.ranges[0][0] - 60), end = Math.min(text.length, m.ranges[0][1] + 110);
    if (start > 0) { var sp = text.indexOf(' ', start); if (sp > 0 && sp < m.ranges[0][0]) start = sp + 1; }
    var piece = text.slice(start, end);
    return (start > 0 ? '…' : '') + highlight(piece, sets) + (end < text.length ? '…' : '');
  }

  /* ---------- interface ---------- */
  var CSS = '' +
    '.ss-fab{position:fixed;bottom:12px;inset-inline-end:12px;z-index:60;width:46px;height:46px;border-radius:50%;border:none;cursor:pointer;' +
    'background:#1d4ed8;color:#fff;font-size:21px;line-height:46px;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.35);opacity:.9;padding:0}' +
    '.ss-fab:hover{opacity:1;transform:translateY(-2px)}' +
    '.ss-bar{display:flex;align-items:center;gap:10px;width:100%;max-width:560px;margin:22px auto 0;padding:13px 18px;border-radius:999px;cursor:text;' +
    'background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.22);color:#cbd5e1;font:500 1.02rem Heebo,system-ui,sans-serif;text-align:start}' +
    '.ss-bar:hover{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.4)}' +
    '.ss-bar kbd{margin-inline-start:auto;font:600 .72rem system-ui;opacity:.6;border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:1px 6px}' +
    '.ss-back{position:fixed;inset:0;z-index:1000;background:rgba(10,14,22,.55);display:none;align-items:flex-start;justify-content:center;padding:5vh 10px 10px;direction:rtl}' +
    '.ss-back.on{display:flex}' +
    '.ss-box{width:100%;max-width:720px;max-height:88vh;display:flex;flex-direction:column;background:#fff;color:#111827;border-radius:16px;' +
    'box-shadow:0 20px 60px rgba(0,0,0,.45);overflow:hidden;font-family:Heebo,system-ui,sans-serif}' +
    '.ss-top{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e5e7eb}' +
    '.ss-top input{flex:1;min-width:0;border:none;outline:none;font:500 1.15rem Heebo,system-ui,sans-serif;color:#111827;background:transparent;padding:6px 2px}' +
    '.ss-x{border:none;background:#f3f4f6;color:#374151;border-radius:8px;padding:6px 10px;font:600 .85rem Heebo,system-ui,sans-serif;cursor:pointer}' +
    '.ss-info{padding:8px 16px;font-size:.85rem;color:#6b7280}' +
    '.ss-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px}' +
    '.ss-chips button{border:1px solid #d1d5db;background:#f9fafb;border-radius:999px;padding:4px 11px;font:500 .85rem Heebo,system-ui,sans-serif;cursor:pointer;color:#1f2937}' +
    '.ss-list{overflow-y:auto;padding:4px 8px 10px}' +
    '.ss-item{display:block;text-decoration:none;color:inherit;border-radius:10px;padding:9px 10px;border:2px solid transparent}' +
    '.ss-item:hover,.ss-item.act{background:#eff6ff;border-color:#bfdbfe}' +
    '.ss-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.75rem;color:#6b7280;margin-bottom:2px}' +
    '.ss-kind{background:#eef2ff;color:#3730a3;border-radius:999px;padding:1px 8px;font-weight:700}' +
    '.ss-t{font-weight:700;font-size:1rem;color:#111827}' +
    '.ss-snip{font-size:.84rem;color:#4b5563;margin-top:2px;line-height:1.45}' +
    '.ss-sub{display:block;text-decoration:none;color:#1e40af;font-size:.86rem;padding:5px 10px 5px 6px;margin-inline-start:18px;border-inline-start:3px solid #dbeafe;border-radius:6px}' +
    '.ss-sub:hover,.ss-sub.act{background:#eff6ff}' +
    '.ss-sub .ss-snip{color:#4b5563}' +
    '.ss-box mark{background:#fde68a;color:inherit;border-radius:3px;padding:0 1px}' +
    '.ss-link{position:fixed;bottom:66px;inset-inline-end:16px;z-index:60;width:38px;height:38px;border-radius:50%;border:none;cursor:pointer;' +
    'background:#334155;color:#fff;font-size:17px;line-height:38px;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.3);opacity:.85;padding:0}' +
    '.ss-link:hover{opacity:1;transform:translateY(-2px)}' +
    '.ss-link.low{bottom:12px}' +
    '.ss-link.small{width:32px;height:32px;line-height:32px;font-size:14px;opacity:.55;bottom:10px;inset-inline-end:10px}' +
    '.ss-link.small:hover{opacity:1}' +
    '.ss-cls{position:fixed;bottom:112px;inset-inline-end:16px;z-index:60;width:38px;height:38px;border-radius:50%;border:none;cursor:pointer;' +
    'background:#188038;color:#fff;font-size:17px;line-height:38px;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.3);opacity:.85;padding:0}' +
    '.ss-cls:hover{opacity:1;transform:translateY(-2px)}' +
    '.ss-cls.low{bottom:58px}' +
    '.ss-cls.small{width:32px;height:32px;line-height:32px;font-size:14px;opacity:.55;bottom:48px;inset-inline-end:10px}' +
    '.ss-cls.small:hover{opacity:1}' +
    '.ss-toast{position:fixed;z-index:1001;bottom:20px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;direction:rtl;' +
    'font:600 .95rem Heebo,system-ui,sans-serif;padding:9px 16px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.35);max-width:92vw;' +
    'opacity:0;transition:opacity .2s;pointer-events:none}' +
    '.ss-toast.on{opacity:1}' +
    '.ss-copybox{position:fixed;inset:0;z-index:1002;background:rgba(10,14,22,.55);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl}' +
    '.ss-copybox div{background:#fff;color:#111827;border-radius:14px;padding:16px;width:100%;max-width:520px;font:500 .95rem Heebo,system-ui,sans-serif;' +
    'box-shadow:0 20px 60px rgba(0,0,0,.45)}' +
    '.ss-copybox input{width:100%;box-sizing:border-box;direction:ltr;font:500 .9rem system-ui,sans-serif;padding:8px;margin:10px 0;border:1px solid #d1d5db;border-radius:8px}' +
    '.ss-copybox button{border:none;background:#1d4ed8;color:#fff;border-radius:8px;padding:7px 14px;font:600 .9rem Heebo,system-ui,sans-serif;cursor:pointer}' +
    '@media print{.ss-fab,.ss-back,.ss-bar,.ss-link,.ss-cls,.ss-toast{display:none!important}}';

  var back, input, list, info, chips, active = -1, links = [], lastQ = '';
  var EXAMPLES = ['קירכהוף', 'חוק לנץ', 'זריקה אופקית', 'מחצית חיים', 'בגרות 2018', 'Кирхгоф'];

  /* ---------- copy the page's link ---------- */
  var toastEl, toastTimer;
  function pageLink() {
    var u = new URL(location.href);
    // drop tracking tags added by social sites; keep everything else (?race=1, #section…)
    ['fbclid', 'gclid', 'igshid', 'si'].concat(Array.from(u.searchParams.keys()).filter(function (k) { return /^utm_/.test(k); }))
      .forEach(function (k) { u.searchParams.delete(k); });
    return u.href;
  }
  function toast(text) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ss-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = text;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 1800);
  }
  function oldCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { }
    ta.remove();
    return ok;
  }
  function showBox(text) {   // last resort: the link in a box, selected, to copy by hand
    var box = document.createElement('div');
    box.className = 'ss-copybox';
    box.innerHTML = '<div>קשה לי להעתיק אוטומטית. הקישור מסומן, אפשר להעתיק אותו:<input type="text" readonly><button type="button">סגירה</button></div>';
    var inp = box.querySelector('input');
    inp.value = text;
    box.querySelector('button').addEventListener('click', function () { box.remove(); });
    box.addEventListener('mousedown', function (e) { if (e.target === box) box.remove(); });
    document.body.appendChild(box);
    inp.focus();
    inp.select();
  }
  function copyLink() {
    var text = pageLink();
    function done() { toast('הקישור הועתק ✓'); }
    function fallback() { if (oldCopy(text)) done(); else showBox(text); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function addLinkButton(cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ss-link' + (cls ? ' ' + cls : '');
    b.title = 'העתקת הקישור לדף הזה';
    b.setAttribute('aria-label', 'העתקת הקישור לדף הזה');
    b.textContent = '🔗';
    b.addEventListener('click', copyLink);
    document.body.appendChild(b);
    addClassroomButton(cls);
  }

  /* ---------- share the page to Google Classroom ---------- */
  function shareClassroom() {
    // On a phone Classroom often opens its home page and drops the shared link,
    // so the link is also copied: it can be pasted into the assignment by hand.
    var phone = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    if (phone) {
      var text = pageLink();
      var note = function () { toast('הקישור הועתק. אם Classroom לא פתח שיתוף, הדביקו אותו במטלה'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(note, function () { if (oldCopy(text)) note(); });
      else if (oldCopy(text)) note();
    }
    var url = 'https://classroom.google.com/share?url=' + encodeURIComponent(pageLink()) +
      '&title=' + encodeURIComponent(document.title);
    var w = window.open(url, 'classroom-share', 'width=680,height=720');
    if (w) { try { w.opener = null; } catch (e) { } }
    else {   // popup blocked: open as a normal tab
      var a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    }
  }
  function addClassroomButton(cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ss-cls' + (cls ? ' ' + cls : '');
    b.title = 'שיתוף הדף ב-Google Classroom';
    b.setAttribute('aria-label', 'שיתוף הדף ב-Google Classroom');
    b.textContent = '🏫';
    b.addEventListener('click', shareClassroom);
    document.body.appendChild(b);
  }
  function buildLinkOnly() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    addLinkButton('small');
  }

  function build() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    back = document.createElement('div');
    back.className = 'ss-back';
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-label', 'חיפוש באתר');
    back.innerHTML = '<div class="ss-box"><div class="ss-top"><span aria-hidden="true">🔍</span>' +
      '<input type="search" placeholder="מה לחפש? למשל: קירכהוף" autocomplete="off" spellcheck="false" aria-label="חיפוש באתר">' +
      '<button class="ss-x" type="button">סגירה</button></div>' +
      '<div class="ss-info">אפשר לחפש בעברית, ברוסית או באנגלית: נושא, חוק, שם של מדען או שנת בגרות.</div>' +
      '<div class="ss-chips"></div><div class="ss-list"></div></div>';
    document.body.appendChild(back);
    input = back.querySelector('input');
    list = back.querySelector('.ss-list');
    info = back.querySelector('.ss-info');
    chips = back.querySelector('.ss-chips');
    chips.innerHTML = EXAMPLES.map(function (e) { return '<button type="button">' + esc(e) + '</button>'; }).join('');
    chips.addEventListener('click', function (e) {
      if (e.target.tagName === 'BUTTON') { input.value = e.target.textContent; update(); input.focus(); }
    });
    back.querySelector('.ss-x').addEventListener('click', close);
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    var timer;
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(update, 90); });
    input.addEventListener('keydown', keys);
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a && sameDoc(a.href)) close();
    });

    var slot = document.getElementById('site-search');
    if (slot) {
      var bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'ss-bar';
      bar.innerHTML = '<span aria-hidden="true">🔍</span><span>חיפוש בכל האתר: נושא, חוק, בגרות…</span><kbd>Ctrl K</kbd>';
      bar.addEventListener('click', open);
      slot.appendChild(bar);
      addLinkButton('low');
    } else {
      var fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'ss-fab';
      fab.title = 'חיפוש באתר (Ctrl+K)';
      fab.setAttribute('aria-label', 'חיפוש באתר');
      fab.textContent = '🔍';
      fab.addEventListener('click', open);
      document.body.appendChild(fab);
      addLinkButton('');
    }

    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === 'ל')) { e.preventDefault(); open(); }
      else if (e.key === '/' && !typing && !back.classList.contains('on')) { e.preventDefault(); open(); }
    });
  }

  function sameDoc(href) {
    var u = new URL(href, location.href);
    return u.pathname === location.pathname && u.search === location.search;
  }

  function open() {
    back.classList.add('on');
    input.focus();
    input.select();
    document.documentElement.style.overflow = 'hidden';
    load().then(update, function () { list.innerHTML = '<div class="ss-info">לא הצלחתי לטעון את החיפוש. נסו שוב בעוד רגע.</div>'; });
  }
  function close() {
    back.classList.remove('on');
    document.documentElement.style.overflow = '';
  }

  function keys(e) {
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!links.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links.forEach(function (l, i) { l.classList.toggle('act', i === active); });
      links[active].scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') {
      var a = links[active >= 0 ? active : 0];
      if (a) { e.preventDefault(); if (sameDoc(a.href)) close(); location.href = a.href; }
    }
  }

  function href(d, anchor) { return new URL(d.u, ROOT).href + (anchor ? '#' + anchor : ''); }

  function update() {
    if (!docs) return;
    var q = input.value.trim();
    if (q === lastQ && list.childElementCount) return;
    lastQ = q;
    active = -1;
    chips.style.display = q ? 'none' : '';
    if (!q) {
      info.textContent = 'אפשר לחפש בעברית, ברוסית או באנגלית: נושא, חוק, שם של מדען או שנת בגרות.';
      list.innerHTML = '';
      links = [];
      return;
    }
    var res = search(q);
    info.textContent = res.length ? (res.length >= MAX ? 'יותר מ-' + (MAX - 1) + ' תוצאות, הנה המתאימות ביותר' : res.length + ' תוצאות') :
      'לא נמצא דבר. נסו מילה אחרת או כתיב אחר.';
    list.innerHTML = res.map(function (r) {
      var d = r.o.d, sets = r.sets;
      var snip = snippet(d.d || '', sets) || snippet(d.x || '', sets) || esc(d.d || '');
      var subs = r.subs.map(function (s) {
        var p = s.p, sn = snippet(p[2] || '', sets);
        return '<a class="ss-sub" href="' + esc(href(d, p[1])) + '">↳ ' + highlight(p[0], sets) +
          (sn ? '<div class="ss-snip">' + sn + '</div>' : '') + '</a>';
      }).join('');
      return '<div><a class="ss-item" href="' + esc(href(d)) + '"><div class="ss-meta">' +
        (d.k ? '<span class="ss-kind">' + esc(d.k) + '</span>' : '') + (d.s ? '<span>' + esc(d.s) + '</span>' : '') +
        '</div><div class="ss-t">' + highlight(d.t, sets) + '</div>' + (snip ? '<div class="ss-snip">' + snip + '</div>' : '') +
        '</a>' + subs + '</div>';
    }).join('');
    links = Array.prototype.slice.call(list.querySelectorAll('a'));
    list.scrollTop = 0;
  }

  var start = LINK_ONLY ? buildLinkOnly : build;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
