// Ross Haven Trail System: the map's own footpaths in the river valley below Thickwood.
// Opens with downtown-3d.html?trails=rosshaven
(function(){
var W=-111.452,E=-111.405,S=56.719,N=56.7405;
function add(){
  var $=function(i){return document.getElementById(i)};
  var area={type:'Polygon',coordinates:[[[W,S],[E,S],[E,N],[W,N],[W,S]]]};
  map.getStyle().layers.forEach(function(l){if(/^(poi|transit)/.test(l.id))map.setLayoutProperty(l.id,'visibility','none')});
  var join={'line-join':'round','line-cap':'round'},only=['all',['==',['get','class'],'path'],['within',area]];
  map.addLayer({id:'ross-edge',type:'line',source:'composite','source-layer':'road',filter:only,layout:join,paint:{'line-color':'#fff8e6','line-width':7}});
  map.addLayer({id:'ross',type:'line',source:'composite','source-layer':'road',filter:only,layout:join,paint:{'line-color':'#d9541e','line-width':3.5}});
  map.jumpTo({center:[-111.430,56.7245],zoom:14.6,pitch:45});
  var q=new URLSearchParams(location.search);
  if(q.get('from')==='trails')$('back').href='trails.html#ross-haven-trail-system';
  // ?paths=1 saves the footpaths to a file, so the walk builder can be made from them.
  if(q.get('paths')!=='1')return;
  var b=document.createElement('button');b.id='rhPaths';b.textContent='Collect path file';
  b.style.cssText='position:absolute;left:12px;right:12px;bottom:90px;z-index:12;font:bold 18px Georgia,serif;padding:14px;border-radius:24px;border:2px solid #16213e;background:#ffe9a8;color:#16213e';
  document.body.appendChild(b);var file=null;
  b.onclick=function(){
    if(file){
      if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file]}).catch(function(){});return}
      var a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.appendChild(a);a.click();a.remove();return;
    }
    var spots=[];for(var j=S+.003;j<N+.003;j+=.006)for(var i=W+.005;i<E+.005;i+=.01)spots.push([i,j]);
    var n=0,found={};b.disabled=true;
    (function next(){
      if(n===spots.length){
        var lines=Object.keys(found);b.disabled=false;
        if(!lines.length){b.textContent='No paths found. Tap to try again';n=0;return}
        file=new File(['['+lines.join(',')+']'],'rosshaven-paths.json',{type:'application/json'});
        b.textContent='Save or share the file ('+lines.length+' pieces)';return;
      }
      b.textContent='Reading the map, '+(n+1)+' of '+spots.length+'\u2026';
      map.jumpTo({center:spots[n],zoom:15.2,pitch:0,bearing:0});
      var done=false;function read(){if(done)return;done=true;
        try{map.querySourceFeatures('composite',{sourceLayer:'road',filter:['==',['get','class'],'path']}).forEach(function(f){var g=f.geometry;(g.type==='LineString'?[g.coordinates]:g.coordinates).forEach(function(c){
          if(c.some(function(p){return p[0]>W&&p[0]<E&&p[1]>S&&p[1]<N}))found[JSON.stringify(c.map(function(p){return [+p[0].toFixed(6),+p[1].toFixed(6)]}))]=1})})}catch(e){}
        n++;next();
      }
      map.once('idle',read);setTimeout(read,5000);
    })();
  };
}
if(loaded)add();else map.once('load',add);
})();
