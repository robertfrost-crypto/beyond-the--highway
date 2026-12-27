// One pin for a mall, a big venue or a shared building. Tapping it opens a
// directory of what is there, instead of a stack of pins on top of each other.
window.DIR = (function () {
  var SB = 'https://ceipylnjdidjqidamkpw.supabase.co',
    KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXB5bG5qZGlkanFpZGFta3B3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyOTQ1MjAsImV4cCI6MjA5ODg3MDUyMH0.TGZYRcjscN3ysRfTT5iHSl2pTOIhvMF6dCd-elm7L7g';
  // Spots Google often can't find by name go straight to our pin. Businesses
  // keep their own map link, so Google shows their name.
  function outdoor(i) { return /^(Parks & Playgrounds|Outdoor Rinks|Trails|Spray Parks|Skate Parks|Winter|Lakes|Cemeteries)$/i.test(i.category || i.cat || '') || /\b(rink|skating|playground|trail)\b/i.test(i.title || i.name || ''); }
  function dest(i) {
    var lat = parseFloat(i.lat), lng = parseFloat(i.lng);
    return outdoor(i) && !i.openCard && isFinite(lat) && isFinite(lng) ? 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng : '';
  }
  // Is there a pin for it on our map?
  var MAPPED = ['Fine Dining','Restaurants','Cafés','Fast Food','Pizza & Donair','Bars & Nightlife','MacDonald Island Park','Family Fun','Theatres','Museums','Festivals','Parks & Playgrounds','Spray Parks','Skate Parks','Outdoor Rinks','Lakes','Lakes & Outfitters','Trails','Winter','Golf','Provincial Parks','Campgrounds','Sporting Goods','Gifts & Flowers','Art & Galleries','Grocery Stores','Gas Stations','Convenience Stores','Pharmacies','Banks & ATMs','Hospital & Health','Schools','Hotels & Stays','Air Travel','Taxis'];
  function onMap(i) { return !!(parseFloat(i.lat) && parseFloat(i.lng)) && !i.noPin && !listOnly(i) && MAPPED.indexOf(i.category) > -1; }
  function text(i) { return (i.location || '') + ' | ' + (i.title || i.name || ''); }
  // Festivals move from year to year, so they are listed but not pinned.
  // One with a fixed home (the Keyano gala) stays in that building's directory.
  function listOnly(i) { return /^Festivals$/i.test(i.category || i.cat || i.section || '') && !/keyano/i.test(text(i)); }
  // Add a mall here and every listing with its name or address joins it.
  var hubs = [
    { name: 'MacDonald Island Park', address: '1 C.A. Knight Way', icon: '🏝️', ll: [-111.3822, 56.7381], has: function (i) {
      var lat = parseFloat(i.lat), lng = parseFloat(i.lng);
      return lat > 56.7358 && lat < 56.7392 && lng > -111.3855 && lng < -111.3805;
    } },
    { name: 'Keyano College', address: '8115 Franklin Avenue', icon: '🎭', ll: [-111.3498382, 56.7127723], has: function (i) { return /keyano/i.test(text(i)); } },
    { name: 'Peter Pond Mall', address: '9713 Hardin Street', icon: '🛍️', ll: [-111.3795, 56.7247], has: function (i) { return /peter pond (mall|shopping)|9713 hardin/i.test(text(i)); } },
    { name: 'River City Centre', address: '8600 Franklin Avenue', icon: '🛍️', ll: [-111.3610, 56.7204], has: function (i) { return /river city (centre|center|mall)|8600 franklin/i.test(text(i)); } }
  ];
  function hubOf(i) { return hubs.filter(function (h) { return h.has(i); })[0] || null; }
  function key(i) { return String(i.title || i.name || '').toLowerCase().replace(/['’]/g, '').replace(/\b(the|patio|lounge|bar|pub|restaurant|cafe|café|fine dining)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim() || String(i.title || i.name); }
  function metres(a, b) { var x = (parseFloat(a.lng) - parseFloat(b.lng)) * 61100, y = (parseFloat(a.lat) - parseFloat(b.lat)) * 111320; return Math.sqrt(x * x + y * y); }
  function count(items) { var s = {}; items.forEach(function (i) { s[key(i)] = 1; }); return Object.keys(s).length; }
  // Sorts pinned items into spots: one per hub, one per building otherwise.
  function group(items) {
    var out = [];
    items.filter(function (i) { return !listOnly(i); }).forEach(function (i) {
      var h = hubOf(i), g = out.filter(function (g) {
        if (h) return g.hub === h;
        if (g.hub) return false;
        var m = metres(g.items[0], i);
        return m < 12 || (m < 60 && g.items.some(function (j) { return key(i) === key(j); }));
      })[0];
      if (g) g.items.push(i); else out.push({ hub: h, ll: h ? h.ll : [+i.lng, +i.lat], items: [i] });
    });
    out.forEach(function (g) { g.count = count(g.items); });
    return out;
  }
  // A short heading for a building: the address they share, if they do.
  // A gold glow for any spot with a Top Pick, Featured or Hidden Gem listing.
  function featured(el, items) {
    if (!items.some(function (i) { return i && (i.tier === 'Top Pick' || i.tier === 'Featured' || i.hiddenGem); })) return;
    el.style.border = '3px solid #ffc61a';
    el.style.boxShadow = '0 0 0 3px rgba(255,198,26,.55),0 0 14px 6px rgba(255,190,20,.85)';
  }
  function info(g) {
    if (g.hub) return g.hub;
    // One business listed under several headings.
    if (g.count === 1) { var one = g.items[0]; return { name: one.title || one.name, address: /\d/.test(one.location || '') ? one.location : '', ll: g.ll, link: dest(one) || one.mapUrl || one.map }; }
    var a = g.items.map(function (i) { return /\d/.test(i.location || '') ? i.location : ''; }).filter(Boolean)[0];
    return { name: 'At this address', address: a || '', ll: g.ll };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var LINK = 'display:inline-block;margin:8px 8px 0 0;padding:10px 14px;border-radius:10px;border:1.5px solid #101a3a;background:#fff;color:#101a3a;font:bold 14px Georgia,serif;text-decoration:none';
  function body(items, onDetails, canDetail) {
    var seen = {}, out = [];
    items.forEach(function (i, n) {
      var k = key(i), c = i.category || i.cat || '';
      if (!seen[k]) { seen[k] = { t: i.title || i.name, cats: [], i: i, n: n }; out.push(seen[k]); }
      if (c && c !== 'MacDonald Island Park' && seen[k].cats.indexOf(c) < 0) seen[k].cats.push(c);
    });
    out.sort(function (a, b) { return String(a.t).localeCompare(String(b.t)); });
    function heading(o) {
      var c = o.cats.join(' ');
      if (/Dining|Restaurants|Caf|Fast Food|Pizza|Bars/.test(c)) return 'Food & Drink';
      if (/Festivals/.test(c)) return 'Events';
      return !c || /Family|Museums|Parks|Rinks|Theatres|Trails|Golf|Winter|Galleries|Hidden Gem/.test(c) ? 'Things to Do' : 'Shops & Services';
    }
    return ['Things to Do', 'Food & Drink', 'Shops & Services', 'Events'].map(function (g) {
      var list = out.filter(function (o) { return heading(o) === g; });
      if (!list.length) return '';
      return '<h3 style="margin:18px 0 8px">' + g + '</h3>' + list.map(function (o) {
        var i = o.i, web = /^https?:\/\//i.test(i.website || '') ? i.website : '', tel = String(i.phone || '').replace(/[^0-9+]/g, ''),
          about = i.summary || i.desc || '';
        return '<div style="border:1.5px solid #e2c36a;border-radius:12px;padding:12px;margin-bottom:10px;background:#fffdf5"><b style="font-size:17px">' + esc(o.t) + '</b>' +
          (o.cats.length ? '<div style="color:#555;font-size:13px">' + esc(o.cats.join(' · ')) + '</div>' : '') +
          (/(^| )Schools/.test(o.cats.join(' ')) ? '<div style="font-size:13px;margin-top:4px"><b>School grounds.</b> Playgrounds are for the school during school hours.</div>' : '') +
          (about ? '<div style="margin-top:6px;line-height:1.45">' + esc(about) + '</div>' : '') +
          (onDetails && canDetail(i) ? '<button type="button" data-n="' + o.n + '" style="' + LINK + '">See details</button>' : '') +
          (i.onNowUrl ? '<a style="' + LINK + '" href="' + esc(i.onNowUrl) + '">🎤 See who’s playing</a>' : '') +
          (tel ? '<a style="' + LINK + '" href="tel:' + esc(tel) + '">Call</a>' : '') +
          (web ? '<a style="' + LINK + '" target="_blank" rel="noopener" href="' + esc(web) + '">Website</a>' : '') + '</div>';
      }).join('');
    }).join('');
  }
  function open(g, onDetails, canDetail) {
    var old = document.getElementById('dirSheet'); if (old) old.remove();
    var at = info(g), items = g.items.slice();
    var box = document.createElement('div');
    box.id = 'dirSheet'; box.setAttribute('role', 'dialog');
    box.style.cssText = 'position:fixed;inset:0;z-index:9000;overflow:auto;-webkit-overflow-scrolling:touch;background:#fffdf5;color:#101a3a;box-shadow:inset 0 0 40px rgba(242,177,52,.45);font-family:Georgia,serif';
    box.innerHTML = '<button type="button" aria-label="Close" style="position:fixed;top:calc(10px + env(safe-area-inset-top));right:12px;width:42px;height:42px;border-radius:50%;border:1.5px solid #101a3a;background:#fffdf5;color:#101a3a;font-size:24px;line-height:1">&times;</button>' +
      '<div style="max-width:560px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 16px 40px"><h2 style="margin:0 56px 4px 0">' + esc(at.name) + '</h2><div style="color:#555">' + esc(at.address) + '</div>' +
      '<a style="' + LINK + '" target="_blank" rel="noopener" href="' + esc(at.link || 'https://www.google.com/maps/dir/?api=1&destination=' + at.ll[1] + ',' + at.ll[0]) + '">Directions</a><div id="dirList">' + body(items, onDetails, canDetail) + '</div></div>';
    box.firstChild.onclick = function () { box.remove(); };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-n]');
      if (b) { var i = items[+b.getAttribute('data-n')]; box.remove(); onDetails(i); }
    });
    document.body.appendChild(box);
    // Businesses that are only in the local listings have no pin, so a mall
    // directory picks them up by address.
    if (!g.hub) return;
    fetch(SB + '/rest/v1/bth_content?key=eq.local_business_items&select=data', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { return r.json(); }).then(function (a) {
        var more = ((a[0] && a[0].data) || []).filter(function (i) { return i && !i.tempClosed && g.hub.has(i); });
        if (!more.length) return;
        items = items.concat(more);
        box.querySelector('#dirList').innerHTML = body(items, onDetails, canDetail);
      }).catch(function () {});
  }
  // The gold count shown on a pin that holds several businesses.
  function badge(el, n) {
    if (n < 2) return;
    var t = document.createElement('em');
    t.textContent = n;
    t.style.cssText = 'position:absolute;top:-8px;right:-8px;min-width:18px;height:18px;border-radius:9px;background:#f2b134;color:#101a3a;font:bold 12px/18px Georgia,serif;text-align:center;transform:rotate(0);padding:0 3px';
    el.appendChild(t);
  }
  return { listOnly: listOnly, outdoor: outdoor, dest: dest, onMap: onMap, hubs: hubs, hubOf: hubOf, group: group, open: open, badge: badge, featured: featured };
})();
