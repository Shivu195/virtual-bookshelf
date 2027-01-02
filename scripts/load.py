"""Read one public Goodreads profile and build the bookshelf's book list and cover images.

    python3 load.py <goodreads user id> [--offline] [--touch]

It reads three public things: the shelf widget Goodreads offers for blogs (at most 100 books a request, so several
sort orders are combined), the Year in Books pages (which year each book was read), and the cover images.
It writes data/<id>.json, data/profiles.json and images/covers/<id>-N.webp. Genres come from genres.json, next to this file.

--offline  rebuild from the last download, for example after adding genres to genres.json
--touch    save the new time even when nothing changed
"""

import sys, re, json, html, random, time, os, io, subprocess, urllib.error, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

try:
    from PIL import Image
except ImportError:
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'pillow'], check=True)
    from PIL import Image
user = sys.argv[1]
offline = '--offline' in sys.argv
touch = '--touch' in sys.argv
if not re.fullmatch(r'\d{1,12}', user):
    raise SystemExit('The id must be digits only')
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', 'site')
COVERS = os.path.join(SITE, 'covers')
if not os.path.isdir(SITE):
    SITE = os.path.join(HERE, '..')
    COVERS = os.path.join(SITE, 'images', 'covers')
RAW = f'{HERE}/raw-{user}.json'
CC = '/tmp/covercache'
os.makedirs(CC, exist_ok=True)
G = 'https://www.goodreads.com'
clean = lambda s: ' '.join(html.unescape(html.unescape(s)).split())


def http(url, binary=False, tries=3):
    for n in range(tries):
        try:
            with urllib.request.urlopen(
                urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20
            ) as r:
                if r.status != 200:
                    raise SystemExit(f'Goodreads answered {r.status} for {url.split("?")[0]}')
                b = r.read()
                return b if binary else b.decode()
        except TimeoutError:
            if n == tries - 1:
                raise SystemExit(f'Goodreads did not answer for {url.split("?")[0]}')
            time.sleep(2)


def widget(shelf, sort, order):
    q = urllib.parse.urlencode(
        dict(
            cover_size='medium',
            num_books=100,
            order=order,
            shelf=shelf,
            show_author=1,
            show_cover=1,
            show_rating=1,
            show_review=0,
            show_tags=0,
            show_title=1,
            sort=sort,
            widget_id=random.randrange(10**9, 10**10),
        )
    )
    s = re.sub(
        r'\\(.)', lambda m: '\n' if m[1] == 'n' else m[1], http(f'{G}/review/custom_widget/{user}.x?{q}')
    )
    out = []
    if f'shelf={shelf}&' not in s:
        raise SystemExit(f'No public {shelf} shelf: the profile may be private')
    for b in s.split('gr_custom_each_container_')[1:]:
        t = re.search(
            r'gr_custom_title_\d+">\s*<a[^>]*href="[^"]*/review/show/(\d+)[^"]*">(.*?)</a>', b, re.S
        )
        if not t:
            continue
        full = re.search(r'<a title="([^"]*)"', b)
        a = re.search(r'/author/show/[^>]*>(.*?)</a>', b, re.S)
        im = re.search(r'<img[^>]*src="(https://i\.gr-assets\.com/[^"]*/books/\d+[a-z]/(\d+)\.[^"]*)"', b)
        out.append(
            dict(
                rv=t[1],
                i=im[2] if im else '',
                t=clean(full[1] if full else t[2]),
                a=clean(a[1]) if a else '',
                s=shelf,
                r=b.count('gr_flat_red_star_active'),
                u=im[1] if im else '',
            )
        )
    return out


def shelf(name):
    first = widget(name, 'date_read' if name == 'read' else 'date_added', 'd')
    seen = {b['rv']: b for b in first}
    if len(first) >= 100:
        with ThreadPoolExecutor(3) as ex:
            for l in ex.map(
                lambda j: widget(name, *j),
                [
                    (s, o)
                    for s in (
                        'date_read',
                        'date_added',
                        'title',
                        'author',
                        'rating',
                        'num_pages',
                        'avg_rating',
                        'year_pub',
                    )
                    for o in 'da'
                ],
            ):
                for b in l:
                    seen.setdefault(b['rv'], b)
    return list(seen.values())


