ObjC.import('Foundation');
function rd(p){return $.NSString.stringWithContentsOfFileEncodingError(p,4,null).js}
var out=[];
var g=this;
var noop=function(){};
function ctxProxy(){return new Proxy({}, {get:function(t,k){ if(k in t) return t[k]; return function(){return {width:10,addColorStop:function(){}}}; }, set:function(t,k,v){t[k]=v;return true}})}
function el(id){var e={id:id,style:{},classList:{add:noop,remove:noop,toggle:noop},children:[],hidden:true,textContent:'',innerHTML:'',
  appendChild:function(c){this.children.push(c)},prepend:function(c){this.children.unshift(c)},dataset:{},addEventListener:noop,setAttribute:noop,
  getContext:function(){return ctxProxy()},getBoundingClientRect:function(){return{left:0,top:0}},remove:noop,blur:noop,width:300,height:300};
  e.firstChild={style:{}};Object.defineProperty(e,'lastChild',{get:function(){var s=this;return {remove:function(){s.children.pop()}}}});e.querySelectorAll=function(){return[]};e.querySelector=function(){return null};e.offsetWidth=100;e.offsetHeight=40;e.classList.contains=function(){return false};return e}
var els={};
g.window=g; g.self=g;
g.document={getElementById:function(id){ if(id==='mapdata') return {textContent:rd('data.json')}; return els[id]||(els[id]=el(id))},
  createElement:function(t){return el(t)},body:{classList:{add:noop}},querySelectorAll:function(){return []}};
g.matchMedia=function(){return{matches:false}};g.innerWidth=1280;g.innerHeight=720;g.devicePixelRatio=1;
var L={};g.addEventListener=function(t,f){(L[t]=L[t]||[]).push(f)};function key(t,c){L[t].forEach(function(f){f({code:c,repeat:false,preventDefault:noop})})}g.localStorage={getItem:function(){return null},setItem:noop};
var rafs=[];g.requestAnimationFrame=function(f){rafs.push(f)};
var timers=[];g.setTimeout=function(f){timers.push(f)};
g.performance={now:function(){return Date.now()}};
g.console={log:function(){out.push([].join.call(arguments,' '))},error:function(e){out.push('ERROR '+e+' '+(e&&e.stack))},warn:noop};
eval(rd('vendor/three.min.js'));
THREE.WebGLRenderer=function(){this.shadowMap={};this.setPixelRatio=noop;this.setSize=noop;this.domElement=el('canvas');this.render=noop};
THREE.CanvasTexture=class extends THREE.Texture{};THREE.PMREMGenerator=function(){this.fromScene=function(){return{texture:new THREE.Texture()}}};
var t0=Date.now();
eval(rd('game.js'));
// run boot
timers.shift()();
out.push('boot ms '+(Date.now()-t0)+' go='+els.go.textContent);
// start & simulate frames with throttle
els.go.onclick && (g.AudioContext=undefined, els.go.onclick());
var now=Date.now();
for(var i=0;i<400;i++){var f=rafs.shift(); if(!f)break; now+=16; try{f(now)}catch(e){out.push('FRAME ERR '+e+' '+e.stack);break}}
key('keydown','Enter');key('keydown','KeyW');
for(var i=0;i<900;i++){var f=rafs.shift(); if(!f)break; now+=16; try{f(now)}catch(e){out.push('FRAME ERR '+e+' '+e.stack);break}; if(i%150==0)out.push('t'+i+' speed='+els.speed.textContent+' street='+els.street.textContent+' mission='+els.mission.innerHTML+' money='+els.money.textContent)}
key('keyup','KeyW');key('keydown','KeyA');for(var i=0;i<200;i++){var f=rafs.shift();now+=16;f(now)}
try{key('keydown','KeyM');out.push('map ok hidden='+els.mapOv.hidden);els.mPlus.onclick();els.mMe.onclick();key('keydown','KeyM');}catch(e){out.push('MAP ERR '+e+e.stack)}
out.push('mission='+els.mission.innerHTML+' street='+els.street.textContent+' speed='+els.speed.textContent+' offer hidden='+els.offer.hidden+' oFrom='+els.oFrom.textContent+' fare='+els.oFare.textContent);
out.join('\n')
