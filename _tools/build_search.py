# -*- coding: utf-8 -*-
"""Builds the site-wide search: search/index.json and the search button on the pages.
Run from the repo root:  python3 _tools/build_search.py
(_tools/build_site.py runs it at the end, so one command refreshes everything.)
New pages are picked up automatically. Names and descriptions come from META in build_site.py."""
import os, re, json, html
from html.parser import HTMLParser

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_site as BS

# Folders whose pages go into the index (apps like quiz/race/ar are listed by hand below).
ROOTS = ['00_General', '01_Mechanics', '02_Electricity', '03_Optic', '04_Lab', '05_Middle_school', '06_Modern', '09_HomeWork']
EXTRA = [  # (url, name, description, section)
    ('index.html', 'עמוד ראשי', 'כל היחידות והחומרים באתר', ''),
    ('catalog.html', 'כל החומרים', 'רשימה מלאה של כל הדפים באתר לפי נושא וסוג', ''),
    ('quiz/host.html', 'חידון חי לכיתה', 'חידון בזמן אמת: המורה מציג, התלמידים עונים מהטלפון, טבלת מובילים וסיכום', 'כלים לכיתה'),
    ('race/index.html', 'מרוץ', 'מרוץ תרגילים נגד השעון', 'כלים לכיתה'),
    ('believe/index.html', 'מאמין / לא מאמין', 'המורה טוען טענות, חלקן מלכודות. מחליקים ימינה או שמאלה ומקבלים הסבר', 'משחקים'),
    ('mistake/index.html', 'מצא את הטעות', 'מוצאים את הטעות בפתרון', 'משחקים'),
    ('formulas/index.html', 'משחק הנוסחאות: קינמטיקה', 'בוחרים נוסחה, מבטאים באותיות ומחשבים, וצוברים נקודות', 'משחקים'),
    ('games/index.html', 'משחקים', 'משחקים בפיזיקה', 'משחקים'),
]
AREA = {'00_General': 'חומר עזר', '01_Mechanics': 'מכניקה', '02_Electricity': 'חשמל', '03_Optic': 'אופטיקה',
        '04_Lab': 'מעבדה', '05_Middle_school': 'חטיבת ביניים', '06_Modern': 'אטום וגרעין', '09_HomeWork': 'שיעורי בית'}
HW = {'tet': 'כיתה ט', 'yud': 'כיתה י', 'yud-alef': 'כיתה יא', 'yud-bet': 'כיתה יב'}
SKIP_FILES = re.compile(r'_v2\.html$')
# Pages that get no search button: full-screen simulations, labs, timed tests and apps.
# They still get the small 🔗 "copy link" button (search.js with data-link-only).
NO_BUTTON = re.compile(r'(_lab\.html|virtual_lab|simulation|_3d\.html|_test\.html|graphs_lab|circular_motion_dynamics|momentum-conservation)')

PAGE_TEXT = 600     # characters of page text kept for snippets (every word of the page goes into the word list)
PART_TEXT = 260     # characters kept under each heading
MAX_PARTS = 80


