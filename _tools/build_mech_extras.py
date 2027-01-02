# -*- coding: utf-8 -*-
"""Builds the mechanics extras (Hebrew + Russian) from shared sources:
   noisy-data labs:  _tools/src/mech_dirty_lab.src.html + _tools/src/labs/<topic>.js -> <prefix>_dirty_lab(.html|_ru.html)
   mistake reports:  _tools/src/mech_mistakes.src.html                              -> <prefix>_mistakes(.html|_ru.html)
The kinematics lab has its own source (_tools/build_kin_extras.py). Run from the repo root:
   python3 _tools/build_mech_extras.py"""
import os
M = '01_Mechanics/'
# topic: (folder, file prefix, Hebrew name, Russian name, back Hebrew, back Russian, lab?)
TOPICS = {
 'kinematics':  ('01_1_kinematics', 'kinematics', 'קינמטיקה', 'кинематика', '← חזרה לקינמטיקה', '← Назад к кинематике', False),
 'forces':      ('01_3_forces', 'forces', 'כוחות וחוקי ניוטון', 'силы и законы Ньютона', '← חזרה לכוחות וחוקי ניוטון', '← Назад к силам и законам Ньютона', True),
 'circular':    ('01_4_circular_motion', 'circular', 'תנועה מעגלית', 'движение по окружности', '← חזרה לתנועה מעגלית', '← Назад к движению по окружности', True),
 'energy':      ('01_5_energy', 'energy', 'עבודה ואנרגיה', 'работа и энергия', '← חזרה לעבודה ואנרגיה', '← Назад к работе и энергии', True),
 'momentum':    ('01_6_momentum', 'momentum', 'מתקף ותנע', 'импульс', '← חזרה לתנע', '← Назад к импульсу', True),
 'gravitation': ('01_7_gravitation', 'gravitation', 'כבידה', 'тяготение', '← חזרה לכבידה', '← Назад к тяготению', True),
 'harmonic':    ('01_8_harmonic_motion', 'harmonic', 'תנועה הרמונית', 'гармонические колебания', '← חזרה לתנועה הרמונית', '← Назад к гармоническим колебаниям', True),
}
LAB_T = ('מעבדה: מדידות עם שגיאה וקו ישר', 'Лаборатория: измерения с погрешностью и прямая')
MIS_T = ('הטעויות הנפוצות שלי: %s', 'Мои типичные ошибки: %s')
def build(src, out, vals):
    for name, lang in ((out + '.html', 'he'), (out + '_ru.html', 'ru')):
        v = dict(vals[lang]); t = src
        for k, x in v.items(): t = t.replace('{{%s}}' % k, x)
        assert '{{' not in t, (name, t[t.index('{{'):t.index('{{') + 30])
        open(name, 'w', encoding='utf-8').write(t); print('wrote', name)
lab_src = open('_tools/src/mech_dirty_lab.src.html', encoding='utf-8').read()
mis_src = open('_tools/src/mech_mistakes.src.html', encoding='utf-8').read()
for key, (folder, pre, he, ru, bhe, bru, lab) in TOPICS.items():
    base = M + folder + '/' + pre
    common = lambda lang, title, suffix: dict(LANG=lang, DIR='rtl' if lang == 'he' else 'ltr', TITLE=title,
        INDEX='index.html' if lang == 'he' else 'index_ru.html', ALT=pre + suffix + ('_ru.html' if lang == 'he' else '.html'), ALTLABEL='RU' if lang == 'he' else 'עב')
    if lab:
        exps = open('_tools/src/labs/%s.js' % key, encoding='utf-8').read()
        build(lab_src.replace('/*EXPS*/', exps.strip()), base + '_dirty_lab', {
            'he': common('he', LAB_T[0] + ': ' + he, '_dirty_lab'), 'ru': common('ru', LAB_T[1] + ': ' + ru, '_dirty_lab')})
    m = {'he': common('he', MIS_T[0] % he, '_mistakes'), 'ru': common('ru', MIS_T[1] % ru, '_mistakes')}
    for lang in m: m[lang].update(TOPIC=key, TNAME_HE=he, TNAME_RU=ru, BACK_HE=bhe, BACK_RU=bru)
    build(mis_src, base + '_mistakes', m)
