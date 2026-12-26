/* Nomad: the Beyond the Highway guide. A floating button that opens a chat sheet.
   Talks to /.netlify/functions/nomad. Add with: <script src="nomad.js" defer></script> */
(function () {
  if (window.__nomad) return; window.__nomad = true;
  var API = '/.netlify/functions/nomad';
  var msgs = [], busy = false, loc = null, asked = false;

  var css = '' +
  '#nmBtn{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:9000;border:0;border-radius:999px;padding:12px 18px;font:700 15px/1 system-ui,-apple-system,sans-serif;color:#fff;background:linear-gradient(135deg,#0b6fb8,#14a37f);box-shadow:0 6px 18px rgba(0,0,0,.28);cursor:pointer}' +
  '#nmBtn:active{transform:scale(.97)}' +
  '#nmSheet{position:fixed;inset:0;z-index:9500;display:none;flex-direction:column;background:#f4f7fa;font:16px/1.4 system-ui,-apple-system,sans-serif;color:#10222f}' +
  '#nmSheet.open{display:flex}' +
  '#nmHead{display:block;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;background:linear-gradient(135deg,#0b3a5c,#0b6fb8);color:#fff}' +
  '#nmHead b{font-size:18px}#nmHead small{display:block;opacity:.85;font-size:12.5px;margin-top:1px}' +
  '#nmNew{margin-left:auto;white-space:nowrap;border:0;background:rgba(255,255,255,.18);color:#fff;font:600 13px system-ui;border-radius:999px;padding:8px 12px;cursor:pointer}#nmClose{border:0;background:rgba(255,255,255,.18);color:#fff;font:600 13px system-ui;white-space:nowrap;border-radius:999px;padding:8px 12px;cursor:pointer}#nmTop{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}' +
  '#nmLog{flex:1;overflow-y:auto;padding:14px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
  '.nmMsg{max-width:88%;margin:0 0 10px;padding:10px 13px;border-radius:16px;white-space:pre-wrap;word-wrap:break-word}' +
  '.nmMsg.u{margin-left:auto;background:#0b6fb8;color:#fff;border-bottom-right-radius:5px}' +
  '.nmMsg.a{background:#fff;border:1px solid #dbe4ec;border-bottom-left-radius:5px}' +
  '.nmMsg.err{background:#fff3f0;border-color:#f0c4b8;color:#7a2a14}' +
  '.nmPlaces{display:flex;flex-direction:column;gap:8px;margin:-2px 0 12px;max-width:92%}' +
  '.nmCard{background:#fff;border:1px solid #dbe4ec;border-radius:14px;padding:10px 12px}' +
  '.nmCard.top{background:#fffdf5;border-color:#e0a21f;box-shadow:inset 0 0 18px 1px rgba(242,177,52,.45)}.nmCard.feat{background:#fff;border-color:#9db6ee;box-shadow:inset 0 0 16px 1px rgba(42,85,224,.18)}' +
  '.nmTier{display:inline-block;font-size:10.5px;font-weight:900;letter-spacing:.05em;text-transform:uppercase;border-radius:999px;padding:1px 8px;margin-left:6px}.nmTier.top{background:#ffe6a3;color:#4a2c00;border:1px solid #c98a1c}.nmTier.feat{background:#dbe6ff;color:#1c46b0;border:1px solid #1c46b0}' +
  '.nmAll{display:block;align-self:flex-start;font-size:13px;font-weight:700;text-decoration:none;padding:8px 14px;border-radius:999px;background:#0b6fb8;color:#fff}.nmAct a.sc{background:#0b6fb8;color:#fff}.nmCard b{display:block;font-size:15px}.nmMeta{font-size:12.5px;color:#4a5d6b;margin:2px 0 6px}' +
  '.nmAct{display:flex;gap:6px;flex-wrap:wrap}.nmAct a{font-size:13px;font-weight:700;text-decoration:none;padding:7px 11px;border-radius:999px;background:#e8f1f8;color:#0b4f82}' +
  '.nmFav{display:inline-block;font-size:11.5px;font-weight:800;color:#4a2c00;background:#fbe3b0;border:1px solid #c98a1c;border-radius:999px;padding:1px 8px;margin-left:6px}' +
  '#nmChips{display:flex;gap:8px;flex-wrap:wrap;padding:0 14px 8px}' +
  '.nmChip{border:1px solid #bcd0e0;background:#fff;color:#0b4f82;border-radius:999px;padding:8px 12px;font:600 14px system-ui;cursor:pointer}' +
  '#nmBar{display:flex;gap:8px;align-items:flex-end;padding:8px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #dbe4ec}' +
  '#nmIn{flex:1;resize:none;max-height:110px;border:1px solid #bcd0e0;border-radius:18px;padding:10px 14px;font:16px/1.3 system-ui;outline:0}' +
  '#nmIn:focus{border-color:#0b6fb8}' +
  '#nmMic,#nmSend{border:0;border-radius:50%;width:44px;height:44px;font-size:19px;cursor:pointer;flex:none}' +
  '#nmMic{background:#e8f1f8;color:#0b4f82}#nmMic.on{background:#d33;color:#fff}' +
  '#nmSend{background:#0b6fb8;color:#fff}#nmSend:disabled{opacity:.45}' +
  '#nmNote{font-size:11.5px;color:#5c6f7d;text-align:center;padding:0 14px 6px}#nmGet{display:block;margin-top:3px;color:#0b6fb8;font-weight:700;text-decoration:underline}' +
  '.nmDots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#7aa3c2;animation:nmb 1s infinite}.nmDots span:nth-child(2){animation-delay:.15s}.nmDots span:nth-child(3){animation-delay:.3s}' +
  '.nmFb{margin:-4px 0 12px;font-size:13px;max-width:92%}.nmFbBtn{border:0;background:none;color:#5c6f7d;font:600 13px system-ui;text-decoration:underline;padding:6px 2px;cursor:pointer}' +
  '.nmFbForm{background:#fff;border:1px solid #dbe4ec;border-radius:14px;padding:10px 12px}.nmFbForm b{display:block;font-size:14px;margin-bottom:6px}' +
  '.nmFbChips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.nmFbChip{border:1px solid #bcd0e0;background:#fff;color:#0b4f82;border-radius:999px;padding:7px 11px;font:600 13px system-ui;cursor:pointer}.nmFbChip.on{background:#0b6fb8;border-color:#0b6fb8;color:#fff}' +
  '.nmFbNote{width:100%;box-sizing:border-box;resize:none;border:1px solid #bcd0e0;border-radius:12px;padding:8px 10px;font:15px/1.3 system-ui;outline:0}.nmFbRow{display:flex;gap:8px;margin-top:8px;align-items:center}' +
  '.nmFbSend{border:0;background:#0b6fb8;color:#fff;font:700 14px system-ui;border-radius:999px;padding:9px 16px;cursor:pointer}.nmFbSend:disabled{opacity:.5}.nmFbCancel{border:0;background:none;color:#5c6f7d;font:600 13px system-ui;cursor:pointer;padding:8px}' +
  '.nmFbDone{color:#2f6b3f;font-weight:600;padding:6px 2px}.nmFbErr{color:#7a2a14;margin-top:6px}' +
  '.nmPvWrap{margin:-2px 0 12px;max-width:94%}.nmPv{background:#fff;border:1px solid #dbe4ec;border-radius:18px;box-shadow:0 2px 12px rgba(16,26,58,.10);overflow:hidden}' +
  '.nmPvImg{position:relative;background:#dbe4ec;min-height:80px}.nmPvImg img{display:block;width:100%;height:170px;object-fit:cover}.nmPvImg:after{content:"";position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(to bottom,rgba(255,255,255,0),#fff)}' +
  '.nmPvBody{padding:14px 16px 16px;margin-top:-30px;position:relative}.nmPvBody h3{font:700 23px/1.1 Georgia,"Iowan Old Style",serif;margin:0;color:#101a3a}.nmPvBody h3:after{content:"";display:block;width:26px;height:3px;border-radius:3px;margin-top:7px;background:#f2b134}' +
  '.nmPvBy{margin:8px 0 0;font-size:14px;font-style:italic;color:#4d587a}.nmPvPlace{margin:4px 0 0;font-size:13px;color:#4d587a}.nmPvStory{margin-top:12px;font-size:15.5px;line-height:1.5;color:#101a3a}.nmPvStory .p{margin:0 0 10px;white-space:pre-wrap}.nmPvStory audio{width:100%;margin:0 0 10px}.nmPvMap{display:block;width:100%;border-radius:12px;margin-top:12px}' +
  '.nmMapBox{height:260px;border-radius:12px;overflow:hidden;margin:6px 0;border:1px solid #dbe4ec}' +
  '.nmRec{margin:-2px 0 12px;max-width:92%}.nmRecBtn{border:0;background:#0b6fb8;color:#fff;font:700 14px system-ui;border-radius:999px;padding:10px 16px;cursor:pointer}.nmRecBtn.alt{background:#e8f1f8;color:#0b4f82}.nmRecBtn:disabled{opacity:.5}' +
  '.nmWiz{margin:0 0 12px;max-width:94%}.nmWizN{font-size:12px;font-weight:700;color:#4d587a;text-transform:uppercase;letter-spacing:.06em}.nmWizBar{height:5px;background:#e3ebf3;border-radius:9px;margin:6px 0 10px;overflow:hidden}.nmWizFill{height:100%;background:#0b6fb8;border-radius:9px}.nmWizQ{font:700 19px/1.25 Georgia,serif;color:#101a3a;margin:0 0 6px}.nmWizIn{width:100%;box-sizing:border-box;font:16px system-ui;padding:10px 12px;border:1px solid #c5d3e0;border-radius:10px;margin-top:8px;resize:vertical}.nmWizErr{color:#b3261e;font-size:14px;margin-top:8px}' +
  '.nmRecBox{background:#fff;border:1px solid #dbe4ec;border-radius:14px;padding:12px}.nmRecStat{font-size:14px;color:#33434f;margin-bottom:4px}.nmRecTime{font-size:22px;font-weight:800;color:#10222f;margin:2px 0 8px}.nmRecRow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}' +
  '#nmHead{position:relative}' +
  '#nmPal{position:absolute;right:16px;bottom:3px;width:45px;height:60px;background:url(/nomad-mascot.webp?v=1) 100% 0/400% 100% no-repeat;cursor:pointer;-webkit-tap-highlight-color:transparent;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}' +
  '#nmPal.hop{animation:nmHop .5s ease-out}' +
  '.nmWalker{position:relative;display:flex;align-items:flex-end;gap:12px;padding:0 2px}' +
  '.nmWalker:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:2px;background:repeating-linear-gradient(90deg,#b7c9d8 0 12px,transparent 12px 24px);animation:nmGround .6s linear infinite}' +
  '.nmWalk{flex:none;width:63px;height:84px;margin-bottom:3px;background:url(/nomad-mascot.webp?v=1) 0 0/400% 100% no-repeat;animation:nmStep .72s steps(1,end) infinite,nmBob .36s ease-in-out infinite}' +
  '.nmWalkTxt{font-size:14px;color:#4a5d6b;padding-bottom:20px}' +
  '@keyframes nmStep{0%{background-position:0 0}25%{background-position:33.3333% 0}50%{background-position:66.6667% 0}75%{background-position:100% 0}100%{background-position:100% 0}}' +
  '@keyframes nmBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}' +
  '@keyframes nmGround{to{background-position:-24px 0}}' +
  '@keyframes nmHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-10px)}}' +
  '@media (prefers-reduced-motion:reduce){.nmWalk,.nmWalker:after,#nmPal.hop{animation:none}}' +
  '@keyframes nmb{0%,80%,100%{opacity:.25}40%{opacity:1}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var btn = document.createElement('button'); btn.id = 'nmBtn'; btn.type = 'button'; btn.textContent = 'Ask Nomad';
  var sheet = document.createElement('div'); sheet.id = 'nmSheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Nomad guide');
  sheet.innerHTML = '<div id="nmHead"><div id="nmTop"><button id="nmClose" type="button" aria-label="Back to Beyond the Highway">&larr; Beyond the Highway</button><button id="nmNew" type="button">New chat</button></div><div><b>Nomad</b><small>Your trusted guide beyond the highway</small></div><div id="nmPal" aria-hidden="true"></div></div>' +
    '<div id="nmLog"></div><div id="nmChips"></div><div id="nmNote">Nomad can make mistakes. Check hours with the business.<a id="nmGet" href="nomad-app.html?install=1">Add Nomad to your home screen</a></div>' +
    '<div id="nmBar"><button id="nmMic" type="button" aria-label="Speak your question">&#127908;</button><textarea id="nmIn" rows="1" placeholder="Ask Nomad anything" maxlength="2000"></textarea><button id="nmSend" type="button" aria-label="Send">&#10148;</button></div>';
  document.body.appendChild(btn); document.body.appendChild(sheet);
  // Keep clear of other round buttons in the same corner (for example the Trails admin button).
  if (document.getElementById('trailAdminBtn')) btn.style.bottom = 'calc(70px + env(safe-area-inset-bottom))';
  // On Stories, lift the button above the Add to Home Screen bar while that bar is showing.
  var ib = document.getElementById('installBanner');
  if (ib) setInterval(function () { btn.style.bottom = ib.style.display !== 'none' && ib.offsetHeight ? 'calc(' + (ib.offsetHeight + 26) + 'px + env(safe-area-inset-bottom))' : ''; }, 800);
  var $ = function (id) { return document.getElementById(id); };
  var log = $('nmLog'), inp = $('nmIn'), send = $('nmSend'), mic = $('nmMic');

  // Keep the conversation while the visitor looks at a card or category page and comes back.
  var KEY = 'nomad_chat_v1';
  function save(openFlag) {
    try { sessionStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-10), html: log.innerHTML.slice(-60000), loc: loc, asked: asked, open: openFlag === undefined ? sheet.classList.contains('open') : openFlag })); } catch (e) {}
  }
  function restore() {
    try {
      var d = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (!d || !d.msgs || !d.msgs.length) return null;
      msgs = d.msgs; loc = d.loc || null; asked = !!d.asked; log.innerHTML = d.html || '';
      return d;
    } catch (e) { return null; }
  }
  function reset() { msgs = []; log.innerHTML = ''; try { sessionStorage.removeItem(KEY); } catch (e) {} greet(); }
  function greet() { add('a', 'Hi, I\'m Nomad. Ask me where to eat, what\'s on this week, or who can fix your furnace. I know Fort McMurray.'); chips(true); }

  function el(cls, text) { var d = document.createElement('div'); d.className = cls; if (text != null) d.textContent = text; return d; }
  function scroll() { log.scrollTop = log.scrollHeight; }
  // iPhone: when the keyboard opens, the page stays full height and the keyboard covers the typing box.
  // While the keyboard is up, shrink the sheet to the visible area. When it closes, go back to full screen.
  function fitKeyboard() {
    var v = window.visualViewport; if (!v) return;
    var ae = document.activeElement, typing = !!(ae && sheet.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName));
    if (typing && v.height < window.innerHeight - 80) {
      sheet.style.bottom = 'auto'; sheet.style.top = v.offsetTop + 'px'; sheet.style.height = v.height + 'px';
      scroll();
    } else { sheet.style.top = ''; sheet.style.bottom = ''; sheet.style.height = ''; }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitKeyboard);
    window.visualViewport.addEventListener('scroll', fitKeyboard);
    sheet.addEventListener('focusout', function () { setTimeout(fitKeyboard, 150); setTimeout(fitKeyboard, 500); });
  }
  // Show **bold** and "- " list lines nicely, without ever inserting raw HTML.
  // Only our own add-your-business page becomes a tappable link. Any other web address stays plain text.
  var LINKS = {
    'https://beyond-the-hwy-fmwb.com/advertise.html': 'Add your business (free)',
    'https://experience.arcgis.com/experience/21b32a5b68a04281a4e06fcfe0be015f': 'Open the Christmas lights map (Discover Fort McMurray)'
  };
  var LINK_RE = new RegExp('(' + Object.keys(LINKS).map(function (u) { return u.replace(/[.\/?]/g, '\\$&'); }).join('|') + ')');
  function linkText(d, part) {
    part.split(LINK_RE).forEach(function (seg, k) {
      if (k % 2) { var a = document.createElement('a'); a.href = seg; a.textContent = LINKS[seg] || seg; a.target = '_blank'; a.rel = 'noopener'; a.style.fontWeight = '700'; d.appendChild(a); }
      else if (seg) d.appendChild(document.createTextNode(seg));
    });
  }
  function fill(d, text) {
    String(text).split('\n').forEach(function (line, i) {
      if (i) d.appendChild(document.createElement('br'));
      var m = /^\s*[-*\u2022]\s+(.*)$/.exec(line); if (m) { d.appendChild(document.createTextNode('\u2022 ')); line = m[1]; }
      line.split(/\*\*(.+?)\*\*/).forEach(function (part, j) {
        if (j % 2) { var b = document.createElement('strong'); b.textContent = part; d.appendChild(b); } else if (part) linkText(d, part);
      });
    });
  }
  function add(role, text, cls) { var d = el('nmMsg ' + (role === 'user' ? 'u' : 'a') + (cls ? ' ' + cls : '')); fill(d, text); log.appendChild(d); scroll(); return d; }
  function telHref(p) { return 'tel:' + String(p).replace(/[^\d+]/g, ''); }
  function addPlaces(list, seeAll) {
    if (!list || !list.length) return;
    var wrap = el('nmPlaces');
    list.forEach(function (p) {
      var cls = (p.tier === 'Top Pick' || p.tier === 'Spotlight') ? ' top' : p.tier === 'Featured' ? ' feat' : '';
      var c = el('nmCard' + cls), b = document.createElement('b'); b.textContent = p.name;
      if (cls) { var t = document.createElement('span'); t.className = 'nmTier' + cls; t.textContent = cls === ' top' ? (p.tier === 'Spotlight' ? '\u2605 Spotlight' : '\u2605 Top Pick') : 'Featured'; b.appendChild(t); }
      if (p.localFavourite) { var f = document.createElement('span'); f.className = 'nmFav'; f.textContent = 'Local Favourite'; b.appendChild(f); }
      c.appendChild(b);
      var meta = [];
      if (p.distanceKm != null) meta.push(p.distanceKm + ' km away');
      if (p.open === true) meta.push('Open now'); else if (p.open === false) meta.push('Closed now');
      if (p.address) meta.push(p.address);
      if (meta.length) c.appendChild(el('nmMeta', meta.join(', ')));
      var act = el('nmAct');
      var sc = document.createElement('a'); sc.className = 'sc'; sc.href = p.gemId ? 'hidden-gems.html#gem-' + encodeURIComponent(p.gemId) : (p.page === 'local-business.html' ? 'local-business.html' : 'places.html') + '?place=' + encodeURIComponent(p.name); sc.textContent = 'Show card'; act.appendChild(sc);
      if (p.phone) { var a = document.createElement('a'); a.href = telHref(p.phone); a.textContent = 'Call'; act.appendChild(a); }
      [['website', 'Website'], ['facebook', 'Facebook'], ['instagram', 'Instagram']].forEach(function (L) { if (/^https?:\/\//i.test(p[L[0]] || '')) { var w = document.createElement('a'); w.href = p[L[0]]; w.target = '_blank'; w.rel = 'noopener'; w.textContent = L[1]; act.appendChild(w); } });
      var m = document.createElement('a'); m.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.gemId ? p.lat + ',' + p.lng : p.name + ' Fort McMurray'); m.target = '_blank'; m.rel = 'noopener'; m.textContent = 'Map'; act.appendChild(m);
      c.appendChild(act); wrap.appendChild(c);
    });
    if (seeAll && (seeAll.cat || seeAll.q)) { var all = document.createElement('a'); all.className = 'nmAll'; all.href = seeAll.page === 'hidden-gems.html' ? 'hidden-gems.html' : seeAll.cat ? (seeAll.page === 'local-business.html' ? 'local-business.html' : 'places.html') + '?cat=' + encodeURIComponent(seeAll.cat) + (seeAll.boost && seeAll.boost.length ? '&boost=' + encodeURIComponent(seeAll.boost.join(',')) : '') : 'places.html?q=' + encodeURIComponent(seeAll.q); all.textContent = seeAll.cat ? 'See all ' + seeAll.cat + ' (' + seeAll.catCount + ')' : 'See all ' + seeAll.count + ' matches'; wrap.appendChild(all); }
    log.appendChild(wrap); scroll();
  }
  function addNews(link) {
    if (!link) return;
    var a = document.createElement('a'); a.className = 'nmAll'; a.href = link; a.textContent = 'Read the full newsletter'; a.style.margin = '0 0 12px';
    log.appendChild(a); scroll();
  }
  function addGames(link) {
    if (!link) return;
    var a = document.createElement('a'); a.className = 'nmAll'; a.href = link; a.textContent = 'See home games and tickets'; a.style.margin = '0 0 12px';
    log.appendChild(a); scroll();
  }
  function addLinks(list) {
    (list || []).forEach(function (l) {
      if (!l || !l.url || !/^(https?:|tel:|onnow\.html$)/i.test(l.url)) return;
      var a = document.createElement('a'); a.className = 'nmAll'; a.href = l.url; a.textContent = l.label || 'Open'; a.style.margin = '0 0 12px';
      if (/^https?:/i.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; }
      log.appendChild(a);
    });
    if (list && list.length) scroll();
  }
  // "Not what I wanted": one tap, a quick reason and an optional short note. It is saved for review, and
  // nothing changes in Nomad until the answer has been checked and approved.
  var FB_API = '/.netlify/functions/nomad-feedback';
  var FB_REASONS = [['wrong_kind', 'Wrong kind of place'], ['out_of_date', 'Closed or out of date'], ['missing', 'Missing something'], ['other', 'Something else']];
  function addFeedback(question, answer, placeList) {
    var d = el('nmFb'), b = document.createElement('button');
    b.type = 'button'; b.className = 'nmFbBtn'; b.textContent = 'Not what I wanted';
    var prior = msgs.filter(function (m) { return m.role === 'user'; }).slice(-3, -1).map(function (m) { return m.content; }).join(' | ');
    d.setAttribute('data-q', String(question).slice(0, 500)); d.setAttribute('data-a', String(answer).slice(0, 1500));
    d.setAttribute('data-p', JSON.stringify((placeList || []).map(function (p) { return p.name; }).slice(0, 8))); d.setAttribute('data-h', prior.slice(0, 500));
    d.appendChild(b); log.appendChild(d); scroll();
  }
  function openFeedbackForm(d) {
    d.innerHTML = '';
    var f = el('nmFbForm'), t = document.createElement('b'); t.textContent = 'What went wrong?'; f.appendChild(t);
    var chipBox = el('nmFbChips');
    FB_REASONS.forEach(function (r) { var c = document.createElement('button'); c.type = 'button'; c.className = 'nmFbChip'; c.setAttribute('data-r', r[0]); c.textContent = r[1]; chipBox.appendChild(c); });
    f.appendChild(chipBox);
    var ta = document.createElement('textarea'); ta.className = 'nmFbNote'; ta.rows = 2; ta.maxLength = 300; ta.placeholder = 'Tell us in a few words (optional)'; f.appendChild(ta);
    var row = el('nmFbRow'), s = document.createElement('button'); s.type = 'button'; s.className = 'nmFbSend'; s.textContent = 'Send';
    var c = document.createElement('button'); c.type = 'button'; c.className = 'nmFbCancel'; c.textContent = 'Cancel';
    row.appendChild(s); row.appendChild(c); f.appendChild(row); d.appendChild(f); scroll();
  }
  function sendFeedback(d) {
    var sel = d.querySelector('.nmFbChip.on'), ta = d.querySelector('.nmFbNote'), s = d.querySelector('.nmFbSend');
    if (!s || s.disabled) return;
    s.disabled = true; var old = d.querySelector('.nmFbErr'); if (old) old.remove();
    var vid = ''; try { vid = localStorage.getItem('bth_visitor_id') || ''; } catch (e) {}
    var places = []; try { places = JSON.parse(d.getAttribute('data-p') || '[]'); } catch (e) {}
    fetch(FB_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      question: d.getAttribute('data-q'), answer: d.getAttribute('data-a'), places: places, history: d.getAttribute('data-h'),
      reason: sel ? sel.getAttribute('data-r') : '', note: ta ? ta.value : '', visitor_id: vid, page: location.pathname.replace(/^\//, '') || 'index.html'
    }) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) { s.disabled = false; var e = el('nmFbErr', (x.j && x.j.error) || 'Could not send that. Please try again.'); d.querySelector('.nmFbForm').appendChild(e); return; }
        d.innerHTML = ''; d.appendChild(el('nmFbDone', 'Thank you. Nomad will learn from this.')); save();
      })
      .catch(function () { s.disabled = false; d.querySelector('.nmFbForm').appendChild(el('nmFbErr', 'Could not send that. Check your signal and try again.')); });
  }
  // One listener on the chat log, so the buttons keep working after the chat is restored from a page change.
  log.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var d = t.closest('.nmFb'); if (!d) return;
    if (t.closest('.nmFbBtn')) { openFeedbackForm(d); return; }
    var chip = t.closest('.nmFbChip');
    if (chip) { var on = chip.classList.contains('on'); d.querySelectorAll('.nmFbChip').forEach(function (c) { c.classList.remove('on'); }); if (!on) chip.classList.add('on'); return; }
    if (t.closest('.nmFbSend')) { sendFeedback(d); return; }
    if (t.closest('.nmFbCancel')) { d.innerHTML = ''; var b = document.createElement('button'); b.type = 'button'; b.className = 'nmFbBtn'; b.textContent = 'Not what I wanted'; d.appendChild(b); }
  });
  function chips(show) {
    var box = $('nmChips'); box.innerHTML = '';
    var ex = document.createElement('button'); ex.type = 'button'; ex.className = 'nmChip'; ex.textContent = '\ud83e\udded Explore with Nomad';
    ex.style.cssText = 'background:#ffe6a3;border-color:#c98a1c;color:#4a2c00'; ex.onclick = function () { save(true); location.href = '/downtown-3d.html?explore=1'; };
    if (!show) return;
    box.appendChild(ex);
    ['Best breakfast', 'Open right now', 'Close to me', 'Live music this week', 'Things to do with kids'].forEach(function (t) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 'nmChip'; c.textContent = t;
      c.onclick = function () { ask(t); }; box.appendChild(c);
    });
  }
  function wantsNear(t) { return /\b(near ?(me|by)|close (to|by)|around here|nearest|closest|walking distance)\b/i.test(t); }
  function getLoc() {
    return new Promise(function (res) {
      if (loc) return res(loc);
      if (asked || !navigator.geolocation) return res(null);
      asked = true;
      navigator.geolocation.getCurrentPosition(function (p) { loc = { lat: p.coords.latitude, lng: p.coords.longitude }; res(loc); }, function () { res(null); }, { timeout: 8000, maximumAge: 300000 });
    });
  }
  function ask(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    var hid = ''; try { hid = sessionStorage.getItem('bth_hotel') || ''; } catch (e) {}
    if (hid) {
      var hn = 0; try { hn = parseInt(sessionStorage.getItem('bth_hotel_n') || '0', 10) || 0; } catch (e) {}
      if (hn >= 20) { add('a', 'You have reached the chat limit for this visit. For anything else, the front desk is happy to help, and the Beyond the Highway app has more to explore.'); inp.value = ''; return; }
      try { sessionStorage.setItem('bth_hotel_n', String(hn + 1)); } catch (e) {}
    }
    var conf = confirmNext; confirmNext = false;
    busy = true; send.disabled = true; inp.value = ''; inp.style.height = 'auto'; chips(false);
    add('user', text); msgs.push({ role: 'user', content: text });
    var typing = el('nmMsg a'); typing.setAttribute('role', 'status'); typing.setAttribute('aria-label', 'Nomad is looking'); typing.innerHTML = '<div class="nmWalker" aria-hidden="true"><div class="nmWalk"></div><div class="nmWalkTxt">Looking around town...</div></div>'; log.appendChild(typing); scroll();
    (wantsNear(text) ? getLoc() : Promise.resolve(loc)).then(function (l) {
      var payload = { messages: msgs.slice(-8) };
      if (hid) payload.hotel = hid;
      if (conf) payload.confirmed = true;
      if (pendingAudio) payload.audio_url = pendingAudio;
      if (pendingImage) payload.image_url = pendingImage;
      if (pendingPin) { payload.pin_lat = pendingPin.lat; payload.pin_lng = pendingPin.lng; }
      if (l) { payload.lat = l.lat; payload.lng = l.lng; }
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        typing.remove();
        if (!x.ok) { add('a', (x.j && x.j.error) || 'Something went wrong. Please try again.', 'err'); msgs.pop(); return; }
        add('a', x.j.reply); if (x.j.submitted) { setAudio(''); setImage(''); setPin(null); } msgs.push({ role: 'assistant', content: x.j.reply }); addPlaces(x.j.places, x.j.seeAll); addNews(x.j.newsLink); addGames(x.j.gamesLink); addLinks(x.j.extraLinks); addFeedback(text, x.j.reply, x.j.places); save();
        if (x.j.offerRecord) addRecordOffer();
        if (x.j.offerPhoto) addPhotoOffer();
        if (x.j.offerMap) addMapOffer();
        if (x.j.preview) addPreview(x.j.preview);
      })
      .catch(function () { typing.remove(); add('a', 'I could not connect. Check your signal and try again.', 'err'); msgs.pop(); })
      .then(function () { busy = false; send.disabled = false; save(); });
  }

  // ---- Record my story: same recording approach as the Stories page, saved to the same story-media bucket ----
  var SB_URL = 'https://ceipylnjdidjqidamkpw.supabase.co', SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXB5bG5qZGlkanFpZGFta3B3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyOTQ1MjAsImV4cCI6MjA5ODg3MDUyMH0.TGZYRcjscN3ysRfTT5iHSl2pTOIhvMF6dCd-elm7L7g';
  var AKEY = 'nomad_audio_v1', pendingAudio = '';
  try { pendingAudio = sessionStorage.getItem(AKEY) || ''; } catch (e) {}
  function setAudio(u) { pendingAudio = u || ''; try { if (u) sessionStorage.setItem(AKEY, u); else sessionStorage.removeItem(AKEY); } catch (e) {} }
  function mkBtn(cls, text) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; return b; }
  function addRecordOffer() {
    var wrap = el('nmRec'), pg = document.createElement('a'), go = mkBtn('nmRecBtn alt', 'Or answer here in the chat');
    pg.className = 'nmRecBtn'; pg.href = 'share-story.html'; pg.textContent = '\u270D\uFE0F Open the story form'; pg.style.cssText = 'display:inline-block;text-decoration:none;margin:0 8px 8px 0';
    wrap.appendChild(pg); wrap.appendChild(go); log.appendChild(wrap); scroll();
    go.onclick = function () { wrap.remove(); startWizard(); };
  }
  function recPanel(wrap, onDone, onCancel) {
    var S = { mr: null, stream: null, chunks: [], t0: 0, timer: null, blob: null, url: '' }, MAXS = 300;
    var box = el('nmRecBox'), stat = el('nmRecStat', 'Tap start, tell your story, then tap stop. Up to 5 minutes.'), tm = el('nmRecTime', '0:00');
    var au = document.createElement('audio'); au.controls = true; au.style.cssText = 'display:none;width:100%;margin-top:8px';
    var row = el('nmRecRow'), bGo = mkBtn('nmRecBtn', '\uD83C\uDF99 Start'), bAgain = mkBtn('nmRecBtn alt', 'Record again'), bUse = mkBtn('nmRecBtn', 'Use this recording'), bX = mkBtn('nmRecBtn alt', 'Cancel');
    bAgain.style.display = 'none'; bUse.style.display = 'none';
    row.appendChild(bGo); row.appendChild(bAgain); row.appendChild(bUse); row.appendChild(bX);
    box.appendChild(stat); box.appendChild(tm); box.appendChild(au); box.appendChild(row); wrap.appendChild(box); scroll();
    function release() { if (S.timer) { clearInterval(S.timer); S.timer = null; } if (S.stream) { S.stream.getTracks().forEach(function (t) { t.stop(); }); S.stream = null; } }
    function fresh() { S.chunks = []; S.blob = null; au.style.display = 'none'; au.removeAttribute('src'); tm.textContent = '0:00'; bGo.style.display = ''; bGo.textContent = '\uD83C\uDF99 Start'; bAgain.style.display = 'none'; bUse.style.display = 'none'; stat.textContent = 'Tap start, tell your story, then tap stop. Up to 5 minutes.'; }
    function stop() { if (S.mr && S.mr.state !== 'inactive') S.mr.stop(); release(); }
    bGo.onclick = function () {
      if (S.mr && S.mr.state === 'recording') return stop();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { stat.textContent = 'Recording does not work in this browser. Try Safari or Chrome, or type your story instead.'; return; }
      stopMic();
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        S.stream = stream; S.chunks = [];
        var mime = ''; ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg'].some(function (m) { if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) { mime = m; return true; } });
        S.mr = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
        S.mr.ondataavailable = function (e) { if (e.data && e.data.size) S.chunks.push(e.data); };
        S.mr.onstop = function () {
          S.blob = new Blob(S.chunks, { type: S.mr.mimeType || 'audio/webm' });
          S.url = URL.createObjectURL(S.blob); au.src = S.url; au.style.display = '';
          bGo.style.display = 'none'; bAgain.style.display = ''; bUse.style.display = ''; stat.textContent = 'Listen back. Use it, or record again.';
        };
        S.mr.start(); S.t0 = Date.now(); bGo.textContent = '\u23F9 Stop'; stat.textContent = 'Recording...';
        S.timer = setInterval(function () { var s = Math.floor((Date.now() - S.t0) / 1000); tm.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); if (s >= MAXS) stop(); }, 250);
      }).catch(function (err) { stat.textContent = err && err.name === 'NotAllowedError' ? 'Microphone permission was denied. Allow it in your browser settings and try again.' : 'Could not start the microphone.'; });
    };
    bAgain.onclick = fresh;
    bX.onclick = function () { stop(); box.remove(); if (onCancel) { onCancel(); return; } wrap.querySelector('.nmRecBtn').style.display = ''; };
    bUse.onclick = function () {
      if (!S.blob) return; bUse.disabled = bAgain.disabled = true; stat.textContent = 'Saving your recording...';
      var ext = (S.blob.type.split('/')[1] || 'webm').split(';')[0].split('+')[0];
      var path = 'nomad-audio-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      fetch(SB_URL + '/storage/v1/object/story-media/' + path, { method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': S.blob.type || 'audio/webm' }, body: S.blob })
        .then(function (r) { if (!r.ok) throw new Error('upload'); setAudio(SB_URL + '/storage/v1/object/public/story-media/' + path); box.remove(); if (onDone) { onDone(); return; } add('a', 'Got your recording. One more step before I send it.'); ask('I recorded my story.'); })
        .catch(function () { bUse.disabled = bAgain.disabled = false; stat.textContent = 'Could not save the recording. Check your signal and try again.'; });
    };
  }

  // ---- Add a photo to the story: shrunk on the phone, then saved to the same story-media bucket ----
  var IKEY = 'nomad_image_v1', pendingImage = '';
  try { pendingImage = sessionStorage.getItem(IKEY) || ''; } catch (e) {}
  function setImage(u) { pendingImage = u || ''; try { if (u) sessionStorage.setItem(IKEY, u); else sessionStorage.removeItem(IKEY); } catch (e) {} }
  function shrinkPhoto(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1400 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
        cv.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { rej(new Error('image')); }; img.src = u;
    });
  }
  function addPhotoOffer() {
    var wrap = el('nmRec'); log.appendChild(wrap); photoPicker(wrap, null);
  }
  function photoPicker(wrap, onDone) {
    var go = mkBtn('nmRecBtn', '\uD83D\uDCF7 Add a photo'), inp2 = document.createElement('input'), note = el('nmRecStat', '');
    inp2.type = 'file'; inp2.accept = 'image/*'; inp2.style.display = 'none';
    wrap.appendChild(go); wrap.appendChild(inp2); wrap.appendChild(note); scroll();
    go.onclick = function () { inp2.click(); };
    inp2.onchange = function () {
      var f = inp2.files && inp2.files[0]; if (!f) return;
      go.disabled = true; note.textContent = 'Adding your photo...';
      shrinkPhoto(f).then(function (blob) {
        var path = 'nomad-img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
        return fetch(SB_URL + '/storage/v1/object/story-media/' + path, { method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'image/jpeg' }, body: blob })
          .then(function (r) { if (!r.ok) throw new Error('upload'); setImage(SB_URL + '/storage/v1/object/public/story-media/' + path); if (onDone) { onDone(); return; } wrap.remove(); add('a', 'Photo added.'); ask('I added a photo.'); });
      }).catch(function () { go.disabled = false; note.textContent = 'Could not add that photo. Try another one.'; });
    };
  }

  // ---- Put the story on the map: tap the map or use my location. Same Mapbox map and token as Hidden Gems. ----
  var PKEY = 'nomad_pin_v1', pendingPin = null, MB_TOKEN = 'pk.eyJ1IjoiYmV5b25kdGhlaHd5IiwiYSI6ImNtczkwOXh0azBqbmsyeHB4NHNqanA1dG8ifQ.-kQIDXdfDz9OYH-J-nhvIA';
  try { pendingPin = JSON.parse(sessionStorage.getItem(PKEY) || 'null'); } catch (e) {}
  function setPin(p) { pendingPin = p || null; try { if (p) sessionStorage.setItem(PKEY, JSON.stringify(p)); else sessionStorage.removeItem(PKEY); } catch (e) {} }
  function loadMapbox(cb) {
    if (window.mapboxgl) return cb(true);
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css'; document.head.appendChild(l);
    var sc = document.createElement('script'); sc.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js';
    sc.onload = function () { cb(true); }; sc.onerror = function () { cb(false); }; document.head.appendChild(sc);
  }
  function addMapOffer() {
    var wrap = el('nmRec'), go = mkBtn('nmRecBtn', '\uD83D\uDCCD Put it on the map');
    wrap.appendChild(go); log.appendChild(wrap); scroll();
    go.onclick = function () { go.style.display = 'none'; mapPanel(wrap); };
  }
  function mapPanel(wrap, onDone) {
    var box = el('nmRecBox'), stat = el('nmRecStat', 'Tap the map where your story belongs, or use your location if you are there now.'), mapEl = el('nmMapBox');
    var row = el('nmRecRow'), bMe = mkBtn('nmRecBtn alt', 'Use my location'), bUse = mkBtn('nmRecBtn', 'Use this spot'), bX = mkBtn('nmRecBtn alt', 'Cancel');
    bUse.disabled = true; row.appendChild(bMe); row.appendChild(bUse); row.appendChild(bX);
    box.appendChild(stat); box.appendChild(mapEl); box.appendChild(row); wrap.appendChild(box); scroll();
    var map = null, mk = null, pt = pendingPin ? { lat: pendingPin.lat, lng: pendingPin.lng } : null;
    function put(p, fly) {
      pt = { lat: Math.round(p.lat * 1e6) / 1e6, lng: Math.round(p.lng * 1e6) / 1e6 };
      if (!mk) { mk = new mapboxgl.Marker({ color: '#f2b134', draggable: true }).setLngLat([pt.lng, pt.lat]).addTo(map); mk.on('dragend', function () { var q = mk.getLngLat(); pt = { lat: Math.round(q.lat * 1e6) / 1e6, lng: Math.round(q.lng * 1e6) / 1e6 }; }); }
      else mk.setLngLat([pt.lng, pt.lat]);
      if (fly) map.flyTo({ center: [pt.lng, pt.lat], zoom: Math.max(map.getZoom(), 15) });
      bUse.disabled = false; stat.textContent = 'Drag the pin to adjust, then tap Use this spot.';
    }
    loadMapbox(function (ok) {
      if (!ok) { stat.textContent = 'The map could not load. You can tell Bob where it is in your story instead.'; return; }
      mapboxgl.accessToken = MB_TOKEN;
      map = new mapboxgl.Map({ container: mapEl, style: 'mapbox://styles/mapbox/outdoors-v12', center: pt ? [pt.lng, pt.lat] : [-111.38, 56.73], zoom: pt ? 15 : 11.5 });
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('click', function (e) { put({ lat: e.lngLat.lat, lng: e.lngLat.lng }, false); });
      if (pt) put(pt, false);
    });
    bMe.onclick = function () {
      if (!map || !navigator.geolocation) { stat.textContent = 'Location is not available here. Tap the map instead.'; return; }
      stat.textContent = 'Finding you...';
      navigator.geolocation.getCurrentPosition(function (p) { put({ lat: p.coords.latitude, lng: p.coords.longitude }, true); }, function () { stat.textContent = 'Could not get your location. Tap the map instead.'; }, { enableHighAccuracy: true, timeout: 15000 });
    };
    bX.onclick = function () { box.remove(); wrap.querySelector('.nmRecBtn').style.display = ''; if (map) map.remove(); };
    bUse.onclick = function () {
      if (!pt) return;
      if (pt.lat < 54.5 || pt.lat > 58.5 || pt.lng < -114.5 || pt.lng > -109.5) { stat.textContent = 'That is outside the Fort McMurray area. Move the pin closer.'; return; }
      setPin(pt); if (map) map.remove(); box.remove(); if (onDone) { onDone(); return; } add('a', 'Pinned on the map.'); ask('I placed my story on the map.');
    };
  }

  // ---- Preview: the finished story card, shown before anything is sent to Bob ----
  var confirmNext = false;
  function addPreview(p, hooks) {
    var wrap = el('nmPvWrap'), card = el('nmPv'), im = el('nmPvImg');
    if (p.image) { var img = document.createElement('img'); img.src = p.image; img.alt = ''; im.appendChild(img); }
    var body = el('nmPvBody'), h = document.createElement('h3'); h.textContent = p.title || 'Your title';
    body.appendChild(h);
    if (p.author) body.appendChild(el('p nmPvBy', 'Story by ' + p.author));
    body.appendChild(el('p nmPvPlace', p.place || 'A story from a local'));
    var st = el('div nmPvStory');
    if (p.audio) { var au = document.createElement('audio'); au.controls = true; au.preload = 'none'; au.src = p.audio; st.appendChild(au); }
    if (p.story) st.appendChild(el('p', p.story));
    body.appendChild(st);
    if (p.lat != null && p.lng != null) {
      var mi = document.createElement('img'); mi.className = 'nmPvMap'; mi.alt = 'Map spot';
      mi.src = 'https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/static/pin-s+f2b134(' + p.lng + ',' + p.lat + ')/' + p.lng + ',' + p.lat + ',13.5,0/600x220@2x?access_token=' + MB_TOKEN;
      mi.onerror = function () { mi.remove(); };
      body.appendChild(mi); body.appendChild(el('p nmPvPlace', 'Placed on the Hidden Gems map'));
    }
    card.appendChild(im); card.appendChild(body); wrap.appendChild(card);
    var row = el('nmRecRow'), go = mkBtn('nmRecBtn', 'Send to Bob'), chg = mkBtn('nmRecBtn alt', 'Change something');
    row.appendChild(go); row.appendChild(chg); wrap.appendChild(row); log.appendChild(wrap); scroll();
    go.onclick = function () { go.disabled = chg.disabled = true; if (hooks && hooks.send) { hooks.send(go, chg); return; } confirmNext = true; ask('Yes, send it.'); };
    chg.onclick = function () { if (hooks && hooks.change) { go.disabled = chg.disabled = true; hooks.change(); return; } go.disabled = chg.disabled = true; add('a', 'Sure. What would you like to change? You can also add a photo or a map spot.'); inp.focus(); };
  }


  // ---- Share my story: a short guided form, one step at a time, ending in the finished card ----
  var WIZ_API = API;
  function startWizard() {
    var W = { type: 'gem', story: '', audio: false, place: '', title: '', author: '', ok: false, i: 0 };
    setAudio(''); setImage(''); setPin(null);
    var card = el('nmRecBox nmWiz'); log.appendChild(card);
    var STEPS = 7;
    function head(n, q, hint) {
      card.innerHTML = '';
      card.appendChild(el('nmWizN', 'Step ' + n + ' of ' + STEPS));
      var bar = el('nmWizBar'), fill = el('nmWizFill'); fill.style.width = Math.round(n / STEPS * 100) + '%'; bar.appendChild(fill); card.appendChild(bar);
      card.appendChild(el('nmWizQ', q)); if (hint) card.appendChild(el('nmRecStat', hint));
    }
    function err(msg) { var o = card.querySelector('.nmWizErr'); if (!o) { o = el('nmWizErr'); card.appendChild(o); } o.textContent = msg; }
    function buttons(back, next, nextLabel, skip) {
      var row = el('nmRecRow'); row.style.marginTop = '12px';
      if (back) { var b = mkBtn('nmRecBtn alt', 'Back'); b.onclick = back; row.appendChild(b); }
      if (skip) { var k = mkBtn('nmRecBtn alt', 'Skip'); k.onclick = skip; row.appendChild(k); }
      if (next) { var n = mkBtn('nmRecBtn', nextLabel || 'Next'); n.onclick = next; row.appendChild(n); }
      card.appendChild(row); scroll();
    }
    function field(multi, val, ph, max) {
      var f = document.createElement(multi ? 'textarea' : 'input'); f.className = 'nmWizIn'; f.value = val || ''; f.placeholder = ph || ''; f.maxLength = max;
      if (multi) f.rows = 7; card.appendChild(f); scroll(); return f;
    }
    function s1() {
      head(1, 'Tell your story', 'Write it, record it, or do both. Listeners can hear you and readers can read it.');
      var f = field(true, W.story, 'Type or paste your story...', 4000); f.rows = 6;
      var rec = el('nmRec'); card.appendChild(rec);
      if (pendingAudio) {
        var au = document.createElement('audio'); au.controls = true; au.src = pendingAudio; au.style.cssText = 'width:100%;margin-top:10px'; rec.appendChild(au);
        var again = mkBtn('nmRecBtn alt', 'Record again'); again.style.marginTop = '8px';
        again.onclick = function () { W.story = f.value; setAudio(''); W.audio = false; s1(); }; rec.appendChild(again);
      } else {
        var go = mkBtn('nmRecBtn alt', '\uD83C\uDF99 Record it too'); go.style.marginTop = '8px'; rec.appendChild(go);
        go.onclick = function () { W.story = f.value; go.style.display = 'none'; recPanel(rec, function () { W.audio = true; s1(); }, s1); };
      }
      buttons(null, function () {
        var v = f.value.trim();
        if (v.length < 60 && !pendingAudio) return err('Please write a couple of sentences, or record your story.');
        W.story = v; W.audio = !!pendingAudio; s2();
      }, 'Next');
    }
    function s2() {
      head(2, 'What is the place called, and where is it?', 'For example: Birchwood Trails, off Confederation Way.');
      var f = field(false, W.place, 'Place name and where', 100); f.focus();
      buttons(s1, function () { if (!f.value.trim()) return err('Please tell us the place.'); W.place = f.value.trim(); s3(); });
    }
    function s3() {
      head(3, 'Give your story a title', 'Your own words, short is fine.');
      var f = field(false, W.title, 'Title', 120); f.focus();
      buttons(s2, function () { if (!f.value.trim()) return err('Please give it a title.'); W.title = f.value.trim(); s4(); });
    }
    function s4() {
      head(4, 'What name should we show?', 'Your first name is fine. Or skip to stay anonymous.');
      var f = field(false, W.author, 'Your name', 60);
      buttons(s3, function () { W.author = f.value.trim(); s5(); }, 'Next', function () { W.author = ''; s5(); });
    }
    function s5() {
      head(5, 'Is it okay for Bob to share it?', 'Bob reads every story first. If he likes it, he may share it on Beyond the Highway.');
      var row = el('nmRecRow'), y = mkBtn('nmRecBtn', 'Yes, that is okay'), n = mkBtn('nmRecBtn alt', 'No, keep it private'), b = mkBtn('nmRecBtn alt', 'Back');
      row.appendChild(y); row.appendChild(n); row.appendChild(b); card.appendChild(row);
      y.onclick = function () { W.ok = true; s6(); };
      n.onclick = function () { card.innerHTML = ''; card.appendChild(el('nmWizQ', 'No problem. Nothing was sent.')); card.appendChild(el('nmRecStat', 'Bob only sees stories he is allowed to share.')); setAudio(''); setImage(''); setPin(null); };
      b.onclick = s4;
    }
    function s6() {
      head(6, 'Add a photo?', 'Optional. A photo makes the story stand out.');
      var hold = el('nmRec'); card.appendChild(hold);
      photoPicker(hold, s7);
      buttons(s5, null, '', s7);
    }
    function s7() {
      head(7, 'Put it on the map?', 'Optional. Tap the map where your story belongs.');
      var hold = el('nmRec'); card.appendChild(hold);
      var go = mkBtn('nmRecBtn', '📍 Choose a spot'); hold.appendChild(go);
      go.onclick = function () { go.style.display = 'none'; mapPanel(hold, finish); };
      buttons(s6, null, '', finish);
    }
    function finish() {
      card.remove();
      var p = { title: W.title, author: W.author, place: W.place, story: W.story, image: pendingImage, audio: pendingAudio, lat: pendingPin ? pendingPin.lat : null, lng: pendingPin ? pendingPin.lng : null };
      add('a', 'Here is how your story will look. Check it over, then tap Send.');
      addPreview(p, {
        change: function () { var c2 = el('nmRecBox nmWiz'); c2.appendChild(el('nmWizQ', 'What would you like to change?')); var row = el('nmRecRow'); [['Story', s1], ['Place', s2], ['Title', s3], ['Name', s4], ['Photo', s6], ['Map', s7]].forEach(function (x) { var b = mkBtn('nmRecBtn alt', x[0]); b.onclick = function () { c2.remove(); card = el('nmRecBox nmWiz'); log.appendChild(card); x[1](); }; row.appendChild(b); }); c2.appendChild(row); log.appendChild(c2); scroll(); },
        send: function (go, chg) {
          go.textContent = 'Sending...';
          fetch(WIZ_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ story_form: { story_type: W.type, story: W.story, title: W.title, place: W.place, author: W.author, ok_to_publish: W.ok, audio_url: pendingAudio, image_url: pendingImage, pin_lat: pendingPin ? pendingPin.lat : null, pin_lng: pendingPin ? pendingPin.lng : null } }) })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
            .then(function (x) {
              if (!x.ok) { go.textContent = 'Send to Bob'; go.disabled = chg.disabled = false; add('a', (x.j && x.j.error) || 'It could not be sent. Please try again.', 'err'); return; }
              setAudio(''); setImage(''); setPin(null); go.parentNode.remove(); add('a', 'Sent! Thank you. Bob reads every story.'); save();
            })
            .catch(function () { go.textContent = 'Send to Bob'; go.disabled = chg.disabled = false; add('a', 'I could not connect. Check your signal and try again.', 'err'); });
        }
      });
    }
    function s0() {
      card.innerHTML = '';
      card.appendChild(el('nmWizQ', 'What kind of story is it?'));
      card.appendChild(el('nmRecStat', 'A hidden gem goes on the Hidden Gems map. History and events goes in Stories. Bob can still change it.'));
      var row = el('nmRecRow'); row.style.marginTop = '12px';
      var a = mkBtn('nmRecBtn', 'A hidden gem'); a.onclick = function () { W.type = 'gem'; s1(); }; row.appendChild(a);
      var b = mkBtn('nmRecBtn', 'History and events'); b.onclick = function () { W.type = 'history'; s1(); }; row.appendChild(b);
      card.appendChild(row); scroll();
    }
    s0();
  }

  function open() {
    sheet.classList.add('open'); btn.style.display = 'none'; document.documentElement.style.overflow = 'hidden';
    if (!log.childNodes.length) greet();
    else setTimeout(scroll, 50);
    save(true);
    if (!msgs.length) setTimeout(function () { inp.focus(); }, 150);
  }
  function close() { sheet.classList.remove('open'); btn.style.display = ''; document.documentElement.style.overflow = ''; stopMic(); save(false); }
  // The floating button lags and drifts over the page on iPhone while it scrolls. Hide it while scrolling, bring it back when still.
  (function () {
    var tmr = null;
    function away() { btn.style.transition = 'opacity .12s'; btn.style.opacity = '0'; btn.style.pointerEvents = 'none'; clearTimeout(tmr); tmr = setTimeout(back, 350); }
    function back() { btn.style.opacity = ''; btn.style.pointerEvents = ''; }
    window.addEventListener('scroll', away, { passive: true });
    window.addEventListener('touchmove', away, { passive: true });
  })();
  btn.onclick = open; $('nmClose').onclick = close; $('nmNew').onclick = reset;
  $('nmPal').onclick = function () { var p = this; p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); };
  // Links inside the chat (Show card, See all, Map) leave the page: remember that the chat was open.
  log.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a'); if (a) save(!a.target); });
  var prev = restore();
  if (prev) {
    btn.textContent = 'Back to Nomad'; chips(false);
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (prev.open && nav.type === 'back_forward') open();
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) { var d = restore(); if (d && d.open) open(); } });
  // The home-screen version (nomad-app.html) opens straight into the chat; its close button goes to the app home.
  try { if (document.documentElement.getAttribute('data-nomad-app') || window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) { var g = document.getElementById('nmGet'); if (g) g.style.display = 'none'; } } catch (e) {}
  if (document.documentElement.getAttribute('data-nomad-app')) { $('nmClose').onclick = function () { stopMic(); location.href = 'index.html'; }; open(); }
  send.onclick = function () { if (typeof stopMic === 'function') stopMic(); ask(inp.value); };
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(inp.value); } });
  inp.addEventListener('input', function () { inp.style.height = 'auto'; inp.style.height = Math.min(110, inp.scrollHeight) + 'px'; });

  // Voice: the phone's own speech recognition when the browser has it. Otherwise the keyboard mic works.
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
  var wantMic = false, micTimer = null, baseText = '', lastTx = '';
  function micOff() { wantMic = false; clearTimeout(micTimer); mic.classList.remove('on'); }
  function stopMic() { micOff(); if (rec) { try { rec.stop(); } catch (e) {} } }
  function finishMic() { var t = (inp.value || '').trim(); stopMic(); if (t) ask(t); }
  function startRec() {
    rec = new SR(); rec.lang = 'en-CA'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    rec.onresult = function (e) {
      var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      lastTx = t; inp.value = (baseText ? baseText + ' ' : '') + t;
      clearTimeout(micTimer); micTimer = setTimeout(finishMic, 2800);   // send after a real pause, not a short hesitation
    };
    rec.onerror = function (e) { if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) micOff(); };
    rec.onend = function () {
      // Some phones end the session on a short silence. Keep listening until the visitor stops or pauses for good.
      if (wantMic) { baseText = (inp.value || '').trim(); try { startRec(); } catch (e) { micOff(); } }
    };
    rec.start();
  }
  if (!SR) { mic.style.display = 'none'; }
  else mic.onclick = function () {
    if (mic.classList.contains('on')) { if ((inp.value || '').trim()) return finishMic(); return stopMic(); }
    try { baseText = (inp.value || '').trim(); lastTx = ''; wantMic = true; mic.classList.add('on'); startRec(); clearTimeout(micTimer); micTimer = setTimeout(function () { if (!lastTx) stopMic(); }, 9000); }
    catch (e) { micOff(); }
  };
})();
