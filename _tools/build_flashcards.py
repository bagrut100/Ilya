# -*- coding: utf-8 -*-
"""Builds <unit folder>/<prefix>_flashcards.html from _tools/cards/<prefix>.json.
Run from the repo root:  python3 _tools/build_flashcards.py
The engine (_tools/flashcards.js) is inlined, so every page works on its own."""
import json, os, re, html

UNITS = {  # prefix: (folder, colour)
 'kinematics': ('01_Mechanics/01_1_kinematics', '#1D4ED8'),
 'forces': ('01_Mechanics/01_3_forces', '#059669'),
 'circular': ('01_Mechanics/01_4_circular_motion', '#7C3AED'),
 'energy': ('01_Mechanics/01_5_energy', '#D97706'),
 'momentum': ('01_Mechanics/01_6_momentum', '#DB2777'),
 'gravitation': ('01_Mechanics/01_7_gravitation', '#0D9488'),
 'harmonic': ('01_Mechanics/01_8_harmonic_motion', '#4F46E5'),
 'electrostatics': ('02_Electricity/02_1_electrostatics', '#CA8A04'),
 'current': ('02_Electricity/02_2_current', '#0891B2'),
 'magnetism': ('02_Electricity/02_3_magnetism', '#9333EA'),
 'induction': ('02_Electricity/02_4_induction', '#E11D48'),
 'capacitors': ('02_Electricity/02_5_capacitors', '#4D7C0F'),
 'rc': ('02_Electricity/02_6_rc_circuits', '#0369A1'),
 'mass': ('05_Middle_school/05_1_mass_weight', '#047857'),
 'basics': ('05_Middle_school/05_2_basics', '#C2410C'),
 'mech': ('05_Middle_school/05_3_mechanical_energy', '#B45309'),
 'thermal': ('05_Middle_school/05_4_thermal_energy', '#DC2626'),
 'elec': ('05_Middle_school/05_5_electric_energy', '#A16207'),
 'nuclear': ('05_Middle_school/05_6_nuclear_energy', '#7C3AED'),
 'kin9': ('05_Middle_school/05_7_kinematics', '#1D4ED8'),
 'lab': ('04_Lab/04_1_experiments', '#0F766E'),
 'light': ('03_Optic/03_1_light', '#D97706'),
 'mirrors': ('03_Optic/03_2_mirrors', '#0E7490'),
 'refraction': ('03_Optic/03_3_refraction', '#2563EB'),
 'lenses': ('03_Optic/03_4_lenses', '#9D174D'),
 'dispersion': ('03_Optic/03_5_dispersion', '#C026D3'),
 'waves': ('03_Optic/03_6_waves', '#0F766E'),
 'interference': ('03_Optic/03_7_interference', '#4338CA'),
 'diffraction': ('03_Optic/03_8_diffraction', '#A16207'),
 'atom': ('06_Modern/06_1_atom', '#7E22CE'),
 'nucleus': ('06_Modern/06_2_nucleus', '#BE123C'),
}

CSS = r"""
:root{--c:#1D4ED8;--bg:#f1f5f9;--ink:#0f172a;--mute:#64748b;--line:#e2e8f0}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:Heebo,system-ui,sans-serif}
header{background:#1d2433;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
header h1{margin:0;font-size:1.15rem;font-weight:800}
header a{color:#fde68a;text-decoration:none;font-weight:700;font-size:.9rem;margin-inline-start:auto}
.wrap{max-width:820px;margin:0 auto;padding:12px 14px 30px}
.intro{color:#334155;font-size:.92rem;line-height:1.55;margin:2px 0 10px}
.top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
.stat{display:flex;gap:12px;font-size:.88rem;font-weight:700}
.stat span{display:flex;align-items:center;gap:5px}
.stat i{width:10px;height:10px;border-radius:50%;display:inline-block}
.bar{flex:1;min-width:120px;height:9px;background:#e2e8f0;border-radius:999px;overflow:hidden;display:flex}
.bar i{display:block;height:100%}
.modes{display:flex;gap:6px;margin-inline-start:auto}
.modes button,.chips button{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:5px 12px;font:700 .82rem Heebo,sans-serif;cursor:pointer;color:var(--ink)}
.modes button.on,.chips button.on{background:var(--c);border-color:var(--c);color:#fff}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px}
.scene{perspective:1400px}
.card{position:relative;min-height:300px;cursor:pointer;transform-style:preserve-3d;transition:transform .5s;outline:none}
.card.on{transform:rotateY(180deg)}
.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#fff;border:1px solid var(--line);border-top:6px solid var(--c);border-radius:18px;box-shadow:0 8px 22px rgba(15,23,42,.10);padding:16px 20px 18px;display:flex;flex-direction:column;overflow:auto}
.back{transform:rotateY(180deg);background:#fbfdff;border-top-color:#16a34a}
.meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:.78rem}
.meta .k{background:var(--c);color:#fff;border-radius:999px;padding:2px 10px;font-weight:700}
.back .meta .k{background:#16a34a}
.meta .sec{color:var(--mute);font-weight:500}
.tg{border-radius:999px;padding:2px 8px;font-weight:700}
.tg.new{background:#e0f2fe;color:#075985}.tg.bad{background:#fee2e2;color:#991b1b}
.txt{flex:1;display:flex;flex-direction:column;justify-content:center;font-size:1.22rem;line-height:1.7;text-align:center;padding:14px 4px}
.back .txt{font-size:1.08rem;text-align:start}
.hint{text-align:center;color:#94a3b8;font-size:.8rem}
.eq{direction:ltr;unicode-bidi:isolate;display:inline-block;font-family:"Cambria Math","Times New Roman",serif;white-space:nowrap;background:#f1f5f9;border-radius:6px;padding:0 5px}
.txt ul,.txt ol{text-align:start;margin:4px 0;padding-inline-start:22px}
.btns{display:none;gap:12px;margin-top:14px}
.btns.show{display:flex}
.btns button{flex:1;border:0;border-radius:14px;padding:12px 10px;font:800 1.08rem Heebo,sans-serif;cursor:pointer;color:#fff;display:flex;flex-direction:column;align-items:center;gap:2px}
.btns small{font-weight:500;font-size:.76rem;opacity:.9}
.btns .no{background:#dc2626}.btns .yes{background:#16a34a}
.btns .no:hover{background:#b91c1c}.btns .yes:hover{background:#15803d}
.b{border:1px solid var(--line);background:#fff;border-radius:10px;padding:9px 16px;font:700 .95rem Heebo,sans-serif;cursor:pointer}
.b.main{background:var(--c);color:#fff;border-color:var(--c)}
.flipb{display:block;margin:12px auto 0}
.btns.show+.flipb{display:none}
.foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;font-size:.82rem;color:var(--mute);flex-wrap:wrap}
.foot button{background:none;border:0;color:var(--mute);text-decoration:underline;cursor:pointer;font:inherit}
.end{background:#fff;border:1px solid var(--line);border-radius:18px;padding:26px;text-align:center;min-height:220px;display:flex;flex-direction:column;justify-content:center}
.end h3{margin:0 0 8px;font-size:1.3rem}
.end .row{display:flex;justify-content:center;gap:8px;margin-top:12px;flex-wrap:wrap}
@media(max-width:600px){.txt{font-size:1.08rem}.back .txt{font-size:1rem}.card{min-height:340px}.modes{margin-inline-start:0}}
"""

