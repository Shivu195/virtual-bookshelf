// Change profile: a visitor sees their own Goodreads shelf, kept only in their browser.

// --- visitors' own shelves, on the public website only. sync/github.py puts this file into the page.
// The visitor's browser asks Goodreads' public shelf widget for the books. The answer stays in that browser.
const HOME = '44118652',
  ME = 'Shivani',
  GR = 'https://www.goodreads.com',
  WAIT = 2e4;
// The widget is a script, so it runs in a sandboxed frame that can only hand its text back.
function widget(user, shelf, sort, order) {
  return new Promise((ok, no) => {
    const f = document.createElement('iframe'),
      w = 1e9 + Math.floor(Math.random() * 1e9),
      u =
        `${GR}/review/custom_widget/${user}.x?` +
        new URLSearchParams({
          cover_size: 'medium',
          num_books: 100,
          order,
          shelf,
          show_author: 1,
          show_cover: 1,
          show_rating: 1,
          show_title: 1,
          sort,
          widget_id: w,
        });
    const end = (g, v) => {
        clearTimeout(t);
        removeEventListener('message', hear);
        f.remove();
        g(v);
      },
      hear = (e) => {
        if (e.source !== f.contentWindow) return;
        typeof e.data == 'string' && e.data ? end(ok, e.data) : end(no, Error('blocked'));
      },
      t = setTimeout(() => end(no, Error('slow')), WAIT);
    addEventListener('message', hear);
    f.hidden = true;
    f.setAttribute('sandbox', 'allow-scripts');
    f.title = 'Goodreads';
    f.srcdoc = `<script>document.getElementById=()=>({set innerHTML(v){parent.postMessage(String(v),'*')}});<\/script><script src="${u.replace(/&/g, '&amp;')}" onerror="parent.postMessage('','*')"><\/script>`;
    document.body.append(f);
  });
}
const tidy = (s) => (s || '').replace(/\s+/g, ' ').trim();
function read(html, shelf) {
  const d = new DOMParser().parseFromString(html, 'text/html'),
    books = [...d.querySelectorAll('[class^="gr_custom_each_container"]')]
      .map((e) => {
        const a = [...e.querySelectorAll('a[title]')][0],
          img = e.querySelector('a img')?.getAttribute('src') || '',
          m = img.match(/^https:\/\/i\.gr-assets\.com\/[\w./:%-]*\/books\/\d+[a-z]\/(\d+)\.[\w.]*$/),
          link = e.querySelector('[class^="gr_custom_title"] a');
        return {
          rv: (link?.getAttribute('href') || '').match(/review\/show\/(\d+)/)?.[1] || '',
          i: m?.[1] || '',
          t: tidy(a?.title || link?.textContent),
          a: tidy(e.querySelector('[class^="gr_custom_author"] a')?.textContent),
          s: shelf,
          r: e.querySelectorAll('img[src*="star_active"]').length,
          u: m ? img.replace(/\._S[XY]\d+_/, '._SY300_') : '',
        };
      })
      .filter((b) => b.t);
  return {
    books,
    ok: !!d.querySelector('[class^="gr_custom_container"]'),
    name: tidy(
      (d.querySelector('noscript')?.textContent || '').match(/ratings with (.*?),\s*and even join/s)?.[1],
    ),
  };
}
async function shelfOf(user, shelf, tell) {
  const one = async (s, o) => {
    for (let i = 0; ; i++)
      try {
        return read(await widget(user, shelf, s, o), shelf);
      } catch (e) {
        if (i || e.message == 'blocked') throw e;
        await new Promise((r) => setTimeout(r, 1500));
      }
  };
  const first = await one(shelf == 'read' ? 'date_read' : 'date_added', 'd'),
    seen = new Map(first.books.map((b) => [b.rv || b.t, b]));
  if (first.books.length >= 100) {
    const jobs = [
      'date_added',
      'title',
      'author',
      'rating',
      'num_pages',
      'avg_rating',
      'year_pub',
      'date_read',
    ]
      .flatMap((s) => [
        [s, 'a'],
        [s, 'd'],
      ])
      .filter((j) => shelf != 'read' || j.join() != 'date_read,d');
    let dry = 0;
    await Promise.all(
      [0, 1].map(async () => {
        for (let j; dry < 5 && (j = jobs.shift()); ) {
          const was = seen.size;
          try {
            (await one(...j)).books.forEach((b) => {
              const k = b.rv || b.t;
              seen.has(k) || seen.set(k, b);
            });
            dry = seen.size > was ? 0 : dry + 1;
          } catch {}
          tell(seen.size);
        }
      }),
    );
  }
  return { ...first, books: [...seen.values()], part: seen.size > 300 };
}
// genres: the ones already worked out for Shivani's books, and authors who only ever write one kind
let known;
async function genres(books) {
  known ??= (async () => {
    const d = await (await fetch(`data/${HOME}.json`)).json(),
      id = {},
      au = {};
    d.books.forEach((b) => {
      if (!b.g) return;
      if (b.i) id[b.i] = b.g;
      id[b.t + '|' + b.a] = b.g;
      au[b.a] = au[b.a] && au[b.a] != b.g ? '-' : b.g;
    });
    return { id, au };
  })();
  const { id, au } = await known;
  books.forEach((b) => {
    const g = id[b.i] || id[b.t + '|' + b.a] || au[b.a];
    b.g = g && g != '-' ? g : '';
  });
  return books.filter((b) => b.g).length < books.length * 0.6;
}
// years and page counts, from the file that Goodreads' Export Library makes
function csv(s) {
  const R = [];
  let r = [],
    c = '',
    q = false;
  for (let i = 0; i < s.length; i++) {
    const x = s[i];
    if (q) {
      if (x == '"') {
        if (s[i + 1] == '"') {
          c += '"';
          i++;
        } else q = false;
      } else c += x;
    } else if (x == '"') q = true;
    else if (x == ',') {
      r.push(c);
      c = '';
    } else if (x == '\n' || x == '\r') {
      if (x == '\r' && s[i + 1] == '\n') i++;
      r.push(c);
      c = '';
      if (r.length > 1) R.push(r);
      r = [];
    } else c += x;
  }
  r.push(c);
  if (r.length > 1) R.push(r);
  return R;
}
function library(text) {
  const [h, ...R] = csv(text.replace(/^\uFEFF/, '')),
    at = (n) => h.indexOf(n);
  if (!h || at('Book Id') < 0 || at('Exclusive Shelf') < 0 || at('Date Read') < 0) return null;
  return R.map((r) => ({
    i: (r[at('Book Id')] || '').replace(/\D/g, ''),
    t: tidy(r[at('Title')]),
    a: tidy(r[at('Author')]),
    r: +r[at('My Rating')] || 0,
    s: r[at('Exclusive Shelf')],
    p: +r[at('Number of Pages')] || 0,
    v: +r[at('Average Rating')] || 0,
    d: (r[at('Date Read')] || '').replace(/\D/g, '').slice(0, 8),
  })).filter((b) => b.t);
}
function addYears(g, rows) {
  const by = new Map(g.books.filter((b) => b.i).map((b) => [b.i, b])),
    nt = (b) => (b.t + b.a).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''),
    bt = new Map(g.books.map((b) => [nt(b), b]));
  rows.forEach((x) => {
    let b = by.get(x.i) || bt.get(nt(x));
    if (!b) {
      if (!['read', 'currently-reading', 'to-read'].includes(x.s)) return;
      b = { i: x.i, t: x.t, a: x.a, s: x.s, r: x.r, u: '' };
      g.books.push(b);
    }
    b.p = x.p;
    b.v = x.v;
    b.d = x.d;
    b.y = b.s == 'read' && x.d.length >= 4 ? [+x.d.slice(0, 4)] : [];
  });
  const o = { read: 0 };
  g.books = g.books
    .map((b, n) => [b, n])
    .sort(([a, m], [b, n]) =>
      a.s == 'read' && b.s == 'read'
        ? (b.d || '').localeCompare(a.d || '') || m - n
        : (a.s in o ? 0 : 1) - (b.s in o ? 0 : 1) || m - n,
    )
    .map((x) => x[0]);
  g.facts = {};
  for (let y = NOW - 9; y <= NOW; y++) {
    const l = g.books.map((b, n) => ({ ...b, n })).filter((b) => b.y?.includes(y)),
      w = l.filter((b) => b.p).sort((a, b) => a.p - b.p),
      v = l.filter((b) => b.v).sort((a, b) => b.v - a.v)[0],
      f = (g.facts[y] = { n: l.length });
    if (w.length) {
      f.pages = w.reduce((s, b) => s + b.p, 0);
      f.avg = Math.round(f.pages / w.length);
      f.short = w[0].n;
      f.shortp = w[0].p;
      f.long = w.at(-1).n;
      f.longp = w.at(-1).p;
    }
    if (v) {
      f.best = v.n;
      f.bestn = v.v;
    }
  }
  g.nodates = !g.books.some((b) => b.y?.some((y) => y > NOW - 10));
}
// showing, keeping and leaving a visitor's shelf
const keep = (g) => {
    store.set('guestShelf', JSON.stringify(g));
  },
  parse = (k) => {
    try {
      return JSON.parse(store.get(k) || 'null');
    } catch {
      return null;
    }
  };
