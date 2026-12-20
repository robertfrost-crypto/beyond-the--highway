// Beyond the Highway: sends Bob a push when an owner form is submitted
// (listing edit, paid placement signup, coupon signup).
// Anyone can call it, so it only ever sends a fixed set of messages and is limited
// per visitor address per day. The owner's text is trimmed and only used as a name.
const crypto = require('crypto');

const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const DAILY_LIMIT = 12;

const COPY = {
  edit:      (n, x) => ({ headline: 'Listing edit to review', body: `${n} sent changes to their listing. Tap to review.` }),
  placement: (n, x) => ({ headline: 'New placement signup', body: `${n} signed up for ${x || 'a paid placement'}. Tap to review.` }),
  coupon:    (n, x) => ({ headline: 'New coupon signup', body: `${n} signed up as a Coupon Partner. Tap to review.` })
};
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });

const __bthHandler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'method' });
  if (!SB || !KEY) return json(500, { error: 'not_configured' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'bad_request' }); }
  const make = COPY[b.kind];
  const name = clean(b.title, 80);
  if (!make || name.length < 2) return json(400, { error: 'bad_request' });

  const ip = event.headers['x-nf-client-connection-ip'] || String(event.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const ipHash = 'n:' + crypto.createHash('sha256').update('bth-notify:' + ip).digest('hex').slice(0, 30);
  try {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const r = await fetch(`${SB}/rest/v1/listing_rate_limit?ip_hash=eq.${ipHash}&created_at=gte.${encodeURIComponent(since)}&select=id`, { headers: H });
    const rows = await r.json();
    if (Array.isArray(rows) && rows.length >= DAILY_LIMIT) return json(429, { error: 'limit' });
    await fetch(`${SB}/rest/v1/listing_rate_limit`, { method: 'POST', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ ip_hash: ipHash }) });
  } catch (e) { /* if the limit check fails, still try to notify */ }

  try {
    const origin = process.env.URL || (event.rawUrl ? new URL(event.rawUrl).origin : '');
    if (!origin) return json(500, { error: 'no_origin' });
    const copy = make(name, clean(b.detail, 40));
    const r = await fetch(`${origin}/.netlify/functions/send-push?topic=admin_alerts`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-internal-key': KEY },
      body: JSON.stringify({ record: { title: name, headline: copy.headline, message: copy.body } })
    });
    return json(r.ok ? 200 : 502, { ok: r.ok });
  } catch (e) {
    console.error('[notify-admin] failed', e);
    return json(500, { error: 'failed' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
