/* A small "Back to your hotel" pill for guests who came from a hotel page (like Merit).
   hotel.html remembers the hotel for this visit; any Beyond the Highway page that loads
   this script shows a way back. Tap the x to hide it for the rest of the visit. */
(function(){
  try{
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
