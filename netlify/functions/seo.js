// Beyond the Highway: pages that search engines and AI agents can read, built live from the database.
//
//   /place/<slug>     one page per business, with readable text and LocalBusiness schema
//   /sitemap.xml      the main pages plus every business page, always current
//   /llms-full.txt    every business as plain text, always current
//
// It reads the same combined directory the Nomad guide uses (places-feed.js), so a business
// that is added, renamed or retagged shows up here on its own, with no rebuild.
// Only the public fields from places-feed are used. It never writes anything.
//
// Netlify routes these addresses here (see netlify.toml):
//   /place/:slug  ->  /.netlify/functions/seo?type=place&slug=:slug

const feedLib = require('./places-feed.js');

const SITE = 'https://beyond-the-hwy-fmwb.com';
const NOMAD = 'https://asknomad.ca/';

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const xml = esc;
const ldJson = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '...' : s; };

const STATIC_PAGES = [
  ['', 1.0, 'daily'], ['places.html', 0.9, 'weekly'], ['hidden-gems.html', 0.8, 'weekly'], ['onnow.html', 0.9, 'daily'],
  ['events.html', 0.8, 'daily'], ['stories.html', 0.7, 'weekly'], ['trails.html', 0.7, 'monthly'], ['sports.html', 0.6, 'weekly'],
  ['oil-barons.html', 0.6, 'weekly'], ['aboriginal-experiences.html', 0.6, 'monthly'], ['local-news.html', 0.6, 'weekly'],
  ['local-hub.html', 0.6, 'weekly'], ['local-business.html', 0.6, 'weekly'], ['mystery-tours.html', 0.5, 'monthly'],
  ['coupons.html', 0.5, 'weekly'], ['recommend.html', 0.5, 'monthly'], ['advertise.html', 0.4, 'monthly'], ['nomad-app.html', 0.9, 'weekly']
];

// Which schema.org type best fits a directory category. First match wins.
const TYPE_RULES = [
  [/fine dining|restaurant|fast food|pizza|donair/i, 'Restaurant'],
  [/caf[eé]/i, 'CafeOrCoffeeShop'],
  [/bar|nightlife|pub/i, 'BarOrPub'],
  [/hotel|stay|lodg|bed/i, 'LodgingBusiness'],
  [/campground/i, 'Campground'],
  [/spray|skate park|playground|provincial park|park/i, 'Park'],
  [/trail|lake|rink|winter|festival|family fun|macdonald island/i, 'TouristAttraction'],
  [/museum/i, 'Museum'],
  [/gallery|\bart\b/i, 'ArtGallery'],
  [/theatre/i, 'PerformingArtsTheater'],
  [/golf/i, 'GolfCourse'],
  [/gas station/i, 'GasStation'],
  [/grocery/i, 'GroceryStore'],
  [/convenience/i, 'ConvenienceStore'],
  [/pharmac/i, 'Pharmacy'],
  [/bank|atm/i, 'BankOrCreditUnion'],
  [/taxi/i, 'TaxiService'],
  [/air travel/i, 'Airport'],
  [/hospital|health/i, 'MedicalBusiness'],
  [/realtor/i, 'RealEstateAgent'],
  [/clothing|boutique/i, 'ClothingStore'],
  [/flower|gift/i, 'Store'],
  [/sporting/i, 'SportingGoodsStore']
];
function schemaType(p) {
  const cats = (p.categories || []).join(' | ');
  for (const [re, t] of TYPE_RULES) if (re.test(cats)) return t;
  return 'LocalBusiness';
}

// Menus and amenities are shown publicly only for paid listings.
const PAID = { 'Top Pick': 1, 'Spotlight': 1, 'Featured': 1 };
const isPaid = p => !!PAID[p.tier];

function menuSections(p) {
  const secs = [], idx = {};
  (p.menuItems || []).forEach(i => {
    const n = i.section || 'Menu';
    if (idx[n] == null) { idx[n] = secs.length; secs.push({ name: n, items: [] }); }
    secs[idx[n]].items.push(i);
  });
  return secs;
}

