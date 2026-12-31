// Book covers, spines and shelf labels.

const short = (t) => t.replace(/\s*\([^()]*\)\s*$/, '').split(/: /)[0],
  last = (a) => a.trim().split(/\s+/).pop() || '';
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
};
const raw = (b) => (/^#[0-9a-f]{6}$/i.test(b.h || '') ? b.h : CLOTH[b.k % CLOTH.length]),
  // bright covers become dyed cloth on the spine
  MUTE = {},
  col = (b) =>
    (MUTE[raw(b)] ??= ((h) => {
      const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255),
        M = Math.max(...c),
        m = Math.min(...c),
        l = (M + m) / 2,
        k = M - m,
        s = k ? k / (1 - Math.abs(2 * l - 1)) : 0,
        f = s > 0.12 ? Math.min(0.46, s * 0.72) / s : 1,
        L = Math.min(0.84, Math.max(0.17, l)),
        q = (1 - Math.abs(2 * L - 1)) / (1 - Math.abs(2 * l - 1) || 1);
      return (
        '#' +
        c
          .map((v) =>
            Math.round(255 * Math.min(1, Math.max(0, L + (v - l) * f * q)))
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
      );
    })(raw(b))),
  ink = (b) => (lum(col(b)) > 140 ? '#1c0d08' : '#fff8ee');
const face = (b, h, el = 'button') => {
  const a = `aria-label="${esc(b.t)} by ${esc(b.a)}" title="${esc(b.t)}"`,
    d = el == 'button' ? `data-n="${b.n}" ${a}` : 'aria-hidden="true"';
  if (!b.c)
    return `<${el} class="cv txt" ${d} style="--c:${col(b)};color:${ink(b)};height:${h};width:calc(${h}*.67)"><b>${esc(short(b.t))}</b><span>${esc(b.a)}</span>${b.u ? `<img src="${esc(b.u)}" alt="" loading="lazy">` : ''}</${el}>`;
  const [s, x, y, w] = b.c.map(Number);
  return `<${el} class="cv" ${d} style="--c:${col(b)};--z:calc(${h}/264);height:${h};width:calc(var(--z)*${w});background-image:url(images/covers/${D.id}-${s}.webp);background-size:calc(var(--z)*1800) calc(var(--z)*2112);background-position:calc(var(--z)*-${x}) calc(var(--z)*-${y})"></${el}>`;
};
const spine = (b) =>
  `<button class="sp f${b.k % 3}" data-n="${b.n}" aria-label="${esc(b.t)} by ${esc(b.a)}" title="${esc(b.t)}, ${esc(b.a)}" style="--c:${col(b)};--k:${ink(b)};--w:${22 + ((b.k >>> 3) % 17)}px;--t:calc(var(--ch) - ${(b.k >>> 7) % 26}px)"><span>${esc(short(b.t))}</span></button>`;
// shelf labels: engraved brass plates
const plate = (big, small, y, c = 'pl tag') =>
  `<${y ? `button data-y="${y}" aria-label="Open ${y}"` : 'div'} class="${c}"><span><b>${esc(big)}</b>${small}</span></${y ? 'button' : 'div'}>`;
const slot = (b, tag = '', m = mode) =>
  `<div class="slot">${tag}${m == 'spines' ? spine(b) : face(b, 'var(--ch)')}</div>`;
// give a plate the length it needs: a short group gets a little space after it, and one that starts too near the end moves down a shelf
// every book in the ten-year stacks is equally thick, so the tallest stack is the year with the most books; long titles get smaller type
function thick() {
  document.querySelectorAll('.ly span').forEach((e) => {
    e.style.fontSize = '';
    for (let f = 13; f >= 9.5 && e.offsetHeight > 28; f -= 0.5) e.style.fontSize = f + 'px';
  });
}
function rails() {
  thick();
  document.querySelectorAll('.br').forEach((e) => e.remove());
  document.querySelectorAll('.shelf').forEach((h) => {
    const S = [...h.querySelectorAll('.slot:not(.end)')];
    S.forEach((e) => (e.style.marginRight = ''));
    const T = S.map((e, i) => (e.querySelector('.tag') ? i : -1)).filter((i) => i >= 0),
      end = h.offsetLeft + h.clientWidth - parseFloat(getComputedStyle(h).paddingRight);
    T.forEach((i, k) => {
      const a = S[i],
        z = S[(T[k + 1] ?? S.length) - 1],
        w = a.querySelector('.tag').offsetWidth + 8;
      if (a.offsetLeft + w > end && i) a.insertAdjacentHTML('beforebegin', '<i class="br"></i>');
      if (z.offsetTop == a.offsetTop && k < T.length - 1) {
        const g = z.offsetLeft + z.offsetWidth - a.offsetLeft;
        if (g < w) z.style.marginRight = w - g + 'px';
      }
    });
  });
}
let vw = innerWidth;
addEventListener('resize', () => {
  if (innerWidth != vw) {
    vw = innerWidth;
    rails();
  }
});
document.fonts?.ready.then(rails);
document.fonts?.addEventListener?.('loadingdone', rails);
