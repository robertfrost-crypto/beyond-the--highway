// Admin side of the edit link requests: list them, mark each one sent or dismissed, and send the private
// edit link by email in one tap. Nothing goes out until Bob taps Send after checking the person really owns
// or runs the business. Protected by the admin PIN (BTH_ADMIN_PIN in Netlify can change it).
// Email goes out through Resend (RESEND_API_KEY) from office@travtriv.ca. Replies go to REPLY_TO.
const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const PIN = process.env.BTH_ADMIN_PIN || process.env.NOMAD_ADMIN_PIN || '2005';
const CARD_PIN = process.env.BTH_CARD_PIN || '2005'; // the pin the bth_card_issue database function checks
const RESEND_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.CLAIM_FROM || 'Bob at Beyond the Highway <office@travtriv.ca>';
const REPLY_TO = process.env.CLAIM_REPLY_TO || 'robertfrost@travtriv.ca';
const SITE = (process.env.SITE_ORIGIN || 'https://beyond-the-hwy-fmwb.com').replace(/\/$/, '');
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

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const noDash = (t) => String(t || '').replace(/\s*[–—]\s*/g, ', ');

async function rpc(fn, body) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: JSON.stringify(body) });
  if (!r.ok) throw new Error('rpc ' + fn + ' ' + r.status);
  return r.json().catch(() => null);
}

// Find the listing and make sure it has a card id (same idea as the Sales kit's ensureCardId).
async function cardIdFor(claim) {
  const key = claim.directory === 'local' ? 'local_business_items' : 'places_items';
  const rows = await sb(`bth_content?key=eq.${key}&select=data`);
  const list = rows && rows[0] && rows[0].data;
  if (!Array.isArray(list)) throw new Error('no_list');
  const want = String(claim.business || '').trim().toLowerCase();
  const t = list.find((x) => String(x.title || '').trim().toLowerCase() === want);
  if (!t) throw new Error('no_listing');
  if (!t.cardId) {
    const slug = String(t.title || 'place').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    t.cardId = slug + '-' + Math.random().toString(36).slice(2, 6);
    await sb(`bth_content?key=eq.${key}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ data: list }) });
  }
  return { id: t.cardId, title: t.title };
}

function emailBody(claim, link) {
  const first = String(claim.contact_name || '').trim().split(/\s+/)[0] || 'there';
  const biz = claim.business;
  const text = noDash(
    'Hi ' + first + ',\n\n' +
    'Thanks for asking. Here is the private link to update your ' + biz + ' listing on Beyond the Highway:\n\n' + link + '\n\n' +
    'It lets you build your card with a photo, a short description and your menu. A card shows to visitors with a Top Pick or Featured spot, and a free listing stays a standard entry. ' +
    'The link is just for you, so please do not share it. If you want a hand, reply to this email.\n\n' +
    'Bob\nBeyond the Highway\n\n' +
    'You are getting this because someone asked for an edit link for ' + biz + ' on the Get Featured page.');
  const html = '<div style="font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#10222f;max-width:520px">' +
    '<p>Hi ' + esc(first) + ',</p>' +
    '<p>Thanks for asking. Here is the private link to update your <b>' + esc(biz) + '</b> listing on Beyond the Highway.</p>' +
    '<p><a href="' + esc(link) + '" style="background:#2a55e0;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px;display:inline-block">Edit my listing</a></p>' +
    '<p>It lets you build your card with a photo, a short description and your menu. A card shows to visitors with a Top Pick or Featured spot, and a free listing stays a standard entry. The link is just for you, so please do not share it. If you want a hand, reply to this email.</p>' +
    '<p>Bob<br>Beyond the Highway</p>' +
    '<p style="font-size:12.5px;color:#5c6f7d">You are getting this because someone asked for an edit link for ' + esc(biz) + ' on the Get Featured page.</p></div>';
  return { text, html, subject: noDash('Your private link to edit ' + biz + ' on Beyond the Highway') };
}

async function sendEdit(id) {
  if (!RESEND_KEY) return { code: 500, body: { error: 'Email is not set up yet (missing key).' } };
  const rows = await sb(`listing_claims?id=eq.${id}&select=id,business,directory,contact_name,contact,status`);
  const claim = rows && rows[0];
  if (!claim) return { code: 404, body: { error: 'That request was not found.' } };
  if (claim.status !== 'new') return { code: 409, body: { error: 'That request was already handled.' } };
  const to = String(claim.contact || '').trim();
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(to)) return { code: 400, body: { error: 'That request has a phone number, not an email. Use Copy message.' } };
  const card = await cardIdFor(claim);
  const token = await rpc('bth_card_issue', { p_pin: CARD_PIN, p_id: card.id, p_rotate: false });
  if (!token || typeof token !== 'string') throw new Error('no_token');
  await rpc('bth_card_update', { p_id: card.id, p_token: token, p_updates: { placeTitle: card.title } }).catch(() => null);
  const link = SITE + '/edit-card.html?id=' + encodeURIComponent(card.id) + '&t=' + encodeURIComponent(token);
  const m = emailBody(claim, link);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'edit-link-claim-' + claim.id },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject: m.subject, text: m.text, html: m.html })
  });
  if (!r.ok) return { code: 502, body: { error: 'The email did not go out. Nothing was marked sent. Try again.' } };
  await sb(`listing_claims?id=eq.${claim.id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status: 'sent', decided_at: new Date().toISOString() }) });
  return { code: 200, body: { ok: true, to } };
}

const __bthHandler = async (event) => {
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
    if (b.action === 'send') {
      const id = parseInt(b.id, 10);
      if (!id) return reply(400, { error: 'bad_request' });
      const out = await sendEdit(id);
      return reply(out.code, out.body);
    }
    return reply(400, { error: 'bad_request' });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
