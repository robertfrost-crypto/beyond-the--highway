/* Explore with Nomad: a few questions, then an editable tour from the listings. Test page only. */
(function(){
var st=document.createElement('style');st.textContent=
'#ex{position:fixed;left:0;right:0;bottom:0;max-width:560px;margin:auto;height:58%;z-index:20;background:#fffdf5;border:1.5px solid #e2c36a;border-radius:18px 18px 0 0;box-shadow:inset 0 0 26px rgba(242,177,52,.45),0 -8px 20px -10px rgba(16,26,58,.5);display:none;flex-direction:column}'+
'#ex.small{height:auto}#ex.small #exLog,#ex.small #exChips,#ex.small #exForm{display:none}'+
'#exHead{display:flex;justify-content:space-between;align-items:center;padding:8px 12px}#exHead b{font-size:16px}#exHead button{border:1px solid #101a3a;background:#fff;border-radius:999px;padding:6px 11px;margin-left:6px;font:bold 13px Georgia,serif;color:#101a3a}'+
'#exLog{flex:1;overflow:auto;padding:0 12px}.exm{margin:8px 0;padding:9px 12px;border-radius:14px;background:#f6ecd2;max-width:92%;font-size:15px;line-height:1.4}.exm.me{background:#101a3a;color:#fff;margin-left:auto;width:fit-content}'+
'.exstop{display:flex;align-items:center;gap:6px;border-top:1px solid #e2c36a;padding:8px 0;font-size:14px}.exstop div{flex:1}.exstop small{display:block;color:#666}.exstop button{border:1px solid #bba;background:#fff;border-radius:8px;min-width:32px;height:32px;color:#101a3a}'+
'#exChips{display:flex;flex-wrap:wrap;gap:6px;padding:6px 12px}#exChips button{border:1px solid #c98a1c;background:#fff;border-radius:999px;padding:8px 12px;font:14px Georgia,serif;color:#101a3a}#exChips button.on{background:#ffe6a3;font-weight:bold}'+
'#exForm{display:flex;align-items:flex-end;gap:8px;padding:6px 12px calc(10px + env(safe-area-inset-bottom))}#exForm input{flex:1;min-width:0;padding:11px 12px;border:1px solid #c9b889;border-radius:12px;font-size:16px}'+
'#exForm button{padding:11px 14px;border:0;border-radius:12px;background:#101a3a;color:#fff;font-weight:bold}#exPal{width:45px;height:60px;flex:none;background:url(nomad-mascot.webp) 100% 0/400% 100% no-repeat}';
document.head.appendChild(st);
var box=document.createElement('div');box.id='ex';
box.innerHTML='<div id="exHead"><b>Explore with Nomad</b><span><button type="button" id="exMin">See map</button><button type="button" id="exX">Close</button></span></div><div id="exLog" aria-live="polite"></div><div id="exChips"></div><form id="exForm"><input id="exIn" placeholder="Type to Nomad" autocomplete="off"><button>Send</button><div id="exPal" aria-hidden="true"></div></form>';
document.body.appendChild(box);

var WHO=['Solo','Couple','Family','Group'],TIME=['1 or 2 hours','Half a day','All day'],HOW=['Walking','Driving'],LIKE=['Food','Coffee','History','Outdoors','Hidden gems','Family fun','Quick bite','Drinks'];
var CATS={Food:/^(Restaurants|Fine Dining)/i,Coffee:/^Caf/i,History:/^(Museums|Art)/i,Outdoors:/^(Parks|Trails|Provincial|Lakes)/i,'Family fun':/^(Family Fun|MacDonald|Theatres|Outdoor Rinks|Spray)/i,'Quick bite':/^(Fast Food|Pizza)/i,Drinks:/^Bars/i};
var WORDS={Food:/restaurant|food|lunch|supper|dinner|eat/i,Coffee:/coffee|caf|tea\b/i,History:/histor|museum|art|heritage/i,Outdoors:/outdoor|park|trail|lake|walk|nature|view/i,'Hidden gems':/gem/i,'Family fun':/fun|kid|play|rink|theatre/i,'Quick bite':/quick|fast|pizza|cheap|burger/i,Drinks:/drink|bar\b|pub|beer/i};
var ans={},step=0,tour=[],likes=[];
function say(t,me){var m=document.createElement('div');m.className='exm'+(me?' me':'');m.textContent=t;$('exLog').appendChild(m);$('exLog').scrollTop=$('exLog').scrollHeight}
function chips(list,fn){var c=$('exChips');c.innerHTML='';list.forEach(function(t){var b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=function(){fn(t,b)};c.appendChild(b)})}
function ask(){
  if(step===0){say("Hi, I'm Nomad. Let's plan your trip. Who's coming along?");chips(WHO,answer)}
  else if(step===1){say('How long do you have?');chips(TIME,answer)}
  else if(step===2){say('Are you walking or driving?');chips(HOW,answer)}
  else if(step===3){say('What sounds good? Pick as many as you like, then tap Build my trip.');likes=[];
    chips(LIKE.concat('Build my trip'),function(t,b){if(t==='Build my trip'){if(!likes.length){say('Pick at least one for me.');return}say(likes.join(', '),true);step=4;build()}else{var n=likes.indexOf(t);if(n<0)likes.push(t);else likes.splice(n,1);b.classList.toggle('on')}})}
}
function answer(t){say(t,true);ans[['who','time','how'][step]]=t;step++;ask()}
function restart(){ans={};step=0;tour=[];rest();$('exLog').innerHTML='';ask()}

function kind(i){if(i.hiddenGem)return 'Hidden gems';for(var k in CATS)if(CATS[k].test(i.category||''))return k;return ''}
function matches(i,like){
  if(i.tempClosed||i.openCard||/school/i.test(i.title+' '+(i.summary||'')))return false; /* never a tour stop on school grounds */
  var winter=(new Date().getMonth()+1),cold=winter>=11||winter<=3;
  if(cold&&/^(Spray|Golf|Lakes)/i.test(i.category||''))return false;
  if(like==='Hidden gems')return !!i.hiddenGem;
  if(like==='History'&&i.hiddenGem)return /rcmp|ruin|histor|museum|oil can/i.test(i.title);
  return CATS[like].test(i.category||'');
}
function rank(i){return i.tier==='Top Pick'?3:(i.tier==='Featured'||i.hiddenGem)?2:i.localFav?1:0}
function ll(i){return [+i.lng,+i.lat]}
function reach(){return ans.how==='Walking'?1500:15000}
function anchor(){
  if(ans.how!=='Walking')return HOME;
  var all=places.filter(function(i){return likes.some(function(k){return matches(i,k)})}),best=HOME,top=-1;
  all.forEach(function(c){var score=0,seen={};all.forEach(function(o){var x=d(ll(c),ll(o));if(x<900){likes.forEach(function(k){if(matches(o,k))seen[k]=1});score+=rank(o)*.3}});score+=Object.keys(seen).length*10-d(ll(c),HOME)/2000;if(score>top){top=score;best=ll(c)}});
  return best;
}
function candidates(like,from){
  return places.filter(function(i){return matches(i,like)&&!tour.some(function(t){return t===i||sameBiz(t,i)})&&d(ll(i),from)<=reach()})
    .sort(function(a,b){return rank(b)-rank(a)||d(ll(a),from)-d(ll(b),from)});
}
function order(list){
  var left=list.slice(),out=[left.shift()];
  while(left.length){var last=ll(out[out.length-1]);left.sort(function(a,b){return d(ll(a),last)-d(ll(b),last)});out.push(left.shift())}
  return out.filter(Boolean);
}
function build(){
  if(!places.length){say('My listings are still loading. Give me a moment, then tap Build my trip again.');step=3;ask();return}
  var max=ans.time===TIME[0]?3:ans.time===TIME[1]?5:7,from=anchor(),count={},missing=[],added=true;
  tour=[];
  var cap={Food:max>5?2:1,Coffee:max>5?2:1,'Quick bite':1,Drinks:1};
  while(tour.length<max&&added){added=false;likes.forEach(function(k){
    if(tour.length>=max||(count[k]||0)>=(cap[k]||max)||(k==='Drinks'&&ans.who==='Family'))return;
    var c=candidates(k,from)[0];if(c){tour.push(c);count[k]=(count[k]||0)+1;added=true}
  })}
  likes.forEach(function(k){if(!count[k])missing.push(k.toLowerCase())});
  if(!tour.length){say("I couldn't find stops for that"+(ans.how==='Walking'?' within walking distance':'')+'. Try other choices.');step=3;ask();return}
  tour=order(tour);
  say('Here is your trip, '+tour.length+' stops.'+(missing.length?' I found nothing suitable for '+missing.join(' or ')+'.':'')+' Remove, swap or move any of them.');
  show();
}
function note(i){var t=i.tier==='Top Pick'?'★ Top Pick':i.tier==='Featured'?'Featured':i.hiddenGem?'💎 Hidden Gem':'';return (t?t+' · ':'')+(i.category||'')}
function show(){
  var old=$('exTour');if(old)old.remove();
  var w=document.createElement('div');w.id='exTour';w.className='exm';w.style.maxWidth='100%';
  w.innerHTML=tour.map(function(i,n){return '<div class="exstop"><div><b>'+(n+1)+'. '+esc(i.title)+'</b><small>'+esc(note(i))+'</small></div><button type="button" data-a="up" data-n="'+n+'" aria-label="Move up">↑</button><button type="button" data-a="swap" data-n="'+n+'" aria-label="Swap">⇄</button><button type="button" data-a="del" data-n="'+n+'" aria-label="Remove">×</button></div>'}).join('');
  w.onclick=function(e){var b=e.target.closest('button');if(!b)return;var n=+b.getAttribute('data-n'),a=b.getAttribute('data-a');
    if(a==='del')drop(n);else if(a==='swap')swap(n);else if(n>0){var t=tour[n-1];tour[n-1]=tour[n];tour[n]=t;show()}};
  $('exLog').appendChild(w);$('exLog').scrollTop=w.offsetTop-$('exLog').offsetTop-40;
  chips(["Let's go",'Start over'],function(t){if(t==='Start over')restart();else go()});
  line(false);
}
function drop(n){tour.splice(n,1);if(tour.length)show();else{say('That was the last stop. Say start over to plan again.');var o=$('exTour');if(o)o.remove();chips(['Start over'],restart)}}
function swap(n){
  var i=tour[n],k=likes.filter(function(x){return matches(i,x)})[0]||kind(i),near=ll(tour[n?n-1:Math.min(1,tour.length-1)]);
  var c=k&&candidates(k,near).filter(function(x){return x!==i})[0];
  if(!c){say('I have no other '+String(k||'stop').toLowerCase()+' close enough to swap in.');return}
  tour[n]=c;say('Swapped '+i.title+' for '+c.title+'.');show();
}
function route(){
  var mode=ans.how==='Driving'?'driving':'walking',pts=tour.slice(0,25).map(function(i){return ll(i).join(',')});
  return fetch('https://api.mapbox.com/directions/v5/mapbox/'+mode+'/'+pts.join(';')+'?geometries=geojson&overview=full&access_token='+mapboxgl.accessToken).then(function(r){return r.json()}).then(function(j){return j.routes[0].geometry});
}
var asked=0;
function line(walk){
  var mine=++asked;rest();
  if(tour.length<2){if(map.getSource('walk'))setRoute({type:'LineString',coordinates:[]});if(walk&&tour.length)map.flyTo({center:ll(tour[0]),zoom:17});return}
  route().then(function(g){if(mine!==asked)return;setRoute(g);
    if(walk){startWalk(g,ans.how==='Driving'?.08:.012)}
    else{var b=new mapboxgl.LngLatBounds(g.coordinates[0],g.coordinates[0]);g.coordinates.forEach(function(c){b.extend(c)});map.fitBounds(b,{padding:{top:40,left:40,right:40,bottom:Math.round(innerHeight*.6)},maxZoom:16.5,pitch:45,duration:1200})}
  }).catch(function(){if(mine===asked)say("I couldn't draw the route just now. Try again in a moment.")});
}
function go(){if(!tour.length)return;say("Follow me!");box.classList.add('small');$('exMin').textContent='Open chat';line(true)}
function typed(t){
  say(t,true);
  if(/start over|restart|new trip/i.test(t))return restart();
  if(step<3){var list=[WHO,TIME,HOW][step],hit=list.filter(function(o){return t.toLowerCase().indexOf(o.toLowerCase())>=0})[0];
    if(step===1&&!hit)hit=/all|full|day$/i.test(t)&&!/half/i.test(t)?TIME[2]:/half/i.test(t)?TIME[1]:/hour|1|2/i.test(t)?TIME[0]:'';
    if(step===2&&!hit)hit=/walk|foot/i.test(t)?'Walking':/driv|car|truck/i.test(t)?'Driving':'';
    if(!hit){say('Tap one of the choices for this one.');return}ans[['who','time','how'][step]]=hit;step++;return ask()}
  var want=Object.keys(WORDS).filter(function(k){return WORDS[k].test(t)});
  if(step===3){if(!want.length){say('Tap the things you like, then Build my trip.');return}likes=want;step=4;return build()}
  if(/^(let'?s )?go\b|follow|start/i.test(t))return go();
  var named=tour.map(function(i){return i.title.toLowerCase()}).reduce(function(f,n,x){return f<0&&t.toLowerCase().indexOf(n)>=0?x:f},-1);
  if(named<0&&want.length)named=tour.map(function(i){return matches(i,want[0])}).indexOf(true);
  if(/swap|change|different|another|instead/i.test(t)&&named>=0)return swap(named);
  if(/remove|drop|skip|take out|\bno\b/i.test(t)&&named>=0){say('Removed '+tour[named].title+'.');return drop(named)}
  if(/add|more|also|want/i.test(t)&&want.length){var c=candidates(want[0],tour.length?ll(tour[tour.length-1]):anchor())[0];
    if(c){tour.push(c);if(likes.indexOf(want[0])<0)likes.push(want[0]);say('Added '+c.title+'.');return show()}say('I have nothing else like that close enough.');return}
  say('I can swap, remove or add a stop. Try "swap the coffee" or "add history". Typed requests are still simple in this test.');
}
function open(){box.style.display='flex';box.classList.remove('small');$('exMin').textContent='See map';document.querySelector('.panel').style.display='none';if(!$('exLog').firstChild)ask()}
$('exForm').onsubmit=function(e){e.preventDefault();var t=$('exIn').value.trim();if(!t)return;$('exIn').value='';typed(t)};
$('exMin').onclick=function(){var s=box.classList.toggle('small');this.textContent=s?'Open chat':'See map'};
$('exX').onclick=function(){box.style.display='none';document.querySelector('.panel').style.display=''};
$('explore').onclick=open;
if(/[?&]explore=1/.test(location.search))open();
window.__tour=function(){return tour};
})();