def year(y):
    try:
        s = http(f'{G}/user/year_in_books/{y}/{user}')
    except urllib.error.HTTPError as e:
        # Goodreads makes the page for a new year some time after January 1
        if e.code == 404 and y == time.localtime().tm_year:
            return y, dict(books={}, n=0, name='')
        raise
    name = re.search(r'<title>\s*(.*?)[’\'](?:s)? Year in Books', s, re.S)
    books = {}
    for i, alt, src in re.findall(
        r'<a[^>]*href="/book/show/(\d+)[^"]*"><img alt="([^"]*)"[^>]*src="([^"]*)"', s
    ):
        books.setdefault(i, [clean(alt), src])
    pick = lambda k: (lambda m: m[1] if m else '')(
        re.search(
            r'/book/show/(\d+)[^"]*"><img[^>]*></a>\s*<div class=\'gr-mediaFlexbox__desc\'>\s*<div[^>]*id=\'yyib'
            + k,
            s,
        )
    )
    flat = re.sub(r'<wbr>|\s+(?=<)|(?<=>)\s+', '', s)
    num = lambda rx: (lambda m: float(m[1].replace(',', '')) if m else 0)(re.search(rx, flat))
    box = lambda k: num('yyib' + k + r"Heading'>[^<]*</div><div class='yyibBooksLockup__number'>([\d,]+)<")
    st = dict(
        pages=num(r"ImageContainer__count'>([\d,]+)</div><div class='\w+ImageContainer__countLabel'>pages"),
        avg=num(r"AverageBookLengthData__pageCount'>([\d,]+)<"),
        longp=box('LongestBook'),
        shortp=box('ShortestBook'),
        popn=box('MostPopular'),
        raren=box('LeastPopular'),
        stars=num(r"AverageRatingData__pageCount'>([\d.]+)<"),
    )
    top = re.search(
        r'/book/show/(\d+)[^"]*"><img[^>]*>(?:(?!/book/show/).)*?Highest Rated on Goodreads(?:(?!/book/show/).)*?([\d.]+)\s*average',
        flat,
        re.S,
    )
    n = re.search(r'([\d,]+)\s+books? read', re.sub(r'\s+', ' ', re.sub('<[^>]*>', ' ', s)))
    return y, dict(
        books=books,
        n=int(n[1].replace(',', '')) if n else 0,
        short=pick('ShortestBook'),
        long=pick('LongestBook'),
        pop=pick('MostPopular'),
        rare=pick('LeastPopular'),
        best=top[1] if top else '',
        st=dict(st, bestn=float(top[2]) if top else 0),
        name=clean(name[1]) if name else '',
    )


if offline:
    raw = json.load(open(RAW))
else:
    now = time.localtime().tm_year
    with ThreadPoolExecutor(2) as ex:
        ys = dict(ex.map(year, range(now - 9, now + 1)))
    raw = dict(
        at=int(time.time() * 1000),
        shelves={n: shelf(n) for n in ('read', 'currently-reading', 'to-read')},
        years=ys,
    )
    json.dump(raw, open(RAW, 'w'), ensure_ascii=False)
genres = json.load(open(f'{HERE}/genres.json'))
books = []
byid = {}
need = []
for s, l in raw['shelves'].items():
    for b in l:
        b = dict(b, y=[])
        books.append(b)
        byid.setdefault(b['i'], b)
norm = lambda t: re.sub(r'\W+', '', re.sub(r'\(.*?\)', '', t).lower())
byt = {norm(b['t'] + b['a']): b for b in books}
facts = {}
name = ''
lost = 0
for y, d in raw['years'].items():
    name = d['name'] or name
    f = dict(n=d['n'], **{k: int(v) if v == int(v) else v for k, v in d.get('st', {}).items() if v})
    for i, (alt, src) in d['books'].items():
        t, _, a = alt.rpartition(' by ')
        b = byid.get(i) or byt.get(norm(t + a))
        if not b:
            b = dict(rv='', i=i, t=t, a=a, s='read', r=0, u=src, y=[])
            books.append(b)
            byid[i] = b
            lost += 1
        b['y'].append(int(y))
        for k in ('short', 'long', 'pop', 'rare', 'best'):
            if d.get(k) == i:
                f[k] = books.index(b)
    facts[y] = f
# Goodreads' year page lags behind the shelf. The shelf comes newest first, so an undated book listed above one read
# this year was also read this year. Before this year has any dated book, the undated ones above last year's newest count,
# and a book keeps the year it was given the first time it was seen.
now_ = time.localtime(raw['at'] / 1000).tm_year
old_file = f'{SITE}/data/{user}.json'
old = (
    {b.get('i'): b.get('y', []) for b in json.load(open(old_file))['books']}
    if os.path.exists(old_file)
    else {}
)
top = [b for b in books if b['s'] == 'read'][:100]
known = [n for n, b in enumerate(top) if now_ in b['y']]
last = [n for n, b in enumerate(top) if now_ - 1 in b['y']]
for b in top[: known[-1]] if known else top[: last[0]] if last else []:
    if not b['y']:
        b['y'].append(max(b.get('i') and old.get(b['i']) or [now_]))
        print('NOT ON A YEAR PAGE YET:', b['t'], b['y'])
