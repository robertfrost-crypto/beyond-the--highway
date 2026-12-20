// Receives the "Not what I wanted" flag from Nomad and saves it to the nomad_feedback table.
// Visitor text is kept private: the table has no public access, only this function and the review job touch it.
// Limits keep it from being misused: bots are skipped, each visitor gets a few flags a day, repeats are ignored,
// and there is a daily cap on the whole site. Nothing here changes how Nomad answers.
const crypto = require('crypto');

const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const PER_VISITOR_DAY = 6;
const SITE_DAY = 300;
const REASONS = ['wrong_kind', 'out_of_date', 'missing', 'other'];
const BOT_UA = /bot|crawl|spider|slurp|headless|phantom|puppeteer|playwright|lighthouse|curl|wget|python|axios|node-fetch|go-http|monitor|preview|facebookexternalhit/i;

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 200);
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' });

async function countSince(filter) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const r = await fetch(`${SB}/rest/v1/nomad_feedback?select=id&limit=1&created_at=gte.${encodeURIComponent(since)}${filter || ''}`, { headers: Object.assign({ Prefer: 'count=exact' }, H()) });
  if (!r.ok) throw new Error('count ' + r.status);
  const m = /\/(\d+)$/.exec(r.headers.get('content-range') || '');
  return m ? parseInt(m[1], 10) : 0;
}

const __bthHandler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Use POST' });
  if (!SB || !SB_KEY) return reply(503, { error: 'Not set up yet.' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
  const ua = clean(event.headers && (event.headers['user-agent'] || event.headers['User-Agent']), 300);
  if (!ua || BOT_UA.test(ua)) return reply(200, { ok: true });          // quietly ignore bots

  const question = clean(b.question, 500), answer = clean(b.answer, 1500);
  if (question.length < 2 || answer.length < 2) return reply(400, { error: 'Nothing to send.' });
  const reason = REASONS.indexOf(b.reason) > -1 ? b.reason : null;
  const note = clean(b.note, 300);
  const history = clean(b.history, 500);
  const places = (Array.isArray(b.places) ? b.places : []).slice(0, 8).map(p => clean(p, 80)).filter(Boolean);
  const page = clean(b.page, 80);
  const visitor = clean(b.visitor_id, 80);

  const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
  const ipHash = crypto.createHash('sha256').update(ip + '|' + SB_KEY.slice(-12)).digest('hex').slice(0, 24);
  const dup = crypto.createHash('sha256').update((visitor || ipHash) + '|' + question.toLowerCase() + '|' + answer.slice(0, 200)).digest('hex').slice(0, 24);

  try {
    if (await countSince('&dup_key=eq.' + dup)) return reply(200, { ok: true });                 // same flag already saved
    if (await countSince('&ip_hash=eq.' + ipHash) >= PER_VISITOR_DAY) return reply(429, { error: 'Thanks, we have plenty from you today. We will look into them.' });
    if (await countSince('') >= SITE_DAY) return reply(200, { ok: true });                         // daily cap, quietly
    const row = { question, answer, places, reason, note: note || null, history: history || null, page: page || null, visitor_id: visitor || null, ip_hash: ipHash, user_agent: ua, dup_key: dup };
    const r = await fetch(`${SB}/rest/v1/nomad_feedback`, { method: 'POST', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify(row) });
    if (!r.ok) return reply(502, { error: 'Could not save that right now.' });
    return reply(200, { ok: true });
  } catch (e) {
    return reply(502, { error: 'Could not save that right now.' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
