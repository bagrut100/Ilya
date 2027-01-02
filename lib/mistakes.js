/* Typical-mistake diagnosis and log (kept in this browser only).
   <script src="../../lib/mistakes.js"></script>
   Mist.diagnose(given, correct, extra)  -> tag id or null  (null = looks right or nothing recognised)
     extra: [{v: wrongValue, tag: 'formula', msg: 'text'}] – answers a student gets from a known wrong method
   Mist.record({page, task, tag, given, correct, unit})
   Mist.note(tag)      -> short advice line (HTML) for the feedback under the answer
   Mist.all(), Mist.clear(), Mist.TAGS
   Language: Russian when <html lang="ru">, otherwise Hebrew. */
(function () {
  var RU = (document.documentElement.lang || '').slice(0, 2) === 'ru';
  var KEY = 'ilya-mistakes-v1', MAX = 400;
  var TAGS = {
    sign:     { he: 'סימן וכיוון', ru: 'Знак и направление',
                ahe: 'הגודל נכון, הסימן לא. בחרו כיוון חיובי לפני הכול וסמנו סימן לכל וקטור: v, a, g, Δx.',
                aru: 'Модуль верный, знак нет. Сначала выберите положительное направление и поставьте знак каждому вектору: v, a, g, Δx.' },
    units:    { he: 'המרת יחידות', ru: 'Перевод единиц',
                ahe: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: km/h ↔ m/s (חלוקה ב-3.6), cm ↔ m, דקות ↔ שניות.',
                aru: 'Цифры верные, порядок нет. Проверьте перевод: км/ч ↔ м/с (деление на 3,6), см ↔ м, минуты ↔ секунды.' },
    half:     { he: 'גורם ½ או 2', ru: 'Множитель ½ или 2',
                ahe: 'התשובה רחוקה מהנכונה בדיוק פי 2. אולי נשכח ה-½ ב-½at², או שהשיפוע בגרף הוא a/2 ולא a.',
                aru: 'Ответ отличается ровно в 2 раза. Возможно, потерялась ½ в ½at², или наклон графика равен a/2, а не a.' },
    square:   { he: 'ריבוע או שורש', ru: 'Квадрат или корень',
                ahe: 'נראה שנשכח להעלות בריבוע או להוציא שורש (למשל t² בנוסחה, או v מתוך v²).',
                aru: 'Похоже, забыли возвести в квадрат или извлечь корень (например, t² в формуле или v из v²).' },
    close:    { he: 'עיגול ודיוק', ru: 'Округление и точность',
                ahe: 'הדרך כנראה נכונה, התוצאה קרובה. אל תעגלו באמצע החישוב: השאירו 3–4 ספרות עד הסוף.',
                aru: 'Путь, скорее всего, верный, результат близок. Не округляйте по ходу решения: держите 3–4 цифры до конца.' },
    formula:  { he: 'נוסחה או שיטה לא מתאימה', ru: 'Не та формула или метод',
                ahe: 'זו תשובה שמתקבלת משיטה שגויה שכיחה. חזרו לשאלה: מה נתון, מה חסר, ואיזו נוסחה לא מכילה את הגודל החסר?',
                aru: 'Такой ответ получается от частой ошибки в методе. Вернитесь к условию: что дано, чего нет, и в какой формуле нет недостающей величины?' },
    linear:   { he: 'בחירת משתנים לגרף קווי', ru: 'Выбор переменных для прямой',
                ahe: 'הנקודות בגרף הזה לא על קו ישר. רשמו את הנוסחה, ושאלו: מה צריך לשים על הציר האופקי כדי שהקשר יהיה y = k·X + b?',
                aru: 'Точки на этом графике не лежат на прямой. Запишите формулу и спросите: что отложить по горизонтали, чтобы связь была y = k·X + b?' },
    fit:      { he: 'קו מגמה', ru: 'Линия тренда',
                ahe: 'הקו לא עובר "בין" הנקודות. קו מגמה טוב משאיר בערך אותו מספר נקודות מעליו ומתחתיו, ומתעלם מנקודה חריגה.',
                aru: 'Прямая не проходит «между» точками. Хорошая линия тренда оставляет примерно поровну точек сверху и снизу и игнорирует выброс.' },
    slope:    { he: 'חישוב שיפוע', ru: 'Вычисление наклона',
                ahe: 'שיפוע = Δy/Δx משתי נקודות רחוקות על הקו עצמו (לא מנקודות המדידה), עם היחידות של הצירים.',
                aru: 'Наклон = Δy/Δx по двум далёким точкам на самой прямой (не по точкам измерений), с единицами осей.' },
    meaning:  { he: 'משמעות השיפוע', ru: 'Смысл наклона',
                ahe: 'השיפוע עצמו הוא לא התשובה. השוו את הקו לנוסחה: השיפוע שווה ל-a/2, ל-g/2 או ל-2a, ומשם מחשבים את הגודל.',
                aru: 'Наклон сам по себе не ответ. Сравните прямую с формулой: наклон равен a/2, g/2 или 2a, и уже из него находите величину.' },
    other:    { he: 'טעות אחרת', ru: 'Другая ошибка',
                ahe: 'לא זיהיתי טעות מוכרת. כדאי לקחת רמז או לבדוק את הפתרון צעד אחר צעד.',
                aru: 'Знакомую ошибку не нашёл. Возьмите подсказку или проверьте решение шаг за шагом.' }
  };
  function near(a, b, tol) { if (!isFinite(a) || !isFinite(b)) return false; if (b === 0) return Math.abs(a) < 1e-9; return Math.abs(a - b) <= tol * Math.abs(b); }
  function diagnose(x, v, extra) {
    if (!isFinite(x) || !isFinite(v)) return null;
    var T = 0.025, i;
    if (near(x, v, T)) return null;
    if (extra) for (i = 0; i < extra.length; i++) if (isFinite(extra[i].v) && near(x, extra[i].v, T) && !near(extra[i].v, v, T)) return extra[i].tag || 'formula';
    if (v !== 0 && near(x, -v, T)) return 'sign';
    var F = [1000, 100, 60, 3600, 3.6, 10];
    for (i = 0; i < F.length; i++) if (near(x, v * F[i], T) || near(x, v / F[i], T) || (v !== 0 && (near(-x, v * F[i], T) || near(-x, v / F[i], T)))) return 'units';
    if (near(x, 2 * v, T) || near(x, v / 2, T) || near(-x, 2 * v, T) || near(-x, v / 2, T)) return 'half';
    if (Math.abs(v) > 1.05 || Math.abs(v) < 0.95) { if (near(x, v * v, T) || (v > 0 && near(x, Math.sqrt(v), T))) return 'square'; }
    if (near(x, v, 0.12)) return 'close';
    return 'other';
  }
  function all() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function record(o) {
    if (!o || !o.tag) return;
    var a = all();
    a.push({ t: Date.now(), page: o.page || location.pathname.split('/').pop().replace(/\.html$/, ''), task: String(o.task || '').slice(0, 120),
             tag: o.tag, given: o.given, correct: o.correct, unit: o.unit || '' });
    if (a.length > MAX) a = a.slice(a.length - MAX);
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { }
  }
  function name(tag) { var t = TAGS[tag] || TAGS.other; return RU ? t.ru : t.he; }
  function advice(tag) { var t = TAGS[tag] || TAGS.other; return RU ? t.aru : t.ahe; }
  function note(tag, report) {
    if (!tag) return '';
    var href = report || 'kinematics_mistakes' + (RU ? '_ru' : '') + '.html';
    return '<span class="mist-note" style="display:block;margin-top:6px;padding:6px 10px;border-radius:8px;background:#fff7ed;border:1px solid #fed7aa;color:#7c2d12;font-weight:500;font-size:14px;line-height:1.5">🔎 <b>' +
      (RU ? 'Похоже на ошибку: ' : 'נראה כמו טעות: ') + name(tag) + '.</b> ' + advice(tag) +
      ' <a href="' + href + '" style="color:#9a3412;white-space:nowrap">' + (RU ? 'Мои ошибки →' : 'הטעויות שלי ←') + '</a></span>';
  }
  window.Mist = { TAGS: TAGS, diagnose: diagnose, record: record, note: note, name: name, advice: advice, all: all,
                  clear: function () { try { localStorage.removeItem(KEY); } catch (e) { } }, RU: RU };
})();