// The address may already end with the city, so keep the street part for structured data.
const streetOf = a => String(a || '').replace(/,?\s*(Fort McMurray|Ft\.? McMurray)(,?\s*(AB|Alberta))?(,?\s*[A-Z]\d[A-Z]\s?\d[A-Z]\d)?(,?\s*Canada)?\s*$/i, '').trim();

function photoUrl(p) {
  const ph = String(p.photo || '').trim(); if (!ph) return '';
  if (/^https?:\/\//i.test(ph)) return ph;
  return SITE + '/' + ph.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
}

function placeUrl(p) { return SITE + '/place/' + encodeURIComponent(p.id); }
function appUrl(p) { return SITE + '/' + (p.page || 'places.html') + '?place=' + encodeURIComponent(p.name); }

function html(code, body, extra) {
  return { statusCode: code, headers: Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, extra || {}), body };
}
function text(code, body, type, extra) {
  return { statusCode: code, headers: Object.assign({ 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, extra || {}), body };
}

function placePage(p) {
  const cats = p.categories || [];
  const catLine = cats.join(', ');
  const url = placeUrl(p);
  const title = cut(p.name + ' | ' + (cats[0] || 'Local business') + ' in Fort McMurray', 70);
  const desc = cut((p.summary || p.about || (p.name + ' is a ' + (cats[0] || 'local business').toLowerCase() + ' in Fort McMurray, Alberta.')) + (p.tags && p.tags.length ? ' ' + p.tags.slice(0, 6).join(', ') + '.' : ''), 300);

  const ld = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', schemaType(p)].filter((v, i, a) => a.indexOf(v) === i),
    '@id': url + '#place',
    name: p.name,
    url: url,
    description: cut(p.about || p.summary || '', 500) || undefined,
    address: { '@type': 'PostalAddress', streetAddress: streetOf(p.address) || undefined, addressLocality: 'Fort McMurray', addressRegion: 'AB', addressCountry: 'CA' },
    image: photoUrl(p) || undefined,
    telephone: p.phone || undefined,
    sameAs: [p.website, p.facebook, p.instagram].filter(Boolean),
    keywords: (p.tags || []).concat(cats).join(', ') || undefined,
    areaServed: 'Fort McMurray and Wood Buffalo, Alberta, Canada',
    isPartOf: { '@type': 'WebSite', name: 'Beyond the Highway', url: SITE + '/' }
  };
  if (Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && p.lat && p.lng) ld.geo = { '@type': 'GeoCoordinates', latitude: +p.lat, longitude: +p.lng };
  if (p.hours && p.hours.text) ld.openingHours = p.hours.text;
  const r = p.recommendations;
  if (r && r.count && r.averageStars) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: r.averageStars, ratingCount: r.count, bestRating: 5, worstRating: 1 };
  if (isPaid(p)) {
    if (p.stay) {
      if (p.stay.checkin) ld.checkinTime = p.stay.checkin;
      if (p.stay.checkout) ld.checkoutTime = p.stay.checkout;
      if (p.stay.lines.length) ld.amenityFeature = p.stay.lines.map(l => ({ '@type': 'LocationFeatureSpecification', name: l.k, value: l.v }));
    }
    const ms = menuSections(p);
    if (ms.length) ld.hasMenu = { '@type': 'Menu', hasMenuSection: ms.map(sec => ({ '@type': 'MenuSection', name: sec.name, hasMenuItem: sec.items.map(i => { const o = { '@type': 'MenuItem', name: i.name }; if (i.desc) o.description = i.desc; if (i.price && /^[0-9.]+$/.test(i.price)) o.offers = { '@type': 'Offer', price: i.price, priceCurrency: 'CAD' }; return o; }) })) };
  }
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Beyond the Highway', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Places', item: SITE + '/places.html' },
      { '@type': 'ListItem', position: 3, name: p.name, item: url }
    ]
  };
  const clean = o => JSON.parse(JSON.stringify(o));

  const rows = [];
  if (p.address) rows.push(['Address', esc(streetOf(p.address)) + ', Fort McMurray, AB']);
  if (p.phone) rows.push(['Phone', '<a href="tel:' + esc(String(p.phone).replace(/[^0-9+]/g, '')) + '">' + esc(p.phone) + '</a>']);
  if (p.website) rows.push(['Website', '<a href="' + esc(p.website) + '" rel="noopener">' + esc(String(p.website).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) + '</a>']);
  if (p.hours && p.hours.text) rows.push(['Hours', esc(p.hours.text) + (p.hours.note ? ' (' + esc(p.hours.note) + ')' : '')]);
  const lineup = p.lineup && ((p.lineup.thisWeek || []).length || (p.lineup.upcoming || []).length)
    ? '<h2>What is on at ' + esc(p.name) + '</h2><ul>' + (p.lineup.thisWeek || []).concat(p.lineup.upcoming || []).map(e => '<li>' + esc(e.when) + ': ' + esc(e.what) + '</li>').join('') + '</ul>' : '';
  const quotes = r && (r.quotes || []).length ? '<h2>What locals say</h2><ul>' + r.quotes.map(q => '<li>' + esc(q) + '</li>').join('') + '</ul>' : '';
  const badges = [];
  if (p.localFavourite) badges.push('Local Favourite');
  if (p.tier === 'Top Pick' || p.tier === 'Spotlight') badges.push('Beyond the Highway ' + p.tier);

  return '<!DOCTYPE html>\n<html lang="en-CA"><head><meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n' +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + esc(url) + '">\n' +
    '<meta name="robots" content="index, follow, max-image-preview:large">\n' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="Beyond the Highway">\n' +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + esc(url) + '">\n' +
    '<meta property="og:image" content="' + esc(photoUrl(p) || SITE + '/icon-512.png') + '"><meta property="og:locale" content="en_CA">\n' +
    '<meta name="geo.region" content="CA-AB"><meta name="geo.placename" content="Fort McMurray">\n' +
    '<script type="application/ld+json">' + ldJson(clean(ld)) + '</script>\n' +
    '<script type="application/ld+json">' + ldJson(crumbs) + '</script>\n' +
    '<style>.hero{display:block;width:100%;height:220px;object-fit:cover;border-radius:14px;margin-top:14px}body{margin:0;font:17px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;color:#0e1b3d;background:#f4f7fe}main{max-width:640px;margin:0 auto;padding:22px 18px 48px}' +
    'h1{font-family:Georgia,serif;font-size:30px;line-height:1.15;margin:0 0 6px}h2{font-family:Georgia,serif;font-size:20px;margin:26px 0 6px}' +
    '.cat{color:#2a55e0;font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase}.badge{display:inline-block;background:#fbe3b0;color:#4a2c00;border:1px solid #c98a1c;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;margin:8px 6px 0 0}' +
    'dl{margin:12px 0}dt{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#4d587a;margin-top:10px}dd{margin:2px 0 0;font-weight:600}a{color:#2a55e0}' +
    '.btn{display:inline-block;margin:6px 8px 0 0;padding:11px 16px;border-radius:10px;background:#2a55e0;color:#fff;text-decoration:none;font-weight:700;font-size:15px}.btn.alt{background:#fff;color:#2a55e0;border:1px solid #2a55e0}' +
    '.tags span{display:inline-block;background:#e6edff;border-radius:999px;padding:3px 10px;margin:4px 6px 0 0;font-size:14px}footer{margin-top:34px;font-size:14px;color:#4d587a}</style>\n' +
    '</head><body><main>\n' +
    '<nav style="font-size:14px"><a href="' + SITE + '/">Beyond the Highway</a> &rsaquo; <a href="' + SITE + '/places.html">Places</a></nav>\n' +
    (photoUrl(p) ? '<img class="hero" src="' + esc(photoUrl(p)) + '" alt="' + esc(p.name + ' in Fort McMurray') + '" style="object-position:' + (p.photoPos ? p.photoPos.x : 50) + '% ' + (p.photoPos ? p.photoPos.y : 50) + '%">\n' : '') +
    '<p class="cat" style="margin:18px 0 4px">' + esc(catLine || 'Fort McMurray') + '</p>\n' +
    '<h1>' + esc(p.name) + '</h1>\n' +
    badges.map(b => '<span class="badge">' + esc(b) + '</span>').join('') + '\n' +
    (p.summary ? '<p><strong>' + esc(p.summary) + '</strong></p>\n' : '') +
    (p.about && p.about !== p.summary ? '<p>' + esc(p.about) + '</p>\n' : '') +
    (rows.length ? '<dl>' + rows.map(x => '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>').join('') + '</dl>\n' : '') +
    ((p.tags || []).length ? '<h2>Good to know</h2><div class="tags">' + p.tags.map(t => '<span>' + esc(t) + '</span>').join('') + '</div>\n' : '') +
    (isPaid(p) ? stayHtml(p) + menuHtml(p) : '') +
    lineup + quotes +
    '<p style="margin-top:24px"><a class="btn" href="' + esc(appUrl(p)) + '">See it on Beyond the Highway</a>' +
    '<a class="btn alt" href="' + NOMAD + '">Ask Nomad about Fort McMurray</a></p>\n' +
    '<footer>Beyond the Highway is the local guide to Fort McMurray tourism and things to do in Wood Buffalo, Alberta. Nomad is its AI guide.</footer>\n' +
    '</main></body></html>';
}

