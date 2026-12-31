// The five cats: looking around, blinking, tail flicks and speech bubbles.

const cat = (id, cls, name, n = 6) =>
  `<button class="cat ${cls}" data-cat="${id}" aria-label="${name}" style="--n:${n}">${[...Array(n)].map((_, i) => `<i style="background-image:url(images/cats/${id}.webp);background-position:${n > 1 ? (i * 100) / (n - 1) : 0}% 0"${i == (n > 5 ? 2 : 0) ? ' class="on"' : ''}></i>`).join('')}</button>`;
$('top').innerHTML =
  cat('tuxedo', 'hang', 'Maxwell, a black and white tuxedo cat', 8) +
  cat('tortie', 'sitT', 'Maya, a tortoiseshell cat') +
  cat('cream', 'loaf', 'Rooh, a pale orange cat');
const greyCat = () => cat('grey', 'sit', 'Moh, a grey and white tuxedo cat', 8),
  napCat = () => cat('stache', 'nap', 'Marie, a black and white cat with a moustache, asleep', 4),
  GREY = () => `<div class="slot end">${greyCat()}</div>`,
  NAP = () => `<div class="slot end">${napCat()}</div>`;
const pose = (c, f) => {
  if (c.f === f) return;
  c.f = f;
  [...c.children].forEach((x, i) => x.classList.toggle('on', i == f));
};
const blink = (c, ms = 150) => {
  if (c.children.length < 6 || c.shut) return;
  const f = c.f ?? 2;
  c.shut = true;
  pose(c, 5);
  setTimeout(() => {
    c.shut = false;
    pose(c, c.want ?? f);
  }, ms);
};
// the sleeper opens an eye, has a long stretch and settles again
const peek = (c) => {
  if (c.busy) return;
  pose(c, 1);
  clearTimeout(c.z);
  c.z = setTimeout(() => {
    if (calm) return pose(c, 0);
    c.busy = true;
    [
      [2, 0],
      [3, 230],
      [2, 1500],
      [0, 1740],
    ].forEach(([f, t]) =>
      setTimeout(() => {
        pose(c, f);
        if (!f) c.busy = false;
      }, t),
    );
  }, 2300);
};
// now and then a tail flicks, whichever way the head is turned
const flick = () => {
  if (calm || document.hidden) return;
  const l = [...document.querySelectorAll('[data-cat=tuxedo],[data-cat=grey]')].filter((c) => {
      const r = c.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    }),
    c = l[(Math.random() * l.length) | 0];
  if (!c) return;
  const q = c.dataset.cat == 'grey' ? [6, 7, 7, 6] : [6, 0, 7, 0, 6, 0];
  q.push(0);
  q.forEach((f, i) =>
    setTimeout(() => {
      c.classList.toggle('flick', !!f);
      [6, 7].forEach((k) => c.children[k]?.classList.toggle('tl', k == f));
    }, i * 190),
  );
};
setInterval(flick, 5200);
let ptr = null,
  tick = 0;
