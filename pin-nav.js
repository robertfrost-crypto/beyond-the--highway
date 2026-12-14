/* Keeps the page's "Back to Beyond the Highway" button within reach.
   When the real button scrolls out of view, a copy floats at the top left.
   Tapping the copy taps the real button, so it goes to the same place. */
(function () {
  if (document.querySelector('.navDock')) return; // Places and Local Business pin their own bar
  var orig = document.querySelector('[data-pin-back],a.bthBackLink,a.backbtn,a.backBtn,a.back,a.back-link');
  if (!orig) return;
  var label = (orig.textContent || '').replace(/\s+/g, ' ').trim();
  if (!label) return;
  var st = document.createElement('style');
  st.textContent = '.pinNav{position:fixed;top:max(8px,env(safe-area-inset-top));left:12px;z-index:900;display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border:1px solid #111;border-radius:12px;background:#fff;color:#2a55e0;font:700 14px/1.2 Inter,system-ui,-apple-system,Segoe UI,Arial,sans-serif;text-decoration:none;text-transform:none;letter-spacing:0;box-shadow:0 8px 14px -6px rgba(16,26,58,.45);opacity:0;transform:translateY(-8px);pointer-events:none;transition:opacity .18s,transform .18s;-webkit-tap-highlight-color:transparent;cursor:pointer}.pinNav.on{opacity:1;transform:none;pointer-events:auto}';
  document.head.appendChild(st);
  var pin = document.createElement('a');
  pin.className = 'pinNav';
  pin.href = orig.getAttribute('href') || '#';
  pin.setAttribute('aria-label', label);
  pin.textContent = label;
  pin.addEventListener('click', function (e) { e.preventDefault(); orig.click(); });
  document.body.appendChild(pin);
  var busy = false;
  function check() {
    busy = false;
    var r = orig.getBoundingClientRect();
    var gone = r.height > 0 && r.bottom < 6;
    pin.classList.toggle('on', gone);
  }
  function tick() { if (!busy) { busy = true; requestAnimationFrame(check); } }
  window.addEventListener('scroll', tick, true);
  window.addEventListener('resize', tick);
  tick();
})();