function showGuest(g) {
  D = g;
  B = g.books.map((b, n) => ({
    t: '',
    a: '',
    g: '',
    ...b,
    y: b.y || [],
    r: +b.r || 0,
    n,
    k: hash(b.t + b.a),
  }));
  filt = null;
  q = '';
  document.title = `${g.name ? g.name + '’s' : 'My'} virtual bookshelf`;
  $('rf').hidden = !g.id;
  $('hm').hidden = false;
  draw();
  dye(g);
}
// spines take their colour from the cover
async function dye(g) {
  const l = B.filter((b) => b.u && !b.h);
  let n = 0;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 24;
  const x = c.getContext('2d', { willReadFrequently: true });
  await Promise.all(
    [...Array(6)].map(async () => {
      for (let b; D == g && (b = l.shift()); )
        try {
          const i = new Image();
          i.crossOrigin = 'anonymous';
          i.src = b.u.replace('_SY300_', '_SY75_');
          await i.decode();
          x.drawImage(i, 0, 0, 16, 24);
          const p = x.getImageData(0, 0, 16, 24).data,
            H = {};
          for (let j = 0; j < p.length; j += 4) {
            const k = (p[j] >> 5) * 64 + (p[j + 1] >> 5) * 8 + (p[j + 2] >> 5),
              h = (H[k] ??= [0, 0, 0, 0]);
            h[0]++;
            h[1] += p[j];
            h[2] += p[j + 1];
            h[3] += p[j + 2];
          }
          const [, r, q, s] = Object.values(H)
            .map(([m, r, q, s]) => {
              r /= m;
              q /= m;
              s /= m;
              const M = Math.max(r, q, s),
                d = M - Math.min(r, q, s);
              return [m * (0.35 + (d / 255) * 1.6) * (M > 235 && d < 25 ? 0.4 : 1), r, q, s];
            })
            .sort((a, b) => b[0] - a[0])[0];
          b.h = g.books[b.n].h =
            '#' + [r, q, s].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
          n++;
          document.querySelectorAll(`#case [data-n="${b.n}"]`).forEach((e) => {
            e.style.setProperty('--c', col(b));
            e.style.setProperty('--k', ink(b));
            if (e.matches('.txt')) e.style.color = ink(b);
          });
        } catch {}
    }),
  );
  if (n && D == g) keep(g);
}
document.addEventListener(
  'error',
  (e) => {
    if (e.target.matches?.('.cv img')) e.target.remove();
  },
  true,
);
let busy = false;
async function visit(id, quiet) {
  if (busy) return;
  busy = true;
  $('rf').disabled = true;
  const say2 = (t) => quiet || say(t);
  say2('Asking Goodreads for those shelves…');
  try {
    const tell = (n) => say2(`Reading the shelves… ${fmt(n)} books so far.`),
      none = { books: [], name: '' },
      rd = await shelfOf(id, 'read', tell),
      [now, want] = await Promise.all(
        ['currently-reading', 'to-read'].map((s) => shelfOf(id, s, () => {}).catch(() => none)),
      );
    const books = [...rd.books, ...now.books, ...want.books];
    if (!rd.ok || !books.length)
      return say2(
        'Goodreads did not share any books for that profile. It may be private, empty or mistyped. The file from Export Library works too.',
      );
    const old = parse('guestShelf'),
      hue = old?.id == id ? new Map(old.books.map((b) => [b.rv || b.i, b.h])) : new Map();
    books.forEach((b) => {
      const h = hue.get(b.rv || b.i);
      if (h) b.h = h;
    });
    const g = {
        id,
        name: rd.name || now.name || want.name,
        at: Date.now(),
        facts: {},
        nodates: true,
        part: rd.part || want.part,
        books,
      },
      rows = parse('guestYears');
    if (rows && old && (old.id == id || !old.id)) addYears(g, rows);
    else store.set('guestYears', null);
    g.nogenres = await genres(g.books);
    keep(g);
    store.set('shelfProfile', 'guest');
    if (!quiet) {
      tab = 'year';
      yr = NOW;
      arr = 'genre';
    }
    showGuest(g);
    if (!quiet) {
      box(false);
      say(
        g.part
          ? `Here is ${g.name || 'your'}${g.name ? '’s' : ''} shelf. Goodreads only hands out big shelves in pieces, so a few books may be missing.`
          : '',
      );
    }
  } catch (e) {
    say2(
      'Goodreads did not answer. An ad or tracker blocker may be stopping it, or Goodreads may be busy. Try again in a moment.',
    );
  } finally {
    busy = false;
    $('rf').disabled = false;
  }
}
$('cp').insertAdjacentHTML('afterend', `<button id="hm" hidden>Back to ${ME}’s shelf</button>`);
$('hm').onclick = () => {
  ['guestShelf', 'guestYears', 'shelfProfile'].forEach((k) => store.set(k, null));
  say('');
  box(false);
  tab = 'year';
  yr = NOW;
  arr = 'genre';
  $('rf').hidden = $('hm').hidden = true;
  use(HOME)
    .then(() => {
      document.title = `${ME}’s virtual bookshelf`;
    })
    .catch(() => location.reload());
};
$('rf').onclick = async () => {
  if (D.id) {
    await visit(D.id);
  }
};
$('load').insertAdjacentHTML(
  'beforeend',
  `<p class="note">Your shelf shows only in this browser. Your Goodreads profile has to be public.</p><div id="more"><label for="csv">Optional: add your years and page counts</label><p class="note">On a computer, open <a href="${GR}/review/import" target="_blank" rel="noopener">Goodreads’ Export Library</a>, press Export Library, then choose the file it makes. The file never leaves your browser.</p><input id="csv" type="file" accept=".csv,text/csv"></div>`,
);
$('load').onsubmit = (e) => {
  e.preventDefault();
  const v = $('link').value.trim(),
    m =
      v.match(
        /goodreads\.com\/(?:[a-z]{2}\/)?(?:user\/show|review\/list|user\/year_in_books\/\d+)\/(\d{1,12})/i,
      ) || v.match(/^(\d{1,12})$/);
  if (!m)
    return say(
      'Paste a link like https://www.goodreads.com/user/show/12345. You find it on your Goodreads profile page.',
    );
  if (m[1] == HOME) return $('hm').onclick();
  visit(m[1]);
};
$('csv').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let rows;
  try {
    rows = library(await f.text());
  } catch {}
  if (!rows?.length)
    return say(
      'That does not look like the file from Goodreads’ Export Library. It is usually called goodreads_library_export.csv.',
    );
  const g =
    store.get('shelfProfile') != 'guest'
      ? { id: '', name: '', at: Date.now(), facts: {}, books: [] }
      : structuredClone(D);
  addYears(g, rows);
  g.nogenres = await genres(g.books);
  store.set('guestYears', JSON.stringify(rows));
  keep(g);
  store.set('shelfProfile', 'guest');
  tab = 'year';
  yr = NOW;
  box(false);
  showGuest(g);
  say(
    g.nodates
      ? 'That file has no reading dates from the past ten years, so the years stay hidden.'
      : g.id
        ? 'Your years and page counts are in.'
        : 'Your books are in. Paste your profile link under Change profile to add the covers.',
  );
};
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-more]')) {
    box(true);
    $('load').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    $('csv').focus({ preventScroll: true });
  }
});
async function boot() {
  const g = store.get('shelfProfile') == 'guest' && parse('guestShelf');
  if (!g?.books?.length) return use(HOME);
  showGuest(g);
  if (g.id && Date.now() - g.at > 864e5) visit(g.id, true);
}
