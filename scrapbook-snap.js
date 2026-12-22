/* Two small sticky buttons, top right: a camera and the scrapbook.
   Opens the camera, shrinks the photo and saves it into the same scrapbook that stories.html reads.
   Page name comes from data-snap-title on the script tag, else the page title before the first "|". */
(function(){
  if (window.__bthSnap) return; window.__bthSnap = 1;
  var tag = document.currentScript, fixed = tag && tag.getAttribute('data-snap-title');
  function headText(el){ var t = ''; for(var n = el.firstChild; n; n = n.nextSibling){ if(n.nodeType === 3) t += n.textContent; else if(n.nodeType === 1 && /^(B|STRONG|I|EM|SPAN)$/.test(n.tagName) && !n.className) t += n.textContent; else break; } t = t.replace(/\s+/g, ' ').trim(); return t || el.textContent.replace(/\s+/g, ' ').trim(); }
  function visible(el){ return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  /* If a place, gem or card is open, its own name is the title. Otherwise the page name. */
  function openName(){
    var sels = ['details.trail[open] .trail-name', '.openToggle:checked + .facility + .details h3', '.facility-wrap.open .details h3', '.facility-wrap.open h2', '.gem.open h2', '.gemCard .gstory.open', '[role="dialog"] h1', '[role="dialog"] h2', '.modal.open h2', '.mapboxgl-popup-content b', '.mapboxgl-popup-content h3'];
    for(var i = 0; i < sels.length; i++){
      var el = document.querySelector(sels[i]); if(!el || !visible(el)) continue;
      if(el.classList && el.classList.contains('gstory')){ var c = el.closest('.gemCard'); el = c && c.querySelector('h2,h3'); if(!el) continue; }
      var t = headText(el); if(t && t.length < 90) return t;
    }
    return '';
  }
  function pageTitle(){ if(fixed) return fixed; var t = (document.title || 'My adventure').split(/\s[|\u2014\u2013-]\s/)[0].trim() || 'My adventure'; if(/\/(event|tournament)\.html/.test(location.pathname)){ var h = document.querySelector('h1'); if(h && h.textContent.trim() && h.textContent.trim().length < 70) t = h.textContent.trim(); } return t; }
  var css = document.createElement('style');
  css.textContent = '.bth-snap{position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:12px;z-index:2147481000;display:flex;align-items:flex-start;gap:8px}' +
    '.bth-snap button,.bth-snap a{margin:0!important;box-sizing:border-box;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,253,245,.96);border:1.5px solid #c9a24a;color:#6b4a0c;box-shadow:0 3px 10px rgba(30,20,5,.28);padding:0;cursor:pointer;text-decoration:none;-webkit-tap-highlight-color:transparent}' +
    '.bth-snap svg{width:21px;height:21px}' +
    '.bth-snap-toast{position:fixed;left:50%;top:70px;transform:translateX(-50%);background:#2b1a0a;color:#f1e6c9;padding:10px 16px;border-radius:12px;font:600 .9rem system-ui,sans-serif;z-index:2147482000;box-shadow:0 6px 18px rgba(0,0,0,.4);white-space:nowrap}' +
    '.bth-snap-toast a{color:#f6dc8a;margin-left:8px}';
  document.head.appendChild(css);
  var box = document.createElement('div'); box.className = 'bth-snap';
  var svgCam = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  var svgBook = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>';
  box.innerHTML = '<button type="button" id="bthSnapCam" aria-label="Add a photo of this moment to your scrapbook" title="Add this moment to your scrapbook">' + svgCam + '</button><a href="stories.html#scrapbook" aria-label="Open my scrapbook" title="My scrapbook">' + svgBook + '</a>';
  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment'); inp.style.display = 'none';
  box.appendChild(inp);
  var snapTitle = '', snapHead = '';
  box.firstChild.addEventListener('click', function(){ var o = openName(), p = pageTitle(); snapTitle = o || p; snapHead = o ? p : ''; inp.click(); });
  function toast(msg, link){ var t = document.createElement('div'); t.className = 'bth-snap-toast'; t.textContent = msg; if(link){ var a = document.createElement('a'); a.href = 'stories.html#scrapbook'; a.textContent = 'View'; t.appendChild(a); } document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 4500); }
  function shrink(file){ return new Promise(function(res, rej){ var r = new FileReader(); r.onload = function(){ var im = new Image(); im.onload = function(){ var m = 800, w = im.width, h = im.height; if(w > h){ if(w > m){ h = Math.round(h * m / w); w = m; } } else if(h > m){ w = Math.round(w * m / h); h = m; } var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); res(c.toDataURL('image/jpeg', .78)); }; im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); }); }
  function openDB(){ return new Promise(function(res, rej){ var q = indexedDB.open('mac-stories-db', 1); q.onupgradeneeded = function(e){ var d = e.target.result; if(!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); }; q.onsuccess = function(){ res(q.result); }; q.onerror = function(){ rej(q.error); }; }); }
  function add(entry){ return openDB().then(function(db){ return new Promise(function(res, rej){ var tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), g = st.get('scrapbook'); g.onsuccess = function(){ var arr = g.result || []; arr.push(entry); st.put(arr, 'scrapbook'); }; tx.oncomplete = function(){ db.close(); res(); }; tx.onerror = function(){ rej(tx.error); }; tx.onabort = function(){ rej(tx.error); }; }); }); }
  inp.addEventListener('change', function(){
    var f = inp.files && inp.files[0]; if(!f) return;
    shrink(f).then(function(photo){ return add({ id: Math.random().toString(36).slice(2, 10), storyId: null, storyTitle: snapTitle, storyHeading: snapHead, photo: photo, date: new Date().toISOString(), notes: '', matched: false }); })
      .then(function(){ toast('Added to your scrapbook', true); })
      .catch(function(){ toast('Could not save that photo. Storage may be full.'); })
      .then(function(){ inp.value = ''; });
  });
  function mount(){ document.body.appendChild(box); }
  if(document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
