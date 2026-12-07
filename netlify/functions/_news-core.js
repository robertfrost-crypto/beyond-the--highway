// Beyond the Highway: makes the weekly newsletters on the Local News page searchable.
// The Local News hub stores each email (YMM Online) as a big HTML page, base64 encoded, in the
// Supabase row "local_news_content". This turns each one into clean text lines and searches them.
// (The leading underscore keeps Netlify from treating this file as a function.)

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '-', mdash: '-', hellip: '...', eacute: 'é', bull: '•' };
function decodeEntities(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, (m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return ' '; } })
    .replace(/&#(\d+);/g, (m, d) => { try { return String.fromCodePoint(+d); } catch (e) { return ' '; } })
    .replace(/&([a-z]+);/gi, (m, n) => (ENT[n.toLowerCase()] !== undefined ? ENT[n.toLowerCase()] : ' '));
}
const BORING = /^(advertisement|view this email in your browser|unsubscribe|update (your )?preferences|read more\b.*|share|forward|tweet|follow us|copyright|\(c\)|you are receiving|our mailing address|want to change how|this email was sent)/i;

function htmlToLines(html) {
  let t = String(html || '')
    .replace(/<(style|script|head|title)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\s*(br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/table|\/td)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  t = decodeEntities(t).replace(/[​-‏⁠﻿­]/g, '').replace(/[ \t ]+/g, ' ');
  const seen = new Set(), out = [];
  t.split('\n').map(l => l.trim()).forEach(l => {
    if (l.length < 3 || BORING.test(l)) return;
    const k = l.toLowerCase();
    if (seen.has(k) && l.length < 80) return;   // repeated headers and buttons
    seen.add(k); out.push(l);
  });
  return out;
}

// The ads in the emails are pictures that follow a small "Advertisement" label. Find each picture and the link it points to.
function findAds(html) {
  const out = [], seen = new Set(); const re = /Advertisement/g; let m;
  while ((m = re.exec(html))) {
    const seg = html.slice(m.index, m.index + 6000);
    const im = /<img\b[^>]*\bsrc="([^"]+)"[^>]*>/i.exec(seg);
    if (!im) continue;
    const w = /\bwidth="?(\d+)/i.exec(im[0]);
    if (w && +w[1] < 250) continue;
    const src = decodeEntities(im[1]);
    if (seen.has(src)) continue; seen.add(src);
    const before = seg.slice(0, im.index), a = before.lastIndexOf('<a ');
    const hm = a > -1 ? /href="([^"]+)"/i.exec(before.slice(a)) : null;
    out.push({ src, link: hm ? decodeEntities(hm[1]) : '' });
  }
  return out;
}

function buildNews(raw) {
  const entries = raw && Array.isArray(raw.entries) ? raw.entries : [];
  return entries.map(e => {
    let html = '';
    try { html = Buffer.from(String(e.html_b64 || ''), 'base64').toString('utf8'); } catch (err) { html = ''; }
    const lines = htmlToLines(html);
    return {
      id: String(e.id || ''), date: String(e.date || ''), headline: htmlToLines(e.headline || '').join(' ').slice(0, 200),
      teaser: htmlToLines(e.teaser || '').join(' ').slice(0, 200), lines, ads: findAds(html)
    };
  }).filter(n => n.lines.length);
}

// Search the newsletters for the given words. `tk` is { main: [...], extra: [...] } (words and synonyms).
function searchNews(news, tk, maxHits) {
  maxHits = maxHits || 6;
  const main = (tk && tk.main || []).map(w => w.toLowerCase()), extra = (tk && tk.extra || []).map(w => w.toLowerCase());
  const has = (s, w) => s.indexOf(w) > -1;
  const out = [];
  news.forEach(n => {
    if (!main.length && !extra.length) {
      // No keyword: the table of contents (the short headline lines near the top).
      out.push({ headline: n.headline, teaser: n.teaser, date: n.date, hits: n.lines.filter(l => l.length >= 12 && l.length <= 160).slice(0, 18) });
      return;
    }
    const scored = [];
    n.lines.forEach((l, i) => {
      const low = l.toLowerCase(); let s = 0;
      main.forEach(w => { if (has(low, w)) s += 3; });
      extra.forEach(w => { if (has(low, w)) s += 1; });
      if (s > 0 && l.length >= 15) scored.push({ i, s });
    });
    scored.sort((a, b) => b.s - a.s || a.i - b.i);
    const used = new Set(), hits = [];
    for (const h of scored) {
      if (hits.length >= maxHits) break;
      if (used.has(h.i)) continue;
      const parts = [n.lines[h.i]];
      for (let k = 1; k <= 2 && h.i + k < n.lines.length; k++) {   // the line after a headline is usually its description
        const nx = n.lines[h.i + k];
        if (used.has(h.i + k)) break;
        if (nx.length < 90 && !/[.]$/.test(nx)) break;   // that looks like the next headline
        parts.push(nx); used.add(h.i + k);
      }
      used.add(h.i);
      hits.push(parts.join(' ').slice(0, 520));
    }
    if (hits.length) out.push({ headline: n.headline, teaser: n.teaser, date: n.date, hits });
  });
  return out;
}

module.exports = { htmlToLines, buildNews, searchNews, decodeEntities, findAds };
