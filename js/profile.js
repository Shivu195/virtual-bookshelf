// Loading a shelf and showing messages.

const say = (t) => ($('st').textContent = t);
const NICK = { 44118652: 'Shivani' }; // the name to show, whatever the Goodreads profile says
async function use(id) {
  const r = await fetch(`data/${id}.json`, { cache: 'no-cache' });
  if (!r.ok) throw Error();
  const d = await r.json();
  d.name = NICK[id] || d.name;
  D = d;
  B = d.books.map((b, n) => ({
    t: '',
    a: '',
    ...b,
    y: (b.y || []).map(Number),
    r: +b.r || 0,
    g: b.g || '',
    n,
    k: hash((b.t || '') + (b.a || '')),
  }));
  store.set('shelfProfile', id);
  filt = null;
  q = '';
  draw();
}
const box = (o) => {
  $('load').hidden = !o;
  $('cp').setAttribute('aria-expanded', o);
  if (o) $('link').focus();
};
$('cp').onclick = () => box($('load').hidden);
$('load').onsubmit = async (e) => {
  e.preventDefault();
  const v = $('link').value.trim(),
    m =
      v.match(/goodreads\.com\/(?:user\/show|review\/list|user\/year_in_books\/\d+)\/(\d{1,12})/i) ||
      v.match(/^(\d{1,12})$/);
  if (!m)
    return say(
      'Paste a link like https://www.goodreads.com/user/show/12345. You find it on the Goodreads profile page.',
    );
  const id = m[1];
  if (P.some((p) => p.id == id)) {
    say('');
    box(false);
    yr = NOW;
    tab = 'year';
    return use(id)
      .then(fresh)
      .catch(() => say('That shelf did not open. Try again in a moment.'));
  }
  say('Asking Claude to read that profile…');
  if (await ask(id, 'New profiles can only be loaded'))
    (store.set('shelfWanted', id + ' ' + Date.now()),
      say(
        'Claude is reading that profile’s shelves and covers. It takes a few minutes, and this page then reloads with the books.',
      ));
};
async function ask(id, only) {
  try {
    const mcp = await Promise.race([window.claude?.use?.('mcp'), new Promise((r) => setTimeout(r, 15000))]);
    if (!mcp) {
      say(only + ' by the owner of this page, signed in to Claude.');
      return false;
    }
    await mcp.callTool(CONN, 'fire_trigger', { trigger_id: TASK, text: `Goodreads user id: ${id}` });
    return true;
  } catch (x) {
    say(
      x?.code == 'not_granted' || x?.code == 'consent_denied'
        ? 'Claude needs your permission to read Goodreads. Press the button again to allow it.'
        : 'That request did not go through. Check that the Claude Code Remote connector is on, then try again.',
    );
    return false;
  }
}
// refresh: the task republishes the data with a new time, and the page reloads on its own
$('rf').onclick = async () => {
  $('rf').disabled = true;
  say('Asking Claude to check Goodreads…');
  const t = Date.now();
  if (await ask(D.id, 'The shelf can only be refreshed')) {
    store.set('shelfRefresh', D.id + ' ' + t);
    fresh();
  } else $('rf').disabled = false;
};
let rt = 0;
function fresh() {
  clearTimeout(rt);
  const [id, t] = (store.get('shelfRefresh') || '').split(' ');
  $('rf').hidden = false;
  $('rf').disabled = false;
  if (!id || id != D.id) return;
  const left = +t + 9e5 - Date.now();
  if (D.at > +t) {
    store.set('shelfRefresh', null);
    say(
      `Up to date with Goodreads as of ${new Date(D.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}.`,
    );
  } else if (left > 0) {
    $('rf').disabled = true;
    say(
      'Claude is getting the latest from Goodreads. It usually takes a few minutes, and this page then reloads.',
    );
    rt = setTimeout(fresh, left + 500);
  } else {
    store.set('shelfRefresh', null);
    say('The last refresh did not finish. Try again, or check the chat for a message from Claude.');
  }
}
