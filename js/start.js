// Clicks, search, and starting the page.

// --- events
$('tabs').onclick = (e) => {
  const b = e.target.closest('[data-v]');
  if (b) {
    go(b.dataset.v, b.dataset.v == 'year' ? { yr: tab == 'year' ? NOW : yr } : {});
    $('tabs').querySelector('[aria-current=true]').focus();
  }
};
$('tools').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id == 'ar') menu($('menu').hidden);
  else if (b.dataset.a) {
    arr = b.dataset.a;
    $('menu')
      .querySelectorAll('[data-a]')
      .forEach((e) => e.setAttribute('aria-pressed', e == b));
    fill();
    menu(false);
    $('ar').focus();
  } else if (b.id == 'py' || b.id == 'ny') {
    const i = b.id;
    go('year', { yr: yr + (i == 'py' ? -1 : 1) });
    $(i).focus();
  } else if (b.id == 'chip') {
    filt = null;
    draw();
  } else if (b.id == 'pick') choose();
  else if (b.dataset.m) {
    const m = b.dataset.m;
    if (tab == 'ten') {
      tmode = m;
      store.set('shelfTen', m);
    } else {
      mode = m;
      store.set('shelfMode', m);
    }
    if ($('q')) {
      const k = q;
      draw();
      $('q').value = k;
    } else draw();
    ($('ar') || $('tools').querySelector(`[data-m=${m}]`)).focus();
  }
};
const menu = (o) => {
  const m = $('menu');
  if (m && m.hidden == o) {
    m.hidden = !o;
    $('ar').setAttribute('aria-expanded', o);
  }
};
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.arrange')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && $('menu') && !$('menu').hidden) {
    menu(false);
    $('ar').focus();
  }
});
$('tools').oninput = (e) => {
  if (e.target.id == 'q') {
    q = e.target.value;
    fill();
  }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-n]');
  if (b && !b.closest('dialog')) return openBook(B[b.dataset.n]);
  const y = e.target.closest('[data-y]');
  if (y) {
    go('year', { yr: +y.dataset.y });
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    return;
  }
  const r = e.target.closest('.rw');
  if (r) {
    const k = r.dataset.k,
      t = r.dataset.f,
      y = tab == 'year' && !D.nodates ? yr : 0,
      ten = tab == 'ten';
    if (t == 'y') {
      go('year', { yr: +k });
      scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      return;
    }
    go(tab == 'want' ? 'want' : 'all', {
      filt: {
        l: k + (y ? ' in ' + y : ten ? ' since ' + (NOW - 9) : ''),
        f: (b) =>
          (t == 'g' ? b.g == k : t == 'a' ? b.a == k : b.r == parseInt(k)) &&
          (!y || b.y.includes(y)) &&
          (!ten || b.y.some((v) => v >= NOW - 9)),
      },
    });
    $('tabs').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }
});
document.addEventListener('pointerover', (e) => {
  const c = e.target.closest?.('.nap');
  if (c) peek(c);
});
$('dlg').onclick = (e) => {
  if (e.target == $('dlg')) $('dlg').close();
};
addEventListener('hashchange', () => {
  route();
  if (D) draw();
});
async function start(d) {
  mode = store.get('shelfMode') == 'spines' ? 'spines' : 'covers';
  tmode = store.get('shelfTen') == 'covers' ? 'covers' : 'spines';
  route();
  if (d?.tab) {
    tab = d.tab;
    yr = d.yr;
    q = d.q;
    arr = d.arr;
    $('link').value = d.link || '';
  }
  try {
    P = await (await fetch('data/profiles.json', { cache: 'no-cache' })).json();
    const [w, at] = (store.get('shelfWanted') || '').split(' '),
      has = (i) => P.some((p) => p.id == i);
    let id = has(store.get('shelfProfile')) ? store.get('shelfProfile') : P[0].id;
    if (w && has(w)) {
      id = w;
      store.set('shelfWanted', null);
    } else if (w) {
      if (Date.now() - at < 18e5)
        say('Claude is still reading the profile you asked for. This page reloads when it is ready.');
      else {
        store.set('shelfWanted', null);
        say('The last profile you asked for did not load. It may be private.');
      }
    }
    const k = q;
    await boot();
    if (k && $('q')) {
      q = k;
      $('q').value = k;
      fill();
    }
  } catch {
    $('case').innerHTML =
      '<div class="shelf"><p class="empty">The books did not load. Reload the page to try again.</p></div>';
  }
}
window.claude?.hot?.snapshot?.(() => ({ tab, yr, q, arr, link: $('link').value }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
