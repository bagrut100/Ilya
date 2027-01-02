/* Typical-mistake diagnosis and log (kept in this browser only).
   <script src="../../lib/mistakes.js"></script>
   Mist.diagnose(given, correct, extra)  -> tag id or null  (null = looks right or nothing recognised)
     extra: [{v: wrongValue, tag: 'formula', msg: 'text'}] – answers a student gets from a known wrong method
   Mist.record({page, task, tag, given, correct, unit})
   Mist.note(tag)      -> short advice line (HTML) for the feedback under the answer
   Mist.all(topic), Mist.clear(), Mist.TAGS, Mist.TOPIC
   Topic (kinematics, forces, circular, energy, momentum, gravitation, harmonic): data-topic on this script tag,
   otherwise taken from the folder name (01_3_forces -> forces). It picks the advice texts, the extra checks
   (factor g, sin/cos swap, 2π) and the report page <topic>_mistakes(.html|_ru.html).
   Language: Russian when <html lang="ru">, otherwise Hebrew. */
(function () {
  var RU = (document.documentElement.lang || '').slice(0, 2) === 'ru';
  var KEY = 'ilya-mistakes-v1', MAX = 400;
  var SCRIPT = document.currentScript;
  var TOPIC = (SCRIPT && SCRIPT.getAttribute('data-topic')) || (function () {
    var m = location.pathname.match(/01_\d_([a-z]+)/); var t = m ? m[1] : 'kinematics';
    return t === 'projectiles' ? 'kinematics' : t; })();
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
    gfactor:  { he: 'מסה ומשקל (גורם g)', ru: 'Масса и вес (множитель g)',
                ahe: 'התשובה רחוקה פי g ≈ 10. בדקו מסה מול משקל: המשקל mg נמדד בניוטון, המסה ב-kg. אולי נשכח g, או שהוכפל פעמיים.',
                aru: 'Ответ отличается в g ≈ 10 раз. Проверьте массу и вес: вес mg в ньютонах, масса в kg. Возможно, потерялось g или умножили на него дважды.' },
    trig:     { he: 'sin במקום cos', ru: 'sin вместо cos',
                ahe: 'התשובה מתקבלת אם מחליפים sin ב-cos. שרטטו את הזווית: הרכיב הצמוד לזווית הוא עם cos, הרכיב שמולה עם sin.',
                aru: 'Такой ответ получается, если перепутать sin и cos. Нарисуйте угол: прилежащая к углу составляющая с cos, противолежащая с sin.' },
    twopi:    { he: 'נשכח 2π', ru: 'Потеряно 2π',
                ahe: 'התשובה רחוקה פי 2π (או 4π²). בדקו: ω = 2π/T = 2πf, v = 2πr/T, T = 2π√(m/k). תדירות בהרץ אינה תדירות זוויתית.',
                aru: 'Ответ отличается в 2π (или 4π²) раз. Проверьте: ω = 2π/T = 2πf, v = 2πr/T, T = 2π√(m/k). Частота в герцах не равна угловой частоте.' },
    other:    { he: 'טעות אחרת', ru: 'Другая ошибка',
                ahe: 'לא זיהיתי טעות מוכרת. כדאי לקחת רמז או לבדוק את הפתרון צעד אחר צעד.',
                aru: 'Знакомую ошибку не нашёл. Возьмите подсказку или проверьте решение шаг за шагом.' }
  };
  var MEANING = { he: 'השיפוע עצמו הוא לא התשובה. השוו את הקו לנוסחה: איזה צירוף של גדלים שווה לשיפוע? ממנו מחשבים את הגודל המבוקש, עם יחידות.',
                  ru: 'Наклон сам по себе не ответ. Сравните прямую с формулой: какой комбинации величин равен наклон? Из неё и находите искомую величину, с единицами.' };
  var ADV = {
    forces: {
      sign: { he: 'הגודל נכון, הסימן לא. בחרו כיוון חיובי (נוח: כיוון התאוצה) ורשמו כל כוח בחוק השני עם סימן לפיו.', ru: 'Модуль верный, знак нет. Выберите положительное направление (удобно: по ускорению) и запишите каждую силу во втором законе со знаком.' },
      half: { he: 'התשובה רחוקה בדיוק פי 2. בדקו אם נשכח גוף אחד במסה הכוללת, או כוח שנספר פעמיים (למשל מתיחות בגלגלת).', ru: 'Ответ отличается ровно в 2 раза. Проверьте, не забыто ли тело в общей массе или не посчитана ли сила дважды (например, натяжение на блоке).' },
      units: { he: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: g ↔ kg, cm ↔ m, km/h ↔ m/s.', ru: 'Цифры верные, порядок нет. Проверьте перевод: g ↔ kg, cm ↔ m, км/ч ↔ м/с.' },
      meaning: MEANING },
    circular: {
      sign: { he: 'בתנועה מעגלית בוחרים כיוון חיובי אל המרכז. כוח שמצביע החוצה (למשל הנורמלי בראש גבעה) נכנס עם מינוס.', ru: 'В движении по окружности положительное направление к центру. Сила, направленная от центра (например, нормальная на вершине горки), входит с минусом.' },
      half: { he: 'התשובה רחוקה בדיוק פי 2. אולי השתמשתם בקוטר במקום ברדיוס, או נשכח ½ באנרגיה.', ru: 'Ответ отличается ровно в 2 раза. Возможно, взяли диаметр вместо радиуса или потеряли ½ в энергии.' },
      square: { he: 'a = v²/r: בדקו שהמהירות בריבוע, ושבסוף הוצאתם שורש כשמחפשים v.', ru: 'a = v²/r: проверьте, что скорость в квадрате, и что в конце извлекли корень, если ищете v.' },
      units: { he: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: cm ↔ m, km/h ↔ m/s, סיבובים לדקה ↔ סיבובים לשנייה.', ru: 'Цифры верные, порядок нет. Проверьте перевод: cm ↔ m, км/ч ↔ м/с, обороты в минуту ↔ в секунду.' },
      meaning: MEANING },
    energy: {
      sign: { he: 'עבודה של כוח מנוגד לתנועה (חיכוך, כובד בעלייה) שלילית. בדקו את הזווית בין הכוח להעתק ב-W = F·d·cosα.', ru: 'Работа силы против движения (трение, тяжесть при подъёме) отрицательна. Проверьте угол между силой и перемещением в W = F·d·cosα.' },
      half: { he: 'התשובה רחוקה בדיוק פי 2. אולי נשכח ה-½ ב-½mv² או ב-½kx².', ru: 'Ответ отличается ровно в 2 раза. Возможно, потеряна ½ в ½mv² или ½kx².' },
      square: { he: 'אנרגיה קינטית תלויה ב-v², ואנרגיה אלסטית ב-x². בדקו שהעליתם בריבוע, ושהוצאתם שורש בסוף כשמחפשים מהירות.', ru: 'Кинетическая энергия зависит от v², упругая от x². Проверьте квадрат и корень в конце, если ищете скорость.' },
      units: { he: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: km/h ↔ m/s, cm ↔ m, kJ ↔ J, g ↔ kg.', ru: 'Цифры верные, порядок нет. Проверьте перевод: км/ч ↔ м/с, cm ↔ m, kJ ↔ J, g ↔ kg.' },
      meaning: MEANING },
    momentum: {
      sign: { he: 'תנע הוא וקטור: גוף שנע בכיוון ההפוך מקבל מינוס. בחרו כיוון חיובי ורשמו כל מהירות עם סימן, גם אחרי ההתנגשות.', ru: 'Импульс вектор: тело, движущееся в обратную сторону, получает минус. Выберите положительное направление и пишите каждую скорость со знаком, и после удара тоже.' },
      half: { he: 'התשובה רחוקה בדיוק פי 2. אולי נשכחה מסה של אחד הגופים אחרי התנגשות פלסטית, או ½ באנרגיה הקינטית.', ru: 'Ответ отличается ровно в 2 раза. Возможно, забыта масса одного тела после неупругого удара или ½ в кинетической энергии.' },
      square: { he: 'בתנע ובמתקף המהירות בחזקה 1, באנרגיה בחזקה 2. בדקו שלא ערבבתם בין השניים.', ru: 'В импульсе скорость в первой степени, в энергии во второй. Проверьте, что не перепутали.' },
      units: { he: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: g ↔ kg (קליע!), cm ↔ m, ms ↔ s.', ru: 'Цифры верные, порядок нет. Проверьте перевод: g ↔ kg (пуля!), cm ↔ m, ms ↔ s.' },
      meaning: MEANING },
    gravitation: {
      sign: { he: 'האנרגיה הפוטנציאלית הכובדית שלילית: U = −GMm/r. בדקו את הסימן גם בשינוי אנרגיה ובאנרגיה הכוללת.', ru: 'Гравитационная потенциальная энергия отрицательна: U = −GMm/r. Проверьте знак и в изменении энергии, и в полной энергии.' },
      half: { he: 'התשובה רחוקה בדיוק פי 2. אולי נשכח ה-½ ב-E = −GMm/(2r), או שהשתמשתם בקוטר במקום ברדיוס.', ru: 'Ответ отличается ровно в 2 раза. Возможно, потеряна ½ в E = −GMm/(2r) или взят диаметр вместо радиуса.' },
      square: { he: 'כוח הכבידה תלוי ב-1/r², ובחוק השלישי של קפלר T² ∝ r³. בדקו חזקות, ושהמרחק נמדד ממרכז כוכב הלכת (R + h).', ru: 'Сила тяготения зависит от 1/r², по третьему закону Кеплера T² ∝ r³. Проверьте степени и что расстояние от центра планеты (R + h).' },
      units: { he: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: km ↔ m (פי 1000), שעות וימים ↔ שניות.', ru: 'Цифры верные, порядок нет. Проверьте перевод: km ↔ m (в 1000 раз), часы и сутки ↔ секунды.' },
      meaning: MEANING },
    harmonic: {
      sign: { he: 'x, v ו-a בתנודה מחליפים סימן. התאוצה תמיד מנוגדת להעתק: a = −ω²x. בדקו את הסימן ברגע הנתון.', ru: 'x, v и a при колебаниях меняют знак. Ускорение всегда против смещения: a = −ω²x. Проверьте знак в данный момент.' },
      half: { he: 'התשובה רחוקה בדיוק פי 2. בדקו אמפליטודה מול המרחק בין הקיצונים (2A), או ½ ב-½kA².', ru: 'Ответ отличается ровно в 2 раза. Проверьте амплитуду и расстояние между крайними точками (2A) или ½ в ½kA².' },
      square: { he: 'T = 2π√(m/k) ו-T = 2π√(L/g): זמן המחזור תלוי בשורש. בדקו שלא נשכח שורש או ריבוע (T² כשמחפשים T).', ru: 'T = 2π√(m/k) и T = 2π√(L/g): период зависит от корня. Проверьте корень и квадрат (T² вместо T).' },
      units: { he: 'הספרות נכונות, סדר הגודל לא. בדקו המרות: cm ↔ m, g ↔ kg, ms ↔ s.', ru: 'Цифры верные, порядок нет. Проверьте перевод: cm ↔ m, g ↔ kg, ms ↔ s.' },
      meaning: MEANING }
  };
  var G_TOPICS = { forces: 1, circular: 1, energy: 1, harmonic: 1 }, TRIG_TOPICS = { forces: 1, circular: 1, energy: 1, momentum: 1 },
      PI_TOPICS = { circular: 1, gravitation: 1, harmonic: 1 };
  function near(a, b, tol) { if (!isFinite(a) || !isFinite(b)) return false; if (b === 0) return Math.abs(a) < 1e-9; return Math.abs(a - b) <= tol * Math.abs(b); }
  function diagnose(x, v, extra, topic) {
    if (!isFinite(x) || !isFinite(v)) return null;
    var T = 0.025, i, tp = topic || TOPIC;
    if (near(x, v, T)) return null;
    if (extra) for (i = 0; i < extra.length; i++) if (isFinite(extra[i].v) && near(x, extra[i].v, T) && !near(extra[i].v, v, T)) return extra[i].tag || 'formula';
    if (v !== 0 && near(x, -v, T)) return 'sign';
    function by(f) { return near(x, v * f, T) || near(x, v / f, T) || (v !== 0 && (near(-x, v * f, T) || near(-x, v / f, T))); }
    if (G_TOPICS[tp] && (by(10) || by(9.8))) return 'gfactor';
    if (PI_TOPICS[tp] && (by(2 * Math.PI) || by(4 * Math.PI * Math.PI) || by(Math.PI))) return 'twopi';
    var F = [1000, 100, 60, 3600, 3.6, 10];
    for (i = 0; i < F.length; i++) if (by(F[i])) return 'units';
    if (TRIG_TOPICS[tp] && (by(0.75) || by(Math.tan(Math.PI / 6)))) return 'trig';
    if (near(x, 2 * v, T) || near(x, v / 2, T) || near(-x, 2 * v, T) || near(-x, v / 2, T)) return 'half';
    if (Math.abs(v) > 1.05 || Math.abs(v) < 0.95) { if (near(x, v * v, T) || (v > 0 && near(x, Math.sqrt(v), T))) return 'square'; }
    if (near(x, v, 0.12)) return 'close';
    return 'other';
  }
  function topicOf(r) { return r.topic || (/^(forces|circular|energy|work|momentum|gravitation|gravity|harmonic)/.test(r.page || '') ? ({ work: 'energy', gravity: 'gravitation' }[RegExp.$1] || RegExp.$1) : 'kinematics'); }
  function all(topic) { var a; try { a = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { a = []; }
    return topic ? a.filter(function (r) { return topicOf(r) === topic; }) : a; }
  function record(o) {
    if (!o || !o.tag) return;
    var a = all();
    a.push({ t: Date.now(), topic: o.topic || TOPIC, page: o.page || location.pathname.split('/').pop().replace(/\.html$/, ''), task: String(o.task || '').slice(0, 120),
             tag: o.tag, given: o.given, correct: o.correct, unit: o.unit || '' });
    if (a.length > MAX) a = a.slice(a.length - MAX);
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { }
  }
  function name(tag) { var t = TAGS[tag] || TAGS.other; return RU ? t.ru : t.he; }
  function advice(tag, topic) { var o = ADV[topic || TOPIC], t = TAGS[tag] || TAGS.other;
    if (o && o[tag]) return RU ? o[tag].ru : o[tag].he; return RU ? t.aru : t.ahe; }
  function note(tag, report) {
    if (!tag) return '';
    var href = report || TOPIC + '_mistakes' + (RU ? '_ru' : '') + '.html';
    return '<span class="mist-note" style="display:block;margin-top:6px;padding:6px 10px;border-radius:8px;background:#fff7ed;border:1px solid #fed7aa;color:#7c2d12;font-weight:500;font-size:14px;line-height:1.5">🔎 <b>' +
      (RU ? 'Похоже на ошибку: ' : 'נראה כמו טעות: ') + name(tag) + '.</b> ' + advice(tag) +
      ' <a href="' + href + '" style="color:#9a3412;white-space:nowrap">' + (RU ? 'Мои ошибки →' : 'הטעויות שלי ←') + '</a></span>';
  }
  window.Mist = { TAGS: TAGS, TOPIC: TOPIC, topicOf: topicOf, diagnose: diagnose, record: record, note: note, name: name, advice: advice, all: all,
                  clear: function () { try { localStorage.removeItem(KEY); } catch (e) { } }, RU: RU };
})();
