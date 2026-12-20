// Beyond the Highway: "This is my business" requests from the Find your business page.
// A visitor picks a business that is already listed and asks for the private edit link. Nothing is sent
// or changed automatically. The request is saved privately and Bob gets a push, then checks it is the
// real owner before sending the link. Owner contact details are never shown on the public site.
//
// Protection: the business must exist in the directory, a hidden trap field catches bots, repeat requests
// are ignored, each visitor address has a daily limit, and the whole site has a daily cap.
const crypto = require('crypto');
const feedLib = require('./places-feed.js');

const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const PER_VISITOR_DAY = 4;
const SITE_DAY = 100;

const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

async function countSince(filter) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const r = await fetch(`${SB}/rest/v1/listing_claims?select=id&limit=1&created_at=gte.${encodeURIComponent(since)}${filter || ''}`, { headers: Object.assign({ Prefer: 'count=exact' }, H) });
  if (!r.ok) throw new Error('count ' + r.status);
  const m = /\/(\d+)$/.exec(r.headers.get('content-range') || '');
  return m ? parseInt(m[1], 10) : 0;
}

const __bthHandler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'method' });
  if (!SB || !KEY) return json(500, { error: 'not_configured' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'bad_request' }); }
  if (b.hp) return json(200, { ok: true });                                   // trap field filled in: a bot

  const business = clean(b.business, 120);
  const directory = b.directory === 'local' ? 'local' : 'places';
  const contactName = clean(b.name, 80);
  const contact = clean(b.contact, 120);
  const role = clean(b.role, 60);
  const note = clean(b.note, 200);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const phoneOk = contact.replace(/\D/g, '').length >= 7;
  if (business.length < 2) return json(400, { error: 'business' });
  if (contactName.length < 2) return json(400, { error: 'name' });
  if (!emailOk && !phoneOk) return json(400, { error: 'contact' });

  const ip = event.headers['x-nf-client-connection-ip'] || String(event.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const ipHash = crypto.createHash('sha256').update('bth-claim:' + ip).digest('hex').slice(0, 32);
  const dup = crypto.createHash('sha256').update(norm(business) + '|' + contact.toLowerCase()).digest('hex').slice(0, 24);

  try {
    // The business has to be a real listing, so the form cannot be used to send junk.
    const items = await feedLib.getKey(directory === 'local' ? 'local_business_items' : 'places_items').catch(() => null);
    const listed = Array.isArray(items) && items.some(it => it && norm(it.title) === norm(business));
    if (!listed) return json(404, { error: 'not_listed' });
    if (await countSince('&dup_key=eq.' + dup)) return json(200, { ok: true });
    if (await countSince('&ip_hash=eq.' + ipHash) >= PER_VISITOR_DAY) return json(429, { error: 'limit' });
    if (await countSince('') >= SITE_DAY) return json(429, { error: 'limit' });

    const row = { business, directory, contact_name: contactName, contact, role: role || null, note: note || null, ip_hash: ipHash, dup_key: dup };
    const r = await fetch(`${SB}/rest/v1/listing_claims`, { method: 'POST', headers: Object.assign({ Prefer: 'return=minimal' }, H), body: JSON.stringify(row) });
    if (!r.ok) return json(502, { error: 'save' });
  } catch (e) {
    return json(502, { error: 'save' });
  }

  // Push to Bob's phone. It never blocks the request if it fails.
  try {
    const origin = process.env.URL || (event.rawUrl ? new URL(event.rawUrl).origin : '');
    if (origin) {
      await fetch(`${origin}/.netlify/functions/send-push?topic=admin_alerts`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-internal-key': KEY },
        body: JSON.stringify({ record: { title: business, headline: 'Edit link request', message: `${contactName} asked for the edit link for ${business}. Tap to review.` } })
      });
    }
  } catch (e) { /* the request is saved either way */ }
  return json(200, { ok: true });
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
