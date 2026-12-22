# -*- coding: utf-8 -*-
"""Builds the unit cards on the home page, the section index pages and catalog.html.
Run from the repo root:  python3 _tools/build_site.py
New files are picked up automatically; add a (name, description) for them in META."""
import os, re, html

SECTIONS = {
 '01_Mechanics/01_1_kinematics': ('קינמטיקה', 'תנועה בקו ישר: סימולציה, יחידת לימוד ובונה פתרון לשאלות בגרות', 'מכניקה'),
 '01_Mechanics/01_2_projectiles': ('זריקה ובליסטיקה', 'תנועה בשדה הכובד: סימולציה ובונה פתרון לשאלות בגרות', 'מכניקה'),
 '01_Mechanics/01_3_forces': ('כוחות וחוקי ניוטון', 'דינמיקה: יחידת לימוד ובונה פתרון לשאלות בגרות', 'מכניקה'),
 '01_Mechanics/01_4_circular_motion': ('תנועה מעגלית', 'תנועה מעגלית קצובה: יחידה מלאה, 33 שאלות בגרות ובוני פתרון', 'מכניקה'),
 '01_Mechanics/01_5_energy': ('עבודה ואנרגיה', 'שימור אנרגיה ועבודת כוחות', 'מכניקה'),
 '01_Mechanics/01_6_momentum': ('מתקף ותנע', 'מתקף ותנע: יחידה מלאה, 29 שאלות בגרות ובוני פתרון', 'מכניקה'),
 '01_Mechanics/01_7_gravitation': ('כבידה ולוויינים', 'כבידה, לוויינים ואנרגיית כבידה: יחידה מלאה, 32 שאלות בגרות ובוני פתרון', 'מכניקה'),
 '01_Mechanics/01_8_harmonic_motion': ('תנועה הרמונית', 'תנועה הרמונית פשוטה: יחידה מלאה, 13 שאלות בגרות ובוני פתרון', 'מכניקה'),
 '02_Electricity/02_1_electrostatics': ('אלקטרוסטטיקה', 'מטען, שדה חשמלי ופוטנציאל: יחידות לימוד ובונה פתרון לשאלות בגרות', 'חשמל'),
 '02_Electricity/02_2_current': ('זרם חשמלי ומעגלים', 'זרם, חוק אוהם, טור ומקביל, כא"מ, הספק ונצילות: יחידה מלאה ושאלות בגרות עם בונה פתרון', 'חשמל'),
 '02_Electricity/02_3_magnetism': ('מגנטיות', 'מגנטים, מקורות השדה, כוח על מטען ועל תיל, בורר מהירויות וספקטרומטר: יחידה מלאה, 46 שאלות בגרות ובוני פתרון', 'חשמל'),
 '02_Electricity/02_4_induction': ('השראה אלקטרומגנטית', 'שטף, חוק פאראדיי וחוק לנץ, מוט על מסילות, מסגרת בשדה ושדה משתנה: יחידה מלאה, 26 שאלות בגרות ובוני פתרון', 'חשמל'),
}
TOPIC = {  # folder: (strong colour, light tint) - same colours as the cards on the 'mechanics' page
 '01_Mechanics/01_1_kinematics': ('#1D4ED8', '#E6F1FB'), '01_Mechanics/01_2_projectiles': ('#EA580C', '#FFF1E7'),
 '01_Mechanics/01_3_forces': ('#059669', '#E3F6EE'), '01_Mechanics/01_4_circular_motion': ('#7C3AED', '#F1EAFE'),
 '01_Mechanics/01_5_energy': ('#D97706', '#FDF2DC'), '01_Mechanics/01_6_momentum': ('#DB2777', '#FCE8F1'),
 '01_Mechanics/01_7_gravitation': ('#0D9488', '#DFF5F2'), '01_Mechanics/01_8_harmonic_motion': ('#4F46E5', '#E9E8FD'),
 '02_Electricity/02_1_electrostatics': ('#CA8A04', '#FEF6D8'), '02_Electricity/02_2_current': ('#0891B2', '#E0F5FA'),
 '02_Electricity/02_3_magnetism': ('#9333EA', '#F3E8FF'), '02_Electricity/02_4_induction': ('#E11D48', '#FFE8EE'),
}
# kind: (section heading, tint bg, dark text, strong colour, open label)
KINDS = [
 ('path',    'יחידת לימוד מלאה',     '#FEF6D8', '#713F12', '#CA8A04', 'כניסה ליחידה'),
 ('sim',     'סימולציות',            '#E6F1FB', '#0C447C', '#1D4ED8', 'הפעל סימולציה'),
 ('unit',    'יחידות לימוד',          '#E1F5EE', '#085041', '#0F6E56', 'פתח יחידה'),
 ('bagrut',  'פתרונות מלאים לבגרות', '#FCEBEB', '#791F1F', '#B91C1C', 'לפתרון המלא'),
 ('builder', 'בונה פתרון',           '#EEEDFE', '#3C3489', '#6D28D9', 'כנסו לבונה הפתרון'),
 ('test',    'מבחנים בזמן',          '#FDECEC', '#7F1D1D', '#B91C1C', 'התחל מבחן'),
 ('practice','תרגול עצמי',           '#FEF3C7', '#78350F', '#CA8A04', 'לתרגול'),
 ('pdf',     'סיכומים PDF',          '#FAEEDA', '#633806', '#B45309', 'פתח PDF'),
]
K = {k[0]: k for k in KINDS}
SIMS = {'kinematics_simulation.html', 'forces_simulation.html', 'projectiles_simulation.html', 'circular_motion_dynamics.html',
        'work_energy_simulation.html', 'momentum-conservation.html', 'gravity_simulation.html'}
