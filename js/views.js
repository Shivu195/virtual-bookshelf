// The four tabs and the reading journal.

const VIEWS = {
  year: () => (D?.nodates ? 'Latest reads' : String(yr)),
  ten: () => 'Past 10 years',
  all: () => 'All books',
  want: () => 'Want to read',
};
const of = (s) => B.filter((b) => b.s == s),
  inY = (y) => B.filter((b) => b.y.includes(y)),
  NONE = 'Not sorted yet';
const SORT = {
  genre: [(b) => b.g || NONE, (a, b) => (a.g || '\uffff').localeCompare(b.g || '\uffff') || a.n - b.n],
  recent: [() => '', (a, b) => a.n - b.n],
  yr: [
    (b) => (b.y.length ? String(Math.max(...b.y)) : 'Year unknown'),
    (a, b) => Math.max(0, ...b.y) - Math.max(0, ...a.y) || a.n - b.n,
  ],
  author: [
    (b) => (last(b.a)[0] || '?').toUpperCase(),
    (a, b) => last(a.a).localeCompare(last(b.a)) || a.a.localeCompare(b.a) || a.n - b.n,
  ],
  rating: [(b) => (b.r ? pl(b.r, 'star') : 'Not rated'), (a, b) => b.r - a.r || a.n - b.n],
  colour: [() => '', (a, b) => hue(a) - hue(b)],
};
const hue = (b) => {
  const n = parseInt(raw(b).slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    l = n & 255,
    m = Math.max(r, g, l),
    d = m - Math.min(r, g, l);
  if (d < 28) return 900 + m;
  return 60 * (m == r ? ((g - l) / d + 6) % 6 : m == g ? (l - r) / d + 2 : (r - g) / d + 4);
};
const LABEL = {
  genre: 'By genre',
  recent: 'Newest first',
  yr: 'By year read',
  author: 'By author',
  rating: 'By rating',
  colour: 'By color',
};
const tog = (v) =>
  `<div class="tg" role="group" aria-label="Show as">${['covers', 'spines'].map((m) => `<button data-m="${m}" aria-pressed="${m == v}">${m == 'covers' ? 'Covers' : 'Spines'}</button>`).join('')}</div>`;
const stick = (...a) =>
  `<div class="stk">${a
    .filter((x) => +x[0])
    .map(
      ([n, t]) =>
        `<div><i class="k-${/page/.test(t) ? 'open' : /star/.test(t) ? 'star' : /author/.test(t) ? 'quill' : /genre/.test(t) ? 'genres' : 'books'}"></i><b>${typeof n == 'number' ? fmt(n) : n}</b>${t}</div>`,
    )
    .join('')}</div>`;
// the open book's pages flutter for a while, then rest
setInterval(() => $('fx').classList.toggle('rest'), 4800);
function draw() {
  hush();
  $('af').hidden = D?.id != 44118652; // only beside Shivani's own shelf
  const nm = D?.name ? D.name + '’s' : 'My';
  $('ttl').innerHTML =
    `<b style="--fit:${Math.min(1, 9 / nm.length)}">${esc(nm)}</b> <span>virtual bookshelf</span>`;
  if (D?.nodates) {
    if (tab == 'ten') tab = 'year';
    yr = NOW;
  }
  $('tabs').innerHTML = Object.keys(VIEWS)
    .filter((k) => k != 'ten' || !D?.nodates)
    .map((k) => `<button data-v="${k}" aria-current="${k == tab}">${VIEWS[k]()}</button>`)
    .join('');
  ({ year: vYear, ten: vTen, all: vAll, want: vAll })[tab]();
}
const bars = (rows, title, lab, key) => {
  const m = Math.max(1, ...rows.map((r) => r[1]));
  return rows.length
    ? `<div style="--lab:${lab}"><h3>${title}</h3>${rows.map(([k, v]) => `<button class="rw" data-f="${key}" data-k="${esc(k)}"><span>${esc(k)}</span><div style="--v:${v / m}">${fmt(v)}</div></button>`).join('')}</div>`
    : '';
};
const count = (l, f) => {
  const m = new Map();
  l.forEach((b) => {
    const k = f(b);
    if (k) m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const avg = (l) => {
  const r = l.filter((b) => b.r);
  return r.length ? (r.reduce((s, b) => s + b.r, 0) / r.length).toFixed(1) : '';
};
const fig = (v, t) => (v === '' ? '' : `<div><b class="big">${v}</b><span>${t}</span></div>`);
const book = (b, t, x) =>
  b
    ? `<div class="bk">${face(b, '104px')}<p><small>${t}</small>${esc(short(b.t))}${x ? `<small>${x}</small>` : ''}</p></div>`
    : '';
const big = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : fmt(n));
const pageBars = () =>
  bars(
    Object.keys(D.facts)
      .filter((y) => D.facts[y].pages)
      .sort()
      .map((y) => [y, D.facts[y].pages]),
    'Pages by year',
    '52px',
    'y',
  );
const series = (b) => (b.t.match(/\(([^()#]+?),? #/) || [])[1];
// the author read most that year (ties go to the better rated), and anything read before
function feature(l, again) {
  const A = count(l, (b) => b.a),
    m = A[0]?.[1] || 0,
    of = (a) => l.filter((b) => b.a == a),
    tie = A.filter((x) => x[1] == m).sort((a, b) => (+avg(of(b[0])) || 0) - (+avg(of(a[0])) || 0)),
    w = m > 1 ? of(tie[0][0]) : [],
    S = count(w, series)[0],
    st = avg(w);
  const covers = (l) => `<div class="fan">${l.map((b) => face(b, '132px')).join('')}</div>`,
    also = tie.slice(1).map((x) => x[0]);
  return (
    (w.length
      ? `<div class="feat"><div><h3>Author of the year</h3><b class="big">${esc(tie[0][0])}</b><p>${pl(m, 'book')}${S && S[1] > 1 ? `, ${S[1] == m ? (m == 2 ? 'both' : 'all') : S[1]} from ${/^the /i.test(S[0]) ? '' : 'the '}${esc(S[0])}${/series|cycle|saga|trilogy|chronicles/i.test(S[0]) ? '' : ' series'}` : ''}${st ? `. ${st} stars on average` : ''}.${also.length ? ` ${also.length > 2 ? also.length + ' other authors' : also.map(esc).join(' and ')} also had ${m}.` : ''}</p></div>${covers(w)}</div>`
      : '') +
    (again.length
      ? `<div class="feat"><div><h3>Worth reading again</h3><p>${pl(again.length, 'book')} you had already read in an earlier year.</p></div>${covers(again)}</div>`
      : '')
  );
}
const upd = () =>
  `<p class="note">From ${D.name ? esc(D.name) + '’s' : 'a'} <a href="https://www.goodreads.com/user/show/${D.id}">public Goodreads profile</a>, last updated ${new Date(D.at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}.`;
const spread = (l, r) => ($('fx').innerHTML = `<div class="pg">${l}</div><div class="pg">${r}</div>`);
function vYear() {
  if (D.nodates) return vLatest();
  const l = inY(yr),
    now = yr == NOW ? of('currently-reading') : [],
    f = D.facts[yr] || {},
    lo = Math.min(...Object.keys(D.facts).filter((y) => D.facts[y].n), NOW);
  $('tools').innerHTML =
    `<button class="btn step" id="py" aria-label="Previous year"${yr <= lo ? ' disabled' : ''}>‹</button><b class="big">${yr}</b><button class="btn step" id="ny" aria-label="Next year"${yr >= NOW ? ' disabled' : ''}>›</button>${tog(mode)}`;
  $('case').innerHTML =
    `<div class="shelf${mode == 'covers' ? ' gap' : ''}">${now.map((b, i) => slot(b, i ? '' : plate('Reading now', ''))).join('')}${l.map((b, i) => slot(b, i ? '' : plate('Finished in ' + yr, ''))).join('') || `<p class="empty">No books finished in ${yr} yet. Use the arrows to see an earlier year.</p>`}${GREY()}${NAP()}</div>`;
  rails();
  const p = D.facts[yr - 1] || {},
    pv = inY(yr - 1).length,
    diff = (a, b, w) =>
      a == b
        ? `the same number of ${w}s`
        : `${fmt(Math.abs(a - b))} ${a > b ? 'more' : 'fewer'} ${w}${Math.abs(a - b) == 1 ? '' : 's'}`;
  const days = yr == NOW ? Math.ceil((Date.now() - new Date(yr, 0, 1)) / 864e5) : yr % 4 ? 365 : 366,
    five = l.filter((b) => b.r == 5).length,
    again = l.filter((b) => b.y.some((y) => y < yr));
  spread(
    `<h2>${l.length ? `${yr} in books` : `Nothing finished in ${yr} yet`}</h2>${l.length && pv ? `<p class="lead">Compared with ${yr - 1}, that is ${diff(l.length, pv, 'book')}${f.pages && p.pages ? ` ${l.length >= pv == f.pages >= p.pages ? 'and' : 'but'} ${diff(f.pages, p.pages, 'page')}` : ''}.</p>` : ''}
${stick([l.length, l.length == 1 ? 'book' : 'books'], [f.pages, 'pages'], [avg(l), 'average stars'])}${l.length ? `<div class="figs">${fig(f.pages / days >= 1.5 ? fmt(Math.round(f.pages / days)) : '', 'pages a day')}${fig(f.avg ? fmt(f.avg) : '', 'pages in an average book')}${fig(five || '', five == 1 ? 'five-star book' : 'five-star books')}${fig(l.length > 1 ? new Set(l.map((b) => b.a)).size : '', 'different authors')}</div>` : ''}<div class="feats">${feature(l, again)}</div>${bars(
      [5, 4, 3, 2, 1].map((r) => [pl(r, 'star'), l.filter((b) => b.r == r).length]).filter(() => l.length),
      'Ratings',
      '64px',
      'r',
    )}${upd()}</p>`,
    `${bars(
      count(l, (b) => b.g),
      'Genres',
      '168px',
      'g',
    )}${pageBars()}<div class="sup">${book(B[f.long], 'Longest', f.longp && pl(f.longp, 'page'))}${l.length > 1 ? book(B[f.short], 'Shortest', f.shortp && pl(f.shortp, 'page')) + book(B[f.pop], 'Most popular', f.popn && `on ${big(f.popn)} Goodreads shelves`) + book(B[f.rare], 'Rarest find', f.raren && `on only ${big(f.raren)} Goodreads shelves`) + book(B[f.best], 'Highest rated by everyone', f.bestn && `${f.bestn.toFixed(2)} stars on Goodreads`) : ''}</div>`,
  );
}
// a visitor's shelf without reading dates: Goodreads gives the order, but not the years
function vLatest() {
  const now = of('currently-reading'),
    all = of('read'),
    l = all.slice(0, 24);
  $('tools').innerHTML = tog(mode);
  $('case').innerHTML =
    `<div class="shelf${mode == 'covers' ? ' gap' : ''}">${now.map((b, i) => slot(b, i ? '' : plate('Reading now', ''))).join('')}${l.map((b, i) => slot(b, i ? '' : plate('Latest reads', ''))).join('') || '<p class="empty">No finished books on this profile yet.</p>'}${GREY()}${NAP()}</div>`;
  rails();
  spread(
    `<h2>${D.name ? esc(D.name) + '’s reading' : 'Your reading'}</h2>${stick([all.length, all.length == 1 ? 'book' : 'books'], [new Set(all.map((b) => b.a)).size, 'authors'], [avg(all), 'average stars'])}${bars(count(all, (b) => b.a).slice(0, 10), 'Authors', '150px', 'a')}${upd()}</p>`,
    `${bars(count(all, (b) => b.g).slice(0, 12), 'Genres', '168px', 'g')}${bars(
      [5, 4, 3, 2, 1]
        .map((r) => [pl(r, 'star'), all.filter((b) => b.r == r).length])
        .filter(() => all.length),
      'Ratings',
      '64px',
      'r',
    )}<div><h3>See your years too</h3><p>This year, the past ten years and page counts need one more file from Goodreads.</p><p style="margin-top:12px"><button class="btn" data-more>Add your years</button></p></div>`,
  );
}
// the two shelf cats sit on the tallest stacks that stay under 60% of the shelf, apart from each other
function seats() {
  const P = [...document.querySelectorAll('.pile')],
    H = P.map((p) => [...p.children].reduce((h, e) => h + e.offsetHeight, 0)),
    full = Math.max(...H) + 52,
    ok = H.map((h, i) => i)
      .filter((i) => H[i] < full * 0.6)
      .sort((a, b) => H[b] - H[a] || b - a),
    a = ok[0],
    b = ok.find((i) => Math.abs(i - a) > 1) ?? ok[1];
  P[a]?.insertAdjacentHTML('beforeend', greyCat());
  P[b]?.insertAdjacentHTML('beforeend', napCat());
}
function vTen() {
  const Y = [...Array(10)].map((_, i) => NOW - 9 + i),
    all = B.filter((b) => b.y.some((y) => y >= NOW - 9)),
    un = of('read').filter((b) => !b.y.length).length,
    best = Y.reduce((a, y) => (inY(y).length > inY(a).length ? y : a), Y[0]);
  const cols = Y.map((y) => {
      const n = inY(y).length;
      return n ? `minmax(0,${n < 5 ? 0.98 : n < 15 ? 1 : 1.36}fr)` : '80px';
    }).join(' '),
    tp = Y.reduce((n, y) => n + (D.facts[y]?.pages || 0), 0);
  $('tools').innerHTML = `<span>Pick a year to open its shelf</span>${tog(tmode)}`;
  $('case').innerHTML =
    tmode == 'covers'
      ? Y.slice()
          .reverse()
          .filter((y) => inY(y).length)
          .map(
            (y, i, l) =>
              `<div class="shelf wall gap">${inY(y)
                .map((b, i) => slot(b, i ? '' : plate(String(y), pl(inY(y).length, 'book'), y), 'covers'))
                .join('')}${i == l.length - 1 ? GREY() + NAP() : ''}</div>`,
          )
          .join('')
      : `<div class="yrs" style="--cols:${cols}"><div>${Y.map(
          (y, i) =>
            `<div class="pile">${inY(y)
              .slice()
              .reverse()
              .map(
                (b) =>
                  `<button class="ly" data-n="${b.n}" title="${esc(b.t)}, ${esc(b.a)}" style="--c:${col(b)};--k:${ink(b)};--w:${91 + ((b.k >>> 4) % 10)}%;--m:${((b.k >>> 9) % 7) - 3}px"><span>${esc(short(b.t))}</span></button>`,
              )
              .join('')}</div>`,
        ).join(
          '',
        )}</div><div class="cap">${Y.map((y) => `${plate(String(y), pl(inY(y).length, 'book'), y, 'pl')}`).join('')}</div></div>`;
  if (tmode != 'covers') seats();
  rails();
  const s = document.querySelector('.yrs');
  if (s) s.scrollLeft = s.scrollWidth;
  spread(
    `<h2>${inY(best).length ? `Ten years in books` : 'No dated books yet'}</h2>${inY(best).length ? `<p class="lead">${best} was the biggest year, with ${pl(inY(best).length, 'book')}.</p>` : ''}${stick([all.length, 'books'], [tp, 'pages'], [avg(all), 'average stars'])}<div class="figs">${fig(fmt(new Set(all.map((b) => b.a)).size), 'different authors')}${fig(new Set(all.map((b) => b.g).filter(Boolean)).size, 'genres')}${fig(all.filter((b) => b.r == 5).length || '', 'five-star books')}</div>${bars(count(all, (b) => b.a).slice(0, 10), 'Authors', '150px', 'a')}${upd()} ${un ? `Another ${pl(un, 'book')} marked as read ${un == 1 ? 'has' : 'have'} no year on the profile, so ${un == 1 ? 'it is' : 'they are'} only under All books.` : ''}</p>`,
    `${bars(count(all, (b) => b.g).slice(0, 12), 'Genres', '168px', 'g')}${pageBars()}`,
  );
}
function vAll() {
  const want = tab == 'want',
    base = of(want ? 'to-read' : 'read'),
    keys = Object.keys(LABEL).filter(
      (k) =>
        (!want || !['yr', 'rating'].includes(k)) &&
        (k != 'yr' || !D.nodates) &&
        (k != 'genre' || !D.nogenres),
    );
  if (!keys.includes(arr)) arr = keys[0];
  $('tools').innerHTML =
    `${filt ? `<button class="btn" id="chip">${esc(filt.l)} ×</button>` : ''}<label class="qt find"><svg width="17" height="17" viewBox="0 0 17 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="m11 11 4.5 4.5"/></svg><input id="q" type="search" placeholder="Find" aria-label="Find a title or author" autocomplete="off"></label><div class="arrange"><button class="qt" id="ar" aria-expanded="false" aria-controls="menu">Arrange <i aria-hidden="true">▾</i></button><div id="menu" hidden><p>Arrange the books</p>${keys.map((k) => `<button data-a="${k}" aria-pressed="${k == arr}">${LABEL[k]}</button>`).join('')}<p>Show them as</p>${tog(mode)}</div></div>${want ? '<button class="btn" id="pick">Let a cat choose</button>' : ''}`;
  $('q').value = q;
  $('case').innerHTML = '<div class="shelf wall" id="wall"></div>';
  fill();
  if (want) new Image().src = 'images/cats/wave.webp';
  want
    ? spread(
        `<h2>What is waiting</h2>${stick([base.length, 'books waiting'], [new Set(base.map((b) => b.a)).size, 'authors'], [new Set(base.map((b) => b.g).filter(Boolean)).size, 'genres'])}${bars(count(base, (b) => b.a).slice(0, 14), 'Authors', '150px', 'a')}${upd()}</p>`,
        bars(
          count(base, (b) => b.g),
          'Genres',
          '168px',
          'g',
        ),
      )
    : spread(
        `<h2>Everything read</h2>${stick([base.length, 'books'], [new Set(base.map((b) => b.a)).size, 'authors'], [avg(base), 'average stars'])}${bars(
          [5, 4, 3, 2, 1].map((r) => [pl(r, 'star'), base.filter((b) => b.r == r).length]),
          'Ratings',
          '64px',
          'r',
        )}${bars(count(base, (b) => b.a).slice(0, 10), 'Authors', '150px', 'a')}${upd()}</p>`,
        bars(
          count(base, (b) => b.g),
          'Genres',
          '168px',
          'g',
        ),
      );
}
function fill() {
  const k = q.trim().toLowerCase(),
    [g, c] = SORT[arr],
    l = of(tab == 'want' ? 'to-read' : 'read')
      .filter((b) => (!k || (b.t + ' ' + b.a).toLowerCase().includes(k)) && (!filt || filt.f(b)))
      .sort(c),
    n = {};
  l.forEach((b) => (n[g(b)] = (n[g(b)] || 0) + 1));
  let p = null;
  $('wall').classList.toggle('gap', mode == 'covers');
  $('wall').innerHTML =
    (l
      .map((b) => {
        const x = g(b),
          t = x && x !== p ? plate(x, pl(n[x], 'book')) : '';
        p = x;
        return slot(b, t);
      })
      .join('') ||
      '<p class="empty">No books match. Clear the search or filter to see the whole shelf.</p>') +
    GREY() +
    NAP();
  rails();
}
const go = (t, o = {}) => {
  tab = t;
  filt = o.filt || null;
  q = '';
  if (o.yr) yr = o.yr;
  const h = {
    year: yr == NOW ? 'this-year' : 'year-' + yr,
    ten: 'ten-years',
    all: 'all-books',
    want: 'want-to-read',
  }[t];
  if (location.hash != '#' + h) history.replaceState(null, '', '#' + h);
  draw();
};
const route = () => {
  const h = location.hash.slice(1),
    m = h.match(/^year-(\d{4})$/);
  if (m) {
    tab = 'year';
    yr = Math.min(NOW, +m[1]);
  } else tab = { 'ten-years': 'ten', 'all-books': 'all', 'want-to-read': 'want' }[h] || 'year';
};
function openBook(b, why) {
  const r = [
    ['Rating', b.r ? '★'.repeat(b.r) + '☆'.repeat(5 - b.r) : ''],
    ['Read in', b.y.slice().sort().join(', ')],
    ['Genre', b.g],
    ['Shelf', { read: 'Read', 'currently-reading': 'Reading now', 'to-read': 'Want to read' }[b.s]],
  ].filter((x) => x[1]);
  $('dlg').innerHTML =
    `<div class="in"><div>${face(b, '250px', 'div')}</div><div>${why ? `<p style="color:var(--soft);margin-bottom:6px">${why}</p>` : ''}<h2 id="dt">${esc(b.t)}</h2><p style="margin-top:6px">${esc(b.a)}</p><dl>${r.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="row"><button class="btn" id="dx">Close</button><a href="${/^\d+$/.test(b.i || '') ? 'https://www.goodreads.com/book/show/' + b.i : 'https://www.goodreads.com/search?q=' + encodeURIComponent(b.t + ' ' + b.a)}">See it on Goodreads</a></div></div></div>`;
  $('dlg').showModal();
  $('dx').onclick = () => $('dlg').close();
}
