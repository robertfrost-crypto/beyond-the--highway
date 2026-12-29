// Trail condition reports from visitors. Fixed choices only (no free text), dated, and each type expires on its own.
// Kept in nomad_submissions with status 'live' so they stay out of the story review list.
const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY });
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
// Days each report stays on the map. Keep in step with trail-conditions.js.
const DAYS = { icy: 7, snow: 7, muddy: 5, flooded: 10, wildlife: 2, obstruction: 30, overgrown: 45, plants: 60, eroded: 90 };
const DAY = 86400000;
// 'closed' has no expiry. Only the admin PIN can post it or lift it.
const { pinOk } = require('./_adminpin');
const fails = new Map();

exports.handler = async function (event) {
  if (!SB || !SB_KEY) return reply(503, { error: 'Not set up yet.' });
  const base = `${SB}/rest/v1/nomad_submissions?kind=eq.trail_condition`;
  try {
    if (event.httpMethod === 'GET') {
      const since = new Date(Date.now() - 90 * DAY).toISOString();
      const rows = await fetch(`${base}&status=eq.live&or=(title.eq.closed,created_at.gte.${since})&select=id,title,lat,lng,created_at&order=created_at.desc&limit=200`, { headers: H() }).then(r => r.json());
      if (!Array.isArray(rows)) return reply(502, { error: 'Could not load reports.' });
      return reply(200, {
        reports: rows.filter(r => r.title === 'closed' || (DAYS[r.title] && Date.parse(r.created_at) + DAYS[r.title] * DAY > Date.now()))
          .map(r => ({ id: r.id, type: r.title, lat: Number(r.lat), lng: Number(r.lng), at: r.created_at }))
      });
    }
    if (event.httpMethod !== 'POST') return reply(405, { error: 'Use POST' });
    let b;
    try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
    const type = String(b.type || ''), lat = Number(b.lat), lng = Number(b.lng);
    const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
    const reopen = b.action === 'reopen', closed = type === 'closed';
    if (reopen || closed) {
      const bad = (fails.get(ip) || []).filter(t => Date.now() - t < 900000);
      if (bad.length >= 5) return reply(429, { error: 'Too many wrong PINs. Try again later.' });
      if (!(await pinOk(b.pin))) { fails.set(ip, bad.concat(Date.now())); return reply(401, { error: 'Only the site admin can do that.' }); }
    }
    if (reopen) {
      const id = String(b.id || '');
      if (!/^[a-z0-9-]{1,40}$/i.test(id)) return reply(400, { error: 'Bad request' });
      const up = await fetch(`${base}&id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status: 'lifted' }) });
      return up.ok ? reply(200, { ok: true }) : reply(502, { error: 'Could not reopen it. Try again.' });
    }
    if (!closed && !Object.prototype.hasOwnProperty.call(DAYS, type)) return reply(400, { error: 'Bad request' });
    if (!(lat >= 56.6 && lat <= 56.85 && lng >= -111.6 && lng <= -111.25)) return reply(400, { error: 'That spot is not on the Fort McMurray trails.' });
    const ipHash = require('crypto').createHash('sha256').update(ip + 'bth-trail-report').digest('hex').slice(0, 24);
    const hour = new Date(Date.now() - 3600000).toISOString(), day = new Date(Date.now() - DAY).toISOString();
    const mine = await fetch(`${base}&ip_hash=eq.${ipHash}&created_at=gte.${hour}&select=id`, { headers: H() }).then(r => r.json());
    const all = await fetch(`${base}&created_at=gte.${day}&select=id&limit=60`, { headers: H() }).then(r => r.json());
    if ((Array.isArray(mine) && mine.length >= 4) || (Array.isArray(all) && all.length >= 60)) return reply(429, { error: 'That is a lot of reports. Try again later.' });
    const ins = await fetch(`${SB}/rest/v1/nomad_submissions`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, H()), body: JSON.stringify({ kind: 'trail_condition', title: type, place: 'trail', lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, status: 'live', ok_to_publish: true, ip_hash: ipHash }) });
    if (!ins.ok) return reply(502, { error: 'Could not save that. Try again.' });
    return reply(200, { ok: true });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};
