// Moh picks the next book.

function choose() {
  const l = [...$('wall').querySelectorAll('[data-n]')];
  if (!l.length || $('paw')) return;
  const e = l[(Math.random() * l.length) | 0],
    b = B[e.dataset.n],
    s = e.parentElement,
    home = document.querySelector('.case .sit');
  // the room dims, the book lights up, and the grey and white cat stands on it and waves
  e.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  s.classList.add('pick');
  document.body.classList.add('picking');
  if (home) home.style.visibility = 'hidden';
  s.insertAdjacentHTML(
    'beforeend',
    `<div id="paw" role="status"><p>This one!</p>${cat('wave', '', 'Moh, waving', 3)}</div>`,
  );
  const w = $('paw'),
    c = w.querySelector('.cat'),
    W = w.offsetWidth,
    r = s.getBoundingClientRect(),
    x = r.left + r.width / 2 - W / 2,
    fix = Math.min(innerWidth - W - 10 - x, Math.max(10 - x, 0));
  w.style.left = r.width / 2 - W / 2 + fix + 'px';
  w.style.bottom = 18 + e.offsetHeight * 1.22 + 'px';
  let t = [];
  const end = () => {
      t.forEach(clearTimeout);
      removeEventListener('click', skip, true);
      removeEventListener('keydown', skip, true);
      $('paw')?.remove();
      s.classList.remove('pick');
      document.body.classList.remove('picking');
      if (home) home.style.visibility = '';
      if (s.isConnected) openBook(b, 'Moh chose this one.');
    },
    skip = (v) => {
      if (v.type == 'keydown' && !['Escape', 'Enter', ' '].includes(v.key)) return;
      v.preventDefault();
      v.stopPropagation();
      end();
    };
  if (calm) pose(c, 1);
  else
    [1100, 1300, 1520, 1740, 1960, 2180, 2400, 2620, 2840].forEach((d, i) =>
      t.push(setTimeout(() => pose(c, 1 + (i % 2)), d)),
    );
  t.push(setTimeout(end, calm ? 2200 : 3700));
  setTimeout(() => {
    if ($('paw') == w) {
      addEventListener('click', skip, true);
      addEventListener('keydown', skip, true);
    }
  }, 300);
}
