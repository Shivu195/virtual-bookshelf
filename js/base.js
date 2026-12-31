// Small helpers and the state every other file shares.

const $ = (i) => document.getElementById(i),
  esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  fmt = (n) => Number(n).toLocaleString(),
  pl = (n, w) => `${fmt(n)} ${w}${n == 1 ? '' : 's'}`;
const TASK = '',
  CONN = '',
  NOW = new Date().getFullYear(),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const hash = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h ^ (h >>> 13)) >>> 0;
};
const CLOTH = [
  '#a8332a',
  '#c96f28',
  '#d9a92f',
  '#2f7d5b',
  '#1e6f86',
  '#2746b8',
  '#6a3d9a',
  '#b94a75',
  '#8a5a3c',
  '#33283a',
];
let D = null,
  B = [],
  P = [],
  tab = 'year',
  yr = NOW,
  q = '',
  arr = 'genre',
  mode = 'covers',
  tmode = 'spines',
  filt = null;
const store = {
  get: (k) => {
    try {
      return localStorage[k];
    } catch {}
  },
  set: (k, v) => {
    try {
      v == null ? delete localStorage[k] : (localStorage[k] = v);
    } catch {}
  },
};
