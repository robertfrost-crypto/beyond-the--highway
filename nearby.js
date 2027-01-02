/* Shared 'what is nearby' card + map, used by the realtor welcome book and the hotel pages.
   Needs the page's own get('places_items') passed in. Pins and colours match the main BTH map. */
(function(){
  var st = document.createElement('style'); st.textContent = '.mapboxgl-popup-content{background:#fffdf5!important;color:#101a3a;border:1.5px solid #e2c36a;border-radius:12px;box-shadow:inset 0 0 26px 2px rgba(242,177,52,.55),inset 0 0 6px rgba(242,177,52,.6),0 10px 18px -8px rgba(16,26,58,.4)!important;font-family:Georgia,serif}.mapboxgl-popup-content b{font-size:15px}.mapboxgl-popup-anchor-top .mapboxgl-popup-tip,.mapboxgl-popup-anchor-top-left .mapboxgl-popup-tip,.mapboxgl-popup-anchor-top-right .mapboxgl-popup-tip{border-bottom-color:#fffdf5!important}.mapboxgl-popup-anchor-bottom .mapboxgl-popup-tip,.mapboxgl-popup-anchor-bottom-left .mapboxgl-popup-tip,.mapboxgl-popup-anchor-bottom-right .mapboxgl-popup-tip{border-top-color:#fffdf5!important}.mapboxgl-popup-anchor-left .mapboxgl-popup-tip{border-right-color:#fffdf5!important}.mapboxgl-popup-anchor-right .mapboxgl-popup-tip{border-left-color:#fffdf5!important}.nbcard .nbtop{display:flex;gap:8px;align-items:center;margin:8px 0 4px;flex-wrap:wrap}\n.nbcard .nbseg button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;color:var(--ink-soft);cursor:pointer}\n.nbcard .nbseg button.on{background:var(--ink);color:#fff;border-color:var(--ink)}\n.nbcard .nball{width:100%;margin:6px 0 4px;padding:11px;border-radius:12px;border:1.5px solid var(--ink);background:#fff;color:var(--ink);font-weight:800;font-size:15px;cursor:pointer}\n.nbcard #nbMap{height:300px;border-radius:14px;margin:8px 0;display:none;border:1px solid var(--line)}\n.nbcat{border-top:1px solid var(--line);padding:10px 0}\n.nbcat summary{display:flex;justify-content:space-between;align-items:center;cursor:pointer;font-weight:700;font-size:15px;list-style:none}\n.nbcat summary::-webkit-details-marker{display:none}\n.nbcat .nbshow{border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:700;color:var(--blue);cursor:pointer}\n.nbcat ul{margin:8px 0 0;padding:0;list-style:none}\n.nbcat li{display:flex;justify-content:space-between;gap:10px;font-size:14px;padding:4px 0;color:var(--ink)}\n.nbcat li small{color:var(--ink-soft);white-space:nowrap}\n.nbnote{font-size:12px;color:var(--ink-soft);margin:6px 0 0}\n.nbform{display:flex;gap:8px;margin:8px 0 2px}.nbform input{flex:1;min-width:0;padding:11px 12px;border:1px solid var(--line);border-radius:12px;font-size:15px;background:#fff}.nbform .nbgo{padding:0 16px;border:0;border-radius:12px;background:var(--ink);color:#fff;font-weight:800;font-size:15px;cursor:pointer}\n.nbpin{width:27px;height:27px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.35);border:2px solid #fff;cursor:pointer;transition:transform .15s}.nbpin span{transform:rotate(45deg);font-size:13px;line-height:1}.nbpin.big{width:34px;height:34px}.nbpin.big span{font-size:16px}#nbMap{height:380px!important;border-radius:14px;overflow:hidden}.nbdot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px}.nbcat li{cursor:pointer;padding:11px 4px}.nbcat li:active{background:#eef3ff}.nbpop b{display:block;font-size:15px;margin-bottom:2px}.nbpop span{display:block;color:#555;font-size:13px;margin-bottom:6px}.nbpop a{font-weight:800;color:#2a56e0}.nbcat li.hl{background:#fff3cf;border-radius:8px;box-shadow:inset 3px 0 0 #f2b134;font-weight:700}'; document.head.appendChild(st);
  var st2 = document.createElement('style'); st2.textContent = '.nbq{width:100%;box-sizing:border-box;margin:10px 0 0;padding:12px 14px;border:1.5px solid rgba(16,26,58,.25);border-radius:14px;font:500 15px Inter,system-ui,sans-serif;background:#fff;color:#101a3a}.nbhome{position:relative;z-index:9}.mapboxgl-popup{z-index:30!important}.nbhome .nbpin{width:46px;height:46px;background:#f2b134!important;border:3px solid #101a3a;box-shadow:0 0 0 6px rgba(242,177,52,.35),0 4px 10px rgba(0,0,0,.45)}.nbhome .nbpin span{font-size:22px}.nbhome b{position:absolute;left:50%;top:-22px;transform:translateX(-50%);background:#101a3a;color:#fff;font:700 11px/1 Inter,system-ui,sans-serif;padding:4px 8px;border-radius:9px;white-space:nowrap}.nbtiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 4px}.nbtile:last-child:nth-child(odd){grid-column:1/-1}.nbtile{position:relative;height:104px;border:0;border-radius:16px;background-size:cover;background-position:center;color:#fff;text-align:left;padding:10px 12px;display:flex;flex-direction:column;justify-content:flex-end;cursor:pointer;box-shadow:0 6px 14px -8px rgba(16,26,58,.6);font-family:inherit;overflow:hidden}.nbtile b{font-size:15px;line-height:1.15;display:block}.nbtile small{font-size:12px;opacity:.9}.nbtile i{position:absolute;left:12px;top:8px;font-style:normal;font-size:26px}.nbtile em{position:absolute;right:10px;top:10px;min-width:28px;height:28px;padding:0 8px;box-sizing:border-box;border-radius:14px;background:#f2b134;color:#2a1d00;font:800 14px/28px Inter,system-ui,sans-serif;text-align:center;font-style:normal;box-shadow:0 2px 5px rgba(0,0,0,.3)}.nbtile.empty{opacity:.55;cursor:default}.nbtile.on{outline:3px solid #f2b134}.nblist{list-style:none;margin:10px 0 0;padding:0}.nblist li{display:flex;justify-content:space-between;gap:10px;padding:10px 4px;border-bottom:1px solid rgba(16,26,58,.12);cursor:pointer;font-size:15px}.nblist li small{color:#555;white-space:nowrap}'; document.head.appendChild(st2);
  var NB_GROUPS = [
    ['Schools', ['Schools'], '#6a8bff'], ['Parks and playgrounds', ['Parks & Playgrounds', 'Spray Parks', 'Skate Parks', 'Outdoor Rinks'], '#35c07a'],
    ['Places to eat', ['Restaurants', 'Fast Food', 'Pizza & Donair', 'Fine Dining'], '#ff9d3d'], ['Caf\u00e9s', ['Caf\u00e9s'], '#ff9d3d'],
    ['Groceries and pharmacies', ['Grocery Stores', 'Pharmacies', 'Convenience Stores'], '#8a7a5c'], ['Gas and banks', ['Gas Stations', 'Banks & ATMs'], '#8a7a5c'],
    ['Health', ['Hospital & Health'], '#8a7a5c'], ['Trails, museums and family fun', ['Trails', 'Museums', 'Family Fun', 'Art & Galleries'], '#2fb8a8']
  ];
  var NB_ICON = { 'Buses & Transit':'\ud83d\ude8c','Schools':'\ud83c\udfeb','Parks & Playgrounds':'\ud83c\udf33','Spray Parks':'\ud83d\udca6','Skate Parks':'\ud83d\udef9','Outdoor Rinks':'\u26f8\ufe0f','Restaurants':'\ud83c\udf5c','Fast Food':'\ud83c\udf54','Pizza & Donair':'\ud83c\udf55','Fine Dining':'\ud83c\udf77','Caf\u00e9s':'\u2615','Grocery Stores':'\ud83d\uded2','Pharmacies':'\ud83d\udc8a','Convenience Stores':'\ud83c\udfea','Gas Stations':'\u26fd','Banks & ATMs':'\ud83c\udfe6','Hospital & Health':'\ud83c\udfe5','Trails':'\ud83e\udd7e','Museums':'\ud83c\udfdb\ufe0f','Family Fun':'\ud83c\udfa0','Art & Galleries':'\ud83c\udfa8' };
  function dist(a, b, c, d){ var R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, q = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q)); }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function webLink(i){ var w = String((i && (i.website || i.web)) || '').trim(); if(!w) return ''; if(!/^https?:\/\//i.test(w)) w = 'https://' + w; if(!/^https?:\/\/[^\s"'<>]+$/i.test(w)) return ''; return '<a target="_blank" rel="noopener" href="' + esc(w) + '">Website</a> &middot; '; }
  function html(h, o){ o = o || {}; return '<div class="hcard nbcard"><h2>' + esc(o.title || 'Around this home') + '</h2><p class="hint">' + esc(h.label || o.fallback || 'Your new neighbourhood') + '. Everything we have listed nearby.</p>' +
    '<div class="nbtop nbseg">' + (o.radii || [500, 1000]).map(function(r){ return '<button type="button" data-r="' + r + '"' + (r === (o.radius || 1000) ? ' class="on"' : '') + '>' + (r < 1000 ? r + ' m' : (r / 1000) + ' km') + '</button>'; }).join('') + '</div>' +
    '<button type="button" class="nball" id="nbAll">' + esc(o.allLabel || 'Show everything on the map') + '</button>' + (o.tiles ? '<input type="search" id="nbQ" class="nbq" placeholder="Search: Chinese food, coffee, shopping" autocomplete="off"><div id="nbList"><p class="hint">Loading what is nearby</p></div><div id="nbMap"></div><div id="nbDetail"></div>' : '<div id="nbMap"></div><div id="nbList"><p class="hint">Loading what is nearby</p></div>') +
    '<p class="nbnote">Distances are as the crow flies. Listings come from Beyond the Highway.</p></div>'; }
  function init(h, o){
    o = o || {};
    var items = [], q = '', R = o.radius || 1000, map = null, markers = [], mapOpen = false;
    function loadDir(cb){ if(window.DIR) return cb(); var m = document.createElement('script'); m.src = 'place-directory.js'; m.onload = m.onerror = function(){ cb(); }; document.head.appendChild(m); }
    function load(cb){ if(window.mapboxgl) return loadDir(cb); var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css'; document.head.appendChild(l); var sc = document.createElement('script'); sc.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js'; sc.onload = function(){ loadDir(cb); }; document.head.appendChild(sc); }
    function qm(i, gname){ if(!q) return true; var hay = (i.title + ' ' + i.category + ' ' + (i.tags || '') + ' ' + (i.summary || '') + ' ' + gname).toLowerCase(); return q.split(/\s+/).every(function(w){ w = w.replace(/s$/, ''); return !w || /^(food|foods|place|places|near|the|and|in|to|eat)$/.test(w) || hay.indexOf(w) > -1; }); }
    function near(){ var out = []; (o.sections || NB_GROUPS).forEach(function(g){ if((o.skip || []).indexOf(g[0]) > -1) return; var rows = items.filter(function(i){ return g[1].indexOf(i.category) > -1 && i.lat && i.lng && qm(i, g[0]) && !(window.DIR && DIR.listOnly(i)); }).map(function(i){ return { item: i, t: i.title, cat: i.category, ic: NB_ICON[i.category] || '\ud83d\udccd', lat: +i.lat, lng: +i.lng, d: dist(h.lat, h.lng, +i.lat, +i.lng), c: g[2] }; }).filter(function(r){ return r.d <= R; }).sort(function(a, b){ return a.d - b.d; }); if(rows.length || o.keepEmpty) out.push({ name: g[0], rows: rows, c: g[2], em: g[3] }); }); return out; }
    function fmt(m){ return m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km'; }
    function pin(ic, col, big){ var w = document.createElement('div'); var p = document.createElement('div'); p.className = 'nbpin' + (big ? ' big' : ''); p.style.background = col; p.innerHTML = '<span>' + ic + '</span>'; w.appendChild(p); return w; }
    function homeEl(){ var w = pin(o.homeIcon || '\ud83c\udfe0', '#111', true); if(o.homeTag){ w.className = 'nbhome'; var t = document.createElement('b'); t.textContent = o.homeTag; w.appendChild(t); } return w; }
    function pickRow(r){
      var li = document.querySelector('#nbList li[data-g="' + r._g + '"][data-r="' + r._i + '"]'); if(!li) return;
      document.querySelectorAll('#nbList li.hl').forEach(function(x){ x.classList.remove('hl'); });
      var d = li.closest('details'); if(d) d.open = true; li.classList.add('hl');
      setTimeout(function(){ li.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
    }
    function show(groups, focus, quiet){
      var mapEl = document.getElementById('nbMap'); mapEl.style.display = 'block'; mapOpen = true;
      load(function(){
        if(mapboxgl.supported && !mapboxgl.supported()){ mapEl.style.height = 'auto'; mapEl.innerHTML = '<p class="hint" style="padding:12px">The map could not open on this device. The list below still shows what is nearby.</p>'; return; }
        mapboxgl.accessToken = 'pk.eyJ1IjoiYmV5b25kdGhlaHd5IiwiYSI6ImNtczkwOXh0azBqbmsyeHB4NHNqanA1dG8ifQ.-kQIDXdfDz9OYH-J-nhvIA';
        if(!map){ map = new mapboxgl.Map({ container: 'nbMap', style: 'mapbox://styles/mapbox/streets-v12', center: [h.lng, h.lat], zoom: 14.5 }); map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right'); }
        markers.forEach(function(m){ m.remove(); }); markers = [];
        var b = new mapboxgl.LngLatBounds([h.lng, h.lat], [h.lng, h.lat]), target = null;
        markers.push(new mapboxgl.Marker({ element: homeEl(), anchor: 'bottom' }).setLngLat([h.lng, h.lat]).setPopup(new mapboxgl.Popup({ offset: 34 }).setHTML('<b>' + esc(o.homeText || 'This home') + '</b>')).addTo(map));
        // Malls, MacDonald Island and shared buildings get one pin with a directory.
        var DIR = window.DIR, rows = [], dirTarget = null;
        groups.forEach(function(g){ rows = rows.concat(g.rows); });
        function place(r, pop){ var pe = pin(r.ic, r.c, focus === r); if(DIR) DIR.featured(pe.firstChild, [r.item]); pe.addEventListener('click', function(){ pickRow(r); }); var m = new mapboxgl.Marker({ element: pe, anchor: 'bottom' }).setLngLat([r.lng, r.lat]).setPopup(pop).addTo(map); markers.push(m); b.extend([r.lng, r.lat]); if(focus === r) target = m; }
        var spots = DIR ? DIR.group(rows.map(function(r){ return r.item; })) : rows.map(function(r){ return { items: [r.item], count: 1 }; });
        if(DIR && groups.length > 1) DIR.hubs.forEach(function(k){ if(!spots.some(function(s){ return s.hub === k; }) && dist(h.lat, h.lng, k.ll[1], k.ll[0]) <= R && items.some(k.has)) spots.push({ hub: k, ll: k.ll, items: [] }); });
        spots.forEach(function(s){
          var mine = rows.filter(function(r){ return s.items.indexOf(r.item) > -1; });
          if(s.hub) s.items = items.filter(s.hub.has);
          if(!s.hub && s.count < 2){ var r = mine[0]; place(r, new mapboxgl.Popup({ offset: 30, maxWidth: '240px' }).setHTML('<div class="nbpop"><b>' + esc(r.t) + '</b><span>' + esc(r.cat) + ' &middot; ' + fmt(r.d) + ' away</span>' + webLink(r.item) + '<a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + r.lat + ',' + r.lng + '">Directions</a></div>')); return; }
          var lead = mine[0], el = pin(s.hub ? s.hub.icon : lead.ic, lead ? lead.c : '#35c07a', focus && mine.indexOf(focus) > -1);
          DIR.badge(el.firstChild, DIR.group(s.items)[0].count);
          DIR.featured(el.firstChild, s.items);
          if(s.hub) el.title = s.hub.name;
          el.addEventListener('click', function(){ DIR.open(s); });
          markers.push(new mapboxgl.Marker({ element: el, anchor: 'bottom' }).setLngLat(s.ll).addTo(map)); b.extend(s.ll);
          if(focus && mine.indexOf(focus) > -1) dirTarget = s;
        });
        map.resize();
        if(dirTarget){ map.flyTo({ center: dirTarget.ll, zoom: 16, duration: 700 }); DIR.open(dirTarget); }
        else if(target){ map.flyTo({ center: [focus.lng, focus.lat], zoom: 16, duration: 700 }); target.togglePopup(); }
        else map.fitBounds(b, { padding: 50, maxZoom: 16, duration: 600 });
        if(!quiet) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    function renderTiles(groups, box){
      var imgs = o.tileImgs || {};
      box.innerHTML = '<div class="nbtiles">' + groups.map(function(g, gi){ var im = imgs[g.name]; return '<button type="button" class="nbtile' + (g.rows.length ? '' : ' empty') + '" data-g="' + gi + '" style="' + (im ? 'background-image:linear-gradient(180deg,rgba(10,18,40,.05) 30%,rgba(10,18,40,.78)),url(' + im + ')' : 'background:linear-gradient(160deg,' + g.c + ',#16214a)') + '"><em>' + g.rows.length + '</em>' + (im ? '' : '<i>' + (g.em || (g.rows[0] && g.rows[0].ic) || '') + '</i>') + '<b>' + esc(g.name) + '</b><small>' + (g.rows.length ? g.rows.length + (g.rows.length === 1 ? ' place' : ' places') : 'Nothing listed yet') + '</small></button>'; }).join('') + '</div>';
      box.querySelectorAll('.nbtile').forEach(function(bt){ bt.onclick = function(){
        var g = groups[+bt.getAttribute('data-g')], on = bt.classList.contains('on'); if(!g.rows.length) return;
        box.querySelectorAll('.nbtile').forEach(function(x){ x.classList.remove('on'); });
        var det = document.getElementById('nbDetail');
        if(on){ det.innerHTML = ''; return; }
        bt.classList.add('on');
        det.innerHTML = '<ul class="nblist">' + g.rows.map(function(r, ri){ return '<li data-r="' + ri + '"><span>' + r.ic + ' ' + esc(r.t) + '</span><small>' + fmt(r.d) + '</small></li>'; }).join('') + '</ul>';
        det.querySelectorAll('li').forEach(function(li){ li.onclick = function(){ show([g], g.rows[+li.getAttribute('data-r')]); var m = document.getElementById('nbMap'); if(m) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
        show([g]);
        setTimeout(function(){ det.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 120);
      }; });
      document.getElementById('nbAll').onclick = function(){ if(o.allSetsRadius && R < 1000){ R = 1000; document.querySelectorAll('.nbseg button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-r') === '1000'); }); groups = near(); renderTiles(groups, box); } show(groups); };
      if(q){
        var all = []; groups.forEach(function(g){ g.rows.forEach(function(r){ all.push({ r: r, g: g }); }); }); all.sort(function(a, b){ return a.r.d - b.r.d; });
        var det = document.getElementById('nbDetail');
        det.innerHTML = all.length ? '<ul class="nblist">' + all.map(function(x, xi){ return '<li data-x="' + xi + '"><span>' + x.r.ic + ' ' + esc(x.r.t) + '</span><small>' + fmt(x.r.d) + '</small></li>'; }).join('') + '</ul>' : '<p class="hint">Nothing matches that search within this distance. Try a wider distance.</p>';
        det.querySelectorAll('li').forEach(function(li){ li.onclick = function(){ var x = all[+li.getAttribute('data-x')]; show([x.g], x.r); var m = document.getElementById('nbMap'); if(m) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
        if(all.length) show(groups, null, true);
      }
    }
    function render(){
      var groups = near(), box = document.getElementById('nbList'); groups.forEach(function(g, gi){ g.rows.forEach(function(r, ri){ r._g = gi; r._i = ri; }); });
      if(!groups.length){ box.innerHTML = '<p class="hint">Nothing listed within this distance yet.</p>'; return; }
      if(o.tiles){ renderTiles(groups, box); return; }
      box.innerHTML = groups.map(function(g, gi){ return '<details class="nbcat"><summary><span><i class="nbdot" style="background:' + g.c + '"></i>' + esc(g.name) + ' (' + g.rows.length + ')</span><button type="button" class="nbshow" data-g="' + gi + '">Show all</button></summary><ul>' + g.rows.map(function(r, ri){ return '<li data-g="' + gi + '" data-r="' + ri + '"><span>' + r.ic + ' ' + esc(r.t) + '</span><small>' + fmt(r.d) + '</small></li>'; }).join('') + '</ul></details>'; }).join('');
      box.querySelectorAll('.nbshow').forEach(function(bt){ bt.onclick = function(ev){ ev.preventDefault(); ev.stopPropagation(); show([groups[+bt.getAttribute('data-g')]]); }; });
      box.querySelectorAll('li').forEach(function(li){ li.onclick = function(){ var g = groups[+li.getAttribute('data-g')]; show([g], g.rows[+li.getAttribute('data-r')]); }; });
      document.getElementById('nbAll').onclick = function(){ if(o.allSetsRadius && R < 1000){ R = 1000; document.querySelectorAll('.nbseg button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-r') === '1000'); }); groups = near(); } show(groups); };
    }
    document.querySelectorAll('.nbseg button').forEach(function(bt){ bt.onclick = function(){ document.querySelectorAll('.nbseg button').forEach(function(x){ x.classList.remove('on'); }); bt.classList.add('on'); R = +bt.getAttribute('data-r'); render(); }; });

    var qi = document.getElementById('nbQ'), qt = null;
    if(qi) qi.oninput = function(){ clearTimeout(qt); qt = setTimeout(function(){ q = qi.value.trim().toLowerCase(); if(q.length === 1) return; var d = document.getElementById('nbDetail'); if(d) d.innerHTML = ''; render(); }, 300); };
    o.get('places_items').then(function(d){ items = d || []; render(); });
  }
  window.BTHNearby = { html: html, init: init };
})();