# covers, packed into sheets
TH, SW, SH = 264, 1800, 8 * 264


def fetch(b):
    if not b['u'] or 'nophoto' in b['u']:
        return None
    p = f"{CC}/{b['i']}.jpg"
    if not os.path.exists(p):
        try:
            d = http(re.sub(r'\._S[XY]\d+_', '._SY475_', b['u']), True)
        except Exception as e:
            return str(e)[:60]
        open(p, 'wb').write(d)
    try:
        im = Image.open(p).convert('RGB')
    except Exception:
        return None
    if im.width < 40 or im.height < 40:
        return None
    return im.resize((max(110, min(230, round(im.width * TH / im.height))), TH), Image.LANCZOS)


probe = next((b for b in books if b['u']), None)
ims = [None] * len(books)
if probe and not isinstance(fetch(probe), str):
    with ThreadPoolExecutor(6) as ex:
        ims = list(ex.map(fetch, books))
elif probe:
    print('COVERS SKIPPED:', fetch(probe))
sheets = []
x = y = 0
sheet = None
for b, im in zip(books, ims):
    b['c'] = None
    if im is None or isinstance(im, str):
        continue
    if sheet is None:
        sheet = Image.new('RGB', (SW, SH))
        x = y = 0
        sheets.append(sheet)
    if x + im.width > SW:
        x = 0
        y += TH
    if y >= SH:
        sheet = Image.new('RGB', (SW, SH))
        sheets.append(sheet)
        x = y = 0
    sheet.paste(im, (x, y))
    b['c'] = [len(sheets) - 1, x, y, im.width]
    x += im.width
    q = im.resize((24, 36)).quantize(6, kmeans=1)
    pal = q.getpalette()
    cnt = sorted(q.getcolors(), reverse=True)

    def score(c):
        r, g, bl = pal[c[1] * 3 : c[1] * 3 + 3]
        m, k = max(r, g, bl), min(r, g, bl)
        return c[0] * (0.35 + (m - k) / 255 * 1.6) * (0.4 if m > 235 and m - k < 25 else 1)

    r, g, bl = pal[(i := max(cnt, key=score)[1]) * 3 : i * 3 + 3]
    b['h'] = '#%02x%02x%02x' % (r, g, bl)
for f in os.listdir(f'{COVERS}'):
    if f.startswith(user + '-'):
        os.remove(f'{COVERS}/{f}')
for n, s in enumerate(sheets):
    s.save(f'{COVERS}/{user}-{n}.webp', quality=80, method=5)
rows = []
for b in books:
    k = b['i'] or 'r' + b['rv']
    if k not in genres:
        need.append((k, b['t'], b['a']))
    rows.append(
        {
            k_: v
            for k_, v in dict(
                i=b['i'],
                t=b['t'],
                a=b['a'],
                s=b['s'],
                r=b['r'],
                g=genres.get(k, ''),
                y=b['y'],
                c=b['c'],
                h=b.get('h', ''),
            ).items()
            if v not in ('', None, [], 0)
        }
    )
body = dict(id=user, name=name, at=raw['at'], sheets=len(sheets), facts=facts)
out = f'{SITE}/data/{user}.json'
new = (
    json.dumps(body, ensure_ascii=False)[:-1]
    + ',"books":[\n'
    + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)
    + '\n]}'
)
strip = lambda s: re.sub(r'"at": ?\d+', '', s)
same = os.path.exists(out) and strip(open(out).read()) == strip(new)
if touch or not same:
    open(out, 'w').write(new)
pf = f'{SITE}/data/profiles.json'
P = json.load(open(pf)) if os.path.exists(pf) else []
if user not in [p['id'] for p in P]:
    P.append(dict(id=user, name=name))
json.dump(P, open(pf, 'w'), ensure_ascii=False)
print(
    'UNCHANGED' if same else 'CHANGED',
    name,
    {s: sum(b['s'] == s for b in books) for s in raw['shelves']},
    '| by year',
    {y: (len(d['books']), d['n']) for y, d in raw['years'].items()},
    '| only on year pages',
    lost,
    '| no year',
    sum(b['s'] == 'read' and not b['y'] for b in books),
    '| covers',
    sum(b['c'] is not None for b in books),
    'of',
    len(books),
    'in',
    len(sheets),
    'sheets',
)
for n in need:
    print('NEEDS GENRE', *n, sep='\t')