class Text(HTMLParser):
    SKIP = {'script', 'style', 'svg', 'noscript', 'template', 'math', 'head', 'button', 'select'}
    BLOCK = {'p', 'div', 'li', 'tr', 'br', 'h1', 'h2', 'h3', 'h4', 'section', 'article', 'details', 'summary', 'td', 'th'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.stack = []          # (tag, id)
        self.parts = []          # [heading, anchor, [text]]
        self.head = None         # collecting heading text: [level, anchor, [text]]
        self.body = []
        self.title = ''
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag in self.SKIP:
            self.skip += 1
        if tag in ('br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr'):
            if tag == 'br':
                self._add(' ')
            return
        self.stack.append((tag, a.get('id', '')))
        if tag in ('h1', 'h2', 'h3') and not self.skip:
            anchor = a.get('id', '')
            if not anchor:
                for t, i in reversed(self.stack[:-1]):
                    if i and t in ('article', 'section', 'details'):
                        anchor = i
                        break
            self.head = [tag, anchor, []]
        if tag in self.BLOCK:
            self._add(' ')

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag in self.SKIP and self.skip:
            self.skip -= 1
        for k in range(len(self.stack) - 1, -1, -1):
            if self.stack[k][0] == tag:
                del self.stack[k:]
                break
        if self.head and tag == self.head[0]:
            txt = clean(''.join(self.head[2]))
            if txt:
                self.parts.append([txt, self.head[1], []])
            self.head = None
        if tag in self.BLOCK:
            self._add(' ')

    def _add(self, s):
        if self.head is not None:
            self.head[2].append(s)
            return
        self.body.append(s)
        if self.parts:
            self.parts[-1][2].append(s)

    def handle_data(self, d):
        if self.in_title:
            self.title += d
            return
        if self.skip:
            return
        self._add(d)


def clean(s):
    return re.sub(r'\s+', ' ', s).strip()


def short(s, n):
    s = clean(s)
    if len(s) <= n:
        return s
    cut = s[:n]
    sp = cut.rfind(' ')
    return cut[:sp] if sp > n * 0.6 else cut


def section_of(rel):
    parts = rel.split('/')
    folder = '/'.join(parts[:2])
    if folder in BS.SECTIONS:
        name, _, area = BS.SECTIONS[folder]
        return area + ' › ' + name, folder
    if parts[0] == '09_HomeWork':
        return 'שיעורי בית' + (' › ' + HW[parts[1]] if len(parts) > 2 and parts[1] in HW else ''), ''
    return AREA.get(parts[0], ''), ''


KIND = {'sim': 'סימולציה', 'unit': 'דף לימוד', 'pdf': 'סיכום PDF', 'path': 'יחידה מלאה', 'test': 'מבחן בזמן',
        'practice': 'תרגול עצמי', 'game': 'משחק', 'bagrut': 'בגרות', 'builder': 'בונה פתרון'}


def kind_label(f, title):
    if f.endswith('_generator.html'):
        return 'מחולל תרגילים'
    if f == 'index.html':
        return 'רשימת חומרים'
    if 'bagrut_solutions' in f:
        return 'פתרונות בגרות'
    if 'flashcards' in f:
        return 'כרטיסיות'
    if 'formulas' in f:
        return 'דף נוסחאות'
    if f.endswith('_lab.html') or 'virtual_lab' in f:
        return 'מעבדה וירטואלית'
    return KIND[BS.kind_of(f, title)]


def pages():
    for root in ROOTS:
        for dp, dirs, files in os.walk(root):
            dirs[:] = sorted(d for d in dirs if not d.startswith('.'))
            for f in sorted(files):
                if f.endswith('.html') and not SKIP_FILES.search(f):
                    yield os.path.join(dp, f).replace(os.sep, '/')


FINALS = str.maketrans('ךםןףץ', 'כמנפצ')


def words(text):
    """The page's words, written the way search.js compares them (no niqqud, no final letters, no quotes)."""
    t = re.sub(r'[\u0591-\u05C7]', '', text.lower()).translate(FINALS).replace('ё', 'е')
    t = re.sub('[\u05F4"\u05F3\'`]', '', t)
    return set(re.findall(r'[\u05D0-\u05EAa-zа-я0-9]{2,}', t))


LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'|`([^`]*)`|\"((?:[^\"\\\n]|\\.)*)\"")


def js_text(js):
    """Hebrew text written inside a page's script (topics, questions, cards that the page draws itself)."""
    out = []
    for m in LIT.finditer(js):
        t = m.group(1) or m.group(2) or m.group(3) or ''
        if not re.search(r'[\u05D0-\u05EA]', t):
            continue
        t = re.sub(r'\$\{[^}]*\}', ' ', t)
        t = re.sub(r'<[^>]+>', ' ', t)
        out.append(html.unescape(t.replace('\\n', ' ')))
    return clean(' '.join(out))


def inline_scripts(src):
    return re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', src, re.S)


def topic_parts(src):
    """Topic viewers (linear_motion, newton_laws, current_circuits...): each topic {id:'x',title:'...'} opens at page.html#x."""
    out = []
    ms = list(re.finditer(r"\{id:'([A-Za-z0-9_-]+)',title:'([^']+)'(?:,sub:'([^']*)')?", src))
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else min(len(src), m.end() + 20000)
        body = js_text(src[m.end():end])
        head = html.unescape(m.group(2)) + (' · ' + html.unescape(m.group(3)) if m.group(3) else '')
        out.append([clean(head), m.group(1), short(body, PART_TEXT)])
    return out


def site_title(t):
    t = clean(html.unescape(t))
    t = re.sub(r'^בונה הפתרון\s*[-—]\s*', 'בונה פתרון: ', t)
    return re.split(r'\s+\|\s+', t)[0]


def index_page(rel, name=None, desc=None, section=None):
    src = open(rel, encoding='utf-8', errors='ignore').read()
    p = Text()
    try:
        p.feed(src)
    except Exception:
        pass
    f = rel.split('/')[-1]
    title = site_title(p.title) or f
    if f in BS.META:
        name, desc = BS.META[f] if name is None else (name, desc)
    sec, folder = section_of(rel)
    if f == 'index.html' and folder in BS.SECTIONS and name is None:
        name, desc = BS.SECTIONS[folder][0] + ': כל החומרים', BS.SECTIONS[folder][1]
    doc = {'u': rel, 't': name or title, 'k': kind_label(f, title) if section is None else '',
           's': sec if section is None else section}
    if desc:
        doc['d'] = clean(desc)
    if title and title != doc['t']:
        doc['a'] = title
    body = clean(''.join(p.body))
    if f.endswith('_learning_unit.html'):  # the unit's steps are drawn by its script, so take their names
        labels = re.findall(r"\{l:'([^']+)',src:", src)
        body = clean(' · '.join(re.sub(r'^🎲\s*', '', l) for l in labels) + ' ' + body)
    doc['x'] = short(body, PAGE_TEXT)
    scripts = ' '.join(js_text(js) for js in inline_scripts(src))
    doc['_w'] = words(' '.join([doc['t'], doc.get('a', ''), doc.get('d', ''), doc['s'], ''.join(p.body),
                                ' '.join(h for h, a, t in p.parts), scripts]))
    if len(body) < 80 and scripts:          # a page drawn by its script: take the snippet from there
        doc['x'] = short(scripts, PAGE_TEXT)
    seen, parts = set(), []
    p.parts += [[h, a, t] for h, a, t in topic_parts(src)]
    for h, anc, txt in p.parts:
        key = (h, anc)
        if key in seen or len(h) > 160:
            continue
        seen.add(key)
        parts.append([h, anc, short(''.join(txt) if isinstance(txt, list) else txt, PART_TEXT)])
    if len(parts) >= 2:
        doc['p'] = parts[:MAX_PARTS]
    return doc, f


def step_entries(rel, unit_name):
    """Generator modes listed inside a learning unit (src:'x_generator.html?m=...') become their own results."""
    src = open(rel, encoding='utf-8', errors='ignore').read()
    out = []
    folder = os.path.dirname(rel)
    for m in re.finditer(r"\{l:'([^']+)',src:'([^']+\?m=[^']+)'\}", src):
        label, s = m.groups()
        label = re.sub(r'^🎲\s*', '', label)
        out.append({'u': folder + '/' + s, 't': label + ' · ' + unit_name, 'k': 'מחולל תרגילים',
                    's': section_of(rel)[0], 'x': ''})
    return out


def b36(n):
    s = ''
    while True:
        n, r = divmod(n, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
        if not n:
            return s


def add_button(rel, link_only=False):
    """Adds search.js to a page: the search button and 🔗, or only 🔗 on pages with no search."""
    if NO_BUTTON.search(rel.split('/')[-1]):
        link_only = True
    s = open(rel, encoding='utf-8', newline='').read()   # newline='' keeps Windows line ends as they are
    if 'search/search.js' in s or '</body>' not in s:
        return False
    path = os.path.relpath('search/search.js', os.path.dirname(rel) or '.').replace(os.sep, '/')
    i = s.rfind('</body>')
    nl = '\r\n' if '\r\n' in s else '\n'
    s = s[:i] + '<script src="%s"%s defer></script>' % (path, ' data-link-only' if link_only else '') + nl + s[i:]
    open(rel, 'w', encoding='utf-8', newline='').write(s)
    return True


# Apps outside the topic folders: only the 🔗 button (they have their own full-screen layout).
LINK_ONLY_PAGES = ['units.html', 'games/index.html', 'believe/index.html', 'mistake/index.html', 'race/units/index.html',
                   'quiz/host.html', 'quiz/index.html', 'quiz/editor.html', 'ar/index.html']


def main():
    docs, added = [], 0
    for rel in pages():
        doc, f = index_page(rel)
        docs.append(doc)
        if f.endswith('_learning_unit.html'):
            docs += step_entries(rel, doc['t'].split(':')[0])
        added += add_button(rel)
    for u, n, d, s in EXTRA:
        if os.path.exists(u):
            doc, _ = index_page(u, n, d, s)
            doc['k'] = 'משחק' if s == 'משחקים' else ('כלי לכיתה' if s else 'רשימת חומרים')
            docs.append(doc)
    for u in ('index.html', 'catalog.html'):
        added += add_button(u)
    for u in LINK_ONLY_PAGES:
        if os.path.exists(u):
            added += add_button(u, link_only=True)
    # word list: word -> the entries that hold it, as gaps between entry numbers in base 36 ("0.3.a")
    post = {}
    for i, d in enumerate(docs):
        for w in d.pop('_w', ()):
            post.setdefault(w, []).append(i)
    wl = {}
    for w in sorted(post):
        ids, prev, gaps = post[w], 0, []
        for n in ids:
            gaps.append(b36(n - prev))
            prev = n
        wl[w] = '.'.join(gaps)
    data = {'v': 2, 'docs': docs, 'w': wl}
    open('search/index.json', 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    print('search index: %d entries, %d KB, button added to %d pages' % (
        len(docs), os.path.getsize('search/index.json') // 1024, added))


if __name__ == '__main__':
    main()
