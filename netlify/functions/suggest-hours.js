// Beyond the Highway: "Fill in from Google" suggestion for a business's card editor.
//
// The owner taps a button in edit-card.html. This function checks their edit link, asks
// Google Places for the business's opening hours and phone number, and sends back a
// SUGGESTION in the same shape the editor uses. Nothing is saved here. The owner reviews
// the suggestion, fixes anything wrong, and taps Save. Google's raw response is never stored.
//
// Needs the same GOOGLE_PLACES_KEY already used for geocoding, plus the Supabase env vars.
// Tip: set a daily quota on the Places API in Google Cloud as a spending safety net.

const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const GOOGLE_KEY = process.env.GOOGLE_PLACES_KEY;

const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Light per-card throttle (best effort: resets when the function goes cold).
const recent = new Map();
const LIMIT = 6, WINDOW_MS = 60 * 60 * 1000;
function throttled(id) {
  const now = Date.now();
  const hits = (recent.get(id) || []).filter(t => now - t < WINDOW_MS);
  if (hits.length >= LIMIT) { recent.set(id, hits); return true; }
  hits.push(now); recent.set(id, hits);
  if (recent.size > 500) recent.clear();
  return false;
}

const pad = n => String(n).padStart(2, '0');
const hhmm = m => pad(Math.floor(((m % 1440) + 1440) % 1440 / 60)) + ':' + pad(((m % 60) + 60) % 60);

// Google "periods" (day 0 = Sunday) -> the editor's 7-day shape (index 0 = Sunday).
// One shift per day maps straight across. Two shifts become opening, a break, closing.
// More than two shifts are simplified and flagged so the owner knows to check.
function periodsToWeek(periods) {
  const blank = () => ({ closed: true, from: '', to: '', bf: '', bt: '' });
  const week = [0, 1, 2, 3, 4, 5, 6].map(blank);
  if (!Array.isArray(periods) || !periods.length) return { week: null, complex: false };

  // Open around the clock: Google sends a single period with no close time.
  if (periods.length === 1 && periods[0].open && !periods[0].close) {
    return { week: week.map(() => ({ closed: false, from: '00:00', to: '00:00', bf: '', bt: '' })), complex: false };
  }

  const byDay = [[], [], [], [], [], [], []];
  for (const p of periods) {
    if (!p || !p.open || !p.close) continue;
    const d = p.open.day;
    if (!(d >= 0 && d <= 6)) continue;
    const s = (p.open.hour || 0) * 60 + (p.open.minute || 0);
    const e = (p.close.hour || 0) * 60 + (p.close.minute || 0);
    byDay[d].push({ s, e });
  }

  let complex = false;
  byDay.forEach((list, d) => {
    list.sort((a, b) => a.s - b.s);
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    const day = { closed: false, from: hhmm(first.s), to: hhmm(last.e), bf: '', bt: '' };
    if (list.length === 2 && first.e > first.s && first.e < last.s && last.e > last.s) {
      day.bf = hhmm(first.e); day.bt = hhmm(last.s);
    } else if (list.length > 1) {
      complex = true;
    }
    week[d] = day;
  });
  return { week, complex };
}

exports.periodsToWeek = periodsToWeek;

const __bthHandler = async function (event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Use POST' });
  if (!GOOGLE_KEY || !SB || !SB_KEY) return json(500, { error: 'Not set up yet' });

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Bad request' }); }
  const id = clean(body.id, 80), token = clean(body.token, 200), title = clean(body.title, 120);
  if (!id || !token || !title) return json(400, { error: 'Missing details' });

  try {
    // Only someone holding this card's edit link may use this.
    const chk = await fetch(`${SB}/rest/v1/rpc/bth_card_check`, {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id, p_token: token })
    });
    if (!chk.ok || (await chk.json()) !== true) return json(403, { error: 'Check your edit link' });
    if (throttled(id)) return json(429, { error: 'Too many tries. Please try again in an hour.' });

    const req = { textQuery: `${title}, Fort McMurray, Alberta`, maxResultCount: 1 };
    const lat = Number(body.lat), lng = Number(body.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      req.locationBias = { circle: { center: { latitude: lat, longitude: lng }, radius: 4000.0 } };
    }
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_KEY,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.regularOpeningHours,places.nationalPhoneNumber,places.websiteUri'
      },
      body: JSON.stringify(req)
    });
    if (!res.ok) return json(502, { error: 'Google did not answer. Please try again.' });
    const data = await res.json();

    // Remember that Google was asked, so automatic lookups happen once per business.
    try {
      await fetch(`${SB}/rest/v1/rpc/bth_card_update`, {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: id, p_token: token, p_updates: { googleChecked: new Date().toISOString().slice(0, 10) } })
      });
    } catch (e) { /* best effort */ }
    const p = data.places && data.places[0];
    if (!p) return json(200, { matched: false });

    const { week, complex } = periodsToWeek(p.regularOpeningHours && p.regularOpeningHours.periods);
    return json(200, {
      matched: true,
      name: clean(p.displayName && p.displayName.text, 120),
      address: clean(p.formattedAddress, 200),
      phone: clean(p.nationalPhoneNumber, 40),
      website: clean(p.websiteUri, 300),
      hoursWeek: week,
      complex
    });
  } catch (err) {
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
