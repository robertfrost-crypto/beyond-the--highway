// Beyond the Highway: instant free listing.
// A business adds itself from the Get Featured page. It goes live right away as a Standard
// listing, is logged for Bob's review (contact details stay private in the log, never in the
// public listing), and Bob gets a push notification on his phone.
//
// Protection: required fields, a hidden trap field for bots, duplicate-name check,
// and a daily limit per visitor address.
const crypto = require('crypto');

const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const DAILY_LIMIT = 5;

const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

async function getRow(key) {
  const r = await fetch(`${SB}/rest/v1/bth_content?key=eq.${encodeURIComponent(key)}&select=data,updated_at`, { headers: H });
  const a = await r.json();
  return Array.isArray(a) && a[0] ? a[0] : null;
}
async function writeRow(key, data, prevStamp) {
  const now = new Date().toISOString();
  if (prevStamp) {
    // only succeeds if nobody changed the row since we read it
    const r = await fetch(`${SB}/rest/v1/bth_content?key=eq.${encodeURIComponent(key)}&updated_at=eq.${encodeURIComponent(prevStamp)}`, {
      method: 'PATCH', headers: { ...H, Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: now })
    });
    const a = await r.json();
    return Array.isArray(a) && a.length === 1;
  }
  const r = await fetch(`${SB}/rest/v1/bth_content`, {
    method: 'POST', headers: { ...H, Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ key, data, updated_at: now })
  });
  const a = await r.json();
  return Array.isArray(a) && a.length === 1;
}
// read, change, write back; retries if someone else saved in between (e.g. you in admin)
async function mutate(key, fn, mustExist) {
  for (let i = 0; i < 5; i++) {
    const row = await getRow(key);
    if (!row && mustExist) throw new Error('missing ' + key);
    const cur = row && Array.isArray(row.data) ? row.data : [];
    const next = fn(cur);
    if (next === null) return 'skip';
    if (await writeRow(key, next, row ? row.updated_at : null)) return 'ok';
  }
  throw new Error('conflict on ' + key);
}

const __bthHandler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'method' });
  if (!SB || !KEY) return json(500, { error: 'not_configured' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'bad_request' }); }

  if (b.hp) return json(200, { ok: true }); // trap field filled in: a bot. Pretend it worked.

  const dir = b.directory === 'local' ? 'local' : 'places';
  const name = clean(b.name, 80);
  const category = clean(b.category, 60) || 'Other';
  const summary = clean(b.summary, 400);
  const contact = clean(b.contact, 120);
  const siteRaw = clean(b.website, 200);
  if (name.length < 2 || !siteRaw || !contact) return json(400, { error: 'missing' });
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const phoneOk = /^[+\d\s().-]{7,}$/.test(contact);
  if (!emailOk && !phoneOk) return json(400, { error: 'contact' });
  if ((summary.match(/https?:\/\//gi) || []).length > 1) return json(400, { error: 'links' });

  const socialOk = (u, re) => { u = clean(u, 200); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/\//, ''); try { const h = new URL(u).hostname.replace(/^www\./, ''); return re.test(h) ? u : ''; } catch (e) { return ''; } };
  const facebook = socialOk(b.facebook, /(^|\.)(facebook\.com|fb\.com|fb\.me)$/i);
  const instagram = socialOk(b.instagram, /(^|\.)instagram\.com$/i);
  const address = clean(b.address, 160);
  const isPhone = /^[+\d\s().-]{7,}$/.test(siteRaw);
  let website = '', phone = '';
  if (isPhone) phone = siteRaw;
  else website = /^https?:\/\//i.test(siteRaw) ? siteRaw : 'https://' + siteRaw.replace(/^\/\//, '');

  // daily limit per visitor address
  const ip = event.headers['x-nf-client-connection-ip'] || String(event.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const ipHash = crypto.createHash('sha256').update('bth-listing:' + ip).digest('hex').slice(0, 32);
  try {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const r = await fetch(`${SB}/rest/v1/listing_rate_limit?ip_hash=eq.${ipHash}&created_at=gte.${encodeURIComponent(since)}&select=id`, { headers: H });
    const rows = await r.json();
    if (Array.isArray(rows) && rows.length >= DAILY_LIMIT) return json(429, { error: 'limit' });
  } catch (e) { /* if the check itself fails, carry on */ }

  const now = new Date().toISOString();
  const item = {
    title: name, category, tier: 'Standard', onNow: false, notify: false, notifyLabel: '',
    website, summary, details: summary,
    button: website ? 'Official / Source' : 'Map listing',
    phone, location: 'Fort McMurray Wood Buffalo',
    map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ' Fort McMurray AB'),
    selfServe: true, addedAt: now
  };
  if (facebook) item.facebook = facebook;
  if (instagram) item.instagram = instagram;
  if (address) item.address = address;
  if (dir === 'local') item.categories = [category];

  const liveKey = dir === 'local' ? 'local_business_items' : 'places_items';
  try {
    const res = await mutate(liveKey, (cur) => {
      const dupe = cur.some((it) => it && String(it.title || '').trim().toLowerCase() === name.toLowerCase());
      return dupe ? null : cur.concat([item]);
    }, true);
    if (res === 'skip') return json(409, { error: 'duplicate' });

    const entry = { id: 'nl-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex'), title: name, directory: dir, category, contact, addedAt: now, reviewed: false };
    await mutate('new_listings_log', (cur) => cur.concat([entry]).slice(-200), false);
    await fetch(`${SB}/rest/v1/listing_rate_limit`, { method: 'POST', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ ip_hash: ipHash }) }).catch(() => {});

    // message to Bob's phone (never blocks the listing if it fails)
    try {
      const origin = process.env.URL || (event.rawUrl ? new URL(event.rawUrl).origin : '');
      if (origin) {
        await fetch(`${origin}/.netlify/functions/send-push?topic=admin_alerts`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-internal-key': KEY },
          body: JSON.stringify({ record: { title: name, directory: dir, category } })
        });
      }
    } catch (e) { console.error('[add-listing] push failed', e); }

    return json(200, { ok: true, title: name, directory: dir });
  } catch (err) {
    console.error('[add-listing] failed', err);
    return json(500, { error: 'failed' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
