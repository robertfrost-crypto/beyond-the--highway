// Admin side of the edit link requests: list them and mark each one sent or dismissed.
// It never creates or sends an edit link. Links are made in the Sales kit, after Bob has checked the
// person really owns or runs the business. Protected by the admin PIN (BTH_ADMIN_PIN in Netlify can change it).
const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const PIN = process.env.BTH_ADMIN_PIN || process.env.NOMAD_ADMIN_PIN || '2005';
const H = () => ({ apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' });
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });

const fails = new Map();
function lockedOut(ip) { const now = Date.now(); const a = (fails.get(ip) || []).filter(t => now - t < 3600000); fails.set(ip, a); return a.length >= 10; }
function noteFail(ip) { const a = fails.get(ip) || []; a.push(Date.now()); fails.set(ip, a); if (fails.size > 500) fails.clear(); }

async function sb(path, opts) {
  const r = await fetch(`${SB}/rest/v1/${path}`, Object.assign({ headers: H() }, opts || {}));
  if (!r.ok) throw new Error('db ' + r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'method' });
  if (!SB || !KEY) return reply(500, { error: 'not_configured' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'bad_request' }); }
  const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
  if (lockedOut(ip)) return reply(429, { error: 'Too many wrong PINs. Try again later.' });
  if (String(b.pin || '') !== PIN) { noteFail(ip); return reply(401, { error: 'That PIN did not match.' }); }
  try {
    if (b.action === 'list') {
      const cols = 'id,created_at,business,directory,contact_name,contact,role,note,status,decided_at';
      const [open, done] = await Promise.all([
        sb(`listing_claims?status=eq.new&select=${cols}&order=created_at.desc&limit=100`),
        sb(`listing_claims?status=in.(sent,dismissed)&select=${cols}&order=decided_at.desc.nullslast&limit=20`)
      ]);
      return reply(200, { open: open || [], done: done || [] });
    }
    if (b.action === 'decide') {
      const id = parseInt(b.id, 10);
      const status = b.decision === 'sent' ? 'sent' : b.decision === 'dismiss' ? 'dismissed' : '';
      if (!id || !status) return reply(400, { error: 'bad_request' });
      await sb(`listing_claims?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status, decided_at: new Date().toISOString() }) });
      return reply(200, { ok: true });
    }
    return reply(400, { error: 'bad_request' });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};