PAGE = """<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>כרטיסיות לחזרה: {title}</title>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>{css}</style>
</head>
<body>
<header><h1 id="ttl">כרטיסיות לחזרה</h1><a id="back" href="index.html">← חזרה ל{title}</a></header>
<div class="wrap">
<p class="intro"><b id="cnt"></b> כרטיסיות על כל היחידה. קוראים את השאלה, עונים בראש, הופכים את הכרטיס ומסמנים בכנות: <b>יודע</b> או <b>לא יודע</b>. כרטיס שלא ידעתם חוזר עוד באותו סבב ושוב מחר. כרטיס שידעתם חוזר אחרי יום, ואחר כך אחרי 2, 4, 8 ו-16 ימים. ההתקדמות נשמרת בדפדפן.</p>
<div class="top">
  <div class="stat"><span><i style="background:#94a3b8"></i>חדשות: <b id="sNew">0</b></span><span><i style="background:#f59e0b"></i>בלמידה: <b id="sLearn">0</b></span><span><i style="background:#16a34a"></i>יודעים: <b id="sKnow">0</b></span></div>
  <div class="bar" id="sBar"></div>
  <div class="modes"><button id="mSmart">חזרה חכמה</button><button id="mAll">כל הכרטיסיות</button></div>
</div>
<div class="chips" id="chips"></div>
<div id="area"></div>
<div class="foot"><span id="left"></span><span>מקלדת: רווח = הפוך, 1 = לא יודע, 2 = יודע</span><button id="reset">איפוס התקדמות</button></div>
</div>
<script>
window.FC = {data};
</script>
<script>
{engine}
</script>
</body>
</html>
"""

ALLOWED = re.compile(r'</?(span|b|i|sub|sup|br|ul|ol|li|small|u)\b[^>]*>', re.I)


def check_html(s, where):
    for tag in re.findall(r'</?[a-zA-Z][^>]*>', s):
        if not ALLOWED.fullmatch(tag):
            raise SystemExit(f'{where}: tag not allowed: {tag}')
    for t in ('span', 'b', 'i', 'sub', 'sup', 'ul', 'ol', 'li', 'small', 'u'):
        o = len(re.findall(rf'<{t}\b', s, re.I)); c = len(re.findall(rf'</{t}>', s, re.I))
        if o != c:
            raise SystemExit(f'{where}: unbalanced <{t}> ({o} open, {c} close)')
    if re.search(r'[A-Za-z]{5,}', re.sub(r'<[^>]*>|class="[^"]*"', '', s)) and False:
        pass


def main():
    engine = open('_tools/flashcards.js', encoding='utf-8').read()
    total = 0
    for prefix, (folder, colour) in UNITS.items():
        src = f'_tools/cards/{prefix}.json'
        if not os.path.exists(src):
            print('skip (no cards):', prefix); continue
        d = json.load(open(src, encoding='utf-8'))
        secs, cards = d['sections'], d['cards']
        seen = set()
        for i, c in enumerate(cards):
            w = f'{prefix} card {i + 1}'
            if not (0 <= c['s'] < len(secs)):
                raise SystemExit(f'{w}: bad section {c["s"]}')
            check_html(c['q'], w + ' q'); check_html(c['a'], w + ' a')
            if c['q'] in seen:
                raise SystemExit(f'{w}: duplicate question')
            seen.add(c['q'])
        title = d['title']
        data = dict(key=prefix, title=title, back='index.html', color=colour, sections=secs,
                    cards=[dict(s=c['s'], k=c.get('k', ''), q=c['q'], a=c['a']) for c in cards])
        js = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
        out = PAGE.replace('{title}', html.escape(title)).replace('{css}', CSS).replace('{data}', js).replace('{engine}', engine)
        path = f'{folder}/{prefix}_flashcards.html'
        open(path, 'w', encoding='utf-8').write(out)
        total += len(cards)
        print(f'{path}: {len(cards)} cards, {len(secs)} sections')
    print('total', total)


if __name__ == '__main__':
    main()
