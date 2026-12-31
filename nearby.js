/* Shared 'what is nearby' card + map, used by the realtor welcome book and the hotel pages.
   Needs the page's own get('places_items') passed in. Pins and colours match the main BTH map. */
(function(){
  var st = document.createElement('style'); st.textContent = '.mapboxgl-popup-content{background:#fffdf5!important;color:#101a3a;border:1.5px solid #e2c36a;border-radius:12px;box-shadow:inset 0 0 26px 2px rgba(242,177,52,.55),inset 0 0 6px rgba(242,177,52,.6),0 10px 18px -8px rgba(16,26,58,.4)!important;font-family:Georgia,serif}.mapboxgl-popup-content b{font-size:15px}.mapboxgl-popup-anchor-top .mapboxgl-popup-tip,.mapboxgl-popup-anchor-top-left .mapboxgl-popup-tip,.mapboxgl-popup-anchor-top-right .mapboxgl-popup-tip{border-bottom-color:#fffdf5!important}.mapboxgl-popup-anchor-bottom .mapboxgl-popup-tip,.mapboxgl-popup-anchor-bottom-left .mapboxgl-popup-tip,.mapboxgl-popup-anchor-bottom-right .mapboxgl-popup-tip{border-top-color:#fffdf5!important}.mapboxgl-popup-anchor-left .mapboxgl-popup-tip{border-right-color:#fffdf5!important}.mapboxgl-popup-anchor-right .mapboxgl-popup-tip{border-left-color:#fffdf5!important}.nbcard .nbtop{display:flex;gap:8px;align-items:center;margin:8px 0 4px;flex-wrap:wrap}\n.nbcard .nbseg button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;color:var(--ink-soft);cursor:pointer}\n.nbcard .nbseg button.on{background:var(--ink);color:#fff;border-color:var(--ink)}\n.nbcard .nball{width:100%;margin:6px 0 4px;padding:11px;border-radius:12px;border:1.5px solid var(--ink);background:#fff;color:var(--ink);font-weight:800;font-size:15px;cursor:pointer}\n.nbcard #nbMap{height:300px;border-radius:14px;margin:8px 0;display:none;border:1px solid var(--line)}\n.nbcat{border-top:1px solid var(--line);padding:10px 0}\n.nbcat summary{display:flex;justify-content:space-between;align-items:center;cursor:pointer;font-weight:700;font-size:15px;list-style:none}\n.nbcat summary::-webkit-details-marker{display:none}\n.nbcat .nbshow{white-space:nowrap;flex:none;border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:700;color:var(--blue);cursor:pointer}\n.nbcat ul{margin:8px 0 0;padding:0;list-style:none}\n.nbcat li{display:flex;justify-content:space-between;gap:10px;font-size:14px;padding:4px 0;color:var(--ink)}\n.nbcat li small{color:var(--ink-soft);white-space:nowrap}\n.nbnote{font-size:12px;color:var(--ink-soft);margin:6px 0 0}\n.nbform{display:flex;gap:8px;margin:8px 0 2px}.nbform input{flex:1;min-width:0;padding:11px 12px;border:1px solid var(--line);border-radius:12px;font-size:15px;background:#fff}.nbform .nbgo{padding:0 16px;border:0;border-radius:12px;background:var(--ink);color:#fff;font-weight:800;font-size:15px;cursor:pointer}\n.nbpin{width:27px;height:27px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.35);border:2px solid #fff;cursor:pointer;transition:transform .15s}.nbpin span{transform:rotate(45deg);font-size:13px;line-height:1}.nbpin.big{width:34px;height:34px}.nbpin.big span{font-size:16px}#nbMap{height:380px!important;border-radius:14px;overflow:hidden}.nbdot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px}.nbcat li{cursor:pointer;padding:11px 4px}.nbcat li:active{background:#eef3ff}.nbpop b{display:block;font-size:15px;margin-bottom:2px}.nbpop span{display:block;color:#555;font-size:13px;margin-bottom:6px}.nbpop a{font-weight:800;color:#2a56e0}.nbcat li.hl{background:#fff3cf;border-radius:8px;box-shadow:inset 3px 0 0 #f2b134;font-weight:700}'; document.head.appendChild(st);
  var NB_GROUPS = [
    ['Schools', ['Schools'], '#6a8bff'], ['Parks and playgrounds', ['Parks & Playgrounds', 'Spray Parks', 'Skate Parks', 'Outdoor Rinks'], '#35c07a'],
    ['Places to eat', ['Restaurants', 'Fast Food', 'Pizza & Donair', 'Fine Dining'], '#ff9d3d'], ['Caf\u00e9s', ['Caf\u00e9s'], '#ff9d3d'],
    ['Groceries and pharmacies', ['Grocery Stores', 'Pharmacies', 'Convenience Stores'], '#8a7a5c'], ['Gas and banks', ['Gas Stations', 'Banks & ATMs'], '#8a7a5c'],
    ['Health', ['Hospital & Health'], '#8a7a5c'], ['Trails, museums and family fun', ['Trails', 'Museums', 'Family Fun', 'Art & Galleries'], '#2fb8a8']
  ];
  var NB_ICON = { 'Schools':'\ud83c\udfeb','Parks & Playgrounds':'\ud83c\udf33','Spray Parks':'\ud83d\udca6','Skate Parks':'\ud83d\udef9','Outdoor Rinks':'\u26f8\ufe0f','Restaurants':'\ud83c\udf5c','Fast Food':'\ud83c\udf54','Pizza & Donair':'\ud83c\udf55','Fine Dining':'\ud83c\udf77','Caf\u00e9s':'\u2615','Grocery Stores':'\ud83d\uded2','Pharmacies':'\ud83d\udc8a','Convenience Stores':'\ud83c\udfea','Gas Stations':'\u26fd','Banks & ATMs':'\ud83c\udfe6','Hospital & Health':'\ud83c\udfe5','Trails':'\ud83e\udd7e','Museums':'\ud83c\udfdb\ufe0f','Family Fun':'\ud83c\udfa0','Art & Galleries':'\ud83c\udfa8' };
  // Extra groups a page can switch on with { shops: true, bus: true }.
  var SHOPS = ['Shops', ['Clothing & Boutiques', 'Gifts & Flowers', 'Sporting Goods', 'Pet Stores', 'Furniture & Mattresses'], '#d9669b'], FEW = 3, BUS_MAX = 10;
  NB_ICON['Clothing & Boutiques'] = '\ud83d\udc57'; NB_ICON['Gifts & Flowers'] = '\ud83c\udf81'; NB_ICON['Sporting Goods'] = '\ud83c\udfc5'; NB_ICON['Pet Stores'] = '\ud83d\udc3e'; NB_ICON['Furniture & Mattresses'] = '\ud83d\udecb\ufe0f';
  // Some shop listings have an address but no pin. These buildings are already pinned for other listings.
  var BUILDINGS = [[/peter pond (mall|shopping)|9713 hardin/i, 56.7247, -111.3795], [/\b101 signal r/i, 56.7315815, -111.4281172], [/\b112 riverstone/i, 56.75944, -111.43781],
    [/\b810[246] fraser/i, 56.7160469, -111.3449704], // same lot as Avenue Eatery (Bob)
    [/stratosphere sports/i, 56.7160469, -111.3449704, '21-8106 Fraser Avenue, Fort McMurray'], // replaces the listing's old address and pin (Bob)
    [/red wing shoes eagle ridge/i, 56.7529, -111.43015], // near d spot (Bob), 125 Eagle Ridge Blvd
    [/pet valu eagle ridge/i, 56.7524223, -111.432579], // 165 Eagle Ridge Blvd
    [/bone & biscuit/i, 56.733043, -111.4306833]]; // 414 Thickwood Blvd, beside The Fish Place
  function shopItems(a){ return (a || []).filter(function(i){ return i && i.title && !i.tempClosed && SHOPS[1].indexOf(i.category) > -1; }).map(function(i){
    var b = BUILDINGS.filter(function(x){ return x[0].test(i.title + ' | ' + (i.location || '')); })[0];
    if(!b || (+i.lat && +i.lng && !b[3])) return i;
    var o = {}; Object.keys(i).forEach(function(k){ o[k] = i[k]; }); o.lat = b[1]; o.lng = b[2]; if(b[3]) o.location = b[3]; return o; }); }
  function routeText(rs){ var core = rs.filter(function(x){ return /^\d$/.test(x); }), school = rs.length - core.length, t = core.length ? 'Route ' + core.join(', ') : ''; if(school) t += (t ? ' and ' : '') + 'school ' + (school === 1 ? 'route' : 'routes'); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Transit On Demand pickup'; }
  function dist(a, b, c, d){ var R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, q = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q)); }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function html(h, o){ o = o || {}; return '<div class="hcard nbcard"><h2>' + esc(o.title || 'Around this home') + '</h2><p class="hint">' + esc(h.label || o.fallback || 'Your new neighbourhood') + '. Everything we have listed nearby.</p>' +
    '<div class="nbtop nbseg">' + (o.radii || [500, 1000]).map(function(r){ return '<button type="button" data-r="' + r + '"' + (r === (o.radius || 1000) ? ' class="on"' : '') + '>' + (r < 1000 ? r + ' m' : (r / 1000) + ' km') + '</button>'; }).join('') + '</div>' +
    '<button type="button" class="nball" id="nbAll">' + esc(o.allLabel || 'Show everything on the map') + '</button><div id="nbMap"></div><div id="nbList"><p class="hint">Loading what is nearby</p></div>' +
    '<p class="nbnote">Distances are as the crow flies. Listings come from Beyond the Highway.</p></div>'; }
  function init(h, o){
    o = o || {};
    var items = [], stops = [], R = o.radius || 1000, map = null, markers = [], mapOpen = false;
    function loadDir(cb){ if(window.DIR) return cb(); var m = document.createElement('script'); m.src = 'place-directory.js'; m.onload = m.onerror = function(){ cb(); }; document.head.appendChild(m); }
    function load(cb){ if(window.mapboxgl) return loadDir(cb); var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css'; document.head.appendChild(l); var sc = document.createElement('script'); sc.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js'; sc.onload = function(){ loadDir(cb); }; document.head.appendChild(sc); }
    function near(){
      var out = [], groups = NB_GROUPS.slice();
      if(o.shops) groups.splice(5, 0, SHOPS);
      groups.forEach(function(g){
        var all = items.filter(function(i){ return g[1].indexOf(i.category) > -1 && i.lat && i.lng && !(window.DIR && DIR.listOnly(i)); }).map(function(i){ return { item: i, t: i.title, cat: i.category, ic: NB_ICON[i.category] || '\ud83d\udccd', lat: +i.lat, lng: +i.lng, d: dist(h.lat, h.lng, +i.lat, +i.lng), c: g[2] }; }).sort(function(a, b){ return a.d - b.d; });
        var rows = all.filter(function(r){ return r.d <= R; }), far = false;
        // Most homes are a drive from the shops, so show the closest few instead of nothing.
        if(!rows.length && o.shops && (g === SHOPS || g[0] === 'Groceries and pharmacies')){ rows = all.slice(0, FEW); far = true; }
        if(rows.length) out.push({ name: g[0], rows: rows, c: g[2], far: far });
      });
      if(stops.length){
        var bus = stops.map(function(s){ return { bus: true, item: {}, t: s[1].length >= 31 ? s[1] + '\u2026' : s[1], cat: routeText(s[4]), ic: '\ud83d\ude8f', lat: s[2], lng: s[3], d: dist(h.lat, h.lng, s[2], s[3]), c: '#2a56e0' }; }).filter(function(r){ return r.d <= R; }).sort(function(a, b){ return a.d - b.d; }).slice(0, BUS_MAX);
        if(bus.length) out.splice(out.length && out[0].name === 'Schools' ? 1 : 0, 0, { name: 'Bus stops', rows: bus, c: '#2a56e0', cut: bus.length === BUS_MAX });
      }
      return out;
    }
    function fmt(m){ return m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km'; }
    function pin(ic, col, big){ var w = document.createElement('div'); var p = document.createElement('div'); p.className = 'nbpin' + (big ? ' big' : ''); p.style.background = col; p.innerHTML = '<span>' + ic + '</span>'; w.appendChild(p); return w; }
    function pickRow(r){
      var li = document.querySelector('#nbList li[data-g="' + r._g + '"][data-r="' + r._i + '"]'); if(!li) return;
      document.querySelectorAll('#nbList li.hl').forEach(function(x){ x.classList.remove('hl'); });
      var d = li.closest('details'); if(d) d.open = true; li.classList.add('hl');
      setTimeout(function(){ li.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
    }
    function show(groups, focus){
      var mapEl = document.getElementById('nbMap'); mapEl.style.display = 'block'; mapOpen = true;
      load(function(){
        if(mapboxgl.supported && !mapboxgl.supported()){ mapEl.style.height = 'auto'; mapEl.innerHTML = '<p class="hint" style="padding:12px">The map could not open on this device. The list below still shows what is nearby.</p>'; return; }
        mapboxgl.accessToken = 'pk.eyJ1IjoiYmV5b25kdGhlaHd5IiwiYSI6ImNtczkwOXh0azBqbmsyeHB4NHNqanA1dG8ifQ.-kQIDXdfDz9OYH-J-nhvIA';
        if(!map){ map = new mapboxgl.Map({ container: 'nbMap', style: 'mapbox://styles/mapbox/streets-v12', center: [h.lng, h.lat], zoom: 14.5 }); map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right'); }
        markers.forEach(function(m){ m.remove(); }); markers = [];
        var b = new mapboxgl.LngLatBounds([h.lng, h.lat], [h.lng, h.lat]), target = null;
        markers.push(new mapboxgl.Marker({ element: pin(o.homeIcon || '\ud83c\udfe0', '#111', true), anchor: 'bottom' }).setLngLat([h.lng, h.lat]).setPopup(new mapboxgl.Popup({ offset: 34 }).setHTML('<b>' + esc(o.homeText || 'This home') + '</b>')).addTo(map));
        // Malls, MacDonald Island and shared buildings get one pin with a directory.
        var DIR = window.DIR, rows = [], dirTarget = null, solo = groups.length === 1;
        groups.forEach(function(g){ rows = rows.concat(g.rows); });
        function fit(ll){ if(solo || dist(h.lat, h.lng, ll[1], ll[0]) <= R) b.extend(ll); }
        function place(r, pop){ var pe = pin(r.ic, r.c, focus === r); if(DIR) DIR.featured(pe.firstChild, [r.item]); pe.addEventListener('click', function(){ pickRow(r); }); var m = new mapboxgl.Marker({ element: pe, anchor: 'bottom' }).setLngLat([r.lng, r.lat]).setPopup(pop).addTo(map); markers.push(m); fit([r.lng, r.lat]); if(focus === r) target = m; }
        function popup(r){ return new mapboxgl.Popup({ offset: 30, maxWidth: '240px' }).setHTML('<div class="nbpop"><b>' + esc(r.t) + '</b><span>' + esc(r.cat) + ' &middot; ' + fmt(r.d) + ' away</span><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1' + (r.bus ? '&travelmode=walking' : '') + '&destination=' + r.lat + ',' + r.lng + '">' + (r.bus ? 'Walking directions' : 'Directions') + '</a></div>'); }
        rows.filter(function(r){ return r.bus; }).forEach(function(r){ place(r, popup(r)); });
        rows = rows.filter(function(r){ return !r.bus; });
        var spots = DIR ? DIR.group(rows.map(function(r){ return r.item; })) : rows.map(function(r){ return { items: [r.item], count: 1 }; });
        if(DIR && groups.length > 1) DIR.hubs.forEach(function(k){ if(!spots.some(function(s){ return s.hub === k; }) && dist(h.lat, h.lng, k.ll[1], k.ll[0]) <= R && items.some(k.has)) spots.push({ hub: k, ll: k.ll, items: [] }); });
        spots.forEach(function(s){
          var mine = rows.filter(function(r){ return s.items.indexOf(r.item) > -1; });
          if(s.hub) s.items = items.filter(s.hub.has);
          if(!s.hub && s.count < 2){ var r = mine[0]; place(r, popup(r)); return; }
          var lead = mine[0], el = pin(s.hub ? s.hub.icon : lead.ic, lead ? lead.c : '#35c07a', focus && mine.indexOf(focus) > -1);
          DIR.badge(el.firstChild, DIR.group(s.items)[0].count);
          DIR.featured(el.firstChild, s.items);
          if(s.hub) el.title = s.hub.name;
          el.addEventListener('click', function(){ DIR.open(s); });
          markers.push(new mapboxgl.Marker({ element: el, anchor: 'bottom' }).setLngLat(s.ll).addTo(map)); fit(s.ll);
          if(focus && mine.indexOf(focus) > -1) dirTarget = s;
        });
        map.resize();
        if(dirTarget){ map.flyTo({ center: dirTarget.ll, zoom: 16, duration: 700 }); DIR.open(dirTarget); }
        else if(target){ map.flyTo({ center: [focus.lng, focus.lat], zoom: 16, duration: 700 }); target.togglePopup(); }
        else map.fitBounds(b, { padding: 50, maxZoom: 16, duration: 600 });
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    function render(){
      var groups = near(), box = document.getElementById('nbList'); groups.forEach(function(g, gi){ g.rows.forEach(function(r, ri){ r._g = gi; r._i = ri; }); });
      if(!groups.length){ box.innerHTML = '<p class="hint">Nothing listed within this distance yet.</p>'; return; }
      box.innerHTML = groups.map(function(g, gi){ return '<details class="nbcat"><summary><span><i class="nbdot" style="background:' + g.c + '"></i>' + esc(g.name) + ' (' + (g.far || g.cut ? 'closest ' : '') + g.rows.length + ')</span><button type="button" class="nbshow" data-g="' + gi + '">Show all</button></summary><ul>' + g.rows.map(function(r, ri){ return '<li data-g="' + gi + '" data-r="' + ri + '"><span>' + r.ic + ' ' + esc(r.t) + (r.bus ? '<br><small>' + esc(r.cat) + '</small>' : '') + '</span><small>' + fmt(r.d) + '</small></li>'; }).join('') + '</ul></details>'; }).join('');
      box.querySelectorAll('.nbshow').forEach(function(bt){ bt.onclick = function(ev){ ev.preventDefault(); ev.stopPropagation(); show([groups[+bt.getAttribute('data-g')]]); }; });
      box.querySelectorAll('li').forEach(function(li){ li.onclick = function(){ var g = groups[+li.getAttribute('data-g')]; show([g], g.rows[+li.getAttribute('data-r')]); }; });
      document.getElementById('nbAll').onclick = function(){ if(o.allSetsRadius){ R = 1000; document.querySelectorAll('.nbseg button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-r') === '1000'); }); groups = near(); } show(groups); };
    }
    document.querySelectorAll('.nbseg button').forEach(function(bt){ bt.onclick = function(){ document.querySelectorAll('.nbseg button').forEach(function(x){ x.classList.remove('on'); }); bt.classList.add('on'); R = +bt.getAttribute('data-r'); render(); }; });

    Promise.all([
      o.get('places_items'),
      o.shops ? o.get('local_business_items') : null,
      o.bus ? fetch('assets/bus-stops.json').then(function(r){ return r.json(); }).catch(function(){ return null; }) : null
    ]).then(function(d){
      items = d[0] || []; stops = (d[2] && d[2].stops) || [];
      if(o.shops){
        // The same shop can be in both lists. Keep one, and prefer the one with its own pin.
        var seen = {}, shops = shopItems(items).concat(shopItems(d[1])).filter(function(i){ var k = i.title.toLowerCase(); if(!(+i.lat && +i.lng) || seen[k]) return false; return seen[k] = true; });
        items = items.filter(function(i){ return SHOPS[1].indexOf(i.category) < 0; }).concat(shops);
      }
      render();
    });
  }
  window.BTHNearby = { html: html, init: init };
})();
