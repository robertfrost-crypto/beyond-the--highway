// Admin side of the Nomad feedback review: list the flags with Nomad's proposed fix, and approve or reject them.
// Approving a "synonym" fix teaches Nomad the visitor's words right away (it is saved in nomad_synonyms, the same
// place learned phrases already live). Every other kind of fix is marked accepted and waits to be built.
// Protected by the admin PIN (set NOMAD_ADMIN_PIN in Netlify to use a different one).
const feedLib = require('./places-feed.js');

const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const PIN = process.env.NOMAD_ADMIN_PIN || '2005';
const TZ = 'America/Edmonton';

const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' });
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

const fails = new Map();
function lockedOut(ip) { const now = Date.now(); const a = (fails.get(ip) || []).filter(t => now - t < 3600000); fails.set(ip, a); return a.length >= 10; }
function noteFail(ip) { const a = fails.get(ip) || []; a.push(Date.now()); fails.set(ip, a); if (fails.size > 500) fails.clear(); }

async function sb(path, opts) {
  const r = await fetch(`${SB}/rest/v1/${path}`, Object.assign({ headers: H() }, opts || {}));
  if (!r.ok) throw new Error('db ' + r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

async function list() {
  const cols = 'id,created_at,question,answer,places,reason,note,status,verdict,cause,summary,proposal,decided_at';
  const [open, junk, done, recent] = await Promise.all([
    sb(`nomad_feedback?status=in.(new,reviewed)&select=${cols}&order=created_at.desc&limit=100`),
    sb(`nomad_feedback?status=eq.junk&select=${cols}&order=created_at.desc&limit=15`),
    sb(`nomad_feedback?status=in.(applied,approved,rejected)&select=${cols}&order=decided_at.desc.nullslast&limit=25`),
    sb(`nomad_feedback?select=question,visitor_id,ip_hash&order=created_at.desc&limit=400`)
  ]);
  // How many different visitors flagged the same question: several people agreeing counts for far more than one.
  const groups = {};
  (recent || []).forEach(r => { const k = norm(r.question); (groups[k] = groups[k] || new Set()).add(r.visitor_id || r.ip_hash || 'x'); });
  const withCount = rows => (rows || []).map(r => Object.assign({}, r, { visitors: (groups[norm(r.question)] || new Set()).size || 1 }));
  return { open: withCount(open), junk: withCount(junk), done: withCount(done) };
}

async function applySynonym(p, now) {
  const cur = await feedLib.getKey('nomad_synonyms').catch(() => null);
  const data = cur && typeof cur === 'object' ? cur : {};
  const to = (p.to || []).map(c => String(c).toLowerCase()).slice(0, 6);
  if (!p.phrase || !to.length) throw new Error('empty fix');
  if (p.phrase.indexOf(' ') < 0) {
    const words = data.words && typeof data.words === 'object' ? data.words : {};
    const have = Array.isArray(words[p.phrase]) ? words[p.phrase].map(String) : [];
    to.forEach(c => { if (have.indexOf(c) < 0) have.push(c); });
    words[p.phrase] = have.slice(0, 12);
    data.words = words;
  } else {
    const phrases = data.phrases && typeof data.phrases === 'object' ? data.phrases : {};
    const c = phrases[p.phrase] || { to: [], n: 0 };
    to.forEach(t => { if (c.to.indexOf(t) < 0 && c.to.length < 8) c.to.push(t); });
    c.n = (c.n || 0) + 1; c.last = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now); c.approved = true;
    phrases[p.phrase] = c;
    data.phrases = phrases;
  }
  await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'nomad_synonyms', data }) });
}

const __bthHandler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Use POST' });
  if (!SB || !SB_KEY) return reply(503, { error: 'Not set up yet.' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
  const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
  if (lockedOut(ip)) return reply(429, { error: 'Too many wrong PINs. Try again later.' });
  if (String(b.pin || '') !== PIN) { noteFail(ip); return reply(401, { error: 'That PIN did not match.' }); }
  try {
    if (b.action === 'list') return reply(200, await list());
    if (b.action === 'decide') {
      const id = parseInt(b.id, 10);
      if (!id || ['approve', 'reject', 'recheck'].indexOf(b.decision) < 0) return reply(400, { error: 'Bad request' });
      const rows = await sb(`nomad_feedback?id=eq.${id}&select=id,status,proposal`);
      const row = rows && rows[0];
      if (!row) return reply(404, { error: 'Not found' });
      const now = new Date();
      if (b.decision === 'recheck') {
        await sb(`nomad_feedback?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status: 'new', decided_at: null }) });
        return reply(200, { ok: true });
      }
      let status = 'rejected';
      if (b.decision === 'approve') {
        const p = row.proposal || {};
        if (p.type === 'synonym') { await applySynonym(p, now); status = 'applied'; }
        else status = 'approved';
      }
      await sb(`nomad_feedback?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status, decided_at: now.toISOString() }) });
      return reply(200, { ok: true, status });
    }
    return reply(400, { error: 'Bad request' });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