function stayHtml(p) {
  const st = p.stay; if (!st) return '';
  const rows = [];
  if (st.checkin) rows.push(['Check-in', st.checkin]);
  if (st.checkout) rows.push(['Check-out', st.checkout]);
  st.lines.forEach(l => rows.push([l.k, l.v]));
  return rows.length ? '<h2>Amenities and details</h2><dl>' + rows.map(r => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>\n' : '';
}
function menuHtml(p) {
  const ms = menuSections(p); if (!ms.length) return '';
  return '<h2>Menu highlights</h2>' + ms.map(sec => '<h3 style="font-size:16px;margin:14px 0 4px">' + esc(sec.name) + '</h3><ul>' + sec.items.map(i => '<li><strong>' + esc(i.name) + '</strong>' + (i.price ? ' ' + esc(/^[0-9.]+$/.test(i.price) ? '$' + i.price : i.price) : '') + (i.desc ? '. ' + esc(i.desc) : '') + '</li>').join('') + '</ul>').join('') + '\n';
}

function notFound() {
  return html(404, '<!DOCTYPE html><html lang="en-CA"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Not found | Beyond the Highway</title></head><body style="font:17px system-ui;margin:24px"><h1>We could not find that place</h1><p><a href="' + SITE + '/places.html">Browse all places in Fort McMurray</a> or <a href="' + NOMAD + '">ask Nomad</a>.</p></body></html>', { 'Cache-Control': 'public, max-age=60' });
}

function sitemap(feed) {
  const day = String(feed.generatedAt || new Date().toISOString()).slice(0, 10);
  let x = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  STATIC_PAGES.forEach(([pg, pr, cf]) => { x += '  <url><loc>' + xml(SITE + '/' + pg) + '</loc><lastmod>' + day + '</lastmod><changefreq>' + cf + '</changefreq><priority>' + pr + '</priority></url>\n'; });
  x += '  <url><loc>' + NOMAD + '</loc><lastmod>' + day + '</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n';
  feed.places.forEach(p => { x += '  <url><loc>' + xml(placeUrl(p)) + '</loc><lastmod>' + day + '</lastmod><changefreq>weekly</changefreq><priority>' + (p.tier === 'Top Pick' || p.tier === 'Spotlight' ? '0.7' : p.tier === 'Featured' ? '0.6' : '0.5') + '</priority></url>\n'; });
  return x + '</urlset>\n';
}

function llmsFull(feed) {
  let t = '# Beyond the Highway: full directory\n\n> Every place in the Beyond the Highway directory for Fort McMurray and Wood Buffalo, Alberta, Canada. Built live from the database, so it is always current. Ask questions about these places at https://asknomad.ca/ (Nomad, the AI guide). Please credit Beyond the Highway and link to the page you used.\n\n';
  t += 'Updated: ' + String(feed.generatedAt || '').slice(0, 10) + '. Places: ' + feed.places.length + '.\n\n';
  feed.places.forEach(p => {
    t += '## ' + p.name + '\n';
    t += 'Page: ' + placeUrl(p) + '\n';
    if ((p.categories || []).length) t += 'Categories: ' + p.categories.join(', ') + '\n';
    if (p.tier && p.tier !== 'Standard') t += 'Listing: ' + p.tier + (p.localFavourite ? ', Local Favourite' : '') + '\n'; else if (p.localFavourite) t += 'Listing: Local Favourite\n';
    if (p.summary) t += p.summary + '\n';
    if (p.about && p.about !== p.summary) t += cut(p.about, 400) + '\n';
    if ((p.tags || []).length) t += 'Tags: ' + p.tags.join(', ') + '\n';
    if (p.address) t += 'Address: ' + streetOf(p.address) + ', Fort McMurray, AB\n';
    if (p.phone) t += 'Phone: ' + p.phone + '\n';
    if (p.website) t += 'Website: ' + p.website + '\n';
    if (p.hours && p.hours.text) t += 'Hours: ' + p.hours.text + '\n';
    if (isPaid(p) && p.stay) {
      if (p.stay.checkin) t += 'Check-in: ' + p.stay.checkin + '\n';
      if (p.stay.checkout) t += 'Check-out: ' + p.stay.checkout + '\n';
      p.stay.lines.forEach(l => { t += l.k + ': ' + l.v + '\n'; });
    }
    if (isPaid(p)) menuSections(p).forEach(sec => { t += 'Menu, ' + sec.name + ': ' + sec.items.slice(0, 30).map(i => i.name + (i.price ? ' (' + i.price + ')' : '')).join('; ') + '\n'; });
    t += '\n';
  });
  return t;
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD') return text(405, 'Use GET', 'text/plain');
  const q = event.queryStringParameters || {};
  try {
    const { raw } = await feedLib.loadFeed();
    const feed = feedLib.buildFeed(raw, new Date());
    // Read what is wanted from the web address itself, so this works even if the redirect drops the query.
    const path = String(event.rawUrl ? new URL(event.rawUrl).pathname : (event.path || ''));
    let type = String(q.type || '');
    let slugIn = q.slug;
    if (!type) {
      const m = path.match(/\/place\/([^/?#]+)/);
      if (m) { type = 'place'; try { slugIn = decodeURIComponent(m[1]); } catch (e) { slugIn = m[1]; } }
      else if (/sitemap\.xml$/.test(path)) type = 'sitemap';
      else if (/llms-full\.txt$/.test(path)) type = 'llms';
    }
    if (type === 'sitemap') return text(200, sitemap(feed), 'application/xml');
    if (type === 'llms') return text(200, llmsFull(feed), 'text/plain');
    if (type === 'place') {
      const slug = String(slugIn || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80);
      const p = slug && feed.places.find(x => x.id === slug);
      return p ? html(200, placePage(p)) : notFound();
    }
    return notFound();
  } catch (e) {
    return text(502, 'The directory is not available right now. Please try again shortly.', 'text/plain', { 'Cache-Control': 'no-store' });
  }
};

exports.placePage = placePage;
exports.sitemap = sitemap;
exports.llmsFull = llmsFull;
exports.schemaType = schemaType;
