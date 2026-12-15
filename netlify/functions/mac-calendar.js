// GET /.netlify/functions/mac-calendar?date=YYYY-MM-DD   (date defaults to today in Fort McMurray)
// One day of the public MAC Calendar (maccalendar.ca), with start times and Family / 18+ style tags.
// The calendar's feed only has dates, so each event's page is read once for its time (kept in memory for 6 hours).
// Always links back to the event on maccalendar.ca. Used by maccalendar.html and, once switched on, the On Now page.
const core = require('./_events-core.js');
const TZ = 'America/Edmonton';
const UA = 'BeyondTheHighway/1.0 (+https://beyond-the-hwy-fmwb.com)';

// MAC Calendar category ids -> our chips. Community (20) and RMWB (839) are on nearly everything, so they are ignored.
const TAGS = {
  family: [23, 29, 56, 57],       // Family, Youth, 6-12 years, Birth-5 years
  adults: [1714],                 // 18+
  sports: [27, 70, 71],           // Sports, Baseball, Basketball
  arts: [17, 18, 79, 60],         // Arts, Culture, Arts/Music, Arts/Crafts
  seniors: [25]                   // Seniors
};

const timeCache = new Map();      // key id|date -> { at, v }
const TIME_TTL = 6 * 3600 * 1000;

function localParts(d) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  const o = {}; f.forEach(p => { o[p.type] = p.value; });
  return { date: o.year + '-' + o.month + '-' + o.day, time: o.hour + ':' + o.minute };
}
function fromGoogle(token) {
  // 20261230T010000Z -> a Date, or null for an all-day value (20261230)
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(token || '');
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])) : null;
}
function to24(t) {
  const m = /(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m/i.exec(t || ''); if (!m) return '';
  let h = +m[1] % 12; if (m[3].toLowerCase() === 'p') h += 12;
  return String(h).padStart(2, '0') + ':' + (m[2] || '00');
}
// Reads the time off one event page. Returns { start:'19:00', end:'20:30' } or {} when the page has no usable time.
function parseTimes(html, date) {
  const h = String(html || '').replace(/&amp;/g, '&').replace(/&#038;/g, '&').replace(/%2F/gi, '/');
  const g = /dates=(\d{8}(?:T\d{6}Z)?)\/(\d{8}(?:T\d{6}Z)?)/.exec(h);
  if (g) {
    const a = fromGoogle(g[1]), b = fromGoogle(g[2]);
    if (a) {
      const pa = localParts(a);
      if (pa.date === date) { const pb = b ? localParts(b) : null; return { start: pa.time, end: pb && pb.date === date ? pb.time : '' }; }
      return {};
    }
    return { allDay: true };
  }
  const v = /mec-single-event-time[\s\S]{0,500}?(\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)(?:\s*(?:-|&#8211;|–|to)\s*(\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?))?/i.exec(h);
  if (v) return { start: to24(v[1]), end: v[2] ? to24(v[2]) : '' };
  return {};
}
async function pageTimes(ev, date) {
  const key = ev.id + '|' + date, hit = timeCache.get(key);
  if (hit && Date.now() - hit.at < TIME_TTL) return hit.v;
  if (!/^https:\/\/maccalendar\.ca\//.test(ev.link || '')) return {};
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(ev.link, { signal: ctl.signal, headers: { 'User-Agent': UA, Accept: 'text/html' } });
    if (!r.ok) return {};
    const v = parseTimes(await r.text(), date);
    timeCache.set(key, { at: Date.now(), v });
    return v;
  } catch (e) { return {}; } finally { clearTimeout(t); }
}
async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(new Array(Math.min(n, items.length)).fill(0).map(async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}
function tagsFor(cats) {
  const out = [];
  Object.keys(TAGS).forEach(k => { if (TAGS[k].some(id => cats.indexOf(id) > -1)) out.push(k); });
  return out;
}
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

async function dayEvents(date) {
  const all = await core.loadEvents();
  if (!all.length) return { ok: false, events: [] };
  const rows = all.filter(e => e.start <= date && e.end >= date && !/oil\s*barons/i.test(e.title)); // Oil Barons games are already in BTH
  const mapped = await pool(rows.slice(0, 60), 6, async e => {
    const multi = e.end > e.start;
    const t = multi ? {} : await pageTimes(e, date);
    return { id: e.id, title: e.title, where: e.where || '', link: e.link, start: t.start || '', end: t.end || '', allDay: !!t.allDay, ongoing: multi, tags: tagsFor(e.cats || []) };
  });
  mapped.sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99') || a.title.localeCompare(b.title));
  return { ok: true, events: mapped };
}

exports.handler = async (event) => {
  const q = (event && event.queryStringParameters) || {};
  const date = isDate(q.date) ? q.date : localParts(new Date()).date;
  const base = { 'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex' };
  try {
    const r = await dayEvents(date);
    const body = { date, source: 'MAC Calendar', sourceUrl: 'https://maccalendar.ca/', updated: new Date().toISOString(), count: r.events.length, events: r.events };
    if (!r.ok) {
      body.error = 'unreachable';
      return { statusCode: 200, headers: Object.assign({ 'Cache-Control': 'public, max-age=30' }, base), body: JSON.stringify(body) };
    }
    return { statusCode: 200, headers: Object.assign({ 'Cache-Control': 'public, max-age=300', 'Netlify-CDN-Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' }, base), body: JSON.stringify(body) };
  } catch (e) {
    return { statusCode: 200, headers: Object.assign({ 'Cache-Control': 'public, max-age=30' }, base), body: JSON.stringify({ date, source: 'MAC Calendar', sourceUrl: 'https://maccalendar.ca/', error: 'unreachable', count: 0, events: [] }) };
  }
};
exports._test = { parseTimes, tagsFor, localParts };
