// Admin side for what visitors send through Nomad: hidden gem stories (text or audio) and visitor feedback.
// Lists them, and lets Bob mark each one approved or dismissed. Approving does not publish anything by itself.
// Protected by the admin PIN (set NOMAD_ADMIN_PIN in Netlify to use a different one).
const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const PIN = process.env.NOMAD_ADMIN_PIN || '2005';

const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' });
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });

const fails = new Map();
function lockedOut(ip) { const now = Date.now(); const a = (fails.get(ip) || []).filter(t => now - t < 3600000); fails.set(ip, a); return a.length >= 10; }
function noteFail(ip) { const a = fails.get(ip) || []; a.push(Date.now()); fails.set(ip, a); if (fails.size > 500) fails.clear(); }

async function sb(path, opts) {
  const r = await fetch(`${SB}/rest/v1/${path}`, Object.assign({ headers: H() }, opts || {}));
  if (!r.ok) throw new Error('db ' + r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Use POST' });
  if (!SB || !SB_KEY) return reply(503, { error: 'Not set up yet.' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
  const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
  if (lockedOut(ip)) return reply(429, { error: 'Too many wrong PINs. Try again later.' });
  if (String(b.pin || '') !== PIN) { noteFail(ip); return reply(401, { error: 'That PIN did not match.' }); }
  try {
    const cols = 'id,created_at,kind,title,image_url,place,story,story_original,fixes,credit_name,ok_to_publish,audio_url,status,decided_at';
    if (b.action === 'list') {
      const [open, done] = await Promise.all([
        sb(`nomad_submissions?status=eq.new&select=${cols}&order=created_at.desc&limit=100`),
        sb(`nomad_submissions?status=in.(approved,rejected)&select=${cols}&order=decided_at.desc.nullslast&limit=30`)
      ]);
      return reply(200, { open: open || [], done: done || [] });
    }
    if (b.action === 'decide') {
      const id = parseInt(b.id, 10);
      const status = b.decision === 'approve' ? 'approved' : b.decision === 'reject' ? 'rejected' : b.decision === 'reopen' ? 'new' : '';
      if (!id || !status) return reply(400, { error: 'Bad request' });
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status, decided_at: status === 'new' ? null : new Date().toISOString() }) });
      return reply(200, { ok: true, status });
    }
    return reply(400, { error: 'Bad request' });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};
