// Beyond the Highway: one clean, combined record per place, for the AI agent (and anything else
// that needs to search the directory).
//
// It reads four things that already live in Supabase and joins them:
//   places_items      the directory listings (name, category, tags, Local Favourite, ...)
//   places_cards      the paid cards owners fill in (about, tags, hours, phone)
//   onnow_content     this week's On Now lineup
//   recommendations_live   approved Locals' Picks
//
// A business listed under several categories (for example Fine Dining and Restaurants) comes
// back as ONE place with all of its categories. Only safe, public fields are returned.
//
// GET /.netlify/functions/places-feed                 whole feed
// GET /.netlify/functions/places-feed?q=breakfast     search, best matches first
//   optional: &category=Cafes  &open=1 (open right now)  &favourites=1  &tag=Patio  &limit=10
//   near me:  &lat=56.73&lng=-111.38  (or &nearPlace=The Keg)  &radiusKm=3   adds distanceKm and favours close matches
//
// Uses the Supabase env vars that already exist. It never writes anything.

const SB = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

const TZ = 'America/Edmonton';
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 400);

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, ' ').replace(/&/g, ' and ').replace(/['’]/g, '')
    .replace(/\bthe\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}
function sameName(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return false;
  return a === b || (' ' + a + ' ').indexOf(' ' + b + ' ') > -1 || (' ' + b + ' ').indexOf(' ' + a + ' ') > -1;
}
function stockClean(t) {
  return String(t || '').replace(/\s*Use this listing for[^.]*\.?/gi, '').replace(/\s*Useful for [^.]*searches\.?/gi, '').trim();
}

// ---------- open now (Edmonton time) ----------
const DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function edmontonNow(now) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = {}; f.formatToParts(now || new Date()).forEach(x => { p[x.type] = x.value; });
  return { ymd: p.year + '-' + p.month + '-' + p.day, dow: DOW[p.weekday], min: (+p.hour) * 60 + (+p.minute) };
}
function mins(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
  return m ? (+m[1]) * 60 + (+m[2]) : null;
}
function fmt(min) {
  min = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'pm' : 'am', h12 = h % 12 || 12;
  return h12 + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap;
}
function dayOpen(d) { return d && !d.closed && mins(d.from) !== null && mins(d.to) !== null; }
// Is this day's schedule open at minute `m`? (ignores the spill-over from the day before)
function openAt(d, m) {
  if (!dayOpen(d)) return false;
  const f = mins(d.from), t = mins(d.to);
  const overnight = t <= f;
  const inside = overnight ? m >= f : (m >= f && m < t);
  if (!inside) return false;
  const bf = mins(d.bf), bt = mins(d.bt);
  if (bf !== null && bt !== null && m >= bf && m < bt) return false;
  return true;
}
// week: array of 7 {closed,from,to,bf,bt}, index 0 = Sunday. specials: [{date,closed,from,to}].
function openStatus(week, specials, now) {
  if (!Array.isArray(week) || week.length !== 7) return null;
  const n = edmontonNow(now);
  const sp = (Array.isArray(specials) ? specials : []).find(s => s && s.date === n.ymd);
  const today = sp ? { closed: !!sp.closed, from: sp.from, to: sp.to, bf: '', bt: '' } : week[n.dow];
  const yest = week[(n.dow + 6) % 7];
  let open = openAt(today, n.min);
  // late-night spill from yesterday (open until 2 am, for example)
  if (!open && dayOpen(yest) && mins(yest.to) <= mins(yest.from) && n.min < mins(yest.to)) open = true;
  const out = { open, today: dayOpen(today) ? fmt(mins(today.from)) + ' to ' + fmt(mins(today.to)) : 'Closed today' };
  if (sp) out.special = clean(sp.label || 'Special hours', 40);
  if (open) {
    const closeMin = dayOpen(today) && openAt(today, n.min) ? mins(today.to) : mins(yest.to);
    out.closes = fmt(closeMin);
  } else if (dayOpen(today) && n.min < mins(today.from)) {
    out.opensToday = fmt(mins(today.from));
  }
  return out;
}

// ---------- building the feed ----------
const TIER_RANK = { 'Top Pick': 3, 'Spotlight': 3, 'Featured': 2, 'Ambassador': 1 };
function cleanTags(list) {
  const out = [], seen = {};
  (Array.isArray(list) ? list : []).forEach(t => {
    t = clean(t, 24).replace(/[<>]/g, '');
    const k = t.toLowerCase();
    if (t && !seen[k]) { seen[k] = 1; out.push(t); }
  });
  return out;
}
const bizLinks = require('./_bizlinks');
function slug(s) { return norm(s).replace(/\s+/g, '-').slice(0, 60) || 'place'; }

function buildFeed(data, now) {
  // Two lists: the visitor Places directory and the resident Local Business directory.
  const items = (Array.isArray(data.items) ? data.items : []).map(it => Object.assign({}, it, { _src: 'places.html' }))
    .concat((Array.isArray(data.local) ? data.local : []).map(it => Object.assign({}, it, { _src: 'local-business.html' })));
  const cardsArr = Array.isArray(data.cards) ? data.cards : [];
  const cards = {}; cardsArr.forEach(c => { if (c && c.id) cards[c.id] = c; });
  const onnow = data.onnow && Array.isArray(data.onnow.venues) ? data.onnow : null;
  const recs = (Array.isArray(data.recs) ? data.recs : []).filter(r => r && !r.example && r.name);

  const byName = new Map(), catPage = {};
  items.forEach(it => {
    if (!it || !it.title) return;
    const k = norm(it.title);
    if (!k) return;
    let p = byName.get(k);
    if (!p) { p = { name: clean(it.title, 120), categories: [], pages: [], tier: '', rank: 0, localFav: false, tags: [], notes: [], summary: '', about: '', phone: '', website: '', lat: null, lng: null, onNow: false, patio: false, card: null }; byName.set(k, p); }
    const catList = Array.isArray(it.categories) && it.categories.length ? it.categories : [it.category];
    catList.forEach(cv => { const cat = clean(cv, 60); if (cat && p.categories.indexOf(cat) < 0) { p.categories.push(cat); catPage[cat] = catPage[cat] === 'places.html' ? 'places.html' : it._src; } });
    if (p.pages.indexOf(it._src) < 0) p.pages.push(it._src);
    const r = TIER_RANK[it.tier] || 0;
    if (r > p.rank) { p.rank = r; p.tier = it.tier; }
    if (it.localFav) p.localFav = true;
    if (it.area && !p.area) p.area = clean(it.area, 40);
    p.tags = cleanTags(p.tags.concat(it.tags || []));
    if (it.askMacNotes) { const n = clean(it.askMacNotes, 400); if (n && p.notes.indexOf(n) < 0) p.notes.push(n); }
    const sum = clean(it.summary, 240); if (sum.length > p.summary.length) p.summary = sum;
    if (it.tempClosed) p.tempClosed = true;
    const ab = clean(stockClean(it.details), 600); if (ab.length > p.about.length) p.about = ab;
    if (!p.phone && it.phone) p.phone = clean(it.phone, 30);
    if (!p.website && it.website) p.website = clean(it.website, 200);
    if (!p.facebook && it.facebook) p.facebook = clean(it.facebook, 200);
    if (!p.instagram && it.instagram) p.instagram = clean(it.instagram, 200);
    if (!p.address && it.address) p.address = clean(it.address, 160);
    if (p.lat === null && Number.isFinite(+it.lat) && it.lat) { p.lat = +it.lat; p.lng = +it.lng; }
    if (it.onNow) p.onNow = true;
    if (it.patio) p.patio = true;
    if (it.cardId && cards[it.cardId] && !p.card) p.card = cards[it.cardId];
  });

  const places = [];
  byName.forEach((p, k) => {
    const c = p.card || {};
    const BL = bizLinks.resolve({ website: p.website }, Object.assign({}, p.facebook ? { facebook: p.facebook } : {}, p.instagram ? { instagram: p.instagram } : {}, p.address ? { address: p.address } : {}, data.links && typeof data.links === 'object' ? data.links[k] : null));
    const tags = cleanTags(p.tags.concat(c.tags || []));
    const own = clean(c.about, 600);
    const place = {
      id: slug(p.name),
      name: p.name,
      page: p.pages.indexOf('places.html') > -1 ? 'places.html' : 'local-business.html',
      categories: p.categories,
      tier: p.tier || 'Standard',
      localFavourite: p.localFav,
      summary: clean(c.tagline, 200) || p.summary,
      about: own || p.about,
      tags,
      notes: p.notes.join(' '),
      phone: clean(c.phone, 30) || p.phone || clean(BL.phone, 30),
      website: BL.site,
      facebook: BL.facebook, instagram: BL.instagram, address: clean(c.address, 160) || clean(BL.address, 160),
      lat: p.lat, lng: p.lng,
      area: p.area || '',
      hasPatio: p.patio,
      hasMenu: !!(c.menu && ((c.menu.sections && c.menu.sections.length) || (c.menu.photos && c.menu.photos.length)))
    };
    // what is on the menu or catalogue (only paid cards have one): item names, short descriptions and prices
    const menuItems = [];
    if (c.menu && Array.isArray(c.menu.sections)) {
      c.menu.sections.forEach(sec => {
        if (!sec || !Array.isArray(sec.items)) return;
        sec.items.forEach(mi => {
          if (!mi || !mi.name || menuItems.length >= 300) return;
          const nm = clean(mi.name, 80); if (!nm) return;
          const e = { name: nm };
          const d = clean(mi.desc, 140); if (d) e.desc = d;
          const pr = clean(String(mi.price == null ? '' : mi.price), 12); if (pr) e.price = pr;
          const sn = clean(sec.name, 40); if (sn) e.section = sn;
          menuItems.push(e);
        });
      });
    }
    if (menuItems.length) place.menuItems = menuItems;
    // the card photo, as a path or web address, with the focus point the owner chose
    const ph = clean(c.photo, 400);
    if (ph && !/^data:/i.test(ph) && !/^javascript:/i.test(ph)) {
      place.photo = ph;
      const pp = c.photoPos || {};
      if (Number.isFinite(+pp.x) && Number.isFinite(+pp.y)) place.photoPos = { x: Math.max(0, Math.min(100, +pp.x)), y: Math.max(0, Math.min(100, +pp.y)) };
    }
    // hotel and stay details (check in and out times and amenity lines), only on cards that have them
    if (c.stay && typeof c.stay === 'object') {
      const lines = (Array.isArray(c.stay.lines) ? c.stay.lines : []).map(l => ({ k: clean(l && l.k, 60), v: clean(l && l.v, 200) })).filter(l => l.k && l.v).slice(0, 40);
      const ci = clean(c.stay.checkin, 30), co = clean(c.stay.checkout, 30);
      if (lines.length || ci || co) place.stay = { checkin: ci, checkout: co, lines };
    }
    // hours (only paid cards have them)
    const week = Array.isArray(c.hoursWeek) && c.hoursWeek.length === 7 ? c.hoursWeek : null;
    const hoursText = clean(c.hours, 300);
    if (hoursText || week) {
      place.hours = { text: hoursText, note: clean(c.hoursNote, 90) };
      const st = week ? openStatus(week, c.hoursSpecial, now) : null;
      if (st) place.openNow = st;
    }
    // this week's On Now lineup
    if (onnow) {
      const v = onnow.venues.find(x => x && sameName(x.venue, p.name) && (x.events || []).length);
      const up = (onnow.upcoming || []).filter(u => u && sameName(u.v, p.name)).slice(0, 4);
      if (v || up.length) {
        place.lineup = {
          range: clean(onnow.range, 40),
          thisWeek: v ? v.events.slice(0, 10).map(e => ({ when: clean(e.d, 40), what: clean(e.n, 120) })) : [],
          upcoming: up.map(u => ({ when: clean(u.d, 40), what: clean(u.n, 120) }))
        };
      }
    }
    // Locals' Picks
    const mine = recs.filter(r => sameName(r.name, p.name));
    if (mine.length) {
      const rated = mine.filter(r => Number.isFinite(+r.stars) && +r.stars > 0);
      place.recommendations = {
        count: mine.length,
        averageStars: rated.length ? Math.round(rated.reduce((a, r) => a + (+r.stars), 0) / rated.length * 10) / 10 : null,
        quotes: mine.filter(r => r.blurb).slice(0, 3).map(r => clean(r.blurb, 200))
      };
    }
    places.push(place);
  });
  places.sort((a, b) => a.name.localeCompare(b.name));
  const cats = {};
  places.forEach(p => p.categories.forEach(c => { cats[c] = (cats[c] || 0) + 1; }));
  return { generatedAt: (now || new Date()).toISOString(), count: places.length, categories: cats, categoryPages: catPage, places };
}

// ---------- distance ----------
function km(aLat, aLng, bLat, bLng) {
  const R = 6371, rad = d => d * Math.PI / 180;
  const dLat = rad(bLat - aLat), dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function validPoint(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
}

// ---------- searching ----------
const SYNONYMS = {
  breakfast: ['brunch', 'eggs', 'pancakes', 'morning', 'waffles'],
  brunch: ['breakfast'],
  coffee: ['cafe', 'espresso', 'latte', 'bakery'],
  cafe: ['coffee', 'bakery'],
  pizza: ['donair', 'italian'],
  hvac: ['heating', 'furnace', 'air conditioning', 'ventilation'],
  heating: ['furnace', 'hvac'],
  plumber: ['plumbing'],
  hotel: ['hotels', 'stay', 'lodging', 'motel', 'inn', 'suites'],
  stay: ['hotel', 'lodging', 'campground'],
  bar: ['pub', 'nightlife', 'lounge', 'drinks'],
  pub: ['bar', 'nightlife', 'drinks'],
  drinks: ['bar', 'pub', 'cocktails'],
  kids: ['family', 'children', 'playground'],
  family: ['kids', 'family friendly'],
  gas: ['fuel', 'gas stations', 'diesel'],
  taxi: ['cab', 'ride'],
  food: ['restaurants', 'dining', 'eat'],
  eat: ['restaurants', 'dining', 'food'],
  dinner: ['restaurants', 'fine dining', 'dining'],
  lunch: ['restaurants', 'fast food', 'cafe'],
  steak: ['steakhouse', 'fine dining'],
  fishing: ['lakes', 'outfitters', 'fish'],
  hiking: ['trails', 'walking'],
  skate: ['skating', 'rinks', 'skate parks'],
  tire: ['tires', 'tyre', 'auto repair', 'mechanic', 'automotive'],
  tires: ['tire', 'auto repair', 'mechanic'],
  flat: ['tire', 'auto repair'],
  mechanic: ['auto repair', 'garage', 'automotive'],
  car: ['auto repair', 'automotive', 'mechanic'],
  oil: ['auto repair', 'mechanic', 'automotive'],
  music: ['live music', 'band', 'karaoke']
};
const STOP = new Set(['small', 'big', 'nice', 'a', 'an', 'the', 'in', 'on', 'at', 'for', 'to', 'of', 'and', 'or', 'me', 'my', 'i', 'is', 'are', 'near', 'best', 'good', 'great', 'where', 'what', 'find', 'any', 'some', 'there', 'town', 'fort', 'mcmurray', 'around', 'looking', 'need', 'want', 'with', 'that', 'can', 'get']);

// Everyday words -> directory words. Built in, plus a big shared list, plus words approved in the nomad_synonyms entry.
const VOCAB = require('./_nomad-vocab.js');
let LEARNED = {}, LEARNED_P = {};
// nomad_synonyms = { words: { word: [..] }, phrases: { 'great night out': { to: [..], n, last } } }. Words are approved by hand, phrases are learned from chats.
function setLearned(obj) { const o = obj && typeof obj === 'object' ? obj : {}; LEARNED = o.words && typeof o.words === 'object' ? o.words : {}; LEARNED_P = o.phrases && typeof o.phrases === 'object' ? o.phrases : {}; }
const syn = t => [].concat(SYNONYMS[t] || [], VOCAB[t] || [], Array.isArray(LEARNED[t]) ? LEARNED[t].map(String) : []);

function tokens(q) {
  let base = norm(q).split(' ').filter(t => t && !STOP.has(t));
  // A trailing company word ("SARGI & CO", "Acme Inc") matches hundreds of unrelated places and buries the real name, so drop it when another word remains.
  while (base.length > 1 && /^(co|inc|ltd|llc|corp|company)$/.test(base[base.length - 1])) base = base.slice(0, -1);
  const set = new Set(base);
  const extra = new Set();
  base.forEach(t => {
    syn(t).forEach(s => extra.add(s));
    if (t.length > 3 && t.endsWith('s')) set.add(t.slice(0, -1));
  });
  // Whole phrases Nomad has learned, e.g. "great night out" -> live music, bars.
  const nq = ' ' + norm(q) + ' ';
  Object.keys(LEARNED_P).forEach(k => { if (nq.indexOf(' ' + k + ' ') > -1 && LEARNED_P[k] && Array.isArray(LEARNED_P[k].to)) LEARNED_P[k].to.forEach(s => extra.add(String(s))); });
  // The words in order, with endings trimmed (painter, painting, paints -> paint), so "face painter" lines up with a listing or tag that says "face paint".
  const stem = w => w.length > 5 && /(ers|ing)$/.test(w) ? w.slice(0, -3) : w.length > 4 && /(er|es)$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
  const phrase = base.length > 1 ? base.map(stem).join(' ') : '';
  return { main: Array.from(set), extra: Array.from(extra), phrase };
}
const GENERIC = new Set(['kid', 'kids', 'child', 'children', 'family', 'families', 'toddler', 'toddlers', 'baby', 'babies', 'fun', 'cheap', 'free', 'little', 'young']);
function hay(s) { return ' ' + norm(s) + ' '; }
// Menu text keeps what is in brackets, because that is often the useful part, e.g. "(Gluten-Free)".
function hayM(s) { return ' ' + norm(String(s || '').replace(/[()]/g, ' ')) + ' '; }

// True when two words differ by at most one letter (or two for long words).
function near(a, b) {
  if (a === b) return true;
  const max = Math.max(a.length, b.length) >= 8 ? 2 : 1;
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = []; for (let j = 0; j <= b.length; j++) prev.push(j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    prev = cur;
  }
  return prev[b.length] <= max;
}
function scorePlace(p, tk, now) {
  let s = 0;
  const name = hay(p.name), cats = hay(p.categories.join(' ')), tags = hay(p.tags.join(' ')),
    text = hay([p.summary, p.about, p.notes].join(' ')), show = hay(p.lineup ? p.lineup.thisWeek.concat(p.lineup.upcoming).map(e => e.what + ' ' + e.when).join(' ') : ''), rec = hay(((p.recommendations && p.recommendations.quotes) || []).join(' '));
  const hit = (h, t) => h.indexOf(' ' + t) > -1 || h.indexOf(t + ' ') > -1 && t.length > 3;
  // Menu or catalogue items: asking for a dish or product finds the business that lists it.
  let mName = ' ', mDesc = ' ';
  if (p.menuItems && p.menuItems.length) {
    if (!p._mh) Object.defineProperty(p, '_mh', { enumerable: false, value: { n: hayM(p.menuItems.map(i => i.name).join(' ')), d: hayM(p.menuItems.map(i => (i.desc || '') + ' ' + (i.section || '')).join(' ')) } });
    mName = p._mh.n; mDesc = p._mh.d;
  }
  tk.main.forEach(t => {
    if (hit(mName, t)) s += 5; if (hit(mDesc, t)) s += 2.5;
    if (hit(name, t)) s += 6; if (hit(tags, t)) s += 5; if (hit(cats, t)) s += 4; if (hit(text, t)) s += 2; if (hit(rec, t)) s += 3; if (hit(show, t)) s += 4;
  });
  tk.extra.forEach(t => {
    const parts = norm(t); if (!parts) return;
    if (mName.indexOf(' ' + parts) > -1) s += 2.5; if (mDesc.indexOf(' ' + parts) > -1) s += 1;
    if (tags.indexOf(' ' + parts) > -1) s += 3; if (cats.indexOf(' ' + parts) > -1) s += 2.5; if (text.indexOf(' ' + parts) > -1) s += 1; if (rec.indexOf(' ' + parts) > -1) s += 1.5; if (show.indexOf(' ' + parts) > -1) s += 3;
  });
  // Several words in a row that read the same in the listing (name, tag, summary or About) are a much better match than the words scattered around.
  if (tk.phrase) {
    const ph = ' ' + tk.phrase;
    if (name.indexOf(ph) > -1 || tags.indexOf(ph) > -1) s += 30; else if (text.indexOf(ph) > -1) s += 26;
  }
  // Business names people type loosely: "trav triv" for TravTriv, "tim hortens" for Tim Hortons.
  // Spaces are ignored, and a name word that is one small typo away still counts.
  const q0 = tk.main.filter(t => t.length > 1);
  if (q0.length) {
    const nameC = name.replace(/ /g, ''), qC = q0.join('');
    if (qC.length >= 5 && nameC.indexOf(qC) > -1) s += 8;
    // Run-together or misspelled names, e.g. "blackonix" for "The Black Onyx Boutique".
    else if (qC.length >= 6) {
      let close = false;
      for (let i = 0; i + qC.length - 1 <= nameC.length && !close; i++) for (let L = qC.length - 1; L <= qC.length + 1 && !close; L++) if (i + L <= nameC.length && near(qC, nameC.substr(i, L))) close = true;
      if (close) s += 6;
    }
    const nameWords = name.trim().split(' ').filter(Boolean);
    q0.forEach(t => {
      if (t.length < 4 || hit(name, t)) return;
      if (nameWords.some(w => w.length >= 4 && near(t, w))) s += 4;
    });
  }
  if (s <= 0) return 0;
  if (p.localFavourite) s += 3;
  if (p.tier === 'Top Pick' || p.tier === 'Spotlight') s += 1.5; else if (p.tier === 'Featured') s += 1;
  if (p.recommendations) s += Math.min(3, p.recommendations.count) * 0.7 + ((p.recommendations.averageStars || 0) >= 4.5 ? 1 : 0);
  if (p.openNow && p.openNow.open) s += 0.5;
  return s;
}

// The menu or catalogue items that match what the visitor asked for (up to 4), so Nomad can name the dish and its price.
function menuHits(p, tk) {
  if (!p.menuItems || !p.menuItems.length) return [];
  const out = [];
  const test = (txt, terms) => terms.some(t => { const h = hayM(txt); return h.indexOf(' ' + t) > -1 || (t.length > 3 && h.indexOf(t + ' ') > -1); });
  const mainTerms = tk.main.filter(t => !GENERIC.has(t)), extraTerms = tk.extra.map(norm).filter(Boolean);
  // items named after the words asked for come first, then items whose description mentions them
  [[i => test(i.name, mainTerms)], [i => test(i.section || '', mainTerms)], [i => test(i.desc || '', mainTerms)], [i => test(i.name, extraTerms)]].forEach(([f]) => {
    p.menuItems.forEach(i => { if (out.length < 4 && out.indexOf(i) < 0 && f(i)) out.push(i); });
  });
  return out.map(i => { const o = { item: i.name }; if (i.price) o.price = i.price; if (i.section) o.section = i.section; return o; });
}

function p0(p, cat) { const c = norm(cat); return p.categories.some(x => norm(x) === c || norm(x).indexOf(c) > -1); }

function search(feed, params, now) {
  params = params || {};
  let list = feed.places.slice();
  // "Near me": from a phone's location (lat, lng) or from a named place (nearPlace, e.g. "The Keg").
  let origin = null, originName = '';
  if (validPoint(+params.lat, +params.lng)) origin = { lat: +params.lat, lng: +params.lng };
  else if (params.nearPlace) {
    const ref = list.find(p => p.lat !== null && sameName(p.name, params.nearPlace));
    if (ref) { origin = { lat: ref.lat, lng: ref.lng }; originName = ref.name; }
  }
  let noGeo = [];
  if (origin) {
    noGeo = list.filter(p => p.lat === null && p.name !== originName);   // no coordinates yet: kept as a last-place fallback for text searches
    list = list.filter(p => p.lat !== null && p.name !== originName).map(p => Object.assign({}, p, { distanceKm: Math.round(km(origin.lat, origin.lng, p.lat, p.lng) * 10) / 10 }));
    const radius = parseFloat(params.radiusKm);
    if (radius > 0) list = list.filter(p => p.distanceKm <= radius);
  }
  if (params.category) {
    const c = norm(params.category);
    const hit = list.filter(p => p.categories.some(x => norm(x) === c || norm(x).indexOf(c) > -1));
    if (hit.length) list = hit;
    // Not a real category name (for example "Handmade" or "Handicrafts"): treat it as everyday words and search with them instead of finding nothing.
    else { params = Object.assign({}, params, { q: params.q ? params.q + ' ' + params.category : params.category, category: undefined }); }
  }
  if (params.tag) { const t = String(params.tag).toLowerCase(); list = list.filter(p => p.tags.some(x => x.toLowerCase() === t)); }
  if (params.favourites) list = list.filter(p => p.localFavourite);
  if (params.open) list = list.filter(p => p.openNow && p.openNow.open);
  const limit = Math.max(1, Math.min(30, parseInt(params.limit, 10) || 10));
  if (params.q) {
    const tk = tokens(params.q);
    // With a location, closeness comes first: places are grouped into 1.5 km bands from the visitor,
    // nearest band first. Inside a band the best match wins (so a Local Favourite or Top Pick
    // still leads among places in the same neighbourhood).
    const band = p => origin ? Math.floor(p.distanceKm / 1.5) : 0;
    list = list.map(p => ({ p, s: scorePlace(p, tk, now) })).filter(x => x.s > 0);
    // Describing words like "kids" or "family" must not pull in places that only mention them in passing (a cafe with kids' games is not a playground).
    // When the rest of the question names something specific that real places match by name, tag or category, keep only those.
    const specQ = norm(params.q).split(' ').filter(t => t && !GENERIC.has(t)).join(' ');
    if (specQ && specQ !== norm(params.q)) {
      const tkS = tokens(specQ);
      const withSpec = list.map(x => ({ x, sp: scorePlace(x.p, tkS, now) }));
      if (withSpec.some(y => y.sp >= 4)) list = withSpec.filter(y => y.sp > 0).map(y => y.x);
    }
    // Near me: drop weak matches (only a stray word in a description, when real name, tag or category matches exist) so they cannot win just by being close.
    if (origin) { const strong = list.filter(x => x.s >= 3.5); if (strong.length) list = strong; }
    list = list
      .sort((a, b) => band(a.p) - band(b.p) || b.s - a.s || (a.p.distanceKm || 0) - (b.p.distanceKm || 0) || a.p.name.localeCompare(b.p.name)).map(x => x.p);
    if (origin && noGeo.length && !params.tag && !params.favourites && !params.open) {
      // Strong matches with no coordinates go after the located ones, so more than one option shows. Distance is unknown.
      const extra = noGeo.map(p => ({ p, s: scorePlace(p, tk, now) })).filter(x => x.s >= 3.5 && (!params.category || p0(x.p, params.category))).sort((a, b) => b.s - a.s).map(x => Object.assign({}, x.p, { distanceUnknown: true }));
      list = list.concat(extra);
    }
  } else if (origin) {
    list.sort((a, b) => a.distanceKm - b.distanceKm);
  }
  // "Closest ..." questions: slot 1 is the truly nearest match, slots 2 and 3 go to the best featured
  // listings (Top Pick, Spotlight, Featured) within 5 km, and the rest keep their order.
  if (origin && params.q && list.length > 3) {
    const FEATURED_KM = 5, isFeat = p => p.tier === 'Top Pick' || p.tier === 'Spotlight' || p.tier === 'Featured';
    const nearest = list.reduce((m, p) => p.distanceKm < m.distanceKm ? p : m, list[0]);
    const feats = list.filter(p => p !== nearest && isFeat(p) && p.distanceKm <= FEATURED_KM)
      .sort((a, b) => (TIER_RANK[b.tier] || 0) - (TIER_RANK[a.tier] || 0) || (b.localFavourite ? 1 : 0) - (a.localFavourite ? 1 : 0) || a.distanceKm - b.distanceKm).slice(0, 2);
    const used = new Set([nearest].concat(feats));
    list = [nearest].concat(feats, list.filter(p => !used.has(p)));
  }
  // Extended-stay hotels stay listed, but they go last unless the visitor is asking for a long stay.
  if (!/long.?term|extended|monthly|by the month|month to month|weekly|apartment|furnished|residence|relocat|contract|temporary housing|corporate|work camp/i.test(String(params.q || '') + ' ' + String(params.category || ''))) {
    const longStay = p => p && p.area === 'Long-term stays';
    if (list.some(longStay)) list = list.filter(p => !longStay(p)).concat(list.filter(longStay));
  }
  let shown = list.slice(0, limit);
  if (params.q) {
    const tkm = tokens(params.q);
    shown = shown.map(p => { const m = menuHits(p, tkm); return m.length ? Object.assign({}, p, { menuMatches: m }) : p; });
  }
  const out = { count: list.length, places: shown };
  if (origin && originName) out.nearPlace = originName;
  if ((params.lat || params.nearPlace) && !origin) out.note = 'Could not work out a starting point, so distances are not included.';
  return out;
}

// ---------- fetching ----------
async function getKey(key) {
  const r = await fetch(`${SB}/rest/v1/bth_content?key=eq.${encodeURIComponent(key)}&select=data`, { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } });
  if (!r.ok) throw new Error('read ' + key + ' ' + r.status);
  const rows = await r.json();
  return rows && rows[0] ? rows[0].data : null;
}
let cache = null, cacheAt = 0;
async function loadFeed() {
  if (cache && Date.now() - cacheAt < 60 * 1000) return cache;
  const [items, local, cards, onnow, recs, learned, links] = await Promise.all([getKey('places_items'), getKey('local_business_items'), getKey('places_cards'), getKey('onnow_content'), getKey('recommendations_live'), getKey('nomad_synonyms').catch(() => null), getKey('business_links').catch(() => null)]);
  setLearned(learned);
  cache = { raw: { items, local, cards, onnow, recs, links } }; cacheAt = Date.now();
  return cache;
}

const reply = (code, obj, extra) => ({ statusCode: code, headers: Object.assign({ 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, extra || {}), body: JSON.stringify(obj) });

const __bthHandler = async function (event) {
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Use GET' });
  if (!SB || !SB_KEY) return reply(500, { error: 'Not set up yet' });
  try {
    const { raw } = await loadFeed();
    const now = new Date();
    const feed = buildFeed(raw, now);   // rebuilt each call so open-now is always current
    const q = event.queryStringParameters || {};
    const hasSearch = q.q || q.category || q.tag || q.open || q.favourites || q.lat || q.nearPlace;
    const body = hasSearch ? search(feed, { q: q.q, category: q.category, tag: q.tag, open: q.open === '1', favourites: q.favourites === '1', limit: q.limit, lat: q.lat, lng: q.lng, radiusKm: q.radiusKm, nearPlace: q.nearPlace }, now) : feed;
    // The full menus stay inside Nomad's search. The public answer only carries the matching items (menuMatches).
    const lean = body && Array.isArray(body.places) ? Object.assign({}, body, { places: body.places.map(p => { const c = Object.assign({}, p); delete c.menuItems; return c; }) }) : body;
    return reply(200, lean, { 'Cache-Control': 'public, max-age=30' });
  } catch (err) {
    return reply(500, { error: 'Could not read the directory right now' });
  }
};

exports.buildFeed = buildFeed;
exports.search = search;
exports.openStatus = openStatus;
exports.tokens = tokens;
exports.km = km;
exports.loadFeed = loadFeed;
exports.sameName = sameName;
exports.getKey = getKey;
exports.clean = clean;
exports.setLearned = setLearned;

// Reads and writes the right community's data (Fort McMurray unchanged).
exports.handler = require('./_community').withCommunity(__bthHandler);
