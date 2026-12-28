// A visitor adds a photo to a hidden gem. It goes to Bob for approval first and is not shown until he approves it.
const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY });
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

const __bthHandler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Use POST' });
  if (!SB || !SB_KEY) return reply(503, { error: 'Not set up yet.' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
  const gem = String(b.gem || '');
  if (!/^[a-z0-9-]{1,60}$/i.test(gem)) return reply(400, { error: 'Bad request' });
  // Either a photo, or a short written story about what to expect.
  const isTip = typeof b.tip === 'string';
  const isTrail = isTip && !!b.trail && typeof b.trail === 'object';
  const kind = isTrail ? 'trail_tip' : isTip ? 'gem_tip' : 'gem_photo';
  if (isTrail && clean(b.title, 80).length < 3) return reply(400, { error: 'Add the trail name.' });
  // An optional pin, only if it is somewhere in the north.
  const lat = Number(b.lat), lng = Number(b.lng);
  const pin = b.lat != null && b.lng != null && lat >= 53 && lat <= 61 && lng >= -121 && lng <= -104 ? { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 } : {};
  let buf = null, tip = '';
  if (isTip) {
    tip = String(b.tip).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1000);
    if (tip.length < 15) return reply(400, { error: 'Write a sentence or two first.' });
  } else {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.image || ''));
    if (!m) return reply(400, { error: 'Send a JPEG photo.' });
    buf = Buffer.from(m[1], 'base64');
    if (buf.length < 1000 || buf.length > 1500000 || buf[0] !== 0xff || buf[1] !== 0xd8) return reply(400, { error: 'That photo is too large or not a photo.' });
  }
  const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
  const ipHash = require('crypto').createHash('sha256').update(ip + 'bth-gem-photo').digest('hex').slice(0, 24);
  try {
    // At most 5 photos an hour from one phone, and no more than 40 waiting for review.
    const since = new Date(Date.now() - 3600000).toISOString();
    const mine = await fetch(`${SB}/rest/v1/nomad_submissions?kind=eq.${kind}&ip_hash=eq.${ipHash}&created_at=gte.${since}&select=id`, { headers: H() }).then(r => r.json());
    if (Array.isArray(mine) && mine.length >= 5) return reply(429, { error: 'That is a lot for one hour. Try again in a while.' });
    const waiting = await fetch(`${SB}/rest/v1/nomad_submissions?kind=eq.${kind}&status=eq.new&select=id`, { headers: H() }).then(r => r.json());
    if (Array.isArray(waiting) && waiting.length >= 40) return reply(429, { error: 'We are reviewing a batch right now. Try again tomorrow.' });
    if (isTip) {
      const t = await fetch(`${SB}/rest/v1/nomad_submissions`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, H()), body: JSON.stringify(Object.assign({ kind, place: isTrail ? clean(b.trail.area, 80) : gem, title: clean(b.title, 120), story: tip, credit_name: clean(b.name, 40), status: 'new', ok_to_publish: true, ip_hash: ipHash }, pin)) });
      if (!t.ok) return reply(502, { error: 'Could not save that. Try again.' });
      return reply(200, { ok: true });
    }
    const path = 'gem-photo-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    const up = await fetch(`${SB}/storage/v1/object/story-media/${path}`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'image/jpeg' }, H()), body: buf });
    if (!up.ok) return reply(502, { error: 'The photo did not upload. Try again.' });
    const ins = await fetch(`${SB}/rest/v1/nomad_submissions`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, H()), body: JSON.stringify({ kind: 'gem_photo', place: gem, title: clean(b.title, 120), credit_name: clean(b.name, 40), image_url: `${SB}/storage/v1/object/public/story-media/${path}`, status: 'new', ok_to_publish: true, ip_hash: ipHash }) });
    if (!ins.ok) return reply(502, { error: 'Could not save that. Try again.' });
    return reply(200, { ok: true });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
