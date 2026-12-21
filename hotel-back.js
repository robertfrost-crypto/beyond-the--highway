/* A small "Back to your hotel" pill for guests who came from a hotel page (like Merit).
   hotel.html remembers the hotel for this visit; any Beyond the Highway page that loads
   this script shows a way back. Tap the x to hide it for the rest of the visit. */
(function(){
  try{
    var bu = sessionStorage.getItem('bth_back_url') || '';
    if(bu && /^[a-z0-9_.\-]+\.html(\?[a-z0-9_=&.\-]*)?$/i.test(bu) && sessionStorage.getItem('bth_hotel_hide') !== 'r'){
      var nm0 = sessionStorage.getItem('bth_hotel_name') || 'your welcome page';
      var go0 = function(){
        if(document.getElementById('hbPill')) return;
        var s0 = document.createElement('style');
        s0.textContent = '#hbPill{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9000;display:flex;align-items:stretch;background:#101a3a;border:1.5px solid #f2b134;border-radius:999px;box-shadow:0 6px 16px rgba(10,16,40,.35);font:700 14px system-ui,-apple-system,sans-serif;overflow:hidden}#hbPill a{color:#fff;text-decoration:none;padding:11px 8px 11px 16px;white-space:nowrap;max-width:62vw;overflow:hidden;text-overflow:ellipsis}#hbPill a b{color:#f2b134}#hbPill button{background:none;border:0;color:#f2b134;font:700 18px system-ui,sans-serif;padding:0 14px 0 6px;cursor:pointer;line-height:1}';
        document.head.appendChild(s0);
        var d0 = document.createElement('div'); d0.id = 'hbPill';
        var a0 = document.createElement('a'); a0.href = bu; a0.innerHTML = '&larr; Back to <b></b>'; a0.querySelector('b').textContent = nm0;
        var x0 = document.createElement('button'); x0.type = 'button'; x0.setAttribute('aria-label', 'Hide'); x0.textContent = '\u00d7';
        x0.onclick = function(){ try{ sessionStorage.setItem('bth_hotel_hide', 'r'); }catch(e){} d0.remove(); };
        d0.appendChild(a0); d0.appendChild(x0); document.body.appendChild(d0);
      };
      if(document.body) go0(); else document.addEventListener('DOMContentLoaded', go0);
      return;
    }
    var id = '', nm = '';
    var m = /[?&]from=([a-z0-9-]{1,30})/i.exec(location.search);
    if(m && m[1].toLowerCase() !== 'onnow') id = m[1].toLowerCase();
    if(!id) id = (sessionStorage.getItem('bth_hotel') || '').toLowerCase();
    if(!/^[a-z0-9-]{1,30}$/.test(id)) return;
    if(sessionStorage.getItem('bth_hotel_hide') === id) return;
    nm = sessionStorage.getItem('bth_hotel_name') || '';
    function go(){
      if(document.getElementById('hbPill')) return;
      var s = document.createElement('style');
      s.textContent = '#hbPill{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9000;display:flex;align-items:stretch;background:#101a3a;border:1.5px solid #f2b134;border-radius:999px;box-shadow:0 6px 16px rgba(10,16,40,.35);font:700 14px system-ui,-apple-system,sans-serif;overflow:hidden}' +
        '#hbPill a{color:#fff;text-decoration:none;padding:11px 8px 11px 16px;white-space:nowrap;max-width:62vw;overflow:hidden;text-overflow:ellipsis}' +
        '#hbPill a b{color:#f2b134}' +
        '#hbPill button{background:none;border:0;color:#f2b134;font:700 18px system-ui,sans-serif;padding:0 14px 0 6px;cursor:pointer;line-height:1}';
      document.head.appendChild(s);
      var d = document.createElement('div'); d.id = 'hbPill';
      var a = document.createElement('a'); a.href = 'hotel.html?h=' + encodeURIComponent(id) + '&welcome=0';
      a.innerHTML = '&larr; Back to <b></b>'; a.querySelector('b').textContent = nm || 'your hotel';
      var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Hide'); x.textContent = '\u00d7';
      x.onclick = function(){ try{ sessionStorage.setItem('bth_hotel_hide', id); }catch(e){} d.remove(); };
      d.appendChild(a); d.appendChild(x); document.body.appendChild(d);
    }
    if(document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }catch(e){}
})();