B_FORCES = 'בונים את הפתרון צעד אחר צעד: תרשים כוחות, משוואות תנועה וחישוב.'
B_PROJ = 'בונים את הפתרון צעד אחר צעד: רכיבי המהירות, משוואות התנועה וחישוב.'
META = {
 # simulations
 'kinematics_simulation.html': ('תנועה בקו ישר', 'חקר תנועה בקו ישר: גרפים של מקום-זמן, מהירות-זמן ותאוצה.'),
 'projectiles_simulation.html': ('תנועת גוף בשדה הכובד', 'סימולציה של תנועת גוף בשדה הכובד.'),
 'circular_motion_dynamics.html': ('תנועה מעגלית: דינמיקה', 'כוחות, שקול הכוחות, תאוצה ומהירות בתנועה מעגלית, עם ערכים בזמן אמת.'),
 'work_energy_simulation.html': ('עבודה ואנרגיה', 'המרות אנרגיה קינטית ופוטנציאלית ועבודת כוחות לא משמרים.'),
 'momentum-conservation.html': ('שימור תנע בהתנגשויות', 'התנגשות אלסטית, לא אלסטית ופלסטית על מסילה ללא חיכוך.'),
 'gravity_simulation.html': ('מעבדת כבידה', 'חוקי קפלר, חוק הכבידה העולמי ואנרגיה של לוויין.'),
 'electrostatics_simulation.html': ('שדה, פוטנציאל ומטען בין לוחות', 'מזיזים מטענים, רואים קווי שדה ושווי פוטנציאל, ושולחים אלקטרון בין לוחות. עם 8 שאלות.'),
 # full learning unit, test, practice
 'kinematics_learning_unit.html': ('קינמטיקה: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'kinematics_bagrut_solutions.html': ('בגרות: פתרונות מלאים בקינמטיקה', 'כל 40 שאלות הבגרות בקינמטיקה 1990–2026 עם הדף המקורי, פתרון מלא לכל סעיף ובוני פתרון.'),
 'kinematics_concepts.html': ('מושגי יסוד בקינמטיקה', 'כל ההגדרות והכללים: תנועה קצובה, תאוצה, גרפים, זריקה אנכית וזריקות במישור, עם בדיקה עצמית.'),
 'kinematics_test.html': ('מבחן מלכודות בקינמטיקה', '83 שאלות בזמן מוגבל, כולל גרפים וטבלאות, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
 'kinematics_practice.html': ('תרגול עצמי בקינמטיקה', '52 תרגילים בשלוש רמות, כולל גרפים וטבלאות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
 'kinematics_builder_chase.html': ('בונה פתרון: מרדף ופגישה', 'גוף במהירות קבועה וגוף מאיץ ממנוחה: מתי ואיפה נפגשים. כמו בבגרות 2002, 2008.'),
 'kinematics_builder_segments.html': ('בונה פתרון: תנועה בקטעים', 'האצה, מהירות קבועה והאטה: גרף v-t, מרחקים ומהירות ממוצעת. כמו בבגרות 2016, 2006.'),
 'kinematics_builder_vertical.html': ('בונה פתרון: זריקה אנכית', 'שני כדורים, גובה מרבי, זמן פגישה ומהירות בקרקע. כמו בבגרות 2000, 2009, 2018.'),
 'kinematics_builder_horizontal.html': ('בונה פתרון: זריקה אופקית', 'זמן נפילה, טווח ומהירות פגיעה בגודל ובכיוון. כמו בבגרות 1990, 2023.'),
 'kinematics_builder_oblique.html': ('בונה פתרון: זריקה משופעת', 'רכיבי מהירות, גובה מרבי וטווח. כמו בבגרות 2007, 2017.'),
 'circular_learning_unit.html': ('תנועה מעגלית קצובה: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'circular_concepts.html': ('מושגי יסוד בתנועה מעגלית', 'כל 17 הכללים: זמן מחזור, תדירות, תאוצה רדיאלית, כוח שקול, כבישים, מטוטלת חרוטית, רוטור ומעגל אנכי, עם בדיקה עצמית.'),
 'circular_sim_questions.html': ('שאלות לסימולציה: תנועה מעגלית', '8 שאלות שבודקים בסימולציה: דיסק, מטוטלת חרוטית, כביש מוגבה ומעגל אנכי.'),
 'circular_test.html': ('מבחן מלכודות בתנועה מעגלית', '55 שאלות בזמן מוגבל, כולל גרפים וטבלאות, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
 'circular_practice.html': ('תרגול עצמי בתנועה מעגלית', '52 תרגילים בשלוש רמות, כולל גרפים וטבלאות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
 'circular_bagrut_solutions.html': ('בגרות: פתרונות מלאים בתנועה מעגלית', 'כל 33 שאלות הבגרות בתנועה מעגלית 1983–2024 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
 'circular_builder_flat.html': ('בונה פתרון: כביש אופקי', 'חיכוך סטטי ככוח צנטריפטלי, מהירות מרבית ורדיוס מזערי. כמו בבגרות 2006, 2020.'),
 'circular_builder_bank.html': ('בונה פתרון: כביש נטוי', 'מהירות בלי חיכוך, הכוח הנורמלי וזווית ההטיה. כמו בבגרות 2000, 2006.'),
 'circular_builder_cone.html': ('בונה פתרון: מטוטלת חרוטית', 'רדיוס, מתיחות, תאוצה וזמן מחזור. כמו בבגרות 1991, 2009, 2024.'),
 'circular_builder_table.html': ('בונה פתרון: שולחן מסתובב וגוף תלוי', 'מתיחות, תדירות וחיכוך שמשנה כיוון. כמו בבגרות 2022.'),
 'circular_builder_loop.html': ('בונה פתרון: מעגל אנכי', 'שימור אנרגיה וחוק שני בתחתית ובשיא, גובה מזערי. כמו בבגרות 2007, 2023.'),
 'momentum_learning_unit.html': ('מתקף ותנע: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'momentum_concepts.html': ('מושגי יסוד במתקף ותנע', 'כל 43 הכללים: תנע, מתקף, גרף כוח-זמן, שימור תנע, התנגשויות פלסטיות ואלסטיות, שני ממדים, עם בדיקה עצמית.'),
 'momentum_sim_questions.html': ('שאלות לסימולציה: שימור תנע', '8 שאלות שבודקים בסימולציה: התנגשויות פלסטיות ואלסטיות ומסות שונות.'),
 'momentum_test.html': ('מבחן מלכודות במתקף ותנע', '56 שאלות בזמן מוגבל, כולל גרפים וטבלאות, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
 'momentum_practice.html': ('תרגול עצמי במתקף ותנע', '59 תרגילים בשלוש רמות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
 'momentum_bagrut_solutions.html': ('בגרות: פתרונות מלאים במתקף ותנע', 'כל 29 שאלות הבגרות במתקף ותנע 1986–2024 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
 'momentum_builder_impulse.html': ('בונה פתרון: מתקף מגרף כוח-זמן', 'שטח מתחת לגרף, שינוי מהירות, כוח ממוצע וקפיצה מקיר. כמו בבגרות 1997, 2012, 2020.'),
 'momentum_builder_plastic.html': ('בונה פתרון: התנגשות פלסטית ומטוטלת בליסטית', 'מהירות משותפת, אנרגיה שאבדה וגובה העלייה. כמו בבגרות 1993, 2018.'),
 'momentum_builder_elastic.html': ('בונה פתרון: התנגשות אלסטית בקו ישר', 'שתי משוואות, מהירויות אחרי, כיוונים וגרפים. כמו בבגרות 2010, 2016, 2021.'),
 'momentum_builder_spring.html': ('בונה פתרון: קפיץ בין גופים', 'גופים שנדחפים מקפיץ, ואנרגיה מרבית בקפיץ בזמן התנגשות. כמו בבגרות 1994, 2017.'),
 'momentum_builder_2d.html': ('בונה פתרון: התנגשות בשני ממדים', 'רכיבי תנע, מהירות משותפת וזווית. כמו בבגרות 1986, 2000.'),
    'gravitation_learning_unit.html': ('כבידה, לוויינים ואנרגיית כבידה: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
    'gravitation_concepts.html': ('מושגי יסוד בכבידה', 'כל 36 הכללים: חוקי קפלר, חוק הכבידה העולמי, שדה כבידה ומשקל, לוויינים ואנרגיית כבידה, עם בדיקה עצמית.'),
    'gravitation_sim_questions.html': ('שאלות לסימולציה: מעבדת כבידה', '10 שאלות שבודקים בסימולציה: קפלר, כוח הכבידה, מהירות לוויין ואנרגיה.'),
    'gravitation_test.html': ('מבחן מלכודות בכבידה', '53 שאלות בזמן מוגבל, כולל גרפים וטבלאות, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
    'gravitation_practice.html': ('תרגול עצמי בכבידה', '44 תרגילים בשלוש רמות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
    'gravitation_bagrut_solutions.html': ('בגרות: פתרונות מלאים בכבידה', 'כל 32 שאלות הבגרות בכבידה 1982–2024 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
    'gravitation_builder_field.html': ('בונה פתרון: שדה כבידה ומשקל', 'g על פני כוכב ובגובה, זמן נפילה ומשקל על קו המשווה. כמו בבגרות 1994, 2016, 2021.'),
    'gravitation_builder_orbit.html': ('בונה פתרון: לוויין במסלול מעגלי', 'מהירות, זמן מחזור, תאוצה ולוויין גיאוסטציונרי. כמו בבגרות 2003, 2011, 2015.'),
    'gravitation_builder_kepler.html': ('בונה פתרון: קפלר 3 ומסת גוף מרכזי', 'מסה מתוך ירח, רדיוס של ירח שני וגרף T² מול r³. כמו בבגרות 1999, 2023, 2024.'),
    'gravitation_builder_energy.html': ('בונה פתרון: אנרגיית כבידה ומהירות מילוט', 'אנרגיה של לוויין, עבודה למעבר מסלול ומהירות מילוט. כמו בבגרות 1982, 1987, 2020.'),
    'gravitation_builder_zero.html': ('בונה פתרון: נקודת האפס בין שני גופים', 'איפה הכוחות מתאזנים ואיזו אנרגיה צריך כדי להגיע לשם. כמו בבגרות 1989, 2017, 2022.'),
    'harmonic_learning_unit.html': ('תנועה הרמונית פשוטה: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים וההתקדמות נשמרת.'),
    'harmonic_concepts.html': ('מושגי יסוד בתנועה הרמונית', 'כל 42 הכללים: תנועה מחזורית, מקום מהירות ותאוצה, קפיץ, מטוטלת, אנרגיה וגרפים, עם בדיקה עצמית.'),
    'harmonic_lab.html': ('מעבדה: קפיץ ומטוטלת', 'קפיץ אופקי, קפיץ אנכי ומטוטלת, עם גרפים של מקום, מהירות, תאוצה ואנרגיה בזמן אמת.'),
    'harmonic_sim_questions.html': ('שאלות לסימולציה: תנועה הרמונית', '10 שאלות שבודקים בסימולציה: זמן מחזור, משרעת, אנרגיה וגרפים.'),
    'harmonic_test.html': ('מבחן מלכודות בתנועה הרמונית', '53 שאלות בזמן מוגבל, כולל גרפים וטבלאות, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
    'harmonic_practice.html': ('תרגול עצמי בתנועה הרמונית', '43 תרגילים בשלוש רמות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
    'harmonic_bagrut_solutions.html': ('בגרות: פתרונות מלאים בתנועה הרמונית', 'כל 13 שאלות הבגרות בתנועה הרמונית 1990–2020 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
    'harmonic_builder_spring.html': ('בונה פתרון: גוף על קפיץ אופקי', 'זמן מחזור, מהירות ותאוצה מרביות, אנרגיה ומהירות בנקודה. כמו בבגרות 2017, 2018.'),
    'harmonic_builder_vertical.html': ('בונה פתרון: קפיץ אנכי', 'התארכות בשיווי משקל, זמן מחזור, כוח הקפיץ וטבלת T מול m. כמו בבגרות 1990, 1994, 2019, 2020.'),
    'harmonic_builder_pendulum.html': ('בונה פתרון: מטוטלת פשוטה', 'זמן מחזור, מדידת g וגרף T² מול L. כמו בבגרות 1998.'),
    'harmonic_builder_graph.html': ('בונה פתרון: קוראים גרף x(t)', 'משרעת, זמן מחזור, ω, מהירות ותאוצה מתוך גרף. כמו בבגרות 1993, 2007, 2020.'),
    'harmonic_builder_contact.html': ('בונה פתרון: גוף פוגע בקפיץ', 'זמן מגע, כיווץ מרבי, כוח ומתקף. כמו בבגרות 2002, 2003.'),
 'energy_learning_unit.html': ('עבודה ואנרגיה: מההתחלה ועד הבגרות', 'כולל מעגל אנכי. מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'energy_concepts.html': ('מושגי יסוד בעבודה ואנרגיה', 'עבודה, אנרגיה קינטית ופוטנציאלית, שימור, כוחות לא משמרים, מעגל אנכי והספק, עם בדיקה עצמית.'),
 'energy_test.html': ('מבחן: עבודה ואנרגיה', '52 שאלות מלכודת בזמן, בארבעה חלקים, עם ציון לכל חלק.'),
 'energy_practice.html': ('תרגול: עבודה ואנרגיה', '36 תרגילים בשלוש רמות, עם בדיקה, רמזים ופתרון מלא.'),
 'energy_bagrut_solutions.html': ('בגרות: עבודה ואנרגיה ומעגל אנכי, כל השאלות', '33 שאלות 1990–2026 עם הדף המקורי, פתרון מלא ורמת קושי.'),
 'energy_builder_track.html': ('בונה פתרון: מסילה, חיכוך וקפיץ', 'שימור אנרגיה, עבודת חיכוך בקטע מחוספס וכיווץ קפיץ.'),
 'energy_builder_incline.html': ('בונה פתרון: מדרון עם חיכוך (אנרגיה)', 'עלייה וחזרה במדרון בשיטת האנרגיה.'),
 'energy_builder_fx.html': ('בונה פתרון: עבודה מגרף F(x)', 'שטח מתחת לגרף ומשפט עבודה–אנרגיה.'),
 'energy_builder_loop.html': ('בונה פתרון: לולאה אנכית', 'מהירות וכוח נורמלי בשיא ובתחתית, וגובה מינימלי.'),
 'energy_builder_pendulum.html': ('בונה פתרון: חוט במעגל אנכי', 'מתיחות בתחתית ובשיא, ומהירות מינימלית.'),
 'sum_energy.html': ('סיכום: עבודה ואנרגיה', 'דף סיכום להדפסה, כולל מעגל אנכי.'),
 'forces_learning_unit.html': ('כוחות וחוקי ניוטון: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'forces_concepts.html': ('מושגי יסוד בכוחות וחוקי ניוטון', 'כל ההגדרות והכללים: שקול כוחות, שלושת החוקים, משקל ומעלית, קפיץ, חיכוך, מדרון וגלגלות, עם בדיקה עצמית.'),
 'forces_simulation.html': ('מעבדת כוחות', 'מדרון, דוחפים ארגז, מעלית, שולחן וגלגלת, אטווד: חיצי כוחות, תאוצה ו-10 שאלות לסימולציה.'),
 'forces_test.html': ('מבחן מלכודות בכוחות וחוקי ניוטון', '51 שאלות בזמן מוגבל, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
 'forces_practice.html': ('תרגול עצמי בכוחות וחוקי ניוטון', '36 תרגילים בשלוש רמות עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
 'forces_bagrut_solutions.html': ('בגרות: פתרונות מלאים בדינמיקה', 'כל 38 שאלות הבגרות בדינמיקה 1991–2026 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
 'forces_builder_incline.html': ('בונה פתרון: מדרון עם חיכוך', 'עלייה, עצירה וירידה במדרון. כמו בבגרות 2003, 2012, 2015, 2025.'),
 'forces_builder_incline_pulley.html': ('בונה פתרון: מדרון וגלגלת', 'גוף על מדרון קשור לגוף תלוי דרך גלגלת.'),
 'forces_builder_table.html': ('בונה פתרון: שולחן וגוף תלוי', 'גוף על שולחן עם חיכוך וגוף תלוי: תאוצה ומתיחות.'),
 'forces_builder_atwood.html': ('בונה פתרון: מכונת אטווד', 'שני גופים תלויים משני צדי גלגלת.'),
 'forces_builder_car.html': ('בונה פתרון: משקולת במכונית מואצת', 'החוט נוטה: תאוצה ומתיחות מהזווית.'),
 'forces_builder_ropes.html': ('בונה פתרון: גוף תלוי בשני חבלים', 'שיווי משקל והרמה בתאוצה.'),
 'forces_builder_pulleys.html': ('בונה פתרון: גלגלת נייחת וגלגלת ניידת', 'אדם מושך חוט ומרים משקולת.'),
 'forces_builder_spring.html': ('בונה פתרון: קפיץ וחיכוך סטטי', 'מקדם חיכוך ומסה מגרף Δl(n).'),
 'forces_builder_plane.html': ('בונה פתרון: כוח קבוע במישור', 'תנועה בשני צירים.'),
 'forces_builder_vt.html': ('בונה פתרון: מגרף מהירות לכוח', 'תאוצה, כוח ודרך מגרף.'),
 'forces_builder_elevator.html': ('בונה פתרון: מעלית', 'מה מראים המאזניים כשהמעלית מאיצה, נעה במהירות קבועה ובולמת.'),
 'forces_builder_push.html': ('בונה פתרון: שני גופים צמודים', 'שני גופים צמודים נדחפים על משטח עם חיכוך: תאוצה וכוח המגע.'),
 'formulas_mechanics.pdf': ('דף נוסחאות: מכניקה', 'דף הנוסחאות הרשמי לבגרות 5 יח"ל (מקיץ תשפ"ז), עמודי המכניקה.'),
 '01_1_acceleration.pdf': ('סיכום: תנועה שוות תאוצה', 'סיכום מילולי של תנועה שוות תאוצה בקו ישר, עמוד אחד.'),
 'electrostatics_learning_unit.html': ('אלקטרוסטטיקה: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'electrostatics_bagrut_solutions.html': ('בגרות: פתרונות מלאים באלקטרוסטטיקה', 'כל 34 שאלות הבגרות באלקטרוסטטיקה 1990–2026 עם פתרון מלא לכל סעיף, סרטוני פתרון ובוני פתרון.'),
 'electrostatics_concepts.html': ('מושגי יסוד באלקטרוסטטיקה', 'כל ההגדרות והכללים: מטען, חוק קולון, שדה, פוטנציאל, מתח ואנרגיה, עם בדיקה עצמית.'),
 'electrostatics_test.html': ('מבחן בזמן: שאלות מלכודת', '78 שאלות אמריקאיות, כולל גרפים וטבלאות, בשלושה חלקים או מבחן מלא, בזמן מוגבל, עם ציון והסבר לכל שאלה.'),
 'electrostatics_practice.html': ('תרגול עצמי באלקטרוסטטיקה', '47 תרגילים בשלוש רמות, כולל גרפים וטבלאות, עם בדיקת תשובה, רמזים ופתרון מלא.'),
 # study units
 'linear_motion.html': ('תנועה בקו ישר', 'יחידת לימוד בקינמטיקה, 5 יח"ל: נושאים, נוסחאות והדגמות.'),
 'newton_laws.html': ('כוחות וחוקי ניוטון', 'יחידת לימוד בדינמיקה, 5 יח"ל: נושאים, נוסחאות והדגמות.'),
 'gravitation_satellites.html': ('כבידה ולוויינים', 'יחידת לימוד בכבידה, 5 יח"ל: נושאים, נוסחאות והדגמות.'),
 'charge_electric_field.html': ('מטען בשדה חשמלי', 'יחידת המשך באלקטרוסטטיקה, 5 יח"ל: נושאים ונוסחאות.'),
 'electrostatics_field_potential.html': ('מטען, שדה ופוטנציאל', 'יחידת לימוד באלקטרוסטטיקה, 5 יח"ל: נושאים ונוסחאות.'),
 'current_circuits.html': ('זרם חשמלי ומעגלים', 'יחידת לימוד במעגלי זרם ישר, 5 יח"ל: נושאים ונוסחאות.'),
 'current_learning_unit.html': ('זרם חשמלי: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים.'),
 'current_bagrut_solutions.html': ('בגרות: פתרונות מלאים בזרם חשמלי', 'כל 57 שאלות הבגרות במעגלי זרם ישר 1990–2024 עם פתרון מלא לכל סעיף, סרטוני פתרון ובוני פתרון.'),
 'current_concepts.html': ('מושגי יסוד בזרם חשמלי', 'כל ההגדרות והכללים: זרם, מתח, חוק אוהם, טור ומקביל, כא"מ, הספק ונצילות, עם בדיקה עצמית.'),
 'current_simulation.html': ('מעבדת מעגל: כא"מ, נורה ונגד משתנה', 'משנים כא"מ, התנגדות פנימית ונגדים, פותחים וסוגרים מפסקים ורואים זרמים, מתחים והספקים. עם 8 שאלות.'),
 'current_test.html': ('מבחן בזמן: שאלות מלכודת', '63 שאלות אמריקאיות בחמישה חלקים או מבחן מלא, בזמן מוגבל, עם ציון והסבר לכל שאלה.'),
 'current_practice.html': ('תרגול עצמי בזרם חשמלי', '38 תרגילים בשלוש רמות, עם בדיקת תשובה, רמזים ופתרון מלא.'),
 'current_summary_1.html': ('סיכום 1: זרם, התנגדות וחיבורים', 'דף אחד להדפסה: זרם ומתח, חוק אוהם, התנגדות תיל, טור ומקביל.'),
 'current_summary_2.html': ('סיכום 2: כא"מ, הספק ונצילות', 'דף אחד להדפסה: כא"מ והתנגדות פנימית, מתח הדקים, אנרגיה, הספק ונצילות.'),
 'current_formulas.html': ('דף נוסחאות: זרם חשמלי', 'כל הנוסחאות של הנושא וקריאת גרפים, בדף אחד להדפסה.'),
 'current_builder_source.html': ('כא"מ ומתח הדקים', 'מקור עם התנגדות פנימית: זרם, מתח הדקים, זרם קצר וגרף V(I). כמו בבגרות 2014, 2018, 2023.'),
 'current_builder_network.html': ('רשת נגדים: טור ומקביל', 'התנגדות שקולה, זרמים ומתחים בענפים, ומה קורה כשמוציאים נגד. כמו בבגרות 1997, 2013, 2020.'),
 'current_builder_lamps.html': ('נורות: הספק ובהירות', 'נתונים נקובים של נורה, נגד מוסף ונורה שנייה במקביל. כמו בבגרות 2008, 2021, 2024.'),
 'current_builder_wire.html': ('התנגדות תיל ונגד משתנה', 'R = ρL/A, תיל מקופל ומחצית תיל, טבלה וגרף. כמו בבגרות 2009, 2019, 2024.'),
 'current_builder_power.html': ('הספק, אנרגיה ונצילות', 'הספק בנגד, אנרגיה בזמן, נצילות והספק מרבי ב-R = r. כמו בבגרות 2012, 2013, 2020.'),
 'current_builder_graph.html': ('ניסוי וגרף ליניארי', '1/I כפונקציה של L: כא"מ מהשיפוע, התנגדות פנימית מהחיתוך וזרם קצר. כמו בבגרות 1990, 2000, 2006.'),
 'current_builder_bridge.html': ('גשר ומחלק מתח', 'גשר עם תיל מוליך: נקודת איזון, זרם בענף והתנגדות לא ידועה. כמו בבגרות 2001, 2003, 2013.'),
 'current_builder_kirchhoff.html': ('חוקי קירכהוף', 'שני מקורות ונורה: חוק הלולאה וחוק הצומת. כמו בבגרות 1997, 2018, 2020.'),
 'current_builder_meters.html': ('מכשירי מדידה לא אידיאליים', 'אלקטרומטר ווולטמטר עם התנגדות סופית: זרם, R והתנגדות הוולטמטר. כמו בבגרות 1992, 2011, 2014, 2019.'),
 'induction_learning_unit.html': ('השראה אלקטרומגנטית: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים וההתקדמות נשמרת.'),
 'induction_concepts.html': ('מושגי יסוד בהשראה אלקטרומגנטית', 'כל 46 הכללים: שטף, חוק פאראדיי, חוק לנץ, כא״מ תנועתי, מסגרת בשדה ושדה משתנה, עם איורים ובדיקה עצמית.'),
 'induction_formulas.html': ('דף נוסחאות: השראה אלקטרומגנטית', 'כל הנוסחאות של הנושא, כללי יד ימין ולנץ וקריאת גרפים, בדף אחד להדפסה.'),
 'induction_lab.html': ('מעבדה: השראה אלקטרומגנטית', 'מוט על מסילות, מסגרת שעוברת אזור שדה ולולאה בשדה משתנה, עם כא״מ, זרם, כוח, כיוון הזרם וגרפים בזמן אמת.'),
 'induction_sim_questions.html': ('שאלות לסימולציה: השראה', '16 שאלות שבודקים בסימולציה: כיוון הזרם, כא״מ וכוח, מהירות סופית, מסגרת בשדה ושדה משתנה.'),
 'induction_test.html': ('מבחן מלכודות בהשראה אלקטרומגנטית', '68 שאלות בזמן מוגבל, כולל 19 שאלות גרפים וטבלאות ושאלות כיוון לפי לנץ, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
 'induction_practice.html': ('תרגול עצמי בהשראה אלקטרומגנטית', '46 תרגילים בשלוש רמות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
 'induction_bagrut_solutions.html': ('בגרות: פתרונות מלאים בהשראה', 'כל 26 שאלות הבגרות בהשראה 1990–2022 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
 'induction_builder_rod.html': ('בונה פתרון: מוט על מסילות', 'ε = BLv, זרם וכיוונו, כוח מעכב, הספק ואנרגיה, מהירות סופית ושני מוטות. כמו בבגרות 1995, 1996, 2014, 2016, 2018.'),
 'induction_builder_flux.html': ('בונה פתרון: שדה משתנה בזמן', 'מגרף B(t) לכא״מ ולזרם, מטען וחום, התנגדות התיל ושדה שתלוי במקום. כמו בבגרות 2012, 2013, 2020, 2021, 2022.'),
 'induction_builder_frame.html': ('בונה פתרון: מסגרת בשדה', 'שלבי כניסה ויציאה, גרפים של זרם וכוח, אורך אפקטיבי שגדל ומסגרת נופלת. כמו בבגרות 2004, 2005, 2014, 2015.'),
 'induction_builder_lenz.html': ('בונה פתרון: כיוון הזרם לפי לנץ', 'מגנט וכריכה, מגנט נופל, סילונית בתוך סילונית ומסגרת ליד תיל. כמו בבגרות 1993, 2006, 2017, 2019.'),
 'magnetism_learning_unit.html': ('מגנטיות: מההתחלה ועד הבגרות', 'מבינים, משחקים, בודקים, פותרים יחד, לבד ובגרות. יחידה אחת, מעבר חופשי בין השלבים וההתקדמות נשמרת.'),
 'magnetism_concepts.html': ('מושגי יסוד במגנטיות', 'כל 45 הכללים: מגנטים ושדה, שדה של זרם, כוח על מטען, תנועה בשדה, בורר מהירויות וכוח על תיל, עם איורים ובדיקה עצמית.'),
 'magnetism_formulas.html': ('דף נוסחאות: מגנטיות', 'כל הנוסחאות של הנושא, כללי יד ימין וקריאת גרפים, בדף אחד להדפסה.'),
 'sum_magnetism.html': ('סיכום: מגנטיות', 'דף אחד להדפסה: מגנטים, מקורות השדה, כוח על מטען, תנועה בשדה, בורר מהירויות וכוח על תיל.'),
 'magnetism_lab.html': ('מעבדה: חלקיק טעון בשדה מגנטי', 'כניסה לשדה, בורר מהירויות וספקטרומטר מסות, עם מסלול, רדיוס וזמן מחזור בזמן אמת.'),
 'magnetism_sim_questions.html': ('שאלות לסימולציה: מגנטיות', '15 שאלות שבודקים בסימולציה: כיוון הסיבוב, רדיוס וזמן מחזור, בורר מהירויות והפרדת איזוטופים.'),
 'magnetism_test.html': ('מבחן מלכודות במגנטיות', '68 שאלות בזמן מוגבל, כולל גרפים, טבלאות ושאלות כיוון, בחירת חלק או מבחן מלא, ציון לכל חלק והסבר לכל שאלה.'),
 'magnetism_practice.html': ('תרגול עצמי במגנטיות', '46 תרגילים בשלוש רמות, עם בדיקה אוטומטית, רמזים ופתרון מלא.'),
 'magnetism_bagrut_solutions.html': ('בגרות: פתרונות מלאים במגנטיות', 'כל 46 שאלות הבגרות במגנטיות 1990–2024 עם הדף המקורי, פתרון מלא לכל סעיף, רמות קושי ובוני פתרון.'),
 'magnetism_builder_sources.html': ('בונה פתרון: מקורות השדה ומצפן', 'שדה של תיל, כריכה וסילונית, חיבור שדות ומצפן ו-tanα. כמו בבגרות 1996, 1999, 2001, 2007, 2021.'),
 'magnetism_builder_circle.html': ('בונה פתרון: חלקיק בשדה מגנטי', 'האצה במתח, רדיוס, זמן מחזור וזמן בשדה, כניסה ויציאה מאזור שדה. כמו בבגרות 1990, 1994, 1997, 2003.'),
 'magnetism_builder_selector.html': ('בונה פתרון: בורר מהירויות וספקטרומטר', 'v = E/B, איזה לוח חיובי, רדיוס ומרחק בין איזוטופים. כמו בבגרות 1991, 1999, 2011, 2017.'),
 'magnetism_builder_wire_force.html': ('בונה פתרון: כוח על תיל ומאזני זרם', 'F = BIL, טבלה וגרף F(I), מוט תלוי ומוט על מסילות. כמו בבגרות 1993, 2009, 2011, 2022.'),
 'magnetism_builder_two_wires.html': ('בונה פתרון: שני תילים מקבילים', 'שדה בנקודה, נקודת אפס וכוח ליחידת אורך. כמו בבגרות 2004, 2008, 2012.'),
 # PDFs
 '02_1_coulomb_field.pdf': ('מטען, חוק קולון ושדה חשמלי', 'סיכום שיעור 1 באלקטרוסטטיקה.'),
 '02_2_potential_energy.pdf': ('פוטנציאל, אנרגיה ותנועת מטען', 'סיכום שיעור 2 באלקטרוסטטיקה.'),
 '01_0_uniform_motion.pdf': ('תנועה קצובה', 'סיכום שיעור בקובץ PDF.'),
 '01_2_vertical_motion.pdf': ('תנועה אנכית', 'סיכום שיעור בקובץ PDF.'),
 '01_3_projective_motion.pdf': ('זריקה אופקית ומשופעת', 'סיכום שיעור בקובץ PDF.'),
 '01_4_newton_laws.pdf': ('חוקי ניוטון', 'סיכום שיעור: שלושת חוקי ניוטון, כוח נורמלי וחיכוך.'),
 '01_7_circular_motion.pdf': ('תנועה מעגלית', 'סיכום שיעור בקובץ PDF.'),
 # builders
 'electrostatics_builder_hanging_ball.html': ('כדור טעון תלוי בשדה חשמלי', 'שיווי משקל של כדור על חוט: כוח חשמלי, מטען, מתיחות וכוח קולון. כמו בבגרות 2024, 2020, 2009.'),
 'electrostatics_builder_plates.html': ('אלקטרון בין שלושה לוחות טעונים', 'שדה אחיד, תאוצה, עבודה ומהירות, והאם האלקטרון יגיע ללוח. כמו בבגרות 2014, 2010, 2016.'),
 'electrostatics_builder_energy.html': ('חרוז טעון מתקרב למטען קבוע', 'שיווי משקל על מוט, אנרגיה פוטנציאלית חשמלית ומרחק מינימלי. כמו בבגרות 2012, 1997, 2018.'),
 'electrostatics_builder_sphere.html': ('כדור מוליך וחיבור בתיל', 'מטען מתוך פוטנציאל, שדה ופוטנציאל בחוץ ובפנים, עבודה, וחלוקת מטען בין כדורים. כמו בבגרות 2005, 2007, 2011, 2013.'),
 'electrostatics_builder_ring.html': ('בונה פתרון: מטענים בסימטריה', 'משושה עם קודקוד ריק וטבעת טעונה: שדה ופוטנציאל במרכז. כמו בבגרות 1993, 2002.'),
 'electrostatics_builder_plane_point.html': ('בונה פתרון: לוח אינסופי ומטען נקודתי', 'איפה השדה מתאפס, השדה השקול והפרש פוטנציאלים. כמו בבגרות 2017, 2022.'),
 'electrostatics_builder_experiment.html': ('בונה פתרון: ניסוי וגרף ליניארי', 'מטען מתוך שיפוע הגרף: tanα(σ) ו-x(1/r²). כמו בבגרות 1996, 2020, 2026.'),
 'electrostatics_builder_potential_graph.html': ('בונה פתרון: גרף פוטנציאל ושדה', 'שדה משיפוע V(x), מהירות וכוח, והאם החלקיק מגיע ללוח. כמו בבגרות 2010, 2014, 2021.'),
 'electrostatics_builder_induction.html': ('בונה פתרון: טעינה בהשראה', 'שני כדורים בשדה, מטען מכדור תלוי ומספר אלקטרונים. כמו בבגרות 1994, 2003, 2021.'),
 'electrostatics_two_charges_builder.html': ('שני מטענים במשולש', 'שדה ופוטנציאל של שני מטענים וגרף V(x). מספרים חדשים בכל פעם. מומלץ להתחיל כאן.'),
 'kinematics_2014_q1.html': ('צניחה חופשית ומצנח', 'צניחה חופשית ופתיחת מצנח: מהירות סופית.'),
 'kinematics_2015_q1.html': ('שתי משאיות ומעקב GPS', 'מעקב GPS אחר שתי משאיות A ו-B לאורך קטע ישר.'),
 'kinematics_2018_q1.html': ('שלושה כדורים ממגדל', 'שלושה כדורים הנזרקים אנכית ממגדל.'),
 'kinematics_2019_q1.html': ('זריקה אנכית מגג בניין', 'זריקה אנכית מגג בניין: ניתוח גרף מקום-זמן.'),
 'kinematics_2020_q1.html': ('נחיתת "בראשית"', 'נחיתת הגשושית "בראשית" על הירח.'),
 'kinematics_2021_q1.html': ('שתי מכוניות זו לקראת זו', 'שתי מכוניות הנעות זו לקראת זו עד לעצירה משותפת.'),
 'kinematics_2022_q1.html': ('זמן תגובה ובלימה', 'נסיעת מכונית, זמן תגובה ובלימה מול כדור מתגלגל.'),
 'kinematics_2023_q1.html': ('שני ניסויים על מישור משופע', 'שני ניסויים על מישור משופע חלק ועם חיכוך.'),
 'kinematics_2024_q1.html': ('שתי מכוניות ותחנת אוטובוס', "תנועת שתי מכוניות א' ו-ב' ועצירה בתחנת אוטובוס."),
 'kinematics_2026_q1.html': ('ניתור כדור משולחן', 'ניסוי ניתור כדור משולחן אופקי (מעבדה / קינמטיקה).'),
 'projectiles_1993_q1.html': ('צילום סטרובוסקופי', B_PROJ),
 'projectiles_2001_q2.html': ('כדור פורח', B_PROJ),
 'projectiles_2004_q1.html': ('חץ ותפוח', B_PROJ),
 'projectiles_2016_q1.html': ('גרם מדרגות', B_PROJ),
 'projectiles_2017_q1.html': ('בעיטת פננקה בכדורגל', B_PROJ),
 'projectiles_2021_q3.html': ('ניסוי זריקה אופקית', B_PROJ),
 'projectiles_2025_q1.html': ('הטלת כידון', B_PROJ),
 'forces_2015_q2.html': ('תאוצה במורד מדרון', 'ניסוי: התאוצה במורד מדרון כפונקציה של מקדם החיכוך.'),
 'forces_2016_q1.html': ('שמעון והחתול', 'תנועה בממד אחד עם חיכוך.'),
 'forces_2016_q2.html': ('מכונת אטווד', 'דוח מעבדה בשני קטעים על מכונת אטווד.'),
 'forces_2017_q2.html': ('חיכוך סטטי וקינטי', 'חקר כוח החיכוך הסטטי והקינטי.'),
 'forces_2018_q2.html': ('מדרון חלק ומשקולת תלויה', 'ניתוח ליניארי של התאוצה כפונקציה של הכוח.'),
 'forces_2019_q2.html': ('קריעת חוט על מישור משופע', 'חקר תנועה על מישור משופע חלק וקריעת החוט.'),
 'forces_2020_q1.html': ('נחיתת "בראשית"', 'נחיתה רכה של הגשושית "בראשית" על הירח.'),
 'forces_2020_q2.html': ('שני מישורים משופעים', 'שני גופים על שני מישורים משופעים עם חיכוך.'),
 'forces_2021_q2.html': ('מערכת גלגלת אנכית', B_FORCES),
 'forces_2022_q2.html': ('מסילה חלקה ותיבה', 'שלושה ניסויים עם מסילה חלקה ותיבה.'),
 'forces_2023_q1.html': ('מישור משופע', 'תנועה על מישור משופע חלק ועל מישור עם חיכוך.'),
 'forces_2023_q2.html': ('שני גופים וחיישן מתיחות', 'שני גופים קשורים אנכית וחיישן מתיחות.'),
 'forces_2024_q2.html': ('משיכת תיבה עם חיכוך', 'ניסוי משיכת תיבה עם חיכוך.'),
 'forces_2025_q2.html': ('גוף על מישור משופע', B_FORCES),
 'forces_atwood.html': ('מכונת אטווד', B_FORCES),
 'forces_bounce.html': ('כדור מנתר משולחן', B_FORCES),
 'forces_elevator.html': ('תמי במעלית', 'קריאת מאזני הרצפה במעלית כפונקציה של הזמן.'),
 'forces_incline_friction.html': ('מישור משופע עם חיכוך', B_FORCES),
 'energy_incline_work.html': ('עבודה ואנרגיה במישור משופע', 'בונים את הפתרון צעד אחר צעד: עבודה ואנרגיה במישור משופע.'),
 'energy_circular_loop.html': ('תנועה מעגלית אנכית (לולאה)', 'תנועה מעגלית אנכית ועבודת כוחות לא משמרים.'),
 'electrostatics_1991_q1.html': ('שני מטענים וכדור מוליך במשולש', 'תאוצת הכדור ברגע השחרור, תנועה מחזורית, פוטנציאל ומהירות במעבר בנקודה D.'),
 'electrostatics_2022_q1.html': ('מטען נקודתי ולוח אינסופי טעון', 'שדה E(x), מציאת σ ו-Q מתוך הגרף, תנועת חלקיק והפרש פוטנציאלים.'),
 'electrostatics_2023_q1.html': ('כדור מוליך וקווים שווי-פוטנציאל', 'מרחק מקו שווה-פוטנציאל, שדה ופוטנציאל בתוך הכדור ותנועת גופים טעונים.'),
 'electrostatics_2024_q2.html': ('שני מטענים חיוביים על ציר y', 'שדה בראשית, חישוב q לפי קו שווה-פוטנציאל, מהירות פוזיטרון ותאוצתו.'),
 'electrostatics_2026_q2.html': ('שתי מעטפות כדוריות מוליכות', 'מתכונת 2026: מטען המעטפת, מהירות מינימלית של פרוטון וחלוקת מטענים בחיבור תיל.'),
}
esc = html.escape


def kind_of(name, title):
    if name.endswith('.pdf'):
        return 'pdf'
    if name.endswith('_learning_unit.html'):
        return 'path'
    if name.endswith('_test.html'):
        return 'test'
    if 'practice' in name:
        return 'practice'
    if name in SIMS or 'simulation' in name:
        return 'sim'
    if 'בונה הפתרון' in title or 'builder' in name:
        return 'builder'
    if re.search(r'_(19|20)\d{2}_q\d', name):
        return 'bagrut'
    return 'unit'


def collect():
    items, missing = [], []
    for folder in SECTIONS:
        if not os.path.isdir(folder):
            continue
        for f in sorted(os.listdir(folder)):
            if f == 'index.html' or not f.endswith(('.html', '.pdf')):
                continue
            title = ''
            if f.endswith('.html'):
                m = re.search(r'<title>([^<]*)</title>',
                              open(os.path.join(folder, f), encoding='utf-8', errors='ignore').read(5000))
                title = m.group(1).strip() if m else f
            kd = kind_of(f, title)
            ym = re.search(r'_((?:19|20)\d{2})_q(\d)', f)
            year, q = (ym.group(1), ym.group(2)) if ym else ('', '')
            if f in META:
                name, desc = META[f]
            else:
                name = re.sub(r'^בונה הפתרון\s*[-—]\s*', '', title) or f
                desc = ''
                missing.append(folder + '/' + f)
            items.append(dict(folder=folder, file=f, kind=kd, year=year, q=q, name=name, desc=desc))
    return items, missing


def pill(it):
    k = it['kind']
    if k == 'bagrut':
        return 'בגרות %s · שאלה %s' % (it['year'], it['q'])
    if k == 'builder':
        return 'בונה פתרון' + (' · בגרות %s · שאלה %s' % (it['year'], it['q']) if it['year'] else '')
    return {'sim': 'סימולציה', 'unit': 'יחידת לימוד', 'pdf': 'סיכום PDF', 'path': 'יחידה מלאה · 6 שלבים',
            'test': 'מבחן בזמן', 'practice': 'תרגול עצמי'}[k]


def card(it, href, topic=''):
    _, _, bg, fg, kstrong, openlbl = K[it['kind']]
    strong = TOPIC[it['folder']][0]
    extra = '<span class="topic">%s</span>' % esc(topic) if topic else ''
    tgt = ' target="_blank"' if it['kind'] == 'pdf' else ''
    return ('<a class="card" href="%s"%s data-year="%s" data-topic="%s" style="border-top:4px solid %s">'
            '<span class="pill" style="background:%s;color:%s">%s</span><b>%s</b>'
            '<span class="desc">%s</span>%s<span class="open" style="color:%s">%s ←</span></a>') % (
        esc(href), tgt, it['year'], esc(it['folder']), strong, bg, fg, esc(pill(it)), esc(it['name']),
        esc(it['desc']), extra, strong, openlbl)


def sections_html(items, href_of, with_topic=False, tcol=None):
    out = []
    for k, heading, bg, fg, strong, _ in KINDS:
        its = [i for i in items if i['kind'] == k]
        if not its:
            continue
        its.sort(key=lambda i: (-(int(i['year']) if i['year'] else 0), i['q'], i['file']))
        cards = '\n'.join(card(i, href_of(i), SECTIONS[i['folder']][0] if with_topic else '') for i in its)
        out.append('<section class="grp"><h2 style="color:%s;border-color:%s">%s <span class="cnt">(%d)</span></h2>\n'
                   '<div class="grid">\n%s\n</div></section>' % (tcol or fg, tcol or strong, esc(heading), len(its), cards))
    return '\n'.join(out)


CSS = '''*{box-sizing:border-box}
body{margin:0;background:#f1f5f9;color:#0f172a;font-family:Heebo,system-ui,sans-serif;padding:24px 16px 60px}
.wrap{max-width:1100px;margin:0 auto}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:.9rem;color:#64748b}
.top a{color:#1D4ED8;font-weight:700;text-decoration:none}
h1{text-align:center;font-size:1.9rem;margin:18px 0 6px}
.sub{text-align:center;color:#475569;margin:0 0 22px}
.chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 10px}
.chips button{background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:999px;padding:6px 14px;font:700 .85rem Heebo,sans-serif;cursor:pointer}
.chips button.on{background:#1D4ED8;border-color:#1D4ED8;color:#fff}
.grp{margin:30px 0 0}
.grp h2{font-size:1.25rem;border-right:5px solid;padding-right:10px;margin:0 0 14px}
.cnt{color:#64748b;font-weight:500;font-size:1rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.card{display:flex;flex-direction:column;gap:8px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;color:#0f172a;text-decoration:none;box-shadow:0 2px 6px rgba(15,23,42,.06);transition:transform .15s,box-shadow .15s}
.card:hover{transform:translateY(-3px);box-shadow:0 8px 18px rgba(15,23,42,.12)}
.pill{align-self:flex-start;font-size:.78rem;font-weight:700;padding:3px 10px;border-radius:999px}
.card b{font-size:1.08rem;line-height:1.35}
.desc{font-size:.9rem;color:#475569;line-height:1.5;flex:1}
.topic{font-size:.8rem;color:#64748b}
.open{font-size:.88rem;font-weight:700}
.empty{background:#fff;border:1px dashed #cbd5e1;border-radius:14px;padding:28px;text-align:center;color:#64748b;margin-top:24px}'''
JS = '''<script>
var st={topic:'all',year:'all'};
function setF(k,v,btn){
  st[k]=v;
  btn.parentNode.querySelectorAll('button').forEach(function(b){b.classList.remove('on');});
  btn.classList.add('on');
  document.querySelectorAll('.card').forEach(function(el){
    var ok=(st.topic==='all'||el.dataset.topic===st.topic)&&(st.year==='all'||el.dataset.year===st.year);
    el.style.display=ok?'':'none';
  });
  document.querySelectorAll('.grp').forEach(function(g){
    var any=Array.prototype.some.call(g.querySelectorAll('.card'),function(e){return e.style.display!=='none';});
    g.style.display=any?'':'none';
  });
}
</script>'''


def page(title, top, h1, sub, chips, body, accent='#1D4ED8'):
    return ('<!DOCTYPE html>\n<html lang="he" dir="rtl">\n<head>\n<meta charset="UTF-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>%s</title>\n'
            '<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">\n'
            '<style>\n%s\n</style>\n</head>\n<body>\n<div class="wrap">\n%s\n<h1>%s</h1>\n<p class="sub">%s</p>\n%s\n%s\n</div>\n%s\n</body>\n</html>\n') % (
        esc(title), CSS.replace('#1D4ED8', accent), top, esc(h1), esc(sub), chips, body, JS)


def year_chips(items):
    years = sorted({i['year'] for i in items if i['year']}, reverse=True)
    if not years:
        return ''
    return ('<div class="chips"><button class="on" onclick="setF(\'year\',\'all\',this)">כל השנים</button>'
            + ''.join('<button onclick="setF(\'year\',\'%s\',this)">%s</button>' % (y, y) for y in years) + '</div>')

ELEC_CARDS = [  # folder, description, svg inner
 ('02_Electricity/02_1_electrostatics', 'מטען, שדה חשמלי ופוטנציאל: יחידות לימוד ושאלות בגרות עם בונה פתרון.',
  '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
 ('02_Electricity/02_2_current', 'זרם, מתח והתנגדות במעגלי זרם ישר.', '<path d="M3 12h4l2-6 4 12 2-6h6"/>'),
 ('02_Electricity/02_3_magnetism', 'שדה מגנטי, כוח לורנץ ותנועת חלקיק טעון בשדה.',
  '<path d="M6 3v8a6 6 0 0 0 12 0V3"/><line x1="4" y1="3" x2="8" y2="3"/><line x1="16" y1="3" x2="20" y2="3"/>'),
 ('02_Electricity/02_4_induction', 'שטף מגנטי, חוק פאראדיי וחוק לנץ.', '<path d="M3 12c0-4 4-4 4 0s4 4 4 0 4-4 4 0 4 4 4 0"/>'),
]


def badge_text(n):
    return 'חומר אחד' if n == 1 else ('%d חומרים' % n if n else 'בפיתוח')


def parent_pages(items):
    """Refresh material counts on the mechanics page and build the electricity page in the same style."""
    cnt = {f: sum(1 for i in items if i['folder'] == f) for f in SECTIONS}
    mp = '01_Mechanics/index.html'
    m = open(mp, encoding='utf-8').read()
    parts = m.split('<div class="card t')
    for k in range(1, len(parts)):
        for f in SECTIONS:
            if f.startswith('01_Mechanics/') and 'href="%s/index.html"' % f.split('/')[1] in parts[k]:
                parts[k] = re.sub(r'(<span class="badge badge-active">)[^<]*(</span>)',
                                  lambda mm: mm.group(1) + badge_text(cnt[f]) + mm.group(2), parts[k], count=1)
    m2 = '<div class="card t'.join(parts)
    open(mp, 'w', encoding='utf-8').write(m2)
    # electricity page: head/style of the mechanics page, own colours and cards
    head = m2[:m2.index('<style>/* topic-colours */')]
    head = head.replace('<title>מכניקה - פיזיקה 5 יח"ל</title>', '<title>חשמל ומגנטיות - פיזיקה 5 יח"ל</title>')
    css = '<style>/* topic-colours */\n'
    for n, (f, _, _) in enumerate(ELEC_CARDS, 1):
        c, t = TOPIC[f]
        css += ('.card.t%d{border-top-color:%s !important}.card.t%d .icon-box{background:%s !important;color:%s !important}'
                '.card.t%d .badge{background:%s !important;color:%s !important}.card.t%d .card-btn{background-color:%s !important}\n'
                ) % (n, c, n, t, c, n, t, c, n, c)
    css += '</style>\n</head>\n<body>\n\n    <div class="container">\n'
    css += ('        <div class="top-nav">\n            <a href="../index.html" class="back-link">← חזרה לעמוד הראשי</a>\n'
            '            <span class="breadcrumbs">ראשי / חשמל ומגנטיות</span>\n        </div>\n        \n'
            '        <div class="header-section">\n            <h1>חשמל ומגנטיות</h1>\n'
            '            <p>בחר נושא לצפייה ביחידות לימוד, שאלות בגרות ובונה פתרון</p>\n        </div>\n\n'
            '        <div class="cards-container">\n')
    cards = ''
    for n, (f, desc, svg) in enumerate(ELEC_CARDS, 1):
        cards += ('            <div class="card t%d">\n                <div>\n                    <div class="card-top">\n'
                  '                        <div class="icon-box">\n'
                  '                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">\n'
                  '                                %s\n                            </svg>\n                        </div>\n'
                  '                        <span class="badge badge-active">%s</span>\n                    </div>\n'
                  '                    <h2>%s</h2>\n                    <p>%s</p>\n                </div>\n'
                  '                <a href="%s/index.html" class="card-btn">כנסו לפרק ←</a>\n            </div>\n\n'
                  ) % (n, svg, badge_text(cnt[f]), esc(SECTIONS[f][0]), esc(desc), f.split('/')[1])
    open('02_Electricity/index.html', 'w', encoding='utf-8').write(
        head + css + cards.rstrip('\n') + '\n        </div>\n    </div>\n\n</body>\n</html>\n')


def main():
    items, missing = collect()
    for folder, (h1, sub, parent) in SECTIONS.items():
        if not os.path.isdir(folder):
            continue
        its = [i for i in items if i['folder'] == folder]
        top = ('<div class="top"><a href="../index.html">← חזרה ל%s</a><span>ראשי / %s / %s</span>'
               '<a href="../../catalog.html">כל החומרים</a></div>') % (esc(parent), esc(parent), esc(h1))
        body = sections_html(its, lambda i: i['file'], False, TOPIC[folder][0]) if its else '<div class="empty">החומרים לנושא זה יתווספו בקרוב.</div>'
        open(os.path.join(folder, 'index.html'), 'w', encoding='utf-8').write(
            page(h1, top, h1, sub, year_chips(its), body, TOPIC[folder][0]))
    topics = [(f, SECTIONS[f][0]) for f in SECTIONS if any(i['folder'] == f for i in items)]
    tchips = ('<div class="chips"><button class="on" onclick="setF(\'topic\',\'all\',this)">כל הנושאים</button>'
              + ''.join('<button onclick="setF(\'topic\',\'%s\',this)">%s</button>' % (esc(f), esc(n)) for f, n in topics)
              + '</div>')
    top = '<div class="top"><a href="index.html">← חזרה לעמוד הראשי</a><span>כל החומרים</span></div>'
    open('catalog.html', 'w', encoding='utf-8').write(
        page('כל החומרים | איליה וינוקור', top, 'כל החומרים', 'סינון לפי נושא ושנה', tchips + year_chips(items),
             sections_html(items, lambda i: i['folder'] + '/' + i['file'], True)))
    parent_pages(items)
    units_page(items)
    print('items:', len(items), '| sections written:', sum(os.path.isdir(f) for f in SECTIONS))
    print('files without description (add to META):', missing or 'none')


UNIT_CARDS = {  # folder: (description, svg inner) for the unit cards on the home page; electricity uses ELEC_CARDS
 '01_Mechanics/01_1_kinematics': ('תנועה קצובה ושוות תאוצה, גרפים, זריקה אנכית וזריקות במישור.',
  '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>'),
 '01_Mechanics/01_3_forces': ('חוקי ניוטון, מתיחות, כוח נורמלי, חיכוך, מדרון וגלגלות.',
  '<path d="M3 20h18L12 6z"/><line x1="12" y1="6" x2="18" y2="2"/><polyline points="15 2 18 2 18 5"/>'),
 '01_Mechanics/01_4_circular_motion': ('תאוצה רדיאלית, כוח צנטריפטלי, כבישים ומטוטלת חרוטית.',
  '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/><line x1="12" y1="4" x2="12" y2="10"/><polyline points="9 7 12 10 15 7"/>'),
 '01_Mechanics/01_5_energy': ('עבודה, אנרגיה קינטית ופוטנציאלית, שימור אנרגיה ומעגל אנכי.',
  '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
 '01_Mechanics/01_6_momentum': ('מתקף, שימור תנע והתנגשויות פלסטיות ואלסטיות.',
  '<circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/>'),
 '01_Mechanics/01_7_gravitation': ('חוק הכבידה העולמי, חוקי קפלר, לוויינים ואנרגיית כבידה.',
  '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)"/><circle cx="19" cy="8" r="1.5"/>'),
 '01_Mechanics/01_8_harmonic_motion': ('קפיץ, מטוטלת, זמן מחזור, אנרגיה וגרפים.',
  '<path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0 2 6 2 0"/>'),
}
UNIT_CARDS.update({f: (d, svg) for f, d, svg in ELEC_CARDS})
UNIT_CARDS['02_Electricity/02_1_electrostatics'] = (
    'מטען, חוק קולון, שדה חשמלי, פוטנציאל ואנרגיה.', UNIT_CARDS['02_Electricity/02_1_electrostatics'][1])
# Subjects that always have a heading on the home page, with the units that are planned for them.
# A planned unit is a "still in development" card until a unit with the same name exists
# (a SECTIONS entry with this subject name and a *_learning_unit.html file named so in META).
SOON_SUBJECTS = {  # subject: [(unit name, colour, tint, description, svg inner)]
 'מעבדה': [
  ('ניסויי מעבדה', '#0F766E', '#DDF4F1', 'ניסויים, עיבוד תוצאות, גרפים והכנה לבגרות במעבדה.',
   '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><line x1="7.5" y1="15" x2="16.5" y2="15"/>'),
 ],
 'חטיבת ביניים': [
  ('מושגים בסיסיים בפיזיקה', '#C2410C', '#FFEDE3', 'גדלים פיזיקליים, יחידות מידה ומדידה.',
   '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><line x1="22" y1="9" x2="22" y2="15"/>'),
  ('מסה ומשקל', '#047857', '#E3F6EE', 'ההבדל בין מסה למשקל וכוח הכובד.',
   '<line x1="12" y1="3" x2="12" y2="21"/><line x1="7" y1="21" x2="17" y2="21"/><line x1="4" y1="6" x2="20" y2="6"/><path d="M4 6l-3 7a3 3 0 0 0 6 0z"/><path d="M20 6l-3 7a3 3 0 0 0 6 0z"/>'),
  ('אנרגיה מכנית', '#B45309', '#FDF2DC', 'אנרגיית תנועה, אנרגיית גובה והמרות ביניהן.',
   '<path d="M2 5c5 0 5 14 10 14s5-9 10-9"/><circle cx="5" cy="3.5" r="1.8"/>'),
  ('אנרגיה תרמית', '#DC2626', '#FDE8E8', 'חום, טמפרטורה ומעבר חום בין גופים.',
   '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/><line x1="12" y1="9" x2="12" y2="17"/>'),
  ('אנרגיה חשמלית', '#A16207', '#FEF6D8', 'מעגל חשמלי פשוט והמרות של אנרגיה חשמלית.',
   '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
  ('אנרגיה גרעינית', '#7C3AED', '#F1EAFE', 'גרעין האטום והאנרגיה שמשתחררת ממנו.',
   '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>'),
  ('קינמטיקה', '#1D4ED8', '#E6F1FB', 'מקום, זמן ומהירות, וגרפים של תנועה.',
   '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>'),
 ],
}
UNITS_START, UNITS_END = '<!-- units:start (built by _tools/build_site.py) -->', '<!-- units:end -->'


def units_page(items):
    """Home page: one card per *_learning_unit.html, grouped by subject, written between the units markers
    of index.html. A new unit appears automatically after this script runs. units.html redirects there."""
    its = [i for i in items if i['kind'] == 'path']
    out = []
    for parent in dict.fromkeys([v[2] for v in SECTIONS.values()] + list(SOON_SUBJECTS)):
        g = [i for i in its if SECTIONS[i['folder']][2] == parent]
        if not g and parent not in SOON_SUBJECTS:
            continue
        out.append('    <h2 class="subject">%s</h2>\n    <div class="cards-container">' % esc(parent))
        for i in g:
            c, t = TOPIC[i['folder']]
            desc, svg = UNIT_CARDS.get(i['folder'], (SECTIONS[i['folder']][1], ''))
            out.append(
                '        <a class="card" href="%s/%s" style="--c:%s;--t:%s">\n'
                '            <span class="icon-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg></span>\n'
                '            <h3>%s</h3>\n            <p>%s</p>\n'
                '            <span class="card-btn">כניסה ליחידה ←</span>\n        </a>' % (
                    esc(i['folder']), esc(i['file']), c, t, svg, esc(i['name'].split(':')[0]), esc(desc)))
        ready = {i['name'].split(':')[0] for i in g}
        for name, c, t, desc, svg in SOON_SUBJECTS.get(parent, []):
            if name in ready:
                continue
            out.append(
                '        <div class="card soon" style="--c:%s;--t:%s">\n'
                '            <span class="icon-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg></span>\n'
                '            <h3>%s</h3>\n            <p>%s</p>\n'
                '            <span class="card-btn">עדיין בפיתוח</span>\n        </div>' % (c, t, svg, esc(name), esc(desc)))
        out.append('    </div>')
    home = open('index.html', encoding='utf-8').read()
    a, b = home.index(UNITS_START) + len(UNITS_START), home.index(UNITS_END)
    open('index.html', 'w', encoding='utf-8').write(home[:a] + '\n' + '\n'.join(out) + '\n    ' + home[b:])
    open('units.html', 'w', encoding='utf-8').write(
        '<!DOCTYPE html>\n<html lang="he" dir="rtl">\n<head>\n<meta charset="UTF-8">\n<title>יחידות לימוד</title>\n'
        '<meta http-equiv="refresh" content="0; url=index.html">\n<link rel="canonical" href="index.html">\n</head>\n'
        '<body><a href="index.html">יחידות לימוד</a></body>\n</html>\n')


if __name__ == '__main__':
    main()
