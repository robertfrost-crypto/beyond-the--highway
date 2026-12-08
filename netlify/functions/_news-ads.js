// Reads the picture ads in the Local News emails once, keeps what they say, and hands it to Nomad.
// Cache: bth_content key nomad_news_ads = { ads: { <image url>: { text, link, at } } }
const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.NOMAD_MODEL || 'claude-haiku-5-5';
const KEY = 'nomad_news_ads';
const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' });

async function loadCache() {
  try {
    const r = await fetch(`${SB}/rest/v1/bth_content?key=eq.${KEY}&select=data`, { headers: H() });
    const rows = r.ok ? await r.json() : [];
    return rows[0] && rows[0].data && rows[0].data.ads ? rows[0].data.ads : {};
  } catch (e) { return {}; }
}
async function saveCache(ads) {
  const keys = Object.keys(ads);
  if (keys.length > 120) keys.sort((a, b) => String(ads[a].at).localeCompare(String(ads[b].at))).slice(0, keys.length - 120).forEach(k => delete ads[k]);
  try { await fetch(`${SB}/rest/v1/bth_content?on_conflict=key`, { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates' }, H()), body: JSON.stringify({ key: KEY, data: { ads } }) }); } catch (e) { /* best effort */ }
}

const PROMPT = 'This is an advertisement from a Fort McMurray community newsletter. In one to three plain sentences with no markdown or asterisks, say who is advertising, what the offer or event is, and any dates, times, place or prices you can read. Only use what is written in the image. If you cannot read it, reply with just UNREADABLE.';

let lastError = '';
async function describe(src, timeoutMs) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs || 9000);
  try {
    // Download the picture ourselves (the image host blocks Anthropic's own fetcher), then pass it in directly.
    const ir = await fetch(src, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BTH-Newsletter-Reader)' } });
    if (!ir.ok) { lastError = 'image ' + ir.status; return null; }
    const mt = (ir.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!/^image\/(jpeg|png|gif|webp)$/.test(mt)) { lastError = 'image type ' + mt; return null; }
    const buf = Buffer.from(await ir.arrayBuffer());
    if (buf.length > 4500000) { lastError = 'image too big'; return null; }
    const img = { type: 'base64', media_type: mt, data: buf.toString('base64') };
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ctl.signal,
      headers: { 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1200, messages: [{ role: 'user', content: [{ type: 'image', source: img }, { type: 'text', text: PROMPT }] }] })
    });
    if (!r.ok) { lastError = r.status + ' ' + (await r.text()).slice(0, 300); return null; }
    const j = await r.json();
    if (j.stop_reason === 'max_tokens') { lastError = 'reading was cut off'; return null; }
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ').trim();
    return text ? text.slice(0, 500) : null;
  } catch (e) { lastError = String(e && e.message || e).slice(0, 200); return null; } finally { clearTimeout(t); }
}

// Read any ads we have not read yet (at most `max` per call). Returns the full cache.
async function ensureAds(news, opts) {
  opts = opts || {};
  const cache = await loadCache();
  if (!API_KEY) return cache;
  const todo = [];
  news.forEach(n => (n.ads || []).forEach(a => { if (!cache[a.src] && !todo.some(t => t.src === a.src)) todo.push(a); }));
  const batch = todo.slice(0, opts.max || 4);
  if (!batch.length) return cache;
  const day = new Date().toISOString().slice(0, 10);
  const got = await Promise.all(batch.map(a => describe(a.src, opts.timeoutMs)));
  let changed = false;
  batch.forEach((a, i) => { if (got[i]) { cache[a.src] = { text: got[i], link: a.link, at: day }; changed = true; } });
  if (changed) await saveCache(cache);
  return cache;
}

function domain(link) { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }

// Turn the cached ad text into plain lines that Nomad's newsletter search can match.
function adLines(n, cache) {
  const out = [];
  (n.ads || []).forEach(a => {
    const c = cache[a.src]; if (!c || /^UNREADABLE/i.test(c.text)) return;
    const d = domain(a.link || c.link);
    out.push('ADVERTISEMENT' + (d ? ' (' + d + ')' : '') + ': ' + c.text);
  });
  return out;
}

module.exports = { lastError: () => lastError, ensureAds, adLines, loadCache, domain };
