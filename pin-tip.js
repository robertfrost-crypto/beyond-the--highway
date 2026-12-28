/* A short, closed reminder to drop a pin at your vehicle. Put <div class="bth-pintip" data-from="trails"></div> where it goes. */
(function(){
  var css='.bth-pintip{margin:10px 0;text-align:left;text-transform:none;letter-spacing:0;font:15px/1.5 system-ui,sans-serif;color:#101a3a;position:relative;z-index:3}'+
    '.bth-pintip details{background:#fffdf5;border:1.5px solid #e2c36a;border-radius:14px;box-shadow:inset 0 0 22px 1px rgba(242,177,52,.45)}'+
    '.bth-pintip summary{display:flex!important;align-items:center;gap:8px;list-style:none;cursor:pointer;padding:11px 14px!important;margin:0;font:700 14px/1.35 system-ui,sans-serif;color:#101a3a;background:transparent!important;border:0!important;box-shadow:none!important;min-height:0;grid-template-columns:none}'+
    '.bth-pintip summary::-webkit-details-marker{display:none}.bth-pintip summary b{margin-left:auto;font-size:18px}.bth-pintip details[open] summary b{transform:rotate(90deg)}'+
    '.bth-pintip .pt-in{padding:0 14px 14px}.bth-pintip p{margin:0 0 8px;color:#101a3a}.bth-pintip ol{margin:0 0 10px;padding-left:20px}.bth-pintip li{margin-bottom:6px}'+
    '.bth-pintip a.pt-go{display:inline-block;padding:11px 16px;border-radius:11px;background:#2a55e0;color:#fff!important;font-weight:700;font-size:14px;text-decoration:none}'+
    '.bth-pintip small{display:block;margin-top:9px;font-size:12px;opacity:.75}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  Array.prototype.forEach.call(document.querySelectorAll('.bth-pintip'),function(host){
    var from=host.getAttribute('data-from')||'trails';
    host.innerHTML='<details><summary><span>\uD83D\uDCCD Where did you park? Drop a pin before you head out.</span><b aria-hidden="true">\u203A</b></summary><div class="pt-in">'+
      '<p>Trails can bring you out somewhere new, and it is easy to lose track of your vehicle. A pin marks where you started.</p>'+
      '<ol><li>Before you leave your vehicle, open the map and tap <strong>Drop my pin</strong>.</li>'+
      '<li>To see your path, tap <strong>Record my walk</strong>. Keep the map open and your screen on.</li>'+
      '<li>To get back, tap the flag, then <strong>Walk me back</strong>.</li></ol>'+
      '<a class="pt-go" href="hidden-gems.html?walk='+from+'">Open the map</a>'+
      '<small>Your pin stays on this phone until you tap Clear. Do not count on it as your only way back, batteries die and signal drops.</small></div></details>';
  });
})();
