// Reads the public MAC Calendar (maccalendar.ca, a WordPress events calendar for Wood Buffalo) so Nomad can answer
// "what is happening" questions. It only reads the public events feed, keeps it 15 minutes, and always links back.
const BASE = 'https://maccalendar.ca/wp-json/wp/v2/mec-events';
const FIELDS = 'id,title,link,event_date,event_location,excerpt,mec_category';
let cache = null, cacheAt = 0;

function clean(s) {
  return String(s || '').replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&hellip;/g, '...')
    .replace(/\s+/g, ' ').trim();
}
async function getPage(page, ms) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 8000);
  try {
    const r = await fetch(BASE + '?per_page=100&page=' + page + '&_fields=' + FIELDS, { signal: ctl.signal, headers: { Accept: 'application/json', 'User-Agent': 'BeyondTheHighway-Nomad/1.0 (+https://beyond-the-hwy-fmwb.com)' } });
    if (!r.ok) return { list: [], pages: 0 };
    const list = await r.json();
    return { list: Array.isArray(list) ? list : [], pages: +r.headers.get('x-wp-totalpages') || 1 };
  } catch (e) { return { list: [], pages: 0 }; } finally { clearTimeout(t); }
}
function normalize(e) {
  const d = e && e.event_date || {};
  const ok = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
  if (!ok(d.start)) return null;
  const loc = e.event_location;
  const locName = loc && !Array.isArray(loc) && typeof loc === 'object' ? (loc.name || '') : '';
  return { id: e.id, title: clean(e.title && e.title.rendered), start: d.start, end: ok(d.end) ? d.end : d.start, where: clean(locName), details: clean(e.excerpt && e.excerpt.rendered).slice(0, 240), link: e.link || '', cats: Array.isArray(e.mec_category) ? e.mec_category.map(Number).filter(Boolean) : [] };
}
async function loadEvents() {
  if (cache && Date.now() - cacheAt < 15 * 60 * 1000) return cache;
  const first = await getPage(1);
  let all = first.list;
  const more = [];
  for (let p = 2; p <= Math.min(first.pages, 4); p++) more.push(getPage(p));
  (await Promise.all(more)).forEach(x => { all = all.concat(x.list); });
  const seen = new Set();
  const out = [];
  all.map(normalize).filter(Boolean).forEach(e => { if (!seen.has(e.id)) { seen.add(e.id); out.push(e); } });
  if (out.length || !cache) { cache = out; cacheAt = Date.now(); }
  return cache;
}
const STOP = new Set(['the', 'and', 'for', 'any', 'are', 'what', 'whats', 'there', 'event', 'events', 'happening', 'going', 'town', 'with', 'this', 'that', 'near', 'fort', 'mcmurray']);
function words(s) { return String(s || '').toLowerCase().split(/[^a-z0-9']+/).filter(w => w.length > 2 && !STOP.has(w)); }
// events: normalized list; todayN/dnum come from the caller. Returns upcoming events (not ended), soonest first.
function upcoming(events, keyword, fromN, toN, dnum, limit) {
  const kw = words(keyword);
  const rows = [];
  events.forEach(e => {
    const s = e.start.split('-'), f = e.end.split('-');
    const sn = dnum(+s[0], +s[1] - 1, +s[2]), en = dnum(+f[0], +f[1] - 1, +f[2]);
    if (en < fromN || sn > toN) return;
    let score = 0;
    if (kw.length) {
      const hay = (e.title + ' ' + e.where + ' ' + e.details).toLowerCase();
      kw.forEach(w => { if (hay.indexOf(w) > -1) score += (e.title.toLowerCase().indexOf(w) > -1 ? 2 : 1); });
      if (!score) return;
    }
    rows.push({ e, sn, en, score });
  });
  rows.sort((a, b) => b.score - a.score || a.sn - b.sn);
  return rows.slice(0, limit || 8).sort((a, b) => a.sn - b.sn).map(r => Object.assign({ sn: r.sn, en: r.en }, r.e));
}
module.exports = { loadEvents, upcoming, clean, normalize, words };