const watch = () => {
  tick = 0;
  if (!ptr) return;
  document.querySelectorAll('.cat').forEach((c) => {
    if (c.children.length < 6) return;
    const r = c.getBoundingClientRect(),
      dx =
        ptr[0] -
        (r.left + r.width * (c.classList.contains('hang') || c.classList.contains('loaf') ? 0.24 : 0.42)),
      a = dx / (140 + Math.abs(ptr[1] - r.top - r.height * 0.3) * 0.55);
    c.want = a < -1.1 ? 0 : a < -0.35 ? 1 : a < 0.35 ? 2 : a < 1.1 ? 3 : 4;
    if (!c.shut) pose(c, c.want);
  });
};
if (!calm) {
  addEventListener(
    'pointermove',
    (e) => {
      ptr = [e.clientX, e.clientY];
      tick ||= requestAnimationFrame(watch);
    },
    { passive: true },
  );
  setInterval(() => {
    const a = [...document.querySelectorAll('.cat')].filter((c) => c.children.length > 5);
    const c = a[(Math.random() * a.length) | 0];
    if (c) blink(c);
  }, 1700);
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('.cat');
  if (!c) return;
  if (c.children.length < 6) peek(c);
  else blink(c, 900);
});
// each cat introduces itself on hover, tap or keyboard focus
const WHO = {
  tuxedo: [
    'Maxwell',
    'I’m a smart cookie: no door can stop me, especially if there are chicken hearts on the other side. I love my dad, JMC. He’s my best friend!',
  ],
  tortie: [
    'Maya',
    'I’m a spicy baby who chirps loudly when I see my humans, or at 3am when I’m hungry. I live for attention, playtime, and bossing Rooh around.',
  ],
  cream: [
    'Rooh',
    'I’m the baby of the family and an absolute snuggle bug. I’ll play with everyone and everything, and I get pretty fussy if I can’t. My favorite pastimes? Tearing up any paper I find, biting shoes, and dragging them to my under-bed stash.',
  ],
  grey: [
    'Moh',
    'I’m the sweetest boy you’ll ever find: very quiet, very chill, and always next to my humans. I’m a total mama’s boy, and she’s my favorite place to sleep. But open any can, especially wet food, and I get pretty chirpy! I also paw the floor whenever I drink water.',
  ],
  stache: [
    'Marie',
    'I’m the prettiest princess with the most beautiful eyes. I give my humans bonks and love hanging out near them. Aggressive booty pets are my favorite, and when I’m excited I bunny hop across my home. Fresh water lying around? I can’t resist. I must drink it all!',
  ],
};
let talker = null,
  tz = 0;
const hush = () => {
    clearTimeout(tz);
    talker = null;
    $('chat').hidden = true;
  },
  talk = (c) => {
    const w = WHO[c.dataset.cat];
    if (!w || $('paw')) return;
    clearTimeout(tz);
    if (talker == c) return;
    talker = c;
    const e = $('chat');
    e.innerHTML = `<b>Hi, I’m ${w[0]}!</b>${w[1]}`;
    e.hidden = false;
    // above the cat when the whole bubble fits there, otherwise below, and always inside the window
    const r = c.getBoundingClientRect(),
      W = document.documentElement.clientWidth,
      x = r.left + r.width * ({ tuxedo: 0.27, cream: 0.27, stache: 0.3 }[c.dataset.cat] || 0.42),
      w0 = e.offsetWidth,
      h = e.offsetHeight,
      up = r.top - h - 14 >= 6,
      dn = r.bottom + h + 14 <= innerHeight - 6 || (!up && r.top < innerHeight - r.bottom),
      l = Math.min(W - w0 - 10, Math.max(10, x - w0 * 0.4));
    let t = up
      ? r.top - h - 10
      : dn
        ? r.top + r.height * (c.matches('.hang,.loaf') ? 0.86 : 1) + 12
        : Math.max(6, r.top - h - 10);
    if (!up) t = Math.max(6, Math.min(t, innerHeight - h - 8));
    e.className = up ? 'up' : 'dn';
    e.style.cssText = `left:${l + scrollX}px;top:${t + scrollY}px;--x:${Math.min(w0 - 26, Math.max(26, x - l))}px`;
  };
document.addEventListener('pointerover', (e) => {
  if (e.pointerType != 'mouse') return;
  const c = e.target.closest?.('.cat');
  if (c && c != talker) {
    clearTimeout(tz);
    tz = setTimeout(() => c.isConnected && talk(c), 140);
  } else if (c) clearTimeout(tz);
  else {
    clearTimeout(tz);
    if (talker) tz = setTimeout(hush, 260);
  }
});
document.addEventListener('click', (e) => {
  const c = e.target.closest('.cat');
  c ? talk(c) : hush();
});
document.addEventListener('focusin', (e) => {
  const c = e.target.closest?.('.cat');
  if (c?.matches(':focus-visible')) talk(c);
  else if (!c) hush();
});
addEventListener('keydown', (e) => {
  if (e.key == 'Escape') hush();
});
addEventListener('resize', hush);
