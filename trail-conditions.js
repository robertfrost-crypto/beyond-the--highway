// "Report conditions" on the trail maps: dated reports that drop off the map on their own.
(function(){
var API='/.netlify/functions/trail-report';
var T={icy:['\u2744\uFE0F','Icy',7],snow:['\uD83C\uDF28\uFE0F','Deep snow',7],muddy:['\uD83D\uDFE4','Muddy',5],flooded:['\uD83D\uDCA7','Flooded',10],wildlife:['\uD83D\uDC3E','Wildlife',2],obstruction:['\uD83D\uDEA7','Blocked',30],overgrown:['\uD83C\uDF3F','Overgrown',45],plants:['\uD83C\uDF44','Poisonous plants',60],eroded:['\u26F0\uFE0F','Washed out',90],closed:['\u26D4','Closed until further notice',0]};
// The main town map only shows closures. The trail maps (or ?report=1) show everything and the button.
var FULL=/[?&](trails=|report=1)/.test(location.search);
function add(){
  var st=document.createElement('style');
  st.textContent='#tcBtn{position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:7;width:40px;height:40px;padding:0;font-size:19px;line-height:36px;text-align:center;border-radius:50%;border:2px solid #16213e;background:#fffdf6;color:#16213e}#tcBox{position:absolute;left:10px;right:10px;bottom:10px;z-index:20;background:#fffaf0;border:2px solid #16213e;border-radius:18px;padding:14px;font:15px Georgia,serif;color:#16213e;max-height:70%;overflow:auto}#tcBox button{font:600 14px Georgia,serif;margin:4px;padding:10px 12px;border-radius:12px;border:1px solid #16213e;background:#fff;color:#16213e}#tcBtn[hidden],#tcBox[hidden]{display:none}.tcMark{font-size:18px;width:34px;height:34px;line-height:34px;text-align:center;border-radius:50%;background:#ffe9a8;border:2px solid #b3261e;cursor:pointer}';
  document.head.appendChild(st);
  var btn=document.createElement('button');btn.id='tcBtn';btn.textContent='\u26A0\uFE0F';btn.title='Report conditions';btn.setAttribute('aria-label','Report conditions');if(FULL)document.body.appendChild(btn);
  var box=document.createElement('div');box.id='tcBox';box.hidden=true;document.body.appendChild(box);
  var type=null,spot=null,pin=null,choosing=false;
  function date(d){return d.toLocaleDateString('en-CA',{month:'short',day:'numeric'})}
  function show(r){
    var k=T[r.type];if(!k||(!FULL&&r.type!=='closed'))return;
    var el=document.createElement('div');el.className='tcMark';el.textContent=k[0];
    var at=new Date(r.at),until=new Date(at.getTime()+k[2]*86400000);
    var tip=document.createElement('div');
    tip.innerHTML=r.type==='closed'?'<b>Closed until further notice</b><br>Posted '+date(at)+'.':'<b>'+k[1]+'</b><br>Reported '+date(at)+' by a visitor.<br>Shows until '+date(until)+'.';
    var m=new mapboxgl.Marker({element:el}).setLngLat([r.lng,r.lat]).setPopup(new mapboxgl.Popup({offset:20,focusAfterOpen:false}).setDOMContent(tip)).addTo(map);
    if(r.type==='closed'&&r.id&&window.BTHPIN&&BTHPIN.get()){
      var o=document.createElement('button');o.textContent='Reopen this trail';o.style.cssText='display:block;margin-top:6px';tip.appendChild(o);
      o.onclick=function(){o.disabled=true;send({action:'reopen',id:r.id}).then(function(){m.remove()}).catch(function(x){o.disabled=false;o.textContent=(x&&x.message)||'Try again'})};
    }
  }
  function send(o){o.pin=window.BTHPIN?BTHPIN.get():'';return fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error)})})}
  fetch(API).then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&j.reports)j.reports.forEach(show)}).catch(function(){});
  function reset(){box.hidden=true;btn.hidden=false;choosing=false;spot=null;type=null;if(pin){pin.remove();pin=null}}
  function draw(note){
    var h='<b>Report current conditions</b> <button data-x="1" style="float:right;margin:0">\u2715</button><br>';
    if(!type)h+=Object.keys(T).map(function(k){return '<button data-t="'+k+'">'+T[k][0]+' '+T[k][1]+'</button>'}).join('')+'<p><small>Closed until further notice is for the site admin.</small></p>';
    else{
      h+='<p>'+T[type][0]+' <b>'+T[type][1]+'</b>. '+(type==='closed'?'Stays until you reopen it.':'Stays on the map for '+T[type][2]+' days.')+'</p>';
      h+=spot?'<button data-send="1" style="background:#16213e;color:#fff">Send report</button>':'<button data-me="1">Use my location</button><button data-tap="1">Tap the map</button>';
    }
    if(note)h+='<p>'+note+'</p>';
    box.innerHTML=h;box.hidden=false;
  }
  function place(ll){spot=ll;choosing=false;if(pin)pin.remove();pin=new mapboxgl.Marker({color:'#b3261e'}).setLngLat(ll).addTo(map);draw('Pin placed. Send it if that is the spot.')}
  btn.onclick=function(){btn.hidden=true;draw()};
  box.onclick=function(e){
    var b=e.target.closest('button');if(!b)return;
    if(b.dataset.x)reset();
    else if(b.dataset.t==='closed'){if(!window.BTHPIN)return draw('Still loading. Try again in a moment.');BTHPIN.ensure().then(function(ok){if(ok){type='closed';draw()}})}
    else if(b.dataset.t){type=b.dataset.t;draw()}
    else if(b.dataset.tap){choosing=true;draw('Tap the trail where you saw it.')}
    else if(b.dataset.me){draw('Finding you\u2026');navigator.geolocation.getCurrentPosition(function(p){if(!type)return;var ll=[p.coords.longitude,p.coords.latitude];place(ll);map.easeTo({center:ll,zoom:15,padding:{bottom:220}})},function(){if(type)draw('I couldn\u2019t get your location. Tap the map instead.')},{enableHighAccuracy:true,timeout:10000})}
    else if(b.dataset.send){
      b.disabled=true;var sent={type:type,lng:spot[0],lat:spot[1]};
      send(Object.assign({},sent)).then(function(){
        sent.at=new Date().toISOString();show(sent);reset();
      }).catch(function(x){draw((x&&x.message)||'That did not send. Try again.')});
    }
  };
  map.on('click',function(e){if(choosing)place([e.lngLat.lng,e.lngLat.lat])});
  // Stay out of the way while the walk builder is open.
  var tries=0,find=setInterval(function(){
    var walk=document.getElementById('bw');if(!walk){if(++tries>40)clearInterval(find);return}
    clearInterval(find);
    new MutationObserver(function(){if(!walk.hidden)reset();btn.hidden=!walk.hidden||!box.hidden}).observe(walk,{attributes:true,attributeFilter:['hidden']});
  },300);
}
var wait=setInterval(function(){if(window.map&&window.mapboxgl){clearInterval(wait);add()}},300);
})();
