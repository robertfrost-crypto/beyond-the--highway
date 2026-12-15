/* Community Calendar view: one day of the MAC Calendar (maccalendar.ca), grouped by time of day,
   with Family / 18+ / Sports / Arts / Seniors chips. Data comes from /.netlify/functions/mac-calendar.
   Usage: MacCal.mount(document.getElementById('x')) */
(function () {
  var API = window.MAC_CAL_API || '/.netlify/functions/mac-calendar';
  var TZ = 'America/Edmonton';
  var CHIPS = [['all', 'All'], ['family', 'Family'], ['adults', '18+'], ['sports', 'Sports'], ['arts', 'Arts & Culture'], ['seniors', 'Seniors']];
  var TAGNAME = { family: 'Family', adults: '18+', sports: 'Sports', arts: 'Arts & Culture', seniors: 'Seniors' };
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var css = '.mc{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#101a3a}' +
    '.mc *{box-sizing:border-box}' +
    '.mc-days,.mc-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
    '.mc-days::-webkit-scrollbar,.mc-chips::-webkit-scrollbar{display:none}' +
    '.mc-day,.mc-chip{flex:0 0 auto;border:1px solid #111;border-radius:12px;background:#fff;color:#2a55e0;font-family:inherit;font-weight:700;font-size:14px;line-height:1.1;padding:9px 13px;cursor:pointer;white-space:nowrap}' +
    '.mc-day small{display:block;font-size:11px;font-weight:700;color:#5a6786;margin-bottom:3px;letter-spacing:.04em;text-transform:uppercase}' +
    '.mc-day.on,.mc-chip.on{background:#2a55e0;color:#fff;border-color:#2a55e0}.mc-day.on small{color:#dfe8ff}' +
    '.mc-chip{border-radius:999px;padding:8px 14px;font-size:13px}.mc-chip i{font-style:normal;opacity:.7;margin-left:5px;font-weight:600}' +
    '.mc-gh{margin:18px 2px 8px;font-family:inherit;font-weight:800;font-size:12px;line-height:1;letter-spacing:.12em;text-transform:uppercase;color:#5a6786}' +
    '.mc-ev{display:block;margin:0 0 10px;padding:13px 14px;border:1px solid #111;border-radius:14px;background:#fff;color:inherit;text-decoration:none;box-shadow:0 8px 14px -8px rgba(16,26,58,.35)}' +
    '.mc-ev:active{background:#eef2fc}.mc-t{font-size:13px;font-weight:800;color:#2a55e0;margin:0 0 3px}' +
    '.mc-n{margin:0;font:800 17px/1.2 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif}.mc-w{margin:4px 0 0;font-size:14px;color:#5a6786}' +
    '.mc-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.mc-tag{font-size:11px;font-weight:800;letter-spacing:.04em;background:#eef2fc;color:#14307f;border-radius:999px;padding:3px 9px}' +
    '.mc-more{margin:16px 0 6px;border:1px solid #111;border-radius:14px;background:#fff;overflow:hidden}.mc-more>summary{padding:13px 14px;font-weight:800;cursor:pointer;list-style:none}' +
    '.mc-more>summary::-webkit-details-marker{display:none}.mc-more>summary::after{content:"+";float:right;color:#2a55e0}.mc-more[open]>summary::after{content:"\\2212"}' +
    '.mc-more .mc-in{padding:0 12px 4px}.mc-msg{margin:18px 2px;color:#5a6786;font-size:15px}' +
    '.mc-src{margin:16px 2px 0;font-size:13px;color:#5a6786}.mc-src a{color:#2a55e0;font-weight:700}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function localToday() { try { return new Date().toLocaleDateString('en-CA', { timeZone: TZ }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addDays(ds, n) { var p = ds.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.toISOString().slice(0, 10); }
  function dow(ds) { var p = ds.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }
  function nice(t) { var p = String(t || '').split(':'), h = +p[0]; if (isNaN(h)) return ''; var ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (p[1] && p[1] !== '00' ? ':' + p[1] : '') + ' ' + ap; }
  function when(e) { if (e.allDay) return 'All day'; if (!e.start) return ''; return e.end && e.end !== e.start ? nice(e.start) + ' to ' + nice(e.end) : nice(e.start); }
  function card(e) {
    return '<a class="mc-ev" href="' + esc(e.link) + '" target="_blank" rel="noopener">' + (function () { var t = e.ongoing && !e.start ? 'Ongoing' : when(e); return t ? '<p class="mc-t">' + esc(t) + '</p>' : ''; })() + '<p class="mc-n">' + esc(e.title) + '</p>' +
      (e.where ? '<p class="mc-w">' + esc(e.where) + '</p>' : '') +
      ((e.tags || []).length ? '<div class="mc-tags">' + e.tags.map(function (t) { return '<span class="mc-tag">' + esc(TAGNAME[t] || t) + '</span>'; }).join('') + '</div>' : '') + '</a>';
  }

  function mount(el) {
    if (!document.getElementById('mc-css')) { var st = document.createElement('style'); st.id = 'mc-css'; st.textContent = css; document.head.appendChild(st); }
    var today = localToday(), state = { date: today, chip: 'all', data: null, loading: false };
    el.classList.add('mc');
    el.innerHTML = '<div class="mc-days" role="tablist"></div><div class="mc-chips"></div><div class="mc-list"></div>';
    var daysEl = el.querySelector('.mc-days'), chipsEl = el.querySelector('.mc-chips'), listEl = el.querySelector('.mc-list');

    function drawDays() {
      var h = '';
      for (var i = 0; i < 7; i++) {
        var d = addDays(today, i), p = d.split('-');
        h += '<button type="button" class="mc-day' + (d === state.date ? ' on' : '') + '" data-d="' + d + '"><small>' + (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DOW[dow(d)]) + '</small>' + MON[+p[1] - 1] + ' ' + (+p[2]) + '</button>';
      }
      daysEl.innerHTML = h;
    }
    function drawList() {
      var d = state.data;
      if (state.loading || !d) { chipsEl.innerHTML = ''; listEl.innerHTML = '<p class="mc-msg">' + (state.loading ? 'Loading the calendar...' : '') + '</p>'; return; }
      if (d.error) { chipsEl.innerHTML = ''; listEl.innerHTML = '<p class="mc-msg">The calendar could not be reached right now. You can see everything on <a href="https://maccalendar.ca/" target="_blank" rel="noopener">maccalendar.ca</a>.</p>'; return; }
      var all = d.events || [], counts = {};
      all.forEach(function (e) { (e.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
      chipsEl.innerHTML = CHIPS.filter(function (c) { return c[0] === 'all' || counts[c[0]]; }).map(function (c) {
        return '<button type="button" class="mc-chip' + (state.chip === c[0] ? ' on' : '') + '" data-c="' + c[0] + '">' + esc(c[1]) + '<i>' + (c[0] === 'all' ? all.length : counts[c[0]]) + '</i></button>';
      }).join('');
      if (state.chip !== 'all' && !counts[state.chip]) state.chip = 'all';
      var shown = all.slice().sort(function (a, b) { return (a.start || '99:99').localeCompare(b.start || '99:99') || String(a.title).localeCompare(String(b.title)); }).filter(function (e) { return state.chip === 'all' || (e.tags || []).indexOf(state.chip) > -1; });
      if (!shown.length) { listEl.innerHTML = '<p class="mc-msg">Nothing listed for this day.</p>' + src(); return; }
      var g = { am: [], pm: [], eve: [], none: [], long: [] };
      shown.forEach(function (e) {
        if (e.allDay || (e.ongoing && !e.start)) g.long.push(e);
        else if (!e.start) g.none.push(e);
        else { var h = +e.start.split(':')[0]; (h < 12 ? g.am : h < 17 ? g.pm : g.eve).push(e); }
      });
      var h = '';
      [['am', 'Morning'], ['pm', 'Afternoon'], ['eve', 'Evening'], ['none', 'Time on the event page']].forEach(function (s) { if (g[s[0]].length) h += '<div class="mc-gh">' + s[1] + '</div>' + g[s[0]].map(card).join(''); });
      if (g.long.length) h += '<details class="mc-more"><summary>All day and ongoing (' + g.long.length + ')</summary><div class="mc-in">' + g.long.map(card).join('') + '</div></details>';
      listEl.innerHTML = h + src();
    }
    function src() { return '<p class="mc-src">Events from the <a href="https://maccalendar.ca/" target="_blank" rel="noopener">MAC Calendar</a> (maccalendar.ca). Tap an event for the details and tickets there. Times are shown when the event lists one.</p>'; }
    function load() {
      state.loading = true; state.data = null; drawList();
      var want = state.date;
      fetch(API + '?date=' + want).then(function (r) { return r.json(); }).catch(function () { return { error: 'unreachable', events: [] }; }).then(function (d) {
        if (want !== state.date) return; state.loading = false; state.data = d; drawList();
      });
    }
    daysEl.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.mc-day'); if (!b) return; state.date = b.getAttribute('data-d'); state.chip = 'all'; drawDays(); load(); });
    chipsEl.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.mc-chip'); if (!b) return; state.chip = b.getAttribute('data-c'); drawList(); });
    drawDays(); load();
  }
  window.MacCal = { mount: mount };
})();
