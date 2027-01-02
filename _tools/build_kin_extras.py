# -*- coding: utf-8 -*-
"""Builds the kinematics noisy-data lab (Hebrew + Russian) from one source:
   _tools/src/kinematics_dirty_lab.src.html -> kinematics_dirty_lab.html, kinematics_dirty_lab_ru.html
   (the mistake report kinematics_mistakes*.html is built with the other topics by _tools/build_mech_extras.py)
Output folder: 01_Mechanics/01_1_kinematics/. Run from the repo root:  python3 _tools/build_kin_extras.py"""
import os
OUT = '01_Mechanics/01_1_kinematics/'
PAGES = {
  'kinematics_dirty_lab': ('מעבדה: מדידות עם שגיאה וקו ישר', 'Лаборатория: измерения с погрешностью и прямая'),
}
for base, (he, ru) in PAGES.items():
    s = open('_tools/src/%s.src.html' % base, encoding='utf-8').read()
    for name, v in {
        base + '.html': dict(LANG='he', DIR='rtl', TITLE=he, INDEX='index.html', ALT=base + '_ru.html', ALTLABEL='RU'),
        base + '_ru.html': dict(LANG='ru', DIR='ltr', TITLE=ru, INDEX='index_ru.html', ALT=base + '.html', ALTLABEL='עב'),
    }.items():
        t = s
        for k, x in v.items():
            t = t.replace('{{%s}}' % k, x)
        open(os.path.join(OUT, name), 'w', encoding='utf-8').write(t)
        print('wrote', OUT + name)
