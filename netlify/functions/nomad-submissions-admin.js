// Admin side for what visitors send through Nomad: hidden gem stories (text or audio) and visitor feedback.
// Lists them, and lets Bob mark each one approved or dismissed. Approving does not publish anything by itself.
// Protected by the admin PIN (set NOMAD_ADMIN_PIN in Netlify to use a different one).
const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const { pinOk } = require('./_adminpin');

const AREAS = ['birchwood', 'downtown', 'abasand', 'thickwood', 'outlying', 'community'];
const WRITE = () => Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' });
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

// History and events stories live in the Stories page's own list ('stories'). Ours are the ones with an id like c12.
async function dropFromStories(id) {
  const cur = await sb('bth_content?key=eq.stories&select=data');
  const arr = cur && cur[0] && Array.isArray(cur[0].data) ? cur[0].data : null;
  if (!arr || !arr.some(x => x && x.id === 'c' + id)) return;
  await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'stories', data: arr.filter(x => x && x.id !== 'c' + id) }) });
}

const __bthHandler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return reply(204, {});
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Use POST' });
  if (!SB || !SB_KEY) return reply(503, { error: 'Not set up yet.' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
  const ip = ((event.headers && (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '')) + '').split(',')[0].trim() || 'anon';
  if (lockedOut(ip)) return reply(429, { error: 'Too many wrong PINs. Try again later.' });
  if (!(await pinOk(b.pin))) { noteFail(ip); return reply(401, { error: 'That PIN did not match.' }); }
  try {
    const cols = 'id,created_at,kind,title,image_url,lat,lng,published_id,place,story,story_original,fixes,credit_name,author_link,ok_to_publish,audio_url,status,decided_at,story_type,area';
    if (b.action === 'list') {
      const [open, done] = await Promise.all([
        sb(`nomad_submissions?status=eq.new&select=${cols}&order=created_at.desc&limit=100`),
        sb(`nomad_submissions?status=in.(approved,rejected,published)&select=${cols}&order=decided_at.desc.nullslast&limit=30`)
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
    if (b.action === 'delete') {
      // Removes the submission completely: the live Hidden Gems card (if any), its recording and photo in storage, and the row itself.
      const id = parseInt(b.id, 10);
      if (!id) return reply(400, { error: 'Bad request' });
      const rows = await sb(`nomad_submissions?id=eq.${id}&select=id,kind,image_url,audio_url,place`);
      const row = rows && rows[0];
      if (!row) return reply(404, { error: 'Not found' });
      if (row.kind === 'gem_photo') {
        const gp = await sb('bth_content?key=eq.gem_photos&select=data');
        const gd = gp && gp[0] && gp[0].data && typeof gp[0].data === 'object' ? gp[0].data : {};
        if (Array.isArray(gd[row.place])) {
          gd[row.place] = gd[row.place].filter(x => x && x.sid !== id);
          if (!gd[row.place].length) delete gd[row.place];
          await sb('bth_content?on_conflict=key', { method: 'POST', headers: WRITE(), body: JSON.stringify({ key: 'gem_photos', data: gd }) });
        }
      }
      if (row.kind === 'trail_tip') {
        const ct = await sb('bth_content?key=eq.community_trails&select=data');
        const cd = ct && ct[0] && ct[0].data && typeof ct[0].data === 'object' ? ct[0].data : {};
        if (Array.isArray(cd.items) && cd.items.some(x => x && x.sid === id)) {
          await sb('bth_content?on_conflict=key', { method: 'POST', headers: WRITE(), body: JSON.stringify({ key: 'community_trails', data: Object.assign({}, cd, { items: cd.items.filter(x => x && x.sid !== id) }) }) });
        }
      }
      if (row.kind === 'gem_tip') {
        const tp = await sb('bth_content?key=eq.gem_tips&select=data');
        const td = tp && tp[0] && tp[0].data && typeof tp[0].data === 'object' ? tp[0].data : {};
        if (Array.isArray(td[row.place])) {
          td[row.place] = td[row.place].filter(x => x && x.sid !== id);
          if (!td[row.place].length) delete td[row.place];
          await sb('bth_content?on_conflict=key', { method: 'POST', headers: WRITE(), body: JSON.stringify({ key: 'gem_tips', data: td }) });
        }
      }
      if (row.kind === 'gem_story') {
        await dropFromStories(id);
        const cur = await sb('bth_content?key=eq.community_gems&select=data');
        const data = cur && cur[0] && cur[0].data && typeof cur[0].data === 'object' ? cur[0].data : null;
        if (data && Array.isArray(data.items) && data.items.some(x => x && x.id === 'c' + id)) {
          await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'community_gems', data: Object.assign({}, data, { items: data.items.filter(x => x && x.id !== 'c' + id) }) }) });
        }
      }
      const pre = SB + '/storage/v1/object/public/story-media/';
      for (const u of [row.audio_url, row.image_url]) {
        if (typeof u === 'string' && u.indexOf(pre) === 0 && /^[A-Za-z0-9_\-.:\/]+$/.test(u)) {
          try { await fetch(SB + '/storage/v1/object/story-media/' + u.slice(pre.length), { method: 'DELETE', headers: H() }); } catch (e) { /* the row still goes */ }
        }
      }
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'DELETE', headers: Object.assign({ Prefer: 'return=minimal' }, H()) });
      return reply(200, { ok: true });
    }
    if (b.action === 'photo') {
      // Bob adds or replaces the photo on a story. The page shrinks it first and sends it as a JPEG data URL.
      // The new photo is saved to the story-media bucket, the row is updated, and if the story is already live its card is updated too.
      const id = parseInt(b.id, 10);
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.image || ''));
      if (!id || !m) return reply(400, { error: 'Bad request' });
      const buf = Buffer.from(m[1], 'base64');
      if (buf.length < 1000 || buf.length > 4 * 1024 * 1024) return reply(400, { error: 'That photo is empty or too large.' });
      const rows = await sb(`nomad_submissions?id=eq.${id}&select=id,kind,image_url,status,story_type`);
      const row = rows && rows[0];
      if (!row || row.kind !== 'gem_story') return reply(404, { error: 'Not found' });
      const path = 'nomad-img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
      const up = await fetch(SB + '/storage/v1/object/story-media/' + path, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'image/jpeg' }, body: buf });
      if (!up.ok) return reply(502, { error: 'The photo did not upload. Try again.' });
      const pre = SB + '/storage/v1/object/public/story-media/';
      const url = pre + path;
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ image_url: url }) });
      if (row.status === 'published') {
        const gid = 'c' + id;
        if (row.story_type === 'history') {
          const sc = await sb('bth_content?key=eq.stories&select=data');
          const arr = sc && sc[0] && Array.isArray(sc[0].data) ? sc[0].data : null;
          if (arr && arr.some(x => x && x.id === gid)) {
            await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'stories', data: arr.map(x => x && x.id === gid ? Object.assign({}, x, { reference_image: url }) : x) }) });
          }
        } else {
          const cur = await sb('bth_content?key=eq.community_gems&select=data');
          const data = cur && cur[0] && cur[0].data && typeof cur[0].data === 'object' ? cur[0].data : null;
          if (data && Array.isArray(data.items) && data.items.some(x => x && x.id === gid)) {
            await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'community_gems', data: Object.assign({}, data, { items: data.items.map(x => x && x.id === gid ? Object.assign({}, x, { img: url }) : x) }) }) });
          }
        }
      }
      // The photo it replaces is removed from storage once the new one is saved.
      const old = row.image_url;
      if (typeof old === 'string' && old.indexOf(pre) === 0 && /^[A-Za-z0-9_\-.:\/]+$/.test(old)) {
        try { await fetch(SB + '/storage/v1/object/story-media/' + old.slice(pre.length), { method: 'DELETE', headers: H() }); } catch (e) { /* the new photo is already saved */ }
      }
      return reply(200, { ok: true, image_url: url });
    }
    if (b.action === 'photo_ok') {
      // A visitor photo: approving adds it under its gem on the Hidden Gems page.
      const id = parseInt(b.id, 10);
      if (!id) return reply(400, { error: 'Bad request' });
      const rows = await sb(`nomad_submissions?id=eq.${id}&select=id,kind,image_url,place,credit_name`);
      const row = rows && rows[0];
      if (!row || row.kind !== 'gem_photo' || !/^[a-z0-9-]{1,60}$/i.test(row.place || '') || !row.image_url) return reply(404, { error: 'Not found' });
      const gp = await sb('bth_content?key=eq.gem_photos&select=data');
      const gd = gp && gp[0] && gp[0].data && typeof gp[0].data === 'object' ? gp[0].data : {};
      const list = (Array.isArray(gd[row.place]) ? gd[row.place] : []).filter(x => x && x.sid !== id);
      list.push({ sid: id, src: row.image_url, by: row.credit_name || '' });
      gd[row.place] = list;
      await sb('bth_content?on_conflict=key', { method: 'POST', headers: WRITE(), body: JSON.stringify({ key: 'gem_photos', data: gd }) });
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status: 'published', decided_at: new Date().toISOString() }) });
      return reply(200, { ok: true, status: 'published' });
    }
    if (b.action === 'trail_ok') {
      // A trail a visitor sent in: approving adds it to the Trails list.
      const id = parseInt(b.id, 10);
      if (!id) return reply(400, { error: 'Bad request' });
      const rows = await sb(`nomad_submissions?id=eq.${id}&select=id,kind,title,story,place,credit_name,lat,lng`);
      const row = rows && rows[0];
      if (!row || row.kind !== 'trail_tip' || !row.title || !row.story) return reply(404, { error: 'Not found' });
      const ct = await sb('bth_content?key=eq.community_trails&select=data');
      const cd = ct && ct[0] && ct[0].data && typeof ct[0].data === 'object' ? ct[0].data : {};
      const items = (Array.isArray(cd.items) ? cd.items : []).filter(x => x && x.sid !== id);
      items.push({ sid: id, name: row.title, area: row.place || '', note: row.story, by: row.credit_name || '', lat: row.lat, lng: row.lng });
      await sb('bth_content?on_conflict=key', { method: 'POST', headers: WRITE(), body: JSON.stringify({ key: 'community_trails', data: Object.assign({}, cd, { items }) }) });
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status: 'published', decided_at: new Date().toISOString() }) });
      return reply(200, { ok: true, status: 'published' });
    }
    if (b.action === 'tip_ok') {
      // A visitor's story about what to expect: approving shows it on that gem or trail.
      const id = parseInt(b.id, 10);
      if (!id) return reply(400, { error: 'Bad request' });
      const rows = await sb(`nomad_submissions?id=eq.${id}&select=id,kind,story,place,credit_name,lat,lng`);
      const row = rows && rows[0];
      if (!row || row.kind !== 'gem_tip' || !/^[a-z0-9-]{1,60}$/i.test(row.place || '') || !row.story) return reply(404, { error: 'Not found' });
      const tp = await sb('bth_content?key=eq.gem_tips&select=data');
      const td = tp && tp[0] && tp[0].data && typeof tp[0].data === 'object' ? tp[0].data : {};
      const list = (Array.isArray(td[row.place]) ? td[row.place] : []).filter(x => x && x.sid !== id);
      list.push(Object.assign({ sid: id, text: row.story, by: row.credit_name || '' }, row.lat != null && row.lng != null ? { lat: Number(row.lat), lng: Number(row.lng) } : {}));
      td[row.place] = list;
      await sb('bth_content?on_conflict=key', { method: 'POST', headers: WRITE(), body: JSON.stringify({ key: 'gem_tips', data: td }) });
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status: 'published', decided_at: new Date().toISOString() }) });
      return reply(200, { ok: true, status: 'published' });
    }
    if (b.action === 'publish' || b.action === 'unpublish') {
      const id = parseInt(b.id, 10);
      if (!id) return reply(400, { error: 'Bad request' });
      const rows = await sb(`nomad_submissions?id=eq.${id}&select=id,kind,image_url,audio_url,status`);
      const row = rows && rows[0];
      if (!row || row.kind !== 'gem_story') return reply(404, { error: 'Not found' });
      const type = b.type === 'history' ? 'history' : 'gem';
      const gid = 'c' + id;
      const cur = await sb('bth_content?key=eq.community_gems&select=data');
      const data = cur && cur[0] && cur[0].data && typeof cur[0].data === 'object' ? cur[0].data : {};
      const prev = (Array.isArray(data.items) ? data.items : []).find(x => x && x.id === gid) || {};
      let items = (Array.isArray(data.items) ? data.items : []).filter(x => x && x.id !== gid);
      let hist = null;
      if (b.action === 'publish') {
        const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
        const title = clean(b.title, 120), by = clean(b.author, 60), place = clean(b.place, 200);
        const story = String(b.story == null ? '' : b.story).replace(/\r/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000);
        let link = clean(b.link, 300).replace(/\s/g, '');
        if (link) { if (!/^https?:\/\//i.test(link)) link = 'https://' + link; try { const x = new URL(link); link = /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href.slice(0, 300) : ''; } catch (e) { link = ''; } }
        const lat = Number(b.lat), lng = Number(b.lng);
        if (!title) return reply(400, { error: 'Add a title first.' });
        if (!story || (story.length < 20 && !row.audio_url)) return reply(400, { error: 'The story text is missing.' });
        if (type === 'gem') {
          if (!(Number.isFinite(lat) && Number.isFinite(lng) && lat >= 54.5 && lat <= 58.5 && lng >= -114.5 && lng <= -109.5)) return reply(400, { error: 'Set the map spot first. It needs a latitude and longitude near Fort McMurray.' });
          await dropFromStories(id);
          items.push({ id: gid, area: AREAS.includes(b.area) ? b.area : 'community', title, by, link, place, story, img: row.image_url || '', audio: row.audio_url || '', lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, radius: prev.radius || undefined, photos: prev.photos || undefined, note: prev.note || undefined, at: new Date().toISOString() });
        } else {
          const sc = await sb('bth_content?key=eq.stories&select=data');
          const arr = sc && sc[0] && Array.isArray(sc[0].data) ? sc[0].data : null;
          if (!arr) return reply(502, { error: 'Could not read the Stories list. Try again.' });
          hist = arr.filter(x => x && x.id !== gid);
          const text = story === 'Audio story. Listen to the recording.' ? '' : story;
          hist.push({ id: gid, kind: 'story', by, link, title, short_description: place, reference_image: row.image_url || '', map_link: '', story_title: title, story_text: text.trim(), story_image: '', audio_file: row.audio_url || '', status: 'published', sort_order: hist.reduce((m, x) => Math.max(m, (x && x.sort_order) || 0), 0) + 1 });
        }
      } else {
        await dropFromStories(id);
      }
      if (hist) await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'stories', data: hist }) });
      await sb('bth_content?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H()), body: JSON.stringify({ key: 'community_gems', data: Object.assign({}, data, { items }) }) });
      const status = b.action === 'publish' ? 'published' : 'approved';
      await sb(`nomad_submissions?id=eq.${id}`, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H()), body: JSON.stringify({ status, published_id: b.action === 'publish' ? gid : null, area: AREAS.includes(b.area) ? b.area : null, story_type: type, decided_at: new Date().toISOString() }) });
      return reply(200, { ok: true, status });
    }
    return reply(400, { error: 'Bad request' });
  } catch (e) {
    return reply(502, { error: 'Something went wrong. Try again.' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
