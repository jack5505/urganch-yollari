(function(){
'use strict';
const $=id=>document.getElementById(id);
const D=JSON.parse($('mapdata').textContent);
const isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&innerWidth<1100);
if(isTouch)document.body.classList.add('touch');
// ---------------- graphics quality ----------------
const QKEY='urganch-yollari-gfx';
const GFX={q:null,fps:false,auto:true};
try{const g=JSON.parse(localStorage.getItem(QKEY));if(g&&typeof g==='object')Object.assign(GFX,g)}catch(e){}
if(!['low','mid','high'].includes(GFX.q))GFX.q=isTouch?'mid':'high';
function saveGfx(){try{localStorage.setItem(QKEY,JSON.stringify(GFX))}catch(e){}}
const DPR=devicePixelRatio||1;
const QPROF={
  low: {pr:1,aa:false,shadows:false,shadowRes:1024,peds:24,npc:8,jam:5,police:2,bus:1,trees:5000,loggias:false,fastRoof:true,fog:[140,620],npcShadow:false,mirror:false},
  mid: {pr:1.5,aa:!isTouch,shadows:!isTouch,shadowRes:1024,peds:isTouch?50:80,npc:isTouch?14:22,jam:isTouch?10:16,police:isTouch?2:3,bus:isTouch?1:2,trees:isTouch?12000:22000,loggias:false,fastRoof:isTouch,fog:[200,1000],npcShadow:false,mirror:!isTouch},
  high:{pr:2,aa:true,shadows:true,shadowRes:2048,peds:130,npc:32,jam:24,police:4,bus:3,trees:40000,loggias:true,fastRoof:false,fog:[220,1250],npcShadow:true,mirror:true},
};
const Q=QPROF[GFX.q];Q.pr=Math.min(DPR,Q.pr);
const QNAMES={low:'Низкое',mid:'Среднее',high:'Высокое'};
const PERF={fps:0,n:0,t:0,pr:Q.pr,low:0,high:0,slowS:0,hinted:false};
const rnd=Math.random;
const fmt=n=>Math.round(n).toLocaleString('ru-RU')+' сум';

// ---------------- save ----------------
// Body profiles follow the cars that fill Uzbek streets (proportions and lamp layout only, no badges):
// a tiny tall city hatch, a small 5-door hatch, the upright compact sedan every taxi driver knows,
// and a long low business sedan. look: lamp/grille layout for carGeometry (offsets in metres from
// the nose / bumper / rear-deck lines, q = quad column counted from the body edge).
const CARS=[
 {id:'uchqun',name:'Uchqun',kind:'Хэтчбек',price:350000,vmax:155,acc:4.6,grip:9,len:3.64,wid:1.6,hgt:1.52,mult:1.05,
  f:{yb:0.2,r:0.3,ar:0.35,xf:1.17,xr:-1.2,nose:0.72,hood:0.82,belt:0.96,xa:0.76,xrf:-0.04,roof:1.52,xrr:-1.42,xc:-1.64,xb:-0.22,rear:0.9,cr:0.36},
  look:{head:[9,9,99,99,2],grille:[],tail:[],emblem:false,plateF:0.4,decals:[
    // big swept-back headlights climbing onto the wings
    ...lampSet('f',[-0.55,-0.45,-1],[[0.29,0.6],[0.3,0.67],[0.46,0.76],[0.66,0.87],[0.82,0.97],[0.9,0.92],[0.86,0.74],[0.58,0.6]],'lens','trim',
      [{p:circ(0.44,0.66,0.045),m:'chrome'},{p:circ(0.6,0.71,0.05),m:'chrome'},{p:[[0.7,0.72],[0.84,0.8],[0.86,0.76],[0.74,0.69]],m:'amber'}]),
    // two-tier grille: chrome-rimmed upper slot, big honeycomb lower grille, round fog lamps
    {ref:'f',sym:false,p:[[-0.27,0.7],[0.27,0.7],[0.23,0.6],[-0.23,0.6]],m:'chrome',off:0.005},
    {ref:'f',sym:false,p:[[-0.25,0.685],[0.25,0.685],[0.215,0.615],[-0.215,0.615]],m:'grille',off:0.008},
    {ref:'f',sym:false,p:[[-0.44,0.55],[0.44,0.55],[0.36,0.27],[-0.36,0.27]],m:'grille',off:0.006,uvS:7},
    {ref:'f',p:circ(0.6,0.38,0.065),m:'trim',off:0.005},{ref:'f',p:circ(0.6,0.38,0.045),m:'lens',off:0.008},
    // tall tail lamps running up the D-pillars
    ...lampSet('r',[-0.45,0,1],[[0.64,0.82],[0.63,1.05],[0.68,1.26],[0.79,1.25],[0.84,1.02],[0.8,0.82]],'tail','trim',
      [{p:rectP(0.67,0.88,0.77,0.95),m:'rev',sm:1}]),
    {ref:'r',p:rectP(0.55,0.4,0.68,0.44),m:'tail',off:0.006,sm:0},
    // rear door handle tucked into the C-pillar
    {ref:'s',p:[[-0.42,1.0],[-0.26,1.0],[-0.3,1.1]],m:'trim',off:0.006,sm:0},
  ]}},
 {id:'lazur',name:'Lazur',kind:'Седан',price:0,vmax:175,acc:5.3,grip:9.5,len:4.48,wid:1.74,hgt:1.51,mult:1.2,
  f:{yb:0.2,r:0.31,ar:0.36,xf:1.42,xr:-1.2,nose:0.74,hood:0.82,belt:0.99,xa:0.95,xrf:0.14,roof:1.51,xrr:-0.94,xc:-1.54,xb:-0.38,rear:1.01},
  look:{head:[9,9,99,99,2],grille:[],tail:[],cap:true,emblem:false,plateF:0.4,plateR:0.8,decals:[
    // large headlights sweeping back along the wing
    ...lampSet('f',[-0.6,-0.15,-1],[[0.37,0.62],[0.37,0.72],[0.6,0.78],[0.8,0.81],[1.0,0.81],[1.0,0.72],[0.8,0.64],[0.56,0.6]],'lens','chrome',
      [{p:circ(0.53,0.69,0.05),m:'chrome'},{p:circ(0.71,0.72,0.055),m:'chrome'},{p:[[0.82,0.66],[0.94,0.69],[0.94,0.74],[0.83,0.71]],m:'amber'}]),
    // dual-port grille: chrome-framed upper grille, body-colour bar, big lower grille, fog lamps
    {ref:'f',sym:false,p:[[-0.35,0.73],[0.35,0.73],[0.31,0.6],[-0.31,0.6]],m:'chrome',off:0.005},
    {ref:'f',sym:false,p:[[-0.33,0.715],[0.33,0.715],[0.295,0.615],[-0.295,0.615]],m:'grille',off:0.008},
    {ref:'f',sym:false,p:[[-0.06,0.69],[0.06,0.69],[0.06,0.64],[-0.06,0.64]],m:'chrome',off:0.011,sm:1},
    {ref:'f',sym:false,p:[[-0.45,0.53],[0.45,0.53],[0.38,0.28],[-0.38,0.28]],m:'grille',off:0.006,uvS:7},
    {ref:'f',p:circ(0.64,0.38,0.07),m:'trim',off:0.005},{ref:'f',p:circ(0.64,0.38,0.048),m:'lens',off:0.008},
    // big tail lamps wrapping round the corners
    ...lampSet('r',[-0.65,0,1],[[0.45,0.78],[0.45,0.97],[0.75,0.995],[0.98,0.97],[1.04,0.9],[0.9,0.82],[0.68,0.785]],'tail','trim',
      [{p:rectP(0.5,0.83,0.6,0.93),m:'rev',sm:1},{p:[[0.82,0.86],[0.98,0.9],[0.97,0.94],[0.82,0.92]],m:'amber',sm:1}]),
    // chrome strip across the boot lid above the plate, dark plate recess
    {ref:'r',sym:false,p:rectP(-0.42,0.88,0.42,0.915),m:'chrome',off:0.007,sm:0},
    {ref:'r',sym:false,p:rectP(-0.3,0.73,0.3,0.87),m:'trim',off:0.004,sm:0},
    {ref:'r',p:rectP(0.62,0.42,0.76,0.46),m:'tail',off:0.006,sm:0},
  ]}},
 {id:'turon',name:'Turon',kind:'Седан',price:900000,vmax:195,acc:6.2,grip:10.5,len:4.86,wid:1.86,hgt:1.47,mult:1.3,
  f:{yb:0.18,r:0.33,ar:0.38,xf:1.52,xr:-1.25,nose:0.7,hood:0.78,belt:0.98,xa:1.0,xrf:0.06,roof:1.47,xrr:-0.98,xc:-1.88,xb:-0.34,rear:1.0}},
 {id:'sardor',name:'Sardor',kind:'Бизнес-седан',price:1600000,vmax:210,acc:7.0,grip:11,len:4.92,wid:1.86,hgt:1.47,mult:1.4,
  f:{yb:0.18,r:0.34,ar:0.39,xf:1.55,xr:-1.28,nose:0.68,hood:0.76,belt:0.96,xa:1.04,xrf:0.06,roof:1.47,xrr:-0.98,xc:-1.92,xb:-0.34,rear:0.99},
  look:{head:[-0.11,-0.02,0,7,0.25],amber:[-0.12,-0.1,0,1],grille:[['n',-0.12,-0.04,8,99,'trim'],['b',0.06,0.32,5,99,'trim']],tail:[[-0.2,-0.07,0,6,'tail']],bar:'both',bowls:[[0.74,-0.065,0.03],[0.86,-0.065,0.03],[0.98,-0.065,0.03]]}},
 {id:'bahodir',name:'Bahodir',kind:'Внедорожник',price:3500000,vmax:230,acc:8.2,grip:9.5,len:4.9,wid:2.05,hgt:2.0,mult:1.6,offroad:true,
  f:{yb:0.38,r:0.42,ar:0.48,xf:1.5,xr:-1.42,nose:1.05,hood:1.15,belt:1.3,xa:1.05,xrf:0.72,roof:1.98,xrr:-2.15,xc:-2.32,xb:-0.55,rear:1.3,cr:0.14}},
];
// Matiz: the little Daewoo every Uzbek town runs on; the Spark's procedural profile stands in when the model is off
CARS.unshift(Object.assign({},CARS[0],{id:'matiz',name:'Matiz',kind:'Малолитражка',price:250000,vmax:140,acc:4.0,grip:8.5,len:3.5,wid:1.5,hgt:1.5,mult:1.0}));
const CAR_BY=id=>CARS.find(c=>c.id===id);
const MIKRO={id:'mikro',name:'Mikro',len:3.5,wid:1.42,hgt:1.9,
  f:{yb:0.2,r:0.27,ar:0.33,xf:1.15,xr:-1.08,nose:0.72,hood:0.8,belt:0.92,xa:1.42,xrf:1.12,roof:1.9,xrr:-1.45,xc:-1.52,xb:0.25,rear:0.92}};
const COLORS=['#e6e4de','#c9cdd0','#1d2226','#2f6fc0','#23aeb0','#d47a4a','#8c1f28','#ecd19b'];
const S={money:300000,owned:['lazur'],car:'lazur',color:{},trips:0,ratingSum:0,ratingN:0,fines:0,taxi:true,muted:false};
try{const s=JSON.parse(localStorage.getItem('urganch-yollari-v1'));if(s&&typeof s==='object')Object.assign(S,s)}catch(e){}
// saves from before the Uzbek line-up: old hatch -> Mitti, old sedan -> Lazur
{const MAP={lochin:'mitti',jayhun:'lazur'},m=id=>MAP[id]||id;S.owned=[...new Set((S.owned||[]).map(m))];S.car=m(S.car);
 // the sedan became the starting car: give it to everyone once and seat players who were still in the old default
 if(!S.startLazur){S.startLazur=1;if(!S.owned.includes('lazur'))S.owned.unshift('lazur');if(S.car==='mitti')S.car='lazur'}
 // line-up of real models only: cars that left the garage are refunded
 if(!S.lineup3){S.lineup3=1;const GONE={mitti:0,tuya:1200000,bars:2200000};for(const id in GONE)if(S.owned.includes(id)){S.money+=GONE[id];S.owned=S.owned.filter(x=>x!==id)}if(GONE[S.car]!==undefined)S.car='lazur';if(!S.owned.includes('lazur'))S.owned.unshift('lazur')}
 if(S.color)for(const k in MAP)if(S.color[k]){S.color[MAP[k]]=S.color[MAP[k]]||S.color[k];delete S.color[k]}}
function save(){try{localStorage.setItem('urganch-yollari-v1',JSON.stringify(S))}catch(e){}}
const spec=()=>CARS.find(c=>c.id===S.car)||CARS[0];

// ---------------- renderer ----------------
const renderer=new THREE.WebGLRenderer({antialias:Q.aa,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Q.pr);
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=Q.shadows;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.95;
const s2l=v=>v<0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);
function linearizeObj(root){root.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m.userData.lin)continue;m.userData.lin=1;if(m.color)m.color.convertSRGBToLinear();if(m.emissive)m.emissive.convertSRGBToLinear()}})}
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,0.3,Q.fog[1]+30);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});

const hemi=new THREE.HemisphereLight(0xd6ebff,0xb39a6c,0.8);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d4,1.0);
sun.castShadow=true;sun.shadow.mapSize.set(Q.shadowRes,Q.shadowRes);
Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:400});
sun.shadow.bias=-0.0006;scene.add(sun);scene.add(sun.target);
scene.fog=new THREE.Fog(0xe8dcc2,Q.fog[0],Q.fog[1]);

// sky dome
const skyGeo=new THREE.SphereGeometry(1400,32,16);
const skyCol=new Float32Array(skyGeo.attributes.position.count*3);
skyGeo.setAttribute('color',new THREE.BufferAttribute(skyCol,3));
const sky=new THREE.Mesh(skyGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
sky.renderOrder=-10;sky.scale.setScalar(Math.min(1,(Q.fog[1]+10)/1400));scene.add(sky);
function paintSky(top,hor){
  const t=new THREE.Color(top),h=new THREE.Color(hor),p=skyGeo.attributes.position;
  for(let i=0;i<p.count;i++){const k=Math.max(0,Math.min(1,p.getY(i)/600));const c=h.clone().lerp(t,Math.pow(k,0.6));c.convertSRGBToLinear();skyCol[i*3]=c.r;skyCol[i*3+1]=c.g;skyCol[i*3+2]=c.b}
  skyGeo.attributes.color.needsUpdate=true;
}

// ---------------- geometry helpers ----------------
function GB(){return{p:[],n:[],c:[],uv:[]}}
function V(g,x,y,z,nx,ny,nz,c,u,v){g.p.push(x,y,z);g.n.push(nx,ny,nz);g.c.push(c[0],c[1],c[2]);g.uv.push(u,v)}
let WUV=false;
function triUp(g,ax,az,bx,bz,cx,cz,y,c,u,v){
  const ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);
  if(ny<0){const tx=bx,tz=bz;bx=cx;bz=cz;cx=tx;cz=tz}
  if(WUV||u===-1){const k=0.25;V(g,ax,y,az,0,1,0,c,ax*k,az*k);V(g,bx,y,bz,0,1,0,c,bx*k,bz*k);V(g,cx,y,cz,0,1,0,c,cx*k,cz*k);return}
  V(g,ax,y,az,0,1,0,c,u,v);V(g,bx,y,bz,0,1,0,c,u,v);V(g,cx,y,cz,0,1,0,c,cx===cx?u:u,v);
}
function toMesh(g,mat){
  for(let i=0;i<g.c.length;i++)g.c[i]=s2l(g.c[i]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));
  geo.computeBoundingSphere();
  return new THREE.Mesh(geo,mat);
}
function polyFill(g,flat,y,c){
  const pts=[];for(let i=0;i<flat.length;i+=2)pts.push(new THREE.Vector2(flat[i],flat[i+1]));
  if(pts.length>3&&pts[0].equals(pts[pts.length-1]))pts.pop();
  if(pts.length<3)return;
  let tris;try{tris=THREE.ShapeUtils.triangulateShape(pts,[])}catch(e){return}
  for(const t of tris){const a=pts[t[0]],b=pts[t[1]],d=pts[t[2]];triUp(g,a.x,a.y,b.x,b.y,d.x,d.y,y,c,0.02,0.02)}
}
const hex=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};

// ---------------- spatial grids ----------------
const GK=(ix,iz)=>(ix+4000)*8000+(iz+4000);
const BC=20, bgrid=new Map(), bseg=[];
function addToGrid(grid,cell,x1,z1,x2,z2,id){
  const i0=Math.floor(Math.min(x1,x2)/cell),i1=Math.floor(Math.max(x1,x2)/cell);
  const j0=Math.floor(Math.min(z1,z2)/cell),j1=Math.floor(Math.max(z1,z2)/cell);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=GK(i,j);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(id)}
}
const RC=40, rgrid=new Map(), rseg=[]; // [x1,z1,x2,z2,roadIdx]
let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
function ext(x,z){if(x<minX)minX=x;if(x>maxX)maxX=x;if(z<minZ)minZ=z;if(z>maxZ)maxZ=z}

function segDist(px,pz,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;let t=l2>0?((px-ax)*dx+(pz-az)*dz)/l2:0;t=t<0?0:t>1?1:t;
  const qx=ax+dx*t,qz=az+dz*t;return[(px-qx)*(px-qx)+(pz-qz)*(pz-qz),qx,qz,t];
}
function nearestRoad(x,z,R){
  R=R||40;const n=Math.ceil(R/RC),ci=Math.floor(x/RC),cj=Math.floor(z/RC);
  let best=null,bd=R*R,seen=new Set();
  for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
    const a=rgrid.get(GK(i,j));if(!a)continue;
    for(const id of a){if(seen.has(id))continue;seen.add(id);const s=rseg[id];
      const r=segDist(x,z,s[0],s[1],s[2],s[3]);if(r[0]<bd){bd=r[0];best={d:Math.sqrt(r[0]),px:r[1],pz:r[2],s,road:D.roads[s[4]]}}}
  }
  return best;
}
function nearBuilding(x,z,r){
  const a=bgrid.get(GK(Math.floor(x/BC),Math.floor(z/BC)));if(!a)return false;
  for(const id of a){const s=bseg[id];if(segDist(x,z,s[0],s[1],s[2],s[3])[0]<r*r)return true}
  return false;
}
function limitFor(w){return w>=14?70:w>=11?60:w>=9?50:w>=7?40:20}

// ---------------- road graph ----------------
const nodeMap=new Map(),NX=[],NZ=[],ADJ=[];
function nodeOf(x,z){const k=x+','+z;let i=nodeMap.get(k);if(i===undefined){i=NX.length;nodeMap.set(k,i);NX.push(x);NZ.push(z);ADJ.push([])}return i}

// ---------------- textures ----------------
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
/*@include buildings.js*/
const groundTex=canvasTex(256,256,(x)=>{x.fillStyle='#a49a76';x.fillRect(0,0,256,256);
  for(let i=0;i<60;i++){x.fillStyle=rnd()<0.6?'rgba(110,130,70,.25)':'rgba(190,175,140,.25)';x.beginPath();x.ellipse(rnd()*256,rnd()*256,8+rnd()*40,6+rnd()*30,rnd()*3,0,7);x.fill()}
  for(let i=0;i<3000;i++){const v=rnd();x.fillStyle=v<0.5?'rgba(90,80,55,.2)':v<0.8?'rgba(220,210,180,.2)':'rgba(95,120,60,.3)';x.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2)}});
groundTex.repeat.set(500,500);

// ---------------- road signs textures ----------------
const limitTexCache={};
function limitTex(n){if(limitTexCache[n])return limitTexCache[n];
  const t=canvasTex(128,128,(x)=>{x.fillStyle='#ffffff';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.strokeStyle='#d3302a';x.lineWidth=14;x.beginPath();x.arc(64,64,54,0,7);x.stroke();
    x.fillStyle='#111';x.font='bold 50px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),64,68)});
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return limitTexCache[n]=t}
const radarSignTex=canvasTex(128,128,(x)=>{x.fillStyle='#1f5fbf';x.fillRect(0,0,128,128);x.strokeStyle='#fff';x.lineWidth=6;x.strokeRect(6,6,116,116);
  x.fillStyle='#fff';x.fillRect(30,46,58,36);x.fillRect(88,54,14,20);x.fillStyle='#1f5fbf';x.beginPath();x.arc(59,64,11,0,7);x.fill();
  x.fillStyle='#fff';x.font='bold 18px Arial,sans-serif';x.textAlign='center';x.fillText('RADAR',64,108)});
radarSignTex.wrapS=radarSignTex.wrapT=THREE.ClampToEdgeWrapping;

// ---------------- fines ----------------
const FINE_KIND={speed:'Превышение скорости',red:'Проезд на красный свет',ped:'Опасно рядом с пешеходом',zebra:'Не пропустили пешехода',police:'Остановлены полицией',evade:'Неподчинение полиции'};
const DISC_MS=5*60*1000,AUTO_MS=10*60*1000;
function unpaid(){return (S.fineList||[]).filter(f=>!f.paid)}
function fineCost(f){return Date.now()-f.t<DISC_MS?Math.round(f.amt/2):f.amt}
function addFine(kind,amt,text){
  S.fineList=S.fineList||[];S.fineList.unshift({t:Date.now(),kind,amt,text,place:P.street||'',paid:false});
  if(S.fineList.length>40)S.fineList.length=40;S.fines++;careerFine();save();flashScreen();sfx('fine');
  toast(text+' · штраф '+fmt(amt)+' · −50% при оплате за 5 мин (F)',true);updFineBadge();
}
function payFine(f){const c=fineCost(f);if(S.money<c)return false;S.money-=c;f.paid=true;sfx('cash');f.paidAmt=c;save();updFineBadge();return true}
function autoChargeFines(){
  let n=0;for(const f of unpaid())if(Date.now()-f.t>AUTO_MS){S.money-=f.amt;f.paid=true;f.paidAmt=f.amt;f.auto=true;n++}
  if(n){save();updFineBadge();toast('Списано неоплаченных штрафов: '+n,true)}
}
function updFineBadge(){const n=unpaid().length,b=$('fineBadge');b.textContent=n;b.hidden=!n}
function renderFines(){
  const box=$('fineList'),list=S.fineList||[];
  if(!list.length){box.innerHTML='<p class="fempty">Штрафов нет. Соблюдайте скорость, останавливайтесь на красный и пропускайте пешеходов.</p>';$('fTotal').textContent='';$('fPayAll').disabled=true;return}
  const now=Date.now();let total=0;
  box.innerHTML='';
  for(const f of list){
    const row=document.createElement('div');row.className='frow'+(f.paid?' paid':'');
    const age=now-f.t,disc=!f.paid&&age<DISC_MS,cost=fineCost(f);if(!f.paid)total+=cost;
    const mins=Math.floor(age/60000),ago=mins<1?'только что':mins+' мин назад';
    const left=Math.max(0,DISC_MS-age),mm=Math.floor(left/60000),ss=String(Math.floor(left/1000)%60).padStart(2,'0');
    row.innerHTML='<div class="fmain"><b>'+FINE_KIND[f.kind]+'</b><span>'+esc(f.text)+(f.place?' · '+esc(f.place):'')+' · '+ago+'</span></div>'+
      '<div class="fsum">'+(f.paid?'<s></s>'+fmt(f.paidAmt):(disc?'<s>'+fmt(f.amt)+'</s>':'')+fmt(cost))+
      '<em class="chip '+(f.paid?'ok':disc?'disc':'full')+'">'+(f.paid?(f.auto?'Списан':'Оплачен'):disc?'−50% ещё '+mm+':'+ss:'Без скидки')+'</em></div>';
    if(!f.paid){const b=document.createElement('button');b.textContent='Оплатить';b.disabled=S.money<cost;b.onclick=()=>{if(payFine(f)){toast('Штраф оплачен: '+fmt(cost),false,true);renderFines()}};row.appendChild(b)}
    box.appendChild(row);
  }
  $('fTotal').textContent=total?'К оплате: '+fmt(total)+' · на счету '+fmt(S.money):'Все штрафы оплачены';
  $('fPayAll').disabled=!total||S.money<total;
}
let finesOpen=false,finesT=0;
function toggleFines(){const o=$('finesOv');if(o.hidden){$('garage').hidden=true;$('careerOv').hidden=true;$('setOv').hidden=true;if(!$('mapOv').hidden)toggleMap();renderFines();o.hidden=false;paused=true;finesOpen=true}else{o.hidden=true;paused=false;finesOpen=false}}

// ---------------- radar warning (anti-radar) ----------------
let rwBeepT=0;

function radarWarn(dt,kmh){
  const fx=Math.sin(P.h),fz=Math.cos(P.h);let best=null,bd=1e9;
  for(const r of radars){const dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz);if(d>450){r.band=0;continue}
    if(d>8&&(dx*fx+dz*fz)/d>0.72&&Math.abs(fx*r.ux+fz*r.uz)>0.5&&d<bd){bd=d;best=r}}
  const el=$('radarWarn');
  if(!best){if(!el.hidden)el.hidden=true;return}
  el.hidden=false;$('rwDist').textContent=Math.round(bd/10)*10+' м';$('rwLim').textContent=best.limit;
  const over=kmh>best.limit+5;el.classList.toggle('over',over);
  const band=bd<60?3:bd<150?2:bd<300?1:0;
  if(band>best.band){beep(band===3?1320:band===2?1100:880,0.18,0.07);if(band===1)toast('Радар через 300 м · ограничение '+best.limit+' км/ч')}
  best.band=Math.max(best.band,band);
  rwBeepT-=dt;if(over&&bd<220&&rwBeepT<=0){rwBeepT=0.35;beep(1500,0.1,0.08)}
}

// ---------------- world build ----------------
const bldMat=atlasMaterial();
let radars=[],POI=[],majorNodes=[],lampHeadM=null,lampPool=null;
function buildWorld(){
  // ground
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(16000,16000),new THREE.MeshLambertMaterial({map:groundTex}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

  // parks / water / canals
  const pg=GB();
  for(const f of D.parks)polyFill(pg,f,0.03,hex('#7f9a52'));
  for(const f of D.water)polyFill(pg,f,0.04,hex('#3f7f95'));
  const wc=hex('#3f7f95');
  for(const f of D.canals){for(let i=0;i<f.length-2;i+=2)ribbon(pg,f[i],f[i+1],f[i+2],f[i+3],7,0.045,wc)}
  const pm=toMesh(pg,new THREE.MeshLambertMaterial({vertexColors:true}));pm.receiveShadow=true;scene.add(pm);

  // roads
  const rg=GB(),lg=GB();
  const RCOL=[hex('#45484c'),hex('#4b4d50'),hex('#525355'),hex('#5c5b59')];
  const LINE=hex('#e9e6dc'),LINE2=hex('#e8c25a');
  WUV=true;
  D.roads.forEach((r,ri)=>{
    const w=r[0],cls=r[2],f=r[5],y=0.06+(3-cls)*0.012,col=RCOL[cls];
    let prev=-1;
    for(let i=0;i<f.length;i+=2){
      const x=f[i],z=f[i+1];ext(x,z);
      const n=nodeOf(x,z);
      if(prev>=0&&prev!==n){const L=Math.hypot(NX[n]-NX[prev],NZ[n]-NZ[prev]);ADJ[prev].push([n,cls,L,ri]);ADJ[n].push([prev,cls,L,ri])}
      prev=n;
      disk(rg,x,z,w/2,y,col);
      if(i<f.length-2){
        const x2=f[i+2],z2=f[i+3];
        ribbon(rg,x,z,x2,z2,w,y,col);
        const id=rseg.length;rseg.push([x,z,x2,z2,ri]);addToGrid(rgrid,RC,x,z,x2,z2,id);
        if(cls<=1&&w>=11&&Math.hypot(x2-x,z2-z)>0.5){ // markings
          const L=Math.hypot(x2-x,z2-z),ux=(x2-x)/L,uz=(z2-z)/L;
          if(cls===0&&!r[4]){ // double solid centre
            const ox=-uz*0.18,oz=ux*0.18;
            ribbon(lg,x+ox,z+oz,x2+ox,z2+oz,0.14,y+0.012,LINE2);ribbon(lg,x-ox,z-oz,x2-ox,z2-oz,0.14,y+0.012,LINE2);
            const lo=w/4;
            for(let s=2;s<L-3;s+=9){for(const sg of[-1,1])ribbon(lg,x+ux*s-uz*lo*sg,z+uz*s+ux*lo*sg,x+ux*(s+3)-uz*lo*sg,z+uz*(s+3)+ux*lo*sg,0.14,y+0.012,LINE)}
          }else{
            for(let s=2;s<L-3;s+=8)ribbon(lg,x+ux*s,z+uz*s,x+ux*(s+3.5),z+uz*(s+3.5),0.15,y+0.012,LINE);
          }
        }
      }
    }
  });
  WUV=false;
  const asph=canvasTex(256,256,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,256,256);for(let i=0;i<5000;i++){const v=rnd();x.fillStyle=v<0.5?'rgba(0,0,0,'+(0.03+rnd()*0.07)+')':'rgba(255,255,255,'+(rnd()*0.15)+')';x.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2)}
    for(let i=0;i<10;i++){x.fillStyle='rgba(0,0,0,0.025)';x.beginPath();x.ellipse(rnd()*256,rnd()*256,10+rnd()*30,6+rnd()*20,rnd()*3,0,7);x.fill()}});
  asph.repeat.set(0.35,0.35);
  const rm=toMesh(rg,new THREE.MeshLambertMaterial({vertexColors:true,map:asph}));rm.receiveShadow=true;scene.add(rm);
  scene.add(toMesh(lg,new THREE.MeshLambertMaterial({vertexColors:true})));

  // buildings: typed architecture (see buildings.js)
  buildBuildings();
  buildLandmarks();

  // major nodes (for traffic)
  for(let i=0;i<NX.length;i++)if(ADJ[i].some(e=>e[1]<=2))majorNodes.push(i);

  // ---------- streetscape: curbs, sidewalks, lawns, trees with whitewashed trunks, street lamps ----------
  const swG=GB(),curbG=GB(),lawnG=GB();
  const SW=hex('#b9b2a4'),CURB=hex('#d8d3c8'),LAWN=hex('#6f8a45');
  const treeBig=[],treeSmall=[],lampP=[];const tcap=Q.trees;
  const keepAt=(px,pz,r)=>{const nr=nearestRoad(px,pz,24);return !(nr&&nr.road!==r&&nr.d<nr.road[0]/2+0.4)};
  D.roads.forEach(r=>{
    const w=r[0],cls=r[2];if(w<7)return;
    const f=r[5],big=cls<=1,sw=big?3.2:2.2,lawn=big?3.5:0,y=0.13;
    for(let i=0;i<f.length-2;i+=2){
      const x=f[i],z=f[i+1],x2=f[i+2],z2=f[i+3],L=Math.hypot(x2-x,z2-z);if(L<0.5)continue;
      const ux=(x2-x)/L,uz=(z2-z)/L,step=3;
      for(const sg of[-1,1]){
        const nx=-uz*sg,nz=ux*sg;
        for(let s=0;s<L;s+=step){
          const e=Math.min(L,s+step),m=(s+e)/2;
          const o0=w/2,o1=w/2+sw,o2=o1+lawn;
          const mx=x+ux*m+nx*(o0+sw/2),mz=z+uz*m+nz*(o0+sw/2);
          if(!keepAt(mx,mz,r)||!keepAt(x+ux*m+nx*(o0+0.3),z+uz*m+nz*(o0+0.3),r))continue;
          const ax=x+ux*s,az=z+uz*s,bx=x+ux*e,bz=z+uz*e;
          const q=(o,yy,G,c)=>{triUp(G,ax+nx*o,az+nz*o,bx+nx*o,bz+nz*o,bx+nx*(o+0.0001),bz+nz*(o+0.0001),yy,c,0,0)};
          // sidewalk top
          triUp(swG,ax+nx*o0,az+nz*o0,bx+nx*o0,bz+nz*o0,bx+nx*o1,bz+nz*o1,y,SW,-1,0);
          triUp(swG,ax+nx*o0,az+nz*o0,bx+nx*o1,bz+nz*o1,ax+nx*o1,az+nz*o1,y,SW,-1,0);
          // curb stone (light strip + vertical face)
          triUp(curbG,ax+nx*o0,az+nz*o0,bx+nx*o0,bz+nz*o0,bx+nx*(o0+0.22),bz+nz*(o0+0.22),y+0.004,CURB,0,0);
          triUp(curbG,ax+nx*o0,az+nz*o0,bx+nx*(o0+0.22),bz+nz*(o0+0.22),ax+nx*(o0+0.22),az+nz*(o0+0.22),y+0.004,CURB,0,0);
          const cx0=ax+nx*o0,cz0=az+nz*o0,cx1=bx+nx*o0,cz1=bz+nz*o0;
          V(curbG,cx0,0.05,cz0,-nx,0,-nz,CURB,0,0);V(curbG,cx1,0.05,cz1,-nx,0,-nz,CURB,0,0);V(curbG,cx1,y,cz1,-nx,0,-nz,CURB,0,0);
          V(curbG,cx0,0.05,cz0,-nx,0,-nz,CURB,0,0);V(curbG,cx1,y,cz1,-nx,0,-nz,CURB,0,0);V(curbG,cx0,y,cz0,-nx,0,-nz,CURB,0,0);
          if(lawn){triUp(lawnG,ax+nx*o1,az+nz*o1,bx+nx*o1,bz+nz*o1,bx+nx*o2,bz+nz*o2,0.1,LAWN,-1,0);triUp(lawnG,ax+nx*o1,az+nz*o1,bx+nx*o2,bz+nz*o2,ax+nx*o2,az+nz*o2,0.1,LAWN,-1,0)}
        }
        // trees and lamps along this segment
        const tStep=big?9:14,to=big?w/2+sw+lawn/2:w/2+sw-0.6;
        const TA=big?treeBig:treeSmall;for(let s=3+rnd()*4;s<L;s+=tStep*(0.85+rnd()*0.3)){
          const px=x+ux*s+nx*to,pz=z+uz*s+nz*to;
          if(nearBuilding(px,pz,2.2)||!keepAt(px,pz,r))continue;
          const nr=nearestRoad(px,pz,20);if(nr&&nr.d<nr.road[0]/2+0.8)continue;TA.push(px,pz);
        }
        if(big)for(let s=12;s<L;s+=34){const o=w/2+0.6,px=x+ux*s+nx*o,pz=z+uz*s+nz*o;if(!keepAt(px,pz,r))continue;lampP.push(px,pz,Math.atan2(-nx,-nz))}
      }
    }
  });
  const pave=canvasTex(128,128,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,128,128);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=2;
    for(let i=0;i<=128;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke()}for(let j=0;j<=128;j+=16){x.beginPath();x.moveTo(0,j);x.lineTo(128,j);x.stroke()}
    for(let i=0;i<400;i++){x.fillStyle='rgba(0,0,0,'+(rnd()*0.06)+')';x.fillRect(rnd()*128,rnd()*128,2,2)}});
  const grassT=canvasTex(128,128,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,128,128);for(let i=0;i<1600;i++){const v=0.75+rnd()*0.35;x.fillStyle='rgba('+Math.round(200*v)+','+Math.round(255*v)+','+Math.round(160*v)+',.5)';x.fillRect(rnd()*128,rnd()*128,1,2+rnd()*2)}});
  pave.repeat.set(1,1);
  const swm=toMesh(swG,new THREE.MeshLambertMaterial({vertexColors:true,map:pave}));swm.receiveShadow=true;scene.add(swm);
  const cm=toMesh(curbG,new THREE.MeshLambertMaterial({vertexColors:true}));cm.receiveShadow=true;scene.add(cm);
  const lm=toMesh(lawnG,new THREE.MeshLambertMaterial({vertexColors:true,map:grassT}));lm.receiveShadow=true;scene.add(lm);

  const treeP=treeBig.slice(0,tcap*2);{const room=tcap-treeP.length/2,ns=treeSmall.length/2;if(room>0){const keep=room/ns;for(let i=0;i<treeSmall.length;i+=2)if(rnd()<keep)treeP.push(treeSmall[i],treeSmall[i+1])}}
  // trees: multi-blob crown, trunk with white-washed base (typical for Uzbek streets); chunked so off-screen tiles are culled
  const trunkG=new THREE.CylinderGeometry(0.13,0.2,3.2,6);trunkG.translate(0,1.6,0);
  const washG=new THREE.CylinderGeometry(0.205,0.215,1.0,6);washG.translate(0,0.5,0);
  const blobs=[];for(const b of[[0,4.6,0,1.9],[0.9,4.0,0.4,1.4],[-0.8,4.2,-0.5,1.5],[0.2,5.5,-0.2,1.3]]){const s=new THREE.IcosahedronGeometry(b[3],1);
    const p=s.attributes.position,ph=rnd()*9;for(let k=0;k<p.count;k++){const X=p.getX(k),Y=p.getY(k),Z=p.getZ(k),n=1+0.13*Math.sin(X*3.1+Y*2.3+Z*4.7+ph)+0.07*Math.sin(X*7.3-Z*5.1+ph);p.setXYZ(k,X*n,Y*n,Z*n)}s.translate(b[0],b[1],b[2]);blobs.push(nonIdx(s))}
  const crownG=mergeGeos(blobs);crownG.computeVertexNormals();
  const trunkM=new THREE.MeshLambertMaterial({color:0x7a6650}),washM=new THREE.MeshLambertMaterial({color:0xf1efe8}),crownM=new THREE.MeshLambertMaterial({color:0xffffff});
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pos=new THREE.Vector3(),col=new THREE.Color(),UP=new THREE.Vector3(0,1,0);
  const tiles=new Map();for(let i=0;i<treeP.length;i+=2){const k=Math.floor(treeP[i]/500)+'_'+Math.floor(treeP[i+1]/500);let a=tiles.get(k);if(!a)tiles.set(k,a=[]);a.push(treeP[i],treeP[i+1])}
  for(const arr of tiles.values()){
    const n=arr.length/2,trunk=new THREE.InstancedMesh(trunkG,trunkM,n),wash=new THREE.InstancedMesh(washG,washM,n),crown=new THREE.InstancedMesh(crownG,crownM,n);
    for(let i=0;i<n;i++){
      const s=0.8+rnd()*0.55;pos.set(arr[i*2],0.1,arr[i*2+1]);q.setFromAxisAngle(UP,rnd()*6.28);
      sc.set(s,s,s);m4.compose(pos,q,sc);trunk.setMatrixAt(i,m4);wash.setMatrixAt(i,m4);
      sc.set(s*(0.9+rnd()*0.3),s*(0.9+rnd()*0.35),s*(0.9+rnd()*0.3));m4.compose(pos,q,sc);crown.setMatrixAt(i,m4);
      col.setHSL(0.2+rnd()*0.08,0.38+rnd()*0.2,0.26+rnd()*0.1);crown.setColorAt(i,col.convertSRGBToLinear());
    }
    for(const m of[trunk,wash,crown]){m.geometry.computeBoundingSphere();}
    // bounding sphere for culling must cover the tile, not the template geometry
    const bs=new THREE.Sphere();const bb=new THREE.Box3();for(let i=0;i<arr.length;i+=2)bb.expandByPoint(new THREE.Vector3(arr[i],0,arr[i+1]));bb.expandByScalar(8);bb.getBoundingSphere(bs);
    for(const m of[trunk,wash,crown]){m.frustumCulled=true;m.geometry=m.geometry.clone();m.geometry.boundingSphere=bs.clone()}
    crown.castShadow=true;trunk.castShadow=true;scene.add(trunk,wash,crown);
  }

  // street lamps
  const nL=lampP.length/3;
  if(nL){
    const poleG=new THREE.CylinderGeometry(0.07,0.12,8,8);poleG.translate(0,4,0);
    const armG=new THREE.BoxGeometry(0.08,0.08,1.6);armG.translate(0,7.9,0.75);
    const headG=new THREE.BoxGeometry(0.32,0.12,0.6);headG.translate(0,7.85,1.5);
    const pm=new THREE.MeshLambertMaterial({color:0xa9b0b5});
    const pole=new THREE.InstancedMesh(mergeGeos([nonIdx(poleG),nonIdx(armG)]),pm,nL);
    lampHeadM=new THREE.MeshBasicMaterial({color:0xd9dde0});
    const head=new THREE.InstancedMesh(headG,lampHeadM,nL);
    for(let i=0;i<nL;i++){pos.set(lampP[i*3],0.12,lampP[i*3+1]);q.setFromAxisAngle(UP,lampP[i*3+2]);sc.set(1,1,1);m4.compose(pos,q,sc);pole.setMatrixAt(i,m4);head.setMatrixAt(i,m4)}
    pole.castShadow=true;scene.add(pole,head);
    const poolT=canvasTex(128,128,(x)=>{x.fillStyle='#000';x.fillRect(0,0,128,128);const gr=x.createRadialGradient(64,64,2,64,64,62);gr.addColorStop(0,'#fff');gr.addColorStop(0.45,'#777');gr.addColorStop(1,'#000');x.fillStyle=gr;x.fillRect(0,0,128,128)});poolT.encoding=THREE.LinearEncoding;
    poolT.wrapS=poolT.wrapT=THREE.ClampToEdgeWrapping;
    const poolG=new THREE.PlaneGeometry(16,16);poolG.rotateX(-Math.PI/2);poolG.translate(0,0.2,1.5);
    lampPool=new THREE.InstancedMesh(poolG,new THREE.MeshBasicMaterial({color:0xffc98e,alphaMap:poolT,transparent:true,opacity:0.6,depthWrite:false,fog:false,toneMapped:false}),nL);
    for(let i=0;i<nL;i++){pos.set(lampP[i*3],0,lampP[i*3+1]);q.setFromAxisAngle(UP,lampP[i*3+2]);sc.set(1,1,1);m4.compose(pos,q,sc);lampPool.setMatrixAt(i,m4)}
    lampPool.visible=false;lampPool.renderOrder=2;scene.add(lampPool);
  }

  // POIs snapped to roads
  for(const p of D.pois){const nr=nearestRoad(p[0],p[1],120);if(nr&&nr.road[2]<=3&&nr.road[0]>=6)POI.push({x:nr.px,z:nr.pz,name:p[2]})}

}
function buildRadars(){
  // radars on main roads: pole, camera on an arm over the road, speed-limit sign and blue "radar" sign
  const cand=[];D.roads.forEach(r=>{if(r[2]<=1){const f=r[5];for(let i=0;i<f.length-2;i+=4)cand.push([f[i],f[i+1],f[i+2],f[i+3],r])}});
  cand.sort(()=>rnd()-0.5);
  const poleM=new THREE.MeshLambertMaterial({color:0x9aa1a7}),boxM=new THREE.MeshLambertMaterial({color:0xe9ecee}),lensM=new THREE.MeshBasicMaterial({color:0x0d0f12}),
    irM=new THREE.MeshBasicMaterial({color:0x3a1010}),backM=new THREE.MeshLambertMaterial({color:0x8a9096}),
    radarSignM=new THREE.MeshBasicMaterial({map:radarSignTex});
  const poleG=new THREE.CylinderGeometry(0.08,0.11,5.8,8),armG=new THREE.BoxGeometry(1.5,0.1,0.1),camG=new THREE.BoxGeometry(0.36,0.3,0.62),lensG=new THREE.CircleGeometry(0.1,14),
    sqG=new THREE.PlaneGeometry(0.62,0.62),cirG=new THREE.CircleGeometry(0.34,28);
  for(const c of cand){
    if(radars.length>=42)break;
    const L=Math.hypot(c[2]-c[0],c[3]-c[1]);if(L<6)continue;
    if(radars.some(r=>Math.abs(r.x-c[0])<380&&Math.abs(r.z-c[1])<380&&Math.hypot(r.x-c[0],r.z-c[1])<380))continue;
    if(SIG.some(s=>Math.hypot(s.x-c[0],s.z-c[1])<s.r+25))continue;
    const ux=(c[2]-c[0])/L,uz=(c[3]-c[1])/L,o=c[4][0]/2+1.3,px=c[0]-uz*o,pz=c[1]+ux*o,lim=limitFor(c[4][0]);
    const g=new THREE.Group();
    const pole=new THREE.Mesh(poleG,poleM);pole.position.y=2.9;g.add(pole);
    const arm=new THREE.Mesh(armG,poleM);arm.position.set(-0.7,5.6,0);g.add(arm);
    const cam=new THREE.Mesh(camG,boxM);cam.position.set(-1.35,5.42,0.05);g.add(cam);
    const lens=new THREE.Mesh(lensG,lensM);lens.position.set(-1.35,5.42,0.365);g.add(lens);
    const ir=new THREE.Mesh(new THREE.PlaneGeometry(0.26,0.08),irM);ir.position.set(-1.35,5.27,0.362);g.add(ir);
    const ls=new THREE.Mesh(cirG,new THREE.MeshBasicMaterial({map:limitTex(lim)}));ls.position.set(0,4.35,0.1);g.add(ls);
    const lb=new THREE.Mesh(cirG,backM);lb.position.set(0,4.35,0.095);lb.rotation.y=Math.PI;g.add(lb);
    const rs=new THREE.Mesh(sqG,radarSignM);rs.position.set(0,3.55,0.1);g.add(rs);
    const rb=new THREE.Mesh(sqG,backM);rb.position.set(0,3.55,0.095);rb.rotation.y=Math.PI;g.add(rb);
    g.position.set(px,0.12,pz);g.rotation.y=Math.atan2(-ux,-uz);
    g.traverse(m=>{if(m.isMesh)m.castShadow=true});scene.add(g);
    radars.push({x:px,z:pz,limit:lim,cd:0,ux,uz,band:0,street:c[4][1]||''});
  }
}
function ribbon(g,x1,z1,x2,z2,w,y,c){
  const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz);if(L<0.01)return;
  const nx=-dz/L*w/2,nz=dx/L*w/2;
  triUp(g,x1+nx,z1+nz,x2+nx,z2+nz,x2-nx,z2-nz,y,c,0,0);
  triUp(g,x1+nx,z1+nz,x2-nx,z2-nz,x1-nx,z1-nz,y,c,0,0);
}
function disk(g,x,z,r,y,c){const N=10;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,b=(i+1)/N*Math.PI*2;triUp(g,x,z,x+Math.cos(a)*r,z+Math.sin(a)*r,x+Math.cos(b)*r,z+Math.sin(b)*r,y,c,0,0)}}

// ---------------- cars ----------------
const signTex=canvasTex(128,32,(x)=>{x.fillStyle='#f3c623';x.fillRect(0,0,128,32);x.fillStyle='#111';
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2===0)x.fillRect(i*8,j*16,8,16),x.fillRect(64+i*8,j*16,8,16);
  x.fillStyle='#f3c623';x.fillRect(22,4,84,24);x.fillStyle='#111';x.font='bold 18px sans-serif';x.textAlign='center';x.fillText('TAKSI',64,23)});
signTex.wrapS=signTex.wrapT=THREE.ClampToEdgeWrapping;
const darkM=new THREE.MeshLambertMaterial({color:0x222426});

// reflection environments (sky gradient + soft boxes), so paint and glass have real highlights
const pmrem=new THREE.PMREMGenerator(renderer);
function makeEnv(top,hor,gnd,lamp,night){
  const s=new THREE.Scene(),geo=new THREE.SphereGeometry(50,48,24),p=geo.attributes.position,col=new Float32Array(p.count*3);
  const Tc=new THREE.Color(top),Hc=new THREE.Color(hor),Gc=new THREE.Color(gnd);
  for(let i=0;i<p.count;i++){const y=p.getY(i)/50;const c=y>0?Hc.clone().lerp(Tc,Math.pow(y,0.45)):Gc.clone().multiplyScalar(1-Math.min(0.5,-y));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  s.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  // city silhouette on the horizon (gives paint a real horizon line) and trees
  const bm=new THREE.MeshBasicMaterial({color:night?0x0b0f18:0x8f9296}),tm=new THREE.MeshBasicMaterial({color:night?0x05070a:0x4c5a3a}),wm=new THREE.MeshBasicMaterial({color:0xffd58a});
  for(let k=0;k<70;k++){const a2=k/70*Math.PI*2+rnd()*0.05,h=2+rnd()*9,w=3+rnd()*5,r=44;
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,1),rnd()<0.35?tm:bm);m.position.set(Math.cos(a2)*r,h/2-0.5,Math.sin(a2)*r);m.lookAt(0,h/2-0.5,0);s.add(m);
    if(night&&rnd()<0.6){const l=new THREE.Mesh(new THREE.PlaneGeometry(w*0.6,0.4),wm);l.position.copy(m.position).multiplyScalar(0.97);l.position.y=h*0.6;l.lookAt(0,l.position.y,0);s.add(l)}}
  const lm=new THREE.MeshBasicMaterial({color:lamp});
  if(!night){const sunm=new THREE.Mesh(new THREE.SphereGeometry(2.6,16,12),new THREE.MeshBasicMaterial({color:0xfff6e0}));sunm.position.set(26,34,18);s.add(sunm)}
  for(const b of [[0,46,0,30,2],[-30,22,26,18,4]]){const m=new THREE.Mesh(new THREE.BoxGeometry(b[3],b[4],b[3]*0.3),lm);m.position.set(b[0],b[1],b[2]);m.lookAt(0,0,0);s.add(m)}
  return pmrem.fromScene(s,0.02).texture;
}
let envDay=null,envNight=null;
try{envDay=makeEnv(0x3f86d0,0xe9eef0,0x3a3935,0xffffff,false);envNight=makeEnv(0x03060f,0x1a2742,0x07070a,0xffcf8a,true)}catch(e){console.warn(e)}
const envMats=[];
function stdM(o,env){const m=new THREE.MeshStandardMaterial(o);if(env&&envDay){m.envMap=envDay;envMats.push(m)}return m}
const CM={
  glass:(()=>{const m=new THREE.MeshPhysicalMaterial({color:0x0c1318,metalness:0.1,roughness:0.03,clearcoat:1,clearcoatRoughness:0.02,transparent:true,opacity:0.72,side:THREE.DoubleSide});if(envDay){m.envMap=envDay;m.envMapIntensity=1.5;m.userData.envI=1.5;envMats.push(m)}return m})(),
  cabin:stdM({color:0x2a2a2d,metalness:0,roughness:0.9}),dash:stdM({color:0x161718,metalness:0.1,roughness:0.7}),
  rev:stdM({color:0xd9dde0,metalness:0.8,roughness:0.1,emissive:0xffffff,emissiveIntensity:0.05},true),amber:stdM({color:0xc77a12,metalness:0.4,roughness:0.15,emissive:0xff8a00,emissiveIntensity:0.1},true),
  caliper:stdM({color:0xa3201a,metalness:0.3,roughness:0.5}),seam:stdM({color:0x55585b,metalness:0.2,roughness:0.6}),
  trim:stdM({color:0x151617,metalness:0.2,roughness:0.65},true),
  chrome:stdM({color:0xe2e5e8,metalness:1,roughness:0.18},true),
  head:stdM({color:0x1a222a,metalness:0.9,roughness:0.05,emissive:0xfff2d2,emissiveIntensity:0.04},true),
  tail:stdM({color:0x6a0808,metalness:0.3,roughness:0.2,emissive:0xff1a10,emissiveIntensity:0.25},true),
  tailBrake:stdM({color:0x8a0a0a,metalness:0.3,roughness:0.2,emissive:0xff2010,emissiveIntensity:1.8},true),
  tire:stdM({color:0x1b1b1c,metalness:0,roughness:0.92,side:THREE.DoubleSide}),
  rim:stdM({color:0x8f969c,metalness:0.9,roughness:0.32},true),
  well:new THREE.MeshBasicMaterial({color:0x0b0b0b}),
};
/*@include cardecals.js*/
const paintCache=new Map();
function paintM(color,unique){
  if(!unique&&paintCache.has(color))return paintCache.get(color);
  const lum=new THREE.Color(color).getHSL({}).l;const m=new THREE.MeshPhysicalMaterial({color,metalness:lum>0.7?0.08:0.5,roughness:lum>0.7?0.3:0.38,clearcoat:1,clearcoatRoughness:0.05,side:THREE.DoubleSide});
  if(envDay){m.envMap=night?envNight:envDay;m.envMapIntensity=night?0.5:(lum>0.7?0.55:1);m.userData.envI=m.envMapIntensity;envMats.push(m)}
  if(!unique)paintCache.set(color,m);return m;
}
const blobTex=canvasTex(64,64,(x)=>{x.fillStyle='#000';x.fillRect(0,0,64,64);const g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'#bbb');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64)});blobTex.encoding=THREE.LinearEncoding;
const blobM=new THREE.MeshBasicMaterial({color:0x000000,alphaMap:blobTex,transparent:true,depthWrite:false});
const LET='ABDEFHKLMNOPRSTUVXYZ';
function plateTex(){
  const L=()=>LET[Math.floor(rnd()*LET.length)],num=String(100+Math.floor(rnd()*900));
  return canvasTex(256,56,(x)=>{
    x.fillStyle='#fbfbf7';x.fillRect(0,0,256,56);x.strokeStyle='#111';x.lineWidth=4;x.strokeRect(3,3,250,50);
    x.fillStyle='#111';x.font='bold 34px Arial,sans-serif';x.textBaseline='middle';x.textAlign='center';x.fillText('90',30,30);
    x.fillRect(56,6,3,44);x.fillText(L()+' '+num+' '+L()+L(),142,30);
    x.fillStyle='#1eb4e6';x.fillRect(222,10,24,7);x.fillStyle='#fff';x.fillRect(222,17,24,6);x.fillStyle='#1eb53a';x.fillRect(222,23,24,7);
    x.fillStyle='#1a5fb4';x.font='bold 15px Arial,sans-serif';x.fillText('UZ',234,42);
  });
}
function nonIdx(g){return g.index?g.toNonIndexed():g}
function mergeGeos(list){
  let n=0;for(const g of list)n+=g.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const g of list){const c=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);
    if(g.attributes.normal)nor.set(g.attributes.normal.array,o*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);o+=c}
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(pos,3));r.setAttribute('normal',new THREE.BufferAttribute(nor,3));r.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  r.computeBoundingSphere();return r;
}
function quad(a,b,c,d){ // four [x,y,z] corners
  const g=new THREE.BufferGeometry(),p=[...a,...b,...c,...a,...c,...d];
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(12).fill(0),2));g.computeVertexNormals();return g;
}
const carGeoCache=new Map();
// ---- smooth procedural car bodies (swept profiles with rounded edges, real wheel arches) ----
function gridGeo(rows,cols,fn,cls,out){
  // rows x cols vertex grid, fn(i,j)->[x,y,z]; cls(i,j) -> bucket key for quad (i,j); appends non-indexed tris into out[key]
  const pos=new Float32Array(rows*cols*3);
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const p=fn(i,j);pos.set(p,(i*cols+j)*3)}
  const idx=[];for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){const a=i*cols+j,b=a+1,c=a+cols,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const nor=g.attributes.normal.array,buckets={};
  for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){
    const k=cls?cls(i,j):'paint';(buckets[k]=buckets[k]||[]).push(i,j);
  }
  for(const k in buckets){
    const q=buckets[k],n=q.length/2,P=new Float32Array(n*18),N=new Float32Array(n*18);let o=0;
    for(let t=0;t<q.length;t+=2){const i=q[t],j=q[t+1],a=i*cols+j,b=a+1,c=a+cols,d=c+1;
      for(const v of[a,c,b,b,c,d]){P[o]=pos[v*3];P[o+1]=pos[v*3+1];P[o+2]=pos[v*3+2];N[o]=nor[v*3];N[o+1]=nor[v*3+1];N[o+2]=nor[v*3+2];o+=3}}
    const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(P,3));r.setAttribute('normal',new THREE.BufferAttribute(N,3));
    r.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*12),2));
    (out[k]=out[k]||[]).push(r);
  }
}
function profileNormals(pts){
  return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tz=b.x-a.x,ty=b.y-a.y;const l=Math.hypot(tz,ty)||1;return{z:-ty/l,y:tz/l}});
}
function crossings(off,y){let lo=1e9,hi=-1e9;
  for(let i=0;i<off.length-1;i++){const a=off[i],b=off[i+1];if((a.y-y)*(b.y-y)<=0&&a.y!==b.y){const t=(y-a.y)/(b.y-a.y),z=a.x+(b.x-a.x)*t;if(z<lo)lo=z;if(z>hi)hi=z}}
  return lo<hi?[lo,hi]:null}
function carGeometry(sp){
  if(carGeoCache.has(sp.id))return carGeoCache.get(sp.id);
  const B={paint:[],glass:[],trim:[],chrome:[],head:[],tail:[],well:[],plate:[],cabin:[],dash:[],rev:[],amber:[],seam:[],grille:[],lens:[]};
  const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpE=new THREE.Euler(),one=new THREE.Vector3(1,1,1),tv=new THREE.Vector3();
  const add=(k,geo,x,y,z,rx,ry,rz)=>{const g=nonIdx(geo.clone());tmpE.set(rx||0,ry||0,rz||0);tmpQ.setFromEuler(tmpE);tv.set(x||0,y||0,z||0);tmpM.compose(tv,tmpQ,one);g.applyMatrix4(tmpM);B[k].push(g)};
  const f=sp.f,L=sp.len,W=sp.wid,hz=L/2,rc=0.11,cR=f.cr||Math.min(0.34,W*0.19);
  const hwPlan=z=>{const u=Math.max(0,(Math.abs(z)-(hz-cR))/cR);return W/2-cR*(1-Math.sqrt(Math.max(0,1-u*u)))};
  const yMid=(f.yb+f.belt)/2,hh=(f.belt-f.yb)/2;
  const hwBody=(z,y)=>{const k=Math.max(-1.3,Math.min(1.3,(y-yMid)/hh));return hwPlan(z)*(1-0.03*k*k)};
  const ARCH=[[f.xf,f.r,f.ar],[f.xr,f.r,f.ar]];

  // ---------- lower body ----------
  const lp=new THREE.Path();
  lp.moveTo(-hz+0.08,f.yb+0.03);lp.quadraticCurveTo(-hz,f.yb+0.05,-hz,f.yb+0.2);lp.lineTo(-hz,f.rear-0.1);lp.quadraticCurveTo(-hz,f.rear,-hz+0.16,f.rear+0.01);
  lp.quadraticCurveTo((f.xc-hz)/2+0.05,f.rear+0.03,f.xc,f.belt);
  lp.lineTo(f.xa,f.belt);
  lp.quadraticCurveTo(f.xa+(hz-0.2-f.xa)*0.45,(f.hood+f.belt)/2+0.035,hz-0.2,f.hood);
  lp.quadraticCurveTo(hz-0.03,f.hood-0.01,hz-0.03,f.nose-0.1);lp.quadraticCurveTo(hz,f.nose-0.25,hz,f.yb+0.22);lp.quadraticCurveTo(hz,f.yb+0.05,hz-0.08,f.yb+0.03);
  const lpts=lp.getSpacedPoints(150),ln=profileNormals(lpts);
  const crownL=(i)=>ln[i].y>0.6?0.04:0;
  let iHood=-1,iTrunk=-1,bh=1e9,bt=1e9;
  lpts.forEach((p,i)=>{if(ln[i].y<0.5)return;const a=Math.abs(p.x-(f.xa+0.07));if(a<bh){bh=a;iHood=i}const b2=Math.abs(p.x-(f.xc-0.06));if(b2<bt){bt=b2;iTrunk=i}});
  const hasTrunk=f.xc-(-hz)>0.35;
  const LK=sp.look;
  const lcls=(i,j,ncol)=>{
    const p=lpts[i],n=ln[i],q=Math.min(j,ncol-2-j); // q: quad index from the nearest edge (0..)
    if(LK){
      const A=LK.amber,H=LK.head;
      if(n.z>0.12&&A&&p.y>f.nose+A[0]&&p.y<f.nose+A[1]&&q>=A[2]&&q<=A[3])return'amber';
      if(n.z>H[4]&&p.y>f.nose+H[0]&&p.y<f.nose+H[1]&&q>=H[2]&&q<=H[3])return'head';
      if(n.z>0.35){for(const g of LK.grille){const y0=(g[0]==='n'?f.nose:f.yb)+g[1],y1=(g[0]==='n'?f.nose:f.yb)+g[2];if(p.y>y0&&p.y<y1&&q>=g[3]&&q<=g[4])return g[5]}}
      else if(n.z<-0.35){for(const t of LK.tail){if(p.y>f.rear+t[0]&&p.y<f.rear+t[1]&&q>=t[2]&&q<=t[3])return t[4]}
        if(p.y>f.yb+0.06&&p.y<f.yb+0.13&&q>=6)return'trim'}
      return'paint';
    }
    if(n.z>0.35){ // front
      if(p.y>f.nose-0.12&&p.y<f.nose-0.05&&q===0)return'amber';
      if(p.y>f.nose-0.17&&p.y<f.nose-0.025&&q>=2&&q<=8)return'head';
      if(p.y>f.nose-0.16&&p.y<f.nose-0.06&&q>=10)return'trim';
      if(p.y>f.yb+0.05&&p.y<f.yb+0.12&&q>=8)return'trim';
    }else if(n.z<-0.35){ // rear
      if(sp.strip){if(p.y>f.rear-0.17&&p.y<f.rear-0.09&&q>=2)return'tail'}
      else if(p.y>f.rear-0.27&&p.y<f.rear-0.07&&q>=1&&q<=8){if(q<=4)return'tail';if(q<=6)return p.y<f.rear-0.17?'rev':'amber';return'tail'}
    }
    return'paint'};
  sweep(lpts,ln,(z,y)=>hwBody(z,y),rc,crownL,lcls);
  // thin panel-gap lines lying on the surface (hood, boot lid)
  {const onTop=(i,fl)=>{const p=lpts[i],n=ln[i],hw=hwBody(p.x,p.y),cr=crownL(i)*(1-fl*fl)+0.003;return[fl*(hw-rc),p.y+n.y*cr,p.x+n.z*cr]};
   const line=(i0,i1,fl)=>{if(i1-i0<2)return;gridGeo(i1-i0+1,2,(i,j)=>{const a=onTop(i0+i,fl);const hw=hwBody(lpts[i0+i].x,lpts[i0+i].y)-rc;a[0]+=(j?0.006:-0.006)*(fl<0?-1:1)*0+(j?0.006:-0.006);return a},()=>'seam',B)};
   const zone=(test)=>{let a=-1,b=-1;lpts.forEach((p,i)=>{if(ln[i].y>0.45&&test(p)){if(a<0)a=i;b=i}});return[a,b]};
   const [h0,h1]=zone(p=>p.x>f.xa+0.07&&p.x<hz-0.15);
   if(h0>=0){line(h0,h1,0.72);line(h0,h1,-0.72);gridGeo(2,13,(i,j)=>{const fl=-0.72+1.44*j/12,a=onTop(iHood+i,fl);return a},()=>'seam',B)}
   if(hasTrunk){const [t0,t1]=zone(p=>p.x<f.xc-0.06&&p.x>-hz+0.15);if(t0>=0){line(t0,t1,0.7);line(t0,t1,-0.7);gridGeo(2,13,(i,j)=>{const fl=-0.7+1.4*j/12;return onTop(iTrunk+i,fl)},()=>'seam',B)}}
  }
  // side panels with arches
  const loff=lpts.map((p,i)=>({x:p.x-ln[i].z*rc,y:p.y-ln[i].y*rc}));
  let ymax=-1;for(const p of loff)ymax=Math.max(ymax,p.y);
  const rowsY=[];for(let y=f.yb;y<ymax-0.004;y+=0.022)rowsY.push(y);rowsY.push(ymax-0.004);
  const rowPieces=y=>{const c=crossings(loff,y);if(!c)return null;let [z0,z1]=c;
    const cuts=ARCH.map(([zc,r,ar])=>{const h=y>=r+ar?0:y<=r?ar:Math.sqrt(ar*ar-(y-r)*(y-r));return[zc-h,zc+h]}).sort((a,b)=>a[0]-b[0]);
    const pcs=[];let s=z0;for(const [a,b] of cuts){pcs.push([s,Math.max(s,Math.min(a,z1))]);s=Math.min(z1,Math.max(s,b))}pcs.push([s,Math.max(s,z1)]);return pcs};
  for(let k=0;k<rowsY.length-1;k++){
    const ya=rowsY[k],yb2=rowsY[k+1],A=rowPieces(ya),Bp=rowPieces(yb2);if(!A||!Bp)continue;
    for(let p=0;p<A.length;p++){
      const a=A[p],b=Bp[p];if(a[1]-a[0]<0.005&&b[1]-b[0]<0.005)continue;
      const M=Math.max(2,Math.ceil(Math.max(a[1]-a[0],b[1]-b[0])/0.07));
      for(const sg of[-1,1])gridGeo(2,M+1,(i,j)=>{const t=j/M,y=i?yb2:ya,z=i?b[0]+(b[1]-b[0])*t:a[0]+(a[1]-a[0])*t;return[sg*hwBody(z,y),y,z]},null,B);
    }
  }

  // ---------- greenhouse ----------
  const gp=new THREE.Path();
  gp.moveTo(f.xc,f.belt-0.01);gp.lineTo(f.xrr-0.05,f.roof-0.07);gp.quadraticCurveTo(f.xrr,f.roof-0.005,f.xrr+0.22,f.roof);
  gp.quadraticCurveTo((f.xrr+f.xrf)/2,f.roof+0.03,f.xrf-0.22,f.roof);gp.quadraticCurveTo(f.xrf,f.roof-0.005,f.xrf+0.06,f.roof-0.07);
  gp.lineTo(f.xa,f.belt-0.01);
  const gpts=gp.getSpacedPoints(110),gn=profileNormals(gpts),rg=0.07;
  const hwG=(z,y)=>hwBody(z,f.belt)-0.065-0.17*Math.max(0,y-f.belt)/(f.roof-f.belt);
  const gcls=(i,j,ncol)=>{const p=gpts[i],flat=j>=7&&j<ncol-8;
    if(sp.look&&sp.look.gtail&&p.x<f.xrr-0.05&&p.y<f.belt+sp.look.gtail&&gn[i].z<-0.3){const q=Math.min(j,ncol-2-j);if(q>=1&&q<=5)return'tail'}
    if(flat&&p.y<f.roof-0.03&&(p.x>f.xrf-0.02||p.x<f.xrr+0.02)&&p.y>f.belt+0.04)return'glass';return'paint'};
  sweep(gpts,gn,hwG,rg,i=>gn[i].y>0.8?0.02:0,gcls);
  const goff=gpts.map((p,i)=>({x:p.x-gn[i].z*rg,y:p.y-gn[i].y*rg}));
  let gmax=-1;for(const p of goff)gmax=Math.max(gmax,p.y);
  const gRows=[];for(let y=f.belt-0.01;y<gmax-0.004;y+=0.03)gRows.push(y);gRows.push(gmax-0.004);
  const wy0=f.belt+0.055,wy1=gmax-0.035,pA=0.075,pC=f.xb!=null?0.13:0.1;
  const gPieces=y=>{const c=crossings(goff,y);if(!c)return null;const [z0,z1]=c;const cl=v=>Math.max(z0,Math.min(z1,v));
    if(f.xb!=null)return[[z0,cl(z0+pC)],[cl(z0+pC),cl(f.xb-0.05)],[cl(f.xb-0.05),cl(f.xb+0.05)],[cl(f.xb+0.05),cl(z1-pA)],[cl(z1-pA),z1]];
    return[[z0,cl(z0+pC)],[cl(z0+pC),cl(z1-pA)],[cl(z1-pA),z1]]};
  for(let k=0;k<gRows.length-1;k++){
    const ya=gRows[k],yb2=gRows[k+1],A=gPieces(ya),Bp=gPieces(yb2);if(!A||!Bp)continue;
    const winBand=ya>=wy0-0.001&&yb2<=wy1+0.03;
    for(let p=0;p<A.length;p++){
      const a=A[p],b=Bp[p];if(a[1]-a[0]<0.003&&b[1]-b[0]<0.003)continue;
      const glass=winBand&&p%2===1,bpil=winBand&&f.xb!=null&&p===2;
      const M=Math.max(1,Math.ceil(Math.max(a[1]-a[0],b[1]-b[0])/0.08));
      for(const sg of[-1,1])gridGeo(2,M+1,(i,j)=>{const t=j/M,y=i?yb2:ya,z=i?b[0]+(b[1]-b[0])*t:a[0]+(a[1]-a[0])*t;return[sg*(hwG(z,y)+(glass?-0.004:0)),y,z]},()=>glass?'glass':(bpil?'trim':'paint'),B);
    }
  }
  function sweep(pts,nrm,hwFn,r,crown,cls){
    const NC=7,NF=12,cols=[];
    for(let j=0;j<NC;j++)cols.push({s:-1,phi:Math.PI/2*1.15*(1-j/(NC-1))});
    for(let j=1;j<NF;j++)cols.push({flat:-1+2*j/NF});
    for(let j=0;j<NC;j++)cols.push({s:1,phi:Math.PI/2*1.15*j/(NC-1)});
    const ncol=cols.length;
    gridGeo(pts.length,ncol,(i,j)=>{const p=pts[i],n=nrm[i],c=cols[j];
      if(c.flat!==undefined){const hw=hwFn(p.x,p.y),cr=crown(i)*(1-c.flat*c.flat);return[c.flat*(hw-r),p.y+n.y*cr,p.x+n.z*cr]}
      const k=r*(1-Math.cos(c.phi)),qz=p.x-n.z*k,qy=p.y-n.y*k,hw=hwFn(qz,qy);return[c.s*(hw-r+r*Math.sin(c.phi)),qy,qz]},
      (i,j)=>cls(i,j,ncol),B);
  }

  // ---------- details ----------
  const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const fw=W/2-cR-rc; // flat half-width of front/rear faces
  for(const sg of[-1,1]){
    add('head',box(0.1,0.035,0.03),sg*(fw*0.85),f.yb+0.14,hz-0.012);
    if(!sp.strip&&!(sp.look&&sp.look.decals))add('chrome',box(0.09,0.05,0.03),sg*(fw*0.75),f.rear-0.33,-hz-0.004);
    // mirrors
    const mz=f.xa-0.14,mx=hwG(mz,f.belt+0.05);
    add('trim',box(0.14,0.05,0.07),sg*(mx+0.05),f.belt+0.05,mz);
    {const mg=new THREE.SphereGeometry(1,14,10);mg.scale(0.05,0.075,0.12);add('paint',mg,sg*(mx+0.13),f.belt+0.1,mz-0.03,0,sg*0.12,0);const mgl=new THREE.CircleGeometry(1,14);mgl.scale(0.045,0.06,1);add('glass',mgl,sg*(mx+0.135),f.belt+0.1,mz-0.13,0,Math.PI,0);}
    // door seams + handles
    const seams=f.xb!=null?[f.xa-0.03,f.xb,(f.xb+f.xr+f.ar)/2]:[f.xa-0.03,(f.xa+f.xc)/2-0.25];
    for(const z of seams){if(Math.abs(z-f.xr)<f.ar+0.03||Math.abs(z-f.xf)<f.ar+0.03)continue;const h=f.belt-f.yb-0.12;add('seam',box(0.004,h,0.006),sg*(hwBody(z,(f.belt+f.yb)/2)+0.002),(f.belt+f.yb)/2+0.03,z)}
    const hy=f.belt-0.09;
    for(const z of f.xb!=null?[f.xb-0.38,f.xb+0.45]:[f.xa-0.4])add('chrome',box(0.02,0.03,0.14),sg*(hwBody(z,hy)+0.01),hy,z);
    // side molding strip
    {const z0=f.xr+f.ar+0.06,z1=f.xf-f.ar-0.06,my=f.yb+(f.belt-f.yb)*0.42;add('trim',box(0.016,0.045,z1-z0),sg*(hwBody((z0+z1)/2,my)+0.006),my,(z0+z1)/2)}
    // side skirt
    const sz0=f.xr+f.ar+0.04,sz1=f.xf-f.ar-0.04;add('trim',box(0.03,0.07,sz1-sz0),sg*(hwBody((sz0+sz1)/2,f.yb+0.04)-0.004),f.yb+0.035,(sz0+sz1)/2);
    // roof rails
    if(sp.rails){add('trim',box(0.04,0.05,(f.xrf-f.xrr)-0.3),sg*(hwG(0,f.roof)-0.12),f.roof+0.05,(f.xrf+f.xrr)/2)}
  }
  // grille, bumpers
  // ---- interior (visible through tinted glass)
  {const iw=hwG((f.xa+f.xc)/2,f.belt)-0.05,zc=(f.xa+f.xc)/2,len=f.xa-f.xc-0.12;
   add('cabin',box(iw*2,0.05,Math.max(0.2,len)),0,f.belt-0.005,zc);
   add('dash',box(iw*2-0.04,0.1,0.34),0,f.belt+0.035,f.xa-0.45);
   const sz=f.xb!=null?f.xb-0.12:zc+0.05;
   const hrY=Math.min(f.belt+0.5,f.roof-0.17),bb=f.belt-0.18,bt=hrY-0.09,bh=bt-bb,bc=(bb+bt)/2;
   for(const s2 of[-1,1]){add('cabin',box(0.46,bh,0.12),s2*iw*0.5,bc,sz,-0.2);add('cabin',box(0.25,0.15,0.1),s2*iw*0.5,hrY,sz-0.08,-0.2)}
   const rzMin=f.xc+(0.52/(f.roof-f.belt))*(f.xrr-f.xc)+0.14;if(sz-Math.max(rzMin,f.xc+0.28)>0.55){const rz=Math.max(rzMin,f.xc+0.28),rh=Math.min(f.belt+0.43,f.roof-0.2);add('cabin',box(iw*2-0.1,rh-0.07-bb,0.12),0,(bb+rh-0.07)/2,rz,-0.25);for(const s2 of[-1,0,1])add('cabin',box(0.22,0.13,0.09),s2*iw*0.62,rh,rz-0.08,-0.25)}
   const swg=new THREE.TorusGeometry(0.17,0.02,8,22);add('dash',swg,iw*0.5,f.belt+0.16,f.xa-0.62,-0.4);
  }
  // wipers, antenna, third brake light, headlight projectors, fog lights
  for(const s2 of[-1,1])add('trim',box(0.5,0.015,0.02),s2*0.24,f.belt+0.035,f.xa-0.1,0,s2*0.18,0);
  {const ant=new THREE.CylinderGeometry(0.005,0.009,0.34,6);add('trim',ant,-W*0.25,f.roof+0.12,f.xrr+0.22,-0.45);}
  add('tail',box(0.3,0.035,0.035),0,f.roof-0.07,f.xrr-0.01);
  for(const s2 of[-1,1]){
    if(sp.look){for(const [bx,by,br] of sp.look.bowls||[]){const pj=new THREE.SphereGeometry(br,14,10,0,Math.PI*2,0,Math.PI/2);pj.rotateX(Math.PI/2);pj.scale(1,1,0.5);add('chrome',pj,s2*fw*bx,f.nose+by,hz-0.06);const ring=new THREE.TorusGeometry(br*1.05,0.006,6,18);add('trim',ring,s2*fw*bx,f.nose+by,hz-0.055)}}
    else{const pj=new THREE.SphereGeometry(0.045,12,8);pj.scale(1,1,0.6);add('chrome',pj,s2*(fw-0.04),f.nose-0.095,hz-0.05);}
    const fg=new THREE.CylinderGeometry(0.04,0.04,0.03,14);fg.rotateX(Math.PI/2);add('rev',fg,s2*fw*0.82,f.yb+0.085,hz-0.012);
  }
  // window line trim along the belt
  for(const s2 of[-1,1]){const z0=f.xc+0.08,z1=f.xa-0.08,M=24;gridGeo(2,M+1,(i,j)=>{const z=z0+(z1-z0)*j/M,y=f.belt+0.012+i*0.03;return[s2*(hwG(z,y)+0.004),y,z]},()=>'trim',B)}
  if(!sp.look||sp.look.emblem!==false){const em=new THREE.CylinderGeometry(0.035,0.035,0.02,20);em.rotateX(Math.PI/2);add('chrome',em,0,f.nose-0.11,hz-0.012);}
  if(sp.look&&sp.look.bar){ // chrome strip across the boot lid (and the grille on the big sedan)
    add('chrome',box(fw*1.25,0.028,0.02),0,f.rear-0.2,-hz-0.006);
    if(sp.look.bar==='both')add('chrome',box(fw*1.5,0.03,0.025),0,f.nose-0.08,hz-0.02);}
  add('trim',box(fw*2,0.05,0.04),0,f.yb+0.06,-hz+0.03);
  const ex=new THREE.CylinderGeometry(0.035,0.035,0.16,10);ex.rotateX(Math.PI/2);add('chrome',ex,fw*0.6,f.yb+0.05,-hz-0.02);
  for(const [zc] of ARCH){const len=2*(hwBody(zc,f.r)-0.24),c=new THREE.CylinderGeometry(f.ar-0.005,f.ar-0.005,Math.max(0.2,len),20);c.rotateZ(Math.PI/2);add('well',c,0,f.r,zc)}
  const LKp=sp.look||{};
  add('plate',new THREE.PlaneGeometry(0.5,0.115),0,LKp.plateF||f.yb+0.17,hz+0.012);
  add('plate',new THREE.PlaneGeometry(0.5,0.115),0,LKp.plateR||(f.yb+f.rear)/2+0.04,-hz-(LKp.plateR?0.012:0.04),0,Math.PI,0);
  if(LKp.decals)buildDecals(sp,B,hz,W);
  const parts={};for(const k in B)if(B[k].length)parts[k]=mergeGeos(B[k]);
  // wheel: tyre with rounded sidewall, 5-spoke alloy, brake disc
  const r=f.r,w=0.22,tp=[[r*0.7,-w/2],[r*0.86,-w/2],[r*0.97,-w*0.42],[r,-w*0.25],[r,w*0.25],[r*0.97,w*0.42],[r*0.86,w/2],[r*0.7,w/2]].map(p=>new THREE.Vector2(p[0],p[1]));
  const tire=new THREE.LatheGeometry(tp,26);tire.rotateZ(Math.PI/2);
  const rimL=[];
  const barrel=new THREE.CylinderGeometry(r*0.71,r*0.71,w*0.8,22,1,true);barrel.rotateZ(Math.PI/2);rimL.push(nonIdx(barrel));
  for(const side of[-1,1]){
    const lip=new THREE.RingGeometry(r*0.6,r*0.72,22);lip.rotateY(side*Math.PI/2);lip.translate(side*w*0.4,0,0);rimL.push(nonIdx(lip));
    for(let i=0;i<5;i++)for(const o of[-0.14,0.14]){const sk=new THREE.BoxGeometry(0.03,r*0.62,0.042);sk.translate(0,r*0.33,0);sk.rotateX(i/5*Math.PI*2+o);sk.translate(side*w*0.36,0,0);rimL.push(nonIdx(sk))}
    const hub=new THREE.CylinderGeometry(r*0.17,r*0.2,0.05,12);hub.rotateZ(Math.PI/2);hub.translate(side*w*0.38,0,0);rimL.push(nonIdx(hub));
  }
  const disc=new THREE.CylinderGeometry(r*0.55,r*0.55,0.03,18);disc.rotateZ(Math.PI/2);
  const calG=new THREE.BoxGeometry(0.05,0.13,0.09);calG.translate(0,r*0.38,r*0.2);
  if(sp.look&&sp.look.cap){ // plain steel wheel with a ribbed plastic hubcap
    rimL.length=0;rimL.push(nonIdx(barrel));
    for(const side of[-1,1]){const fc=new THREE.CylinderGeometry(r*0.69,r*0.72,0.03,24);fc.rotateZ(Math.PI/2);fc.translate(side*w*0.4,0,0);rimL.push(nonIdx(fc));
      for(let i=0;i<10;i++){const rb=new THREE.BoxGeometry(0.018,r*0.42,0.03);rb.translate(0,r*0.4,0);rb.rotateX(i/10*Math.PI*2);rb.translate(side*w*0.43,0,0);rimL.push(nonIdx(rb))}
      const cc=new THREE.CylinderGeometry(r*0.16,r*0.2,0.05,14);cc.rotateZ(Math.PI/2);cc.translate(side*w*0.44,0,0);rimL.push(nonIdx(cc))}}
  const res={parts,tire,rim:mergeGeos(rimL),disc,calG,wheelX:z=>hwBody(z,f.r)-0.115,hwB:hwBody};
  carGeoCache.set(sp.id,res);return res;
}

function buildCar(sp,color,opts){
  opts=opts||{};
  if(!opts.procedural){const M=modelFor(sp,opts.lite);if(M)return buildModelCar(sp,color,opts,M)}
  const G=carGeometry(sp),g=new THREE.Group(),f=sp.f;
  const paint=paintM(color,opts.unique);
  const plateM=new THREE.MeshStandardMaterial({map:plateTex(),roughness:0.5,metalness:0.1});
  const mats={paint,glass:CM.glass,trim:CM.trim,chrome:CM.chrome,head:CM.head,tail:opts.unique?CM.tail.clone():CM.tail,well:CM.well,plate:plateM,cabin:CM.cabin,dash:CM.dash,rev:CM.rev,amber:CM.amber,seam:CM.seam,grille:CM.grille,lens:CM.lens};
  for(const k in G.parts){const m=new THREE.Mesh(G.parts[k],mats[k]);if(opts.shadow&&(k==='paint'||k==='glass'))m.castShadow=true;g.add(m);if(k==='tail')g.userData.tail=m}
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(sp.wid+0.9,sp.len+0.9),blobM);blob.rotation.x=-Math.PI/2;blob.position.y=0.11;blob.renderOrder=1;g.add(blob);
  if(opts.sign){
    const sm=[new THREE.MeshBasicMaterial({color:0xf3c623}),new THREE.MeshBasicMaterial({color:0xf3c623}),new THREE.MeshBasicMaterial({color:0xf3c623}),darkM,new THREE.MeshBasicMaterial({map:signTex}),new THREE.MeshBasicMaterial({map:signTex})];
    const sg=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.2,0.14),sm);sg.position.set(0,f.roof+0.16,(f.xrf+f.xrr)/2);g.add(sg);g.userData.sign=sg;
  }
  const wheels=[],steer=[];
  for(const sx of[-1,1])for(const z of[f.xf,f.xr]){
    const piv=new THREE.Group();piv.position.set(sx*G.wheelX(z),f.r,z);
    const w=new THREE.Group();w.add(new THREE.Mesh(G.tire,CM.tire));w.add(new THREE.Mesh(G.rim,CM.rim));if(!opts.lite){const dm=new THREE.Mesh(G.disc,CM.trim);dm.position.x=-sx*0.06;piv.add(dm);const cal=new THREE.Mesh(G.calG,CM.caliper);cal.position.x=-sx*0.02;piv.add(cal)}
    if(opts.shadow)w.children[0].castShadow=true;
    piv.add(w);g.add(piv);wheels.push(w);if(z===f.xf)steer.push(piv);
  }
  g.userData.wheels=wheels;g.userData.steer=steer;g.userData.bodyM=paint;
  return g;
}

/*@include models.js*/
/*@include bus.js*/
/*@include landmarks.js*/

// ---------------- traffic lights ----------------
const SIG=[],ZEB=[],zebGrid=new Map();let sigArrowBg=null,sigArrowL=null,sigOfNode=null,sigTime=0,sigHeads=[],sigLamps=null,sigDirty=0;
const SIG_CYCLE=40;
const SIG_PH=[[[0,12,'g',0],[12,14,'y',0],[14,19,'r',1],[19,40,'r',0]],[[0,20,'r',0],[20,32,'g',0],[32,34,'y',0],[34,39,'r',1],[39,40,'r',0]]];
function sigPhase(s,grp){const t=(sigTime+s.off)%SIG_CYCLE;for(const p of SIG_PH[grp])if(t<p[1])return[p,p[1]-t];return[SIG_PH[grp][0],1]}
function sigArrow(s,grp){return sigPhase(s,grp)[0][3]===1}
function sigState(s,grp){return sigPhase(s,grp)[0][2]}
function sigStateOld(s,grp){const t=(sigTime+s.off)%SIG_CYCLE;
  if(grp===0)return t<13?'g':t<16?'y':'r';
  return t<16?'r':t<29?'g':'y';}
function buildSignals(){
  sigOfNode=new Int32Array(NX.length).fill(-1);
  const majCount=i=>{let c=0;for(const e of ADJ[i])if(e[1]<=2)c++;return c};
  const cand=[];for(let i=0;i<NX.length;i++)if(ADJ[i].length>=3&&majCount(i)>=2)cand.push(i);
  cand.sort((a,b)=>majCount(b)-majCount(a));
  const zg=GB(),ZW=hex('#ecebe4');
  const poleG=new THREE.CylinderGeometry(0.06,0.08,3.6,8);poleG.translate(0,1.8,0);
  const boxG=new THREE.BoxGeometry(0.4,1.12,0.24);boxG.translate(0,3.0,0);
  const visor=[];for(const y of[3.34,3.0,2.66]){const v=new THREE.BoxGeometry(0.3,0.03,0.14);v.translate(0,y+0.14,0.18);visor.push(nonIdx(v))}
  const side=new THREE.BoxGeometry(0.34,0.36,0.22);side.translate(-0.36,2.66,0);const sv=new THREE.BoxGeometry(0.28,0.03,0.13);sv.translate(-0.36,2.8,0.17);
  const brk=new THREE.BoxGeometry(0.06,0.06,0.06);brk.translate(-0.2,2.66,0);
  const housingG=mergeGeos([nonIdx(boxG),...visor,nonIdx(side),nonIdx(sv),nonIdx(brk)]);
  const heads=[];
  for(const n of cand){
    if(sigOfNode[n]>=0)continue;
    let near=false;for(const s of SIG){if(Math.abs(s.x-NX[n])<80&&Math.abs(s.z-NZ[n])<80){near=true;break}}if(near)continue;
    // cluster nodes of the same junction (dual carriageways give several nodes)
    const cl=[n],seen=new Set([n]);
    for(let qi=0;qi<cl.length;qi++){for(const e of ADJ[cl[qi]]){const m=e[0];if(seen.has(m))continue;if(e[2]<38&&Math.hypot(NX[m]-NX[n],NZ[m]-NZ[n])<30&&ADJ[m].length>=2){seen.add(m);cl.push(m)}}}
    let cx=0,cz=0;for(const c of cl){cx+=NX[c];cz+=NZ[c]}cx/=cl.length;cz/=cl.length;
    let r=0;for(const c of cl)r=Math.max(r,Math.hypot(NX[c]-cx,NZ[c]-cz));
    const e0=ADJ[n].find(e=>e[1]<=2);const L0=Math.hypot(NX[e0[0]]-NX[n],NZ[e0[0]]-NZ[n])||1;
    const s={x:cx,z:cz,ax:(NX[e0[0]]-NX[n])/L0,az:(NZ[e0[0]]-NZ[n])/L0,off:rnd()*SIG_CYCLE,inside:false,heads:[]};
    let maxW=0;for(const c of cl)for(const e of ADJ[c])maxW=Math.max(maxW,D.roads[e[3]][0]);
    s.r=r+maxW/2+3;
    const id=SIG.length;SIG.push(s);for(const c of cl)sigOfNode[c]=id;
    // approaches
    for(const c of cl)for(const e of ADJ[c]){
      const m=e[0];if(seen.has(m))continue;const w=D.roads[e[3]][0];if(w<6)continue;
      const L=Math.hypot(NX[c]-NX[m],NZ[c]-NZ[m]);if(L<12)continue;
      const dx=(NX[c]-NX[m])/L,dz=(NZ[c]-NZ[m])/L,rx=-dz,rz=dx;
      const back=maxW/2+2.2;
      const grp=Math.abs(dx*s.ax+dz*s.az)>0.707?0:1;
      if(heads.length<2600){heads.push({x:NX[c]-dx*back+rx*(w/2+0.9),z:NZ[c]-dz*back+rz*(w/2+0.9),h:Math.atan2(-dx,-dz),sig:id,grp,st:''})}
      // zebra crossing in front of the stop line
      const zc=back+1.6,zx=NX[c]-dx*zc,zz=NZ[c]-dz*zc;
      if(w>=7){const zi=ZEB.length;ZEB.push({x:zx,z:zz,rx,rz,w,r:e[3],sig:id,grp});const k=GK(Math.floor(zx/50),Math.floor(zz/50));let a=zebGrid.get(k);if(!a)zebGrid.set(k,a=[]);a.push(zi)}
      for(let k=-w/2+0.45;k<=w/2-0.45;k+=0.95){
        const px=zx+rx*k,pz=zz+rz*k,hx=dx*1.5,hz=dz*1.5,qx=rx*0.25,qz=rz*0.25;
        triUp(zg,px-hx-qx,pz-hz-qz,px+hx-qx,pz+hz-qz,px+hx+qx,pz+hz+qz,0.114,ZW,0,0);
        triUp(zg,px-hx-qx,pz-hz-qz,px+hx+qx,pz+hz+qz,px-hx+qx,pz-hz+qz,0.114,ZW,0,0);
      }
      // stop line on the incoming half
      {const sx=NX[c]-dx*(back+3.6),sz=NZ[c]-dz*(back+3.6);const a0=0.2,a1=w/2-0.2;
       triUp(zg,sx+rx*a0-dx*0.2,sz+rz*a0-dz*0.2,sx+rx*a1-dx*0.2,sz+rz*a1-dz*0.2,sx+rx*a1+dx*0.2,sz+rz*a1+dz*0.2,0.114,ZW,0,0);
       triUp(zg,sx+rx*a0-dx*0.2,sz+rz*a0-dz*0.2,sx+rx*a1+dx*0.2,sz+rz*a1+dz*0.2,sx+rx*a0+dx*0.2,sz+rz*a0+dz*0.2,0.114,ZW,0,0);}
    }
  }
  if(zg.p.length){const zm=toMesh(zg,new THREE.MeshLambertMaterial({vertexColors:true}));zm.receiveShadow=true;scene.add(zm)}
  sigHeads=heads;const N=heads.length;if(!N)return;
  const poleM=new THREE.MeshLambertMaterial({color:0x50575c}),houseM=new THREE.MeshLambertMaterial({color:0x1c1f21});
  const pole=new THREE.InstancedMesh(poleG,poleM,N),house=new THREE.InstancedMesh(housingG,houseM,N);
  const lampG=new THREE.CircleGeometry(0.125,18);
  sigLamps=[0,1,2].map(()=>{const m=new THREE.InstancedMesh(lampG,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),N);m.frustumCulled=false;return m});
  // left-turn arrow lens (points to the driver's left = local -x)
  const ash=new THREE.Shape();ash.moveTo(-0.11,0);ash.lineTo(-0.025,0.085);ash.lineTo(-0.025,0.035);ash.lineTo(0.1,0.035);ash.lineTo(0.1,-0.035);ash.lineTo(-0.025,-0.035);ash.lineTo(-0.025,-0.085);ash.closePath();
  const arrowG=new THREE.ShapeGeometry(ash);const ringG=new THREE.CircleGeometry(0.135,18);
  sigArrowBg=new THREE.InstancedMesh(ringG,new THREE.MeshBasicMaterial({color:0x07090b}),N);sigArrowBg.frustumCulled=false;
  sigArrowL=new THREE.InstancedMesh(arrowG,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),N);sigArrowL.frustumCulled=false;
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1),p=new THREE.Vector3(),loc=new THREE.Matrix4(),out=new THREE.Matrix4(),c=new THREE.Color(0x222222);
  heads.forEach((hd,i)=>{
    p.set(hd.x,0.12,hd.z);q.setFromAxisAngle(UP,hd.h);m4.compose(p,q,one);pole.setMatrixAt(i,m4);house.setMatrixAt(i,m4);
    [3.34,3.0,2.66].forEach((y,k)=>{loc.makeTranslation(0,y,0.122);out.multiplyMatrices(m4,loc);sigLamps[k].setMatrixAt(i,out);sigLamps[k].setColorAt(i,c)});
    loc.makeTranslation(-0.36,2.66,0.115);out.multiplyMatrices(m4,loc);sigArrowBg.setMatrixAt(i,out);loc.makeTranslation(-0.36,2.66,0.122);out.multiplyMatrices(m4,loc);sigArrowL.setMatrixAt(i,out);sigArrowL.setColorAt(i,c);
  });
  for(const m of[pole,house]){m.frustumCulled=false;m.castShadow=true}
  scene.add(pole,house,...sigLamps,sigArrowBg,sigArrowL);
  updateSignalLamps(true);
}
const LAMP_ON=[new THREE.Color(0xff2a1a),new THREE.Color(0xffb21a),new THREE.Color(0x1aff6a)],LAMP_OFF=[new THREE.Color(0x3a1210),new THREE.Color(0x3a2a0c),new THREE.Color(0x0c2a16)];
function updateSignalLamps(force){
  if(!sigLamps)return;let ch=false;
  for(let i=0;i<sigHeads.length;i++){const hd=sigHeads[i],s=SIG[hd.sig],st=sigState(s,hd.grp),ar=sigArrow(s,hd.grp);if(!force&&st===hd.st&&ar===hd.ar)continue;hd.st=st;hd.ar=ar;ch=true;
    sigLamps[0].setColorAt(i,st==='r'?LAMP_ON[0]:LAMP_OFF[0]);sigLamps[1].setColorAt(i,st==='y'?LAMP_ON[1]:LAMP_OFF[1]);sigLamps[2].setColorAt(i,st==='g'?LAMP_ON[2]:LAMP_OFF[2]);
    sigArrowL.setColorAt(i,ar?LAMP_ON[2]:LAMP_OFF[2])}
  if(ch){for(const m of sigLamps)m.instanceColor.needsUpdate=true;sigArrowL.instanceColor.needsUpdate=true}
}
function npcSignal(o,want){
  if(!sigOfNode)return want;const sg=sigOfNode[o.b];if(sg<0||sigOfNode[o.a]===sg)return want;
  const s=SIG[sg],dx=s.x-o.x,dz=s.z-o.z,dist=Math.hypot(dx,dz);
  if(dist<s.r-1)return want;
  const ux=(NX[o.b]-NX[o.a])/o.len,uz=(NZ[o.b]-NZ[o.a])/o.len;if(dx*ux+dz*uz<=0)return want;
  const grp=Math.abs(ux*s.ax+uz*s.az)>0.707?0:1,st=sigState(s,grp);
  if(st==='r'&&o.left&&sigArrow(s,grp))return want;
  if(st==='r'||(st==='y'&&dist>s.r+7))return Math.min(want,Math.max(0,(dist-s.r)*0.75));
  return want;
}
function playerSignals(kmh){
  if(!SIG.length)return;
  for(const s of SIG){
    if(Math.abs(s.x-P.x)>90||Math.abs(s.z-P.z)>90){s.inside=false;continue}
    const d=Math.hypot(s.x-P.x,s.z-P.z),ins=d<s.r-2.5;
    if(ins&&!s.inside&&kmh>12&&S.fines!==undefined){
      const fx=Math.sin(P.h),fz=Math.cos(P.h);
      if((s.x-P.x)*fx+(s.z-P.z)*fz>0||d<s.r-4){
        const pg=Math.abs(fx*s.ax+fz*s.az)>0.707?0:1,st=sigState(s,pg);
        if(st==='r'&&!sigArrow(s,pg)){addFine('red',300000,'Проезд на красный свет');penal(0.6,'Проезд на красный');policeReport('проезд на красный свет',130)}
      }
    }
    s.inside=ins;
  }
}
function flashScreen(){$('flash').style.transition='none';$('flash').style.opacity='0.85';requestAnimationFrame(()=>{$('flash').style.transition='';$('flash').style.opacity='0'})}

/*@include peds.js*/

// ---------------- traffic jams ----------------
const JAM=[];let jamNode=null,jamSegs=[],jamIn=-1;
function buildJams(){
  const ccx=(minX+maxX)/2,ccz=(minZ+maxZ)/2;
  const cand=SIG.map((s,i)=>({s,i,n:sigHeads.filter(h=>h.sig===i).length})).filter(c=>Math.hypot(c.s.x-ccx,c.s.z-ccz)<4200).sort((a,b)=>b.n-a.n);
  for(const c of cand){if(JAM.length>=10)break;if(JAM.some(j=>Math.hypot(j.x-c.s.x,j.z-c.s.z)<650))continue;
    const nr=nearestRoad(c.s.x,c.s.z,60);JAM.push({x:c.s.x,z:c.s.z,r:170,name:nr&&nr.road[1]?nr.road[1]:'перекрёсток'})}
  jamNode=new Uint8Array(NX.length);
  for(let i=0;i<NX.length;i++)for(const j of JAM)if(Math.abs(NX[i]-j.x)<j.r&&Math.abs(NZ[i]-j.z)<j.r&&Math.hypot(NX[i]-j.x,NZ[i]-j.z)<j.r){jamNode[i]=1;break}
  for(const s of rseg){const r=D.roads[s[4]];if(r[2]>2)continue;const mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2;for(const j of JAM)if(Math.hypot(mx-j.x,mz-j.z)<j.r){jamSegs.push(s);break}}
}
const JAM_N=Q.jam;let jamIdleT=0;
function jamInbound(j){
  if(j.inb)return j.inb;const out=[];
  for(let a=0;a<NX.length;a++){if(Math.abs(NX[a]-j.x)>j.r+40||Math.abs(NZ[a]-j.z)>j.r+40)continue;
    for(const e of ADJ[a]){const b=e[0];if(e[1]>1||!jamNode[b])continue;const da=Math.hypot(NX[a]-j.x,NZ[a]-j.z),db=Math.hypot(NX[b]-j.x,NZ[b]-j.z);if(db<da-1&&da<j.r+30&&db>12)out.push(e.concat([a]))}}
  return j.inb=out;
}
function spawnJamCar(o){
  let best=null,bd=650;for(const j of JAM){const d=Math.hypot(j.x-P.x,j.z-P.z);if(d<bd){bd=d;best=j}}
  if(!best){o.idle=true;o.m.visible=false;return}
  const inb=jamInbound(best);if(!inb.length){o.idle=true;o.m.visible=false;return}
  for(let t=0;t<12;t++){const e=inb[Math.floor(rnd()*inb.length)];
    Object.assign(o,{a:e[4],b:e[0],len:e[2]||1,cls:e[1],t:rnd()*(e[2]||1),v:1,stop:0,idle:false,zone:best});
    const p=npcPos(o);if(NPC.some(q=>q!==o&&!q.idle&&Math.hypot(q.x-p[0],q.z-p[1])<6))continue;
    o.x=p[0];o.z=p[1];o.h=p[2];o.nx=npcPick(o.a,o.b,o.bus?1:2);o.left=npcIsLeft(o.a,o.b,o.nx);o.m.visible=true;
    if(Math.hypot(o.x-P.x,o.z-P.z)<25)continue;return}
  o.idle=true;o.m.visible=false;
}
function jamAt(x,z){for(let i=0;i<JAM.length;i++){const j=JAM[i];if(Math.abs(x-j.x)<j.r&&Math.abs(z-j.z)<j.r&&Math.hypot(x-j.x,z-j.z)<j.r)return i}return -1}

// ---------------- police ----------------
const POSTS=[];let CHASE=null,policeCd=0;
const polTextTex=canvasTex(512,64,(x)=>{x.fillStyle='#1d4fa8';x.fillRect(0,0,512,64);x.fillStyle='#fff';x.font='bold 40px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('POLITSIYA',256,34)});
polTextTex.wrapS=polTextTex.wrapT=THREE.ClampToEdgeWrapping;
function dressPolice(g,sp){
  const Mo=g.userData.M,f=sp.f,G=Mo?{hwB:(z)=>Mo.hwAt(z)}:carGeometry(sp),hz=sp.len/2,y0=Mo?Mo.stripeY:f.r+f.ar+0.05,y1=Mo?Mo.stripeY+0.12:Math.min(y0+0.13,f.belt-0.06),roofY=Mo?Mo.roofY-0.03:f.roof;
  const stripeM=new THREE.MeshLambertMaterial({color:0x1d4fa8});
  for(const sg of[-1,1]){
    const M=30,pos=[],z0=-hz+0.28,z1=hz-0.3;
    for(let j=0;j<M;j++){const za=z0+(z1-z0)*j/M,zb=z0+(z1-z0)*(j+1)/M;const xa0=sg*(G.hwB(za,y0)+0.006),xa1=sg*(G.hwB(za,y1)+0.006),xb0=sg*(G.hwB(zb,y0)+0.006),xb1=sg*(G.hwB(zb,y1)+0.006);
      pos.push(xa0,y0,za,xb0,y0,zb,xb1,y1,zb,xa0,y0,za,xb1,y1,zb,xa1,y1,za)}
    const sgeo=new THREE.BufferGeometry();sgeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sgeo.computeVertexNormals();
    const sm=new THREE.Mesh(sgeo,new THREE.MeshLambertMaterial({color:0x1d4fa8,side:THREE.DoubleSide}));g.add(sm);
    const zt=(f.xa+(f.xb!=null?f.xb:f.xc))/2-0.1,txt=new THREE.Mesh(new THREE.PlaneGeometry(0.95,0.12),new THREE.MeshBasicMaterial({map:polTextTex}));
    txt.position.set(sg*(G.hwB(zt,(y0+y1)/2)+0.012),(y0+y1)/2,zt);txt.rotation.y=sg*Math.PI/2;g.add(txt);
  }
  const zr=(f.xrf+f.xrr)/2;
  const base=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.07,0.26),new THREE.MeshLambertMaterial({color:0x222426}));base.position.set(0,roofY+0.06,zr);g.add(base);
  const red=new THREE.MeshBasicMaterial({color:0x550000,toneMapped:false}),blue=new THREE.MeshBasicMaterial({color:0x001a55,toneMapped:false});
  const lb1=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.1,0.22),red);lb1.position.set(0.24,roofY+0.13,zr);g.add(lb1);
  const lb2=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.1,0.22),blue);lb2.position.set(-0.24,roofY+0.13,zr);g.add(lb2);
  g.userData.lights=[red,blue];g.userData.police=true;
}
function flashLights(m,on,t){const L=m.userData.lights;if(!L)return;const ph=Math.floor(t*7)%2;
  L[0].color.setHex(on&&ph===0?0xff2010:0x550000);L[1].color.setHex(on&&ph===1?0x2060ff:0x001a55)}
function buildOfficer(){
  const g=new THREE.Group(),uni=new THREE.MeshLambertMaterial({color:0x26457a}),dark=new THREE.MeshLambertMaterial({color:0x1a1f2b}),skin=new THREE.MeshLambertMaterial({color:0xc99a76}),vest=new THREE.MeshLambertMaterial({color:0xc8f03c});
  for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.06,0.82,8),dark);l.position.set(s*0.09,0.42,0);g.add(l);const a=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.04,0.58,7),uni);a.position.set(s*0.24,1.15,0);g.add(a)}
  const t=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.16,0.62,10),vest);t.scale.z=0.6;t.position.y=1.15;g.add(t);
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.105,12,9),skin);h.position.y=1.6;g.add(h);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.11,0.08,14),uni);cap.position.y=1.71;g.add(cap);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.015,0.1),dark);visor.position.set(0,1.67,0.12);g.add(visor);
  const baton=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.4,6),new THREE.MeshLambertMaterial({color:0xffffff}));baton.position.set(0.3,0.98,0.1);baton.rotation.x=0.5;g.add(baton);
  g.traverse(m=>{if(m.isMesh)m.castShadow=true});return g;
}
function buildPosts(){
  const cand=[];D.roads.forEach(r=>{if(r[2]<=1){const f=r[5];for(let i=0;i<f.length-2;i+=4)cand.push([f[i],f[i+1],f[i+2],f[i+3],r])}});
  cand.sort(()=>rnd()-0.5);const ccx=(minX+maxX)/2,ccz=(minZ+maxZ)/2;
  for(const c of cand){
    if(POSTS.length>=6)break;const L=Math.hypot(c[2]-c[0],c[3]-c[1]);if(L<8)continue;
    if(Math.hypot(c[0]-ccx,c[1]-ccz)>4500)continue;
    if(POSTS.some(p=>Math.hypot(p.x-c[0],p.z-c[1])<900))continue;
    if(SIG.some(s=>Math.hypot(s.x-c[0],s.z-c[1])<s.r+40)||radars.some(r=>Math.hypot(r.x-c[0],r.z-c[1])<150))continue;
    const ux=(c[2]-c[0])/L,uz=(c[3]-c[1])/L,w=c[4][0],o=w/2+1.1,px=c[0]-uz*o,pz=c[1]+ux*o;
    const m=buildCar(CAR_BY('lazur'),'#f4f4f2',{shadow:true});dressPolice(m,CAR_BY('lazur'));m.position.set(px,0.12,pz);m.rotation.y=Math.atan2(ux,uz);scene.add(m);linearizeObj(m);
    const off=buildOfficer();const ox=px-uz*1.4+ux*2.6,oz=pz+ux*1.4+uz*2.6;off.position.set(ox,0.12,oz);off.rotation.y=Math.atan2(uz,-ux);scene.add(off);linearizeObj(off);
    POSTS.push({x:px,z:pz,h:Math.atan2(ux,uz),m,off,busy:false,street:c[4][1]||''});
  }
}
function nearestPolice(maxD){
  let best=null,bd=maxD;
  for(const o of NPC){if(!o.police)continue;const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<bd){bd=d;best={kind:'npc',o,d}}}
  for(const p of POSTS){if(p.busy)continue;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<bd){bd=d;best={kind:'post',p,d}}}
  return best;
}
function policeReport(reason,range){
  if(CHASE||policeCd>0||!started)return;const u=nearestPolice(range||80);if(!u)return;
  let m,x,z,h;
  if(u.kind==='npc'){const o=u.o;o.chasing=true;m=o.m;x=o.x;z=o.z;h=o.h}else{const p=u.p;p.busy=true;m=p.m;x=p.x;z=p.z;h=p.h}
  CHASE={src:u,m,x,z,h,v:0,reason,path:null,rt:0,t:0,stopT:0,lostT:0};
  toast('Полиция: '+reason+'! Остановитесь у обочины',true);if(T.state==='ride')penal(0.8,'Пассажир нервничает: погоня');
  $('policeHud').hidden=false;
}
function endChase(caught){
  const c=CHASE;if(!c)return;CHASE=null;$('policeHud').hidden=true;siren(false);flashLights(c.m,false,0);policeCd=25;
  if(caught){addFine('police',500000,'Остановлены полицией: '+c.reason);toast('Инспектор выписал штраф. Можно ехать дальше')}
  else{addFine('evade',1000000,'Неподчинение требованию остановиться ('+c.reason+')');toast('Вы скрылись, но камеры записали номер',true)}
  if(c.src.kind==='npc'){const o=c.src.o;o.chasing=false;spawnNPC(o)}
  else{const p=c.src.p;p.busy=false;p.m.position.set(p.x,0.12,p.z);p.m.rotation.y=p.h}
}
function stepChase(dt,kmh){
  policeCd-=dt;const c=CHASE;if(!c)return;c.t+=dt;
  const dx=P.x-c.x,dz=P.z-c.z,dist=Math.hypot(dx,dz);
  c.rt-=dt;if(c.rt<=0){c.rt=0.8;const r=route(c.x,c.z,P.x,P.z);c.path=r?r.pts:null}
  let tx=P.x,tz=P.z;
  if(dist>28&&c.path){let acc=0;for(let i=1;i<c.path.length;i++){const p=c.path[i];const d=Math.hypot(p[0]-c.x,p[1]-c.z);if(d>9){tx=p[0];tz=p[1];break}}}
  const want=Math.atan2(tx-c.x,tz-c.z);let dh=want-c.h;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
  c.h+=Math.max(-2.6*dt,Math.min(2.6*dt,dh));
  const vt=dist>30?Math.min(34,Math.max(12,kmh/3.6+6)):Math.max(0,(dist-7)*1.4);
  c.v+=Math.max(-12*dt,Math.min(8*dt,vt-c.v))*(Math.abs(dh)>1.2?0.5:1);
  c.x+=Math.sin(c.h)*c.v*dt;c.z+=Math.cos(c.h)*c.v*dt;
  if(dist<4.8&&dist>0.01){const k=(4.8-dist)/dist;c.x-=dx*k;c.z-=dz*k;P.vx*=0.96;P.vz*=0.96}
  c.m.position.set(c.x,0.12,c.z);c.m.rotation.y=c.h;
  for(const w of c.m.userData.wheels)w.rotation.x+=c.v*dt/0.34;
  flashLights(c.m,true,c.t);siren(true,dist);
  // stop or escape
  const near=dist<22,slow=kmh<5;
  if(near&&slow)c.stopT+=dt;else c.stopT=Math.max(0,c.stopT-dt*0.5);
  if(dist>230)c.lostT+=dt;else c.lostT=Math.max(0,c.lostT-dt);
  $('phBar').style.width=Math.min(100,c.stopT/3*100)+'%';$('phEsc').style.width=Math.min(100,c.lostT/8*100)+'%';
  $('phMsg').textContent=near?(slow?'Инспектор подходит…':'Сбавьте скорость и остановитесь'):(dist>230?'Вы отрываетесь от погони':'Патруль догоняет · '+Math.round(dist)+' м');
  if(c.stopT>=3)endChase(true);else if(c.lostT>=8||c.t>100)endChase(false);
}
function policeWatch(kmh){
  if(CHASE||policeCd>0)return;
  if(kmh>P.limit+20){const u=nearestPolice(75);if(u)policeReport('превышение скорости '+Math.round(kmh)+' км/ч',75)}
}

// ---------------- player ----------------
const P={x:0,z:0,h:0,vx:0,vz:0,fwd:0,steer:0,nitro:1,offroad:false,limit:40,street:'',crashCd:0,shake:0,boost:false};
let carObj=null;
function spawnCar(){
  if(carObj)scene.remove(carObj);
  const sp=spec();carObj=buildCar(sp,S.color[sp.id]||COLORS[0],{sign:true,shadow:true,unique:true});scene.add(carObj);linearizeObj(carObj);
  carObj.userData.sign.visible=S.taxi;
  headlight.position.set(0,sp.f.nose,sp.len/2);carObj.add(headlight);carObj.add(headlight.target);
  cockpit=buildCockpit(sp);carObj.add(cockpit);setCockpitVisible(camMode===2);
  $('carName').textContent=sp.name;
}
const headlight=new THREE.SpotLight(0xfff1cc,0,90,0.55,0.5,1.2);headlight.target.position.set(0,0,30);
/*@include cockpit.js*/

function placeOnRoad(x,z){
  let nr=nearestRoad(x,z,200);
  if(!nr){let bd=1e18;for(const s of rseg){const r=segDist(x,z,s[0],s[1],s[2],s[3]);if(r[0]<bd){bd=r[0];nr={px:r[1],pz:r[2],s,road:D.roads[s[4]]}}}}
  const s=nr.s,L=Math.hypot(s[2]-s[0],s[3]-s[1])||1,ux=(s[2]-s[0])/L,uz=(s[3]-s[1])/L,o=nr.road[0]/4;
  P.h=Math.atan2(ux,uz);
  // right-hand lane: right vector = (-fz, fx)
  P.x=nr.px+(-uz)*o;P.z=nr.pz+ux*o;
  P.vx=P.vz=P.fwd=0;P.steer=0;
}

// ---------------- input ----------------
const keys={},tch={l:0,r:0,g:0,b:0,hb:0,n:0};
let paused=false,started=false;
addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')){if(e.code==='Escape')e.target.blur();return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  keys[e.code]=true;if(e.repeat||!started)return;
  switch(e.code){
    case 'KeyC':cycleCam();break;
    case 'KeyM':toggleMap();break;
    case 'KeyO':toggleSettings();break;
    case 'KeyJ':toggleCareer();break;
    case 'KeyG':toggleGarage();break;
    case 'KeyF':toggleFines();break;
    case 'KeyN':setNight(!night);break;
    case 'KeyR':placeOnRoad(P.x,P.z);toast('Вы снова на дороге');break;
    case 'KeyT':toggleTaxi();break;
    case 'Enter':if(T.state==='offer')acceptOffer();break;
    case 'KeyX':if(T.state==='offer')declineOffer();else if(T.state==='pickup'||T.state==='ride')cancelJob();break;
    case 'KeyH':horn(true);break;
    case 'Escape':if(!$('mapOv').hidden)toggleMap();if(!$('garage').hidden)toggleGarage();if(!$('finesOv').hidden)toggleFines();if(!$('setOv').hidden)toggleSettings();if(!$('careerOv').hidden)toggleCareer();break;
  }
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyH')horn(false)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
for(const [id,k] of [['tl','l'],['tr','r'],['tg','g'],['tbk','b'],['thb','hb'],['tn','n']]){
  const el=$(id);
  const on=e=>{e.preventDefault();tch[k]=1;el.classList.add('down');initAudio()},off=e=>{e.preventDefault();tch[k]=0;el.classList.remove('down')};
  el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);
}
const inp=()=>({
  up:keys.KeyW||keys.ArrowUp||tch.g,down:keys.KeyS||keys.ArrowDown||tch.b,
  left:keys.KeyA||keys.ArrowLeft||tch.l,right:keys.KeyD||keys.ArrowRight||tch.r,
  hb:keys.Space||tch.hb,nitro:keys.ShiftLeft||keys.ShiftRight||tch.n
});

// ---------------- physics ----------------
function stepPlayer(dt,I){
  const sp=spec();
  let fx=Math.sin(P.h),fz=Math.cos(P.h);
  let fwd=P.vx*fx+P.vz*fz,lat=P.vx*(-fz)+P.vz*fx;
  let vmax=sp.vmax/3.6,acc=sp.acc;
  if(P.offroad)vmax=Math.min(vmax,sp.offroad?24:12);
  P.boost=false;
  if(I.nitro&&I.up&&P.nitro>0.02){P.boost=true;acc*=1.8;vmax*=1.2;P.nitro=Math.max(0,P.nitro-dt*0.3)}
  else P.nitro=Math.min(1,P.nitro+dt*(Math.abs(lat)>3?0.15:0.04));
  if(I.up){if(fwd<-0.5)fwd+=12*dt;else fwd+=acc*Math.max(0,1-Math.pow(Math.max(0,fwd)/vmax,2))*dt}
  if(I.down){if(fwd>0.5)fwd-=12*dt;else fwd=Math.max(-7,fwd-4*dt)}
  if(!I.up&&!I.down)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),(0.5+Math.abs(fwd)*0.035)*dt);
  if(fwd>vmax)fwd-=(fwd-vmax)*Math.min(1,dt*1.5);
  if(I.hb)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),4.5*dt);
  const sIn=(I.left?1:0)-(I.right?1:0),maxS=0.62/(1+Math.abs(fwd)/13);
  P.steer+=(sIn*maxS-P.steer)*Math.min(1,dt*(sIn?4.5:7));
  let yaw=fwd/(sp.len*0.62)*Math.tan(P.steer);
  if(I.hb&&Math.abs(fwd)>5)yaw*=1.6;
  P.h+=yaw*dt;P.yaw=yaw;
  const grip=I.hb?1.1:(P.offroad?4:sp.grip);
  lat*=Math.exp(-grip*dt);
  fx=Math.sin(P.h);fz=Math.cos(P.h);
  P.vx=fx*fwd-fz*lat;P.vz=fz*fwd+fx*lat;
  P.fwd=fwd;P.lat=lat;
  const spd=Math.hypot(P.vx,P.vz),n=Math.max(1,Math.ceil(spd*dt/0.35)),h=dt/n;
  let hit=0;
  for(let i=0;i<n;i++){P.x+=P.vx*h;P.z+=P.vz*h;hit=Math.max(hit,collideBuildings())}
  return hit;
}
function collideBuildings(){
  const sp=spec(),fx=Math.sin(P.h),fz=Math.cos(P.h),r=sp.wid*0.55,off=sp.len*0.3;let hit=0;
  for(const k of[-1,0,1]){
    let cx=P.x+fx*off*k,cz=P.z+fz*off*k;
    const ci=Math.floor(cx/BC),cj=Math.floor(cz/BC);
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
      const a=bgrid.get(GK(i,j));if(!a)continue;
      for(const id of a){const s=bseg[id],q=segDist(cx,cz,s[0],s[1],s[2],s[3]);
        if(q[0]<r*r&&q[0]>1e-8){const d=Math.sqrt(q[0]),nx=(cx-q[1])/d,nz=(cz-q[2])/d,pen=r-d;
          P.x+=nx*pen;P.z+=nz*pen;cx+=nx*pen;cz+=nz*pen;
          const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=vn*nx*1.35;P.vz-=vn*nz*1.35;P.vx*=0.92;P.vz*=0.92;hit=Math.max(hit,-vn)}}}
    }
  }
  return hit;
}

// ---------------- traffic ----------------
const NPC=[];const NPC_N=Q.npc,POLICE_N=Q.police;
// street mix: lots of compact sedans and small hatches, some minivans, few big sedans/SUVs
const npcSpecs='matiz matiz matiz matiz uchqun uchqun uchqun lazur lazur lazur lazur lazur turon turon sardor sardor bahodir'.split(' ').map(CAR_BY);
const npcCols=['#e6e4de','#e6e4de','#e6e4de','#e6e4de','#e6e4de','#e2e1dc','#ecebe6','#c9cdd0','#b9bec2','#1d2226','#55595e','#2f4f7c','#d9cfb8','#8c1f28','#5b6b4a'];
function spawnNPC(o){
  // city buses: a few per quality level, only on the main roads
  const bus=o?!!o.bus:(NPC.filter(q=>q.bus).length<(Q.bus||0)&&NPC.length%7===1);
  const busOk=n=>!bus||ADJ[n].some(e=>e[1]<=1);
  let a=-1;
  for(let t=0;t<60;t++){const n=majorNodes[Math.floor(rnd()*majorNodes.length)];const d=Math.hypot(NX[n]-P.x,NZ[n]-P.z);if(d>90&&d<650&&busOk(n)){a=n;break}}
  if(JAM.length&&rnd()<0.6&&!bus){const js=JAM.filter(j=>{const d=Math.hypot(j.x-P.x,j.z-P.z);return d<750&&d>60});if(js.length){const j=js[Math.floor(rnd()*js.length)];for(let t=0;t<40;t++){const n=majorNodes[Math.floor(rnd()*majorNodes.length)];if(jamNode[n]&&Math.hypot(NX[n]-j.x,NZ[n]-j.z)<j.r&&Math.hypot(NX[n]-P.x,NZ[n]-P.z)>60){a=n;break}}}}
  if(a<0)a=majorNodes[Math.floor(rnd()*majorNodes.length)];
  let opts=ADJ[a].filter(e=>e[1]<=(bus?1:2));if(!opts.length)opts=ADJ[a].filter(e=>e[1]<=2);const e=opts[Math.floor(rnd()*opts.length)]||ADJ[a][0];if(!e)return null;
  if(!o){
    if(bus)o={sp:BUS_SPEC,bus:true,hl:6,wr:BUS_D.wr,police:false,m:buildBus({shadow:Q.npcShadow}),x:0,z:0,h:0,busT:15+rnd()*40};
    else{const pol=NPC.filter(q=>q.police).length<POLICE_N&&NPC.length%9===4;const sp=pol?CAR_BY('lazur'):npcSpecs[Math.floor(rnd()*npcSpecs.length)];o={sp,police:pol,m:buildCar(sp,pol?'#f4f4f2':npcCols[Math.floor(rnd()*npcCols.length)],{shadow:Q.npcShadow,lite:true}),x:0,z:0,h:0};if(pol)dressPolice(o.m,sp)}
    scene.add(o.m);linearizeObj(o.m)}
  Object.assign(o,{a,b:e[0],len:e[2],cls:e[1],t:0,v:6,stop:0});o.nx=npcPick(o.a,o.b,o.bus?1:2);o.left=npcIsLeft(o.a,o.b,o.nx);
  const p=npcPos(o);o.x=p[0];o.z=p[1];o.h=p[2];
  return o;
}
function npcPick(a,b,lim){
  lim=lim||2;const L=Math.hypot(NX[b]-NX[a],NZ[b]-NZ[a])||1,dx=(NX[b]-NX[a])/L,dz=(NZ[b]-NZ[a])/L;
  let c=ADJ[b].filter(e=>e[0]!==a&&e[1]<=lim);if(!c.length&&lim<2)c=ADJ[b].filter(e=>e[0]!==a&&e[1]<=2);if(!c.length)c=ADJ[b].filter(e=>e[0]!==a);
  let next=null,bs=-9;
  for(const e of c){const ex=(NX[e[0]]-NX[b])/(e[2]||1),ez=(NZ[e[0]]-NZ[b])/(e[2]||1);const s=ex*dx+ez*dz+rnd()*1.1;if(s>bs){bs=s;next=e}}
  return next||ADJ[b].find(e=>e[0]===a)||null;
}
function npcIsLeft(a,b,nx){if(!nx)return false;const L=Math.hypot(NX[b]-NX[a],NZ[b]-NZ[a])||1,dx=(NX[b]-NX[a])/L,dz=(NZ[b]-NZ[a])/L;
  const ex=(NX[nx[0]]-NX[b])/(nx[2]||1),ez=(NZ[nx[0]]-NZ[b])/(nx[2]||1);return ex*dz-ez*dx>0.5}
function npcPos(o){
  const ax=NX[o.a],az=NZ[o.a],bx=NX[o.b],bz=NZ[o.b],L=o.len||1,ux=(bx-ax)/L,uz=(bz-az)/L,k=Math.min(1,o.t/L),off=o.cls===0?3.6:o.cls===1?2.8:2.0;
  return[ax+(bx-ax)*k-uz*off,az+(bz-az)*k+ux*off,Math.atan2(ux,uz)];
}
function stepNPC(o,dt){
  if(o.chasing)return;
  if(o.idle){o.retry=(o.retry||0)-dt;if(o.retry<=0){o.retry=2;spawnJamCar(o)}return}
  let cruise=([15,12,9.5,7][o.cls]||8)*(o.bus?0.8:1);const inJam=jamNode&&(jamNode[o.a]||jamNode[o.b]);if(inJam)cruise*=0.2;let want=cruise;
  const fx=Math.sin(o.h),fz=Math.cos(o.h);
  const gap=inJam?5.2:6,ohl=o.hl||2.3;const chk=(x,z,rad,qh)=>{const g=gap+ohl+(qh||2.3)-4.6,dx=x-o.x,dz=z-o.z,f=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);if(f>0&&f<rad+g-gap&&l<2.6)want=Math.min(want,Math.max(0,(f-g)*0.8))};
  chk(P.x,P.z,18);for(const q of NPC)if(q!==o&&!q.chasing&&!q.idle)chk(q.x,q.z,14,q.hl);if(CHASE)chk(CHASE.x,CHASE.z,16);for(const pp of POSTS)if(!pp.busy)chk(pp.x,pp.z,12);
  for(const q of PED)if(q.mode==='cross'||q.mode==='wait'&&q.wt>0&&false)chk(q.x,q.z,16);
  if(o.stop>0){o.stop-=dt;want=0}
  // buses pull up for passengers now and then, mid-block
  if(o.bus&&!inJam){o.busT-=dt;if(o.busT<=0){o.busT=35+rnd()*50;if(o.len>60&&o.t>o.len*0.3&&o.t<o.len*0.7)o.stop=5+rnd()*4}}
  want=npcSignal(o,want);
  o.v+=Math.max(-9*dt,Math.min(3*dt,want-o.v));
  const tl=o.m.userData.tail;if(tl)tl.material=(want<o.v-0.3||o.v<0.5)?CM.tailBrake:CM.tail;
  o.t+=o.v*dt;
  let guard=0;
  while(o.t>=o.len&&guard++<5){
    o.t-=o.len;const a=o.a,b=o.b;
    const dx=(NX[b]-NX[a])/o.len,dz=(NZ[b]-NZ[a])/o.len;
    let next=o.nx&&ADJ[b].includes(o.nx)?o.nx:npcPick(a,b,o.bus?1:2);
    if(!next){spawnNPC(o);return}
    o.a=b;o.b=next[0];o.len=next[2]||1;o.cls=next[1];o.nx=npcPick(o.a,o.b,o.bus?1:2);o.left=npcIsLeft(o.a,o.b,o.nx);
  }
  const p=npcPos(o);const k=Math.min(1,dt*6);
  o.x+=(p[0]-o.x)*k;o.z+=(p[1]-o.z)*k;
  let dh=p[2]-o.h;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;o.h+=dh*Math.min(1,dt*5);
  o.m.position.set(o.x,0,o.z);o.m.rotation.y=o.h;
  for(const w of o.m.userData.wheels)w.rotation.x+=o.v*dt/(o.wr||0.34);
  if(o.jamCar){const z=o.zone;if(!z||Math.hypot(o.x-z.x,o.z-z.z)>z.r+35||Math.hypot(o.x-P.x,o.z-P.z)>700)spawnJamCar(o)}
  else if(Math.hypot(o.x-P.x,o.z-P.z)>800)spawnNPC(o);
}
function collideNPC(){
  let hit=0;
  for(const o of NPC){if(o.chasing||o.idle)continue;const fx=Math.sin(o.h),fz=Math.cos(o.h),R=o.bus?2.7:3.0;
    for(const k of(o.bus?[-4.2,-1.4,1.4,4.2]:[0])){const dx=P.x-o.x-fx*k,dz=P.z-o.z-fz*k,d=Math.hypot(dx,dz);
    if(d<R&&d>0.01){const nx=dx/d,nz=dz/d;P.x+=nx*(R-d);P.z+=nz*(R-d);
      const ofx=fx*o.v,ofz=fz*o.v;const rv=(P.vx-ofx)*nx+(P.vz-ofz)*nz;
      if(rv<0){P.vx-=rv*nx*1.3;P.vz-=rv*nz*1.3;hit=Math.max(hit,-rv)}o.stop=2.5;o.v*=0.3}}}
  return hit;
}

// ---------------- routing (A*) ----------------
let gArr=null,fArr=null,came=null,stamp=null,gen=0,closed=null;
function nearestNode(x,z){
  const nr=nearestRoad(x,z,300);
  if(nr){const s=nr.s;return Math.hypot(s[0]-x,s[1]-z)<Math.hypot(s[2]-x,s[3]-z)?nodeMap.get(s[0]+','+s[1]):nodeMap.get(s[2]+','+s[3])}
  let b=0,bd=1e18;for(let i=0;i<NX.length;i++){const d=(NX[i]-x)**2+(NZ[i]-z)**2;if(d<bd){bd=d;b=i}}return b;
}
function astar(s,t){
  const N=NX.length;
  if(!gArr){gArr=new Float64Array(N);fArr=new Float64Array(N);came=new Int32Array(N);stamp=new Int32Array(N);closed=new Int32Array(N)}
  gen++;const heap=[];
  const push=(n,f)=>{heap.push([f,n]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
  const H=n=>Math.hypot(NX[n]-NX[t],NZ[n]-NZ[t]);
  stamp[s]=gen;gArr[s]=0;came[s]=-1;push(s,H(s));
  let it=0;
  while(heap.length&&it++<60000){
    const [,n]=pop();if(closed[n]===gen)continue;closed[n]=gen;
    if(n===t){const path=[];let c=t;while(c!==-1){path.push(c);c=came[c]}return path.reverse()}
    for(const e of ADJ[n]){const m=e[0];
      const cost=e[2]*(e[1]===3?1.25:1)*(jamNode&&(jamNode[m]||jamNode[n])?2.6:1);
      const g=gArr[n]+cost;
      if(stamp[m]!==gen||g<gArr[m]){stamp[m]=gen;gArr[m]=g;came[m]=n;push(m,g+H(m))}}
  }
  return null;
}
function route(ax,az,bx,bz){
  const s=nearestNode(ax,az),t=nearestNode(bx,bz);if(s===undefined||t===undefined)return null;
  const p=astar(s,t);if(!p)return null;
  const pts=[[ax,az]];for(const n of p)pts.push([NX[n],NZ[n]]);pts.push([bx,bz]);
  let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  return{pts,len};
}

// ---------------- markers ----------------
function makeMarker(color){
  const g=new THREE.Group();
  const cyl=new THREE.Mesh(new THREE.CylinderGeometry(5,5,40,28,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.22,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  cyl.position.y=20;g.add(cyl);
  const ring=new THREE.Mesh(new THREE.RingGeometry(4.4,5,32),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:0.9}));
  ring.rotation.x=-Math.PI/2;ring.position.y=0.15;g.add(ring);
  g.visible=false;scene.add(g);return g;
}
const mkPick=makeMarker(0x23aeb0),mkDrop=makeMarker(0xecb35a),mkWay=makeMarker(0x4f8fe0);
const arrow=new THREE.Mesh((()=>{const c=new THREE.ConeGeometry(0.55,1.6,4);c.rotateX(Math.PI/2);return c})(),new THREE.MeshBasicMaterial({color:0x23aeb0,fog:false}));
arrow.visible=false;scene.add(arrow);

// ---------------- taxi ----------------
const NAMES=['Дилноза','Азиз','Шахноза','Бекзод','Нигора','Улугбек','Малика','Жасур','Гулчехра','Сардор','Феруза','Отабек','Камола','Рустам','Зарина','Шерзод'];
const T={state:'idle',timer:5,offer:null,job:null,rating:5,speedT:0,crashCd:0};
let way=null,curRoute=null,routeT=0;
function target(){if(T.state==='pickup')return T.job.pick;if(T.state==='ride'||T.state==='boarding')return T.job.drop;return way}
function makeOffer(){
  if(POI.length<4)return null;
  const d=p=>Math.hypot(p.x-P.x,p.z-P.z);
  let near=POI.filter(p=>d(p)>70&&d(p)<650);if(!near.length)near=POI.slice().sort((a,b)=>d(a)-d(b)).slice(0,8);
  const pick=near[Math.floor(rnd()*near.length)];
  let far=POI.filter(q=>{const k=Math.hypot(q.x-pick.x,q.z-pick.z);return k>700&&k<2800});if(!far.length)far=POI.filter(q=>q!==pick);
  const drop=far[Math.floor(rnd()*far.length)];
  const r=route(pick.x,pick.z,drop.x,drop.z);const dist=r?r.len:Math.hypot(drop.x-pick.x,drop.z-pick.z)*1.3;
  const type=pickJobType(),toPick=d(pick);
  const fare=Math.round((7000+dist/1000*8500)*spec().mult*JT[type].mul*fareBonus()/500)*500;
  return{pick,drop,dist,fare,type,limit:type==='urgent'?urgentLimit(dist,toPick):0,name:NAMES[Math.floor(rnd()*NAMES.length)],ttl:20,toPick};
}
const km=m=>m<995?Math.round(m/10)*10+' м':(m/1000).toFixed(1).replace('.',',')+' км';
function showOffer(){sfx('order');
  const o=T.offer;$('oName').textContent=o.name;$('oFrom').textContent=o.pick.name+' · '+km(o.toPick)+' от вас';
  $('oTo').textContent=o.drop.name;$('oDist').textContent=km(o.dist);$('oFare').textContent=fmt(o.fare);
  const t=JT[o.type];$('oType').textContent=t.tag;$('oType').hidden=!t.tag;$('oNote').textContent=o.type==='urgent'?'Успеть за '+mmss(o.limit)+'. '+t.note:(t.note||'');$('oNote').hidden=!t.note;
  $('offer').className='glass'+(o.type!=='std'?' jt-'+o.type:'');$('offer').hidden=false;
}
function acceptOffer(){T.job=T.offer;T.offer=null;$('offer').hidden=true;T.state='pickup';T.rating=5;routeT=0;if(T.job.type==='urgent')T.job.left=T.job.limit;toast('Заказ принят. Едем за пассажиром'+(T.job.type==='urgent'?' · на всё '+mmss(T.job.limit):''));}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function declineOffer(){T.offer=null;$('offer').hidden=true;T.state='idle';T.timer=6}
function cancelJob(){T.job=null;T.state='idle';T.timer=8;toast('Заказ отменён',true);routeT=0}
function toggleTaxi(){
  S.taxi=!S.taxi;save();$('bTaxi').classList.toggle('on',S.taxi);if(carObj)carObj.userData.sign.visible=S.taxi;
  if(!S.taxi){if(T.state==='offer')declineOffer();else if(T.state!=='idle')cancelJob();toast('Вы не на линии. Свободная езда')}
  else{T.timer=3;toast('Вы на линии. Ждите заказ')}
}
function penal(v,msg){if(T.state!=='ride')return;if(T.job.type==='vip')v*=2;T.rating=Math.max(1,T.rating-v);toast(msg+' · ★'+T.rating.toFixed(1),true)}
function stepTaxi(dt,kmh){
  T.crashCd-=dt;
  if(!S.taxi)return;
  const d=p=>Math.hypot(p.x-P.x,p.z-P.z);
  if(T.state==='idle'){T.timer-=dt;if(T.timer<=0){T.offer=makeOffer();if(T.offer){T.state='offer';showOffer()}else T.timer=5}}
  else if(T.state==='offer'){T.offer.ttl-=dt;$('offerBar').style.width=(T.offer.ttl/20*100)+'%';if(T.offer.ttl<=0)declineOffer()}
  if(T.job&&T.job.type==='urgent'&&T.state!=='offer'){const w=T.job.left>0;T.job.left-=dt;if(w&&T.job.left<=0){T.job.late=true;toast('Опаздываем! Оплата будет меньше',true)}}
  if(T.state==='pickup'){if(d(T.job.pick)<10&&kmh<6){const bag=T.job.type==='bag';T.state='boarding';T.timer=bag?4:1.6;sfx('door');toast(bag?T.job.name+' грузит вещи в багажник…':T.job.name+' садится в машину…')}}
  else if(T.state==='boarding'){T.timer-=dt;if(T.timer<=0){T.state='ride';T.t0=performance.now();routeT=0;toast('Едем: '+T.job.drop.name)}}
  else if(T.state==='ride'){
    if(kmh>P.limit+(T.job.type==='care'?5:20)){T.speedT+=dt;if(T.speedT>3){T.speedT=0;penal(0.3,'Пассажиру страшно: слишком быстро')}}
    if(d(T.job.drop)<10&&kmh<6){
      const j=T.job;if(j.late)T.rating=Math.max(1,T.rating-1);
      const r=T.rating,tip=j.late?0:r>=4.8?0.2:r>=4?0.1:0,pay=Math.round(j.fare*(r<2.5?0.5:1)*(j.late?0.6:1)/500)*500,tipS=Math.round(j.fare*tip/500)*500;
      sfx('door');setTimeout(()=>sfx('cash'),350);S.money+=pay+tipS;S.trips++;S.ratingSum+=r;S.ratingN++;
      const xp=careerTrip(j,r,pay+tipS);save();
      toast('+'+fmt(pay)+(tipS?' и чаевые '+fmt(tipS):'')+' · ★'+r.toFixed(1)+' · +'+xp+' опыта'+(j.late?' · опоздание':''),!!j.late,!j.late);
      const avg=S.ratingN?S.ratingSum/S.ratingN:5;
      T.job=null;T.state='idle';T.timer=avg<3.5?12:avg<4.2?7:4;routeT=0;
    }
  }
}
function onCrash(v){
  P.shake=Math.min(1,v/10);sfxThump(v);if(v>5)policeReport('ДТП',70);
  if(T.state==='ride'&&T.crashCd<=0){T.crashCd=1.2;const k=T.job.type==='bag'||T.job.type==='care'?2:1;penal((v>8?0.8:0.4)*k,T.job.type==='bag'?'Удар! Вещи в багажнике':'Удар!')}
}

/*@include career.js*/

// ---------------- radar ----------------
function stepRadars(dt,kmh){
  for(const r of radars){r.cd-=dt;if(r.cd>0)continue;
    if(Math.hypot(r.x-P.x,r.z-P.z)<24&&kmh>r.limit+10&&Math.abs(Math.sin(P.h)*r.ux+Math.cos(P.h)*r.uz)>0.5){
      const over=kmh-r.limit,amt=over<=20?150000:over<=40?450000:900000;r.cd=8;
      addFine('speed',amt,'Радар: '+Math.round(kmh)+' км/ч при ограничении '+r.limit);
      penal(0.5,'Штраф с радара');
    }
  }
}

// ---------------- day / night ----------------
let night=false;
function setNight(v){
  night=v;
  if(v){hemi.color.set(0x6f86b8);hemi.groundColor.set(0x2a2a38);hemi.intensity=0.35;sun.color.set(0x9fb0e0);sun.intensity=0.18;
    scene.fog.color.set(0x111d33);paintSky(0x050b1c,0x1b2a48);bldMat.emissive.set(0xc8c8c8);headlight.intensity=2.2;if(lampHeadM)lampHeadM.color.set(0xffe2a8);if(lampPool)lampPool.visible=true;}
  else{hemi.color.set(0xd6ebff);hemi.groundColor.set(0xb39a6c);hemi.intensity=0.6;sun.color.set(0xfff0d4);sun.intensity=1.5;
    scene.fog.color.set(0xe8dcc2);paintSky(0x4b93d6,0xeadfc6);bldMat.emissive.set(0x000000);headlight.intensity=0;if(lampHeadM)lampHeadM.color.set(0xd9dde0);if(lampPool)lampPool.visible=false;}
  for(const c of[hemi.color,hemi.groundColor,sun.color,scene.fog.color])c.convertSRGBToLinear();
  CM.head.emissiveIntensity=v?2.2:0.04;CM.lens.emissiveIntensity=v?2.2:0.04;CM.tail.emissiveIntensity=v?0.9:0.25;
  for(const m of envMats){m.envMap=v?envNight:envDay;if(m.isMeshPhysicalMaterial)m.envMapIntensity=v?0.5:(m.userData.envI||1);m.needsUpdate=true}
  busNight(v);
}

// ---------------- audio ----------------
// Engine: harmonic-rich periodic wave (firing frequency from rpm) + sub rumble + filtered intake noise, soft drive, all into a compressor.
let AC=null,eng=null,hornN=null,MASTER=null,SFX=null,NOISE=null,amb=null;
const ENGINE_TONE={matiz:{cyl:3,cut:0.85,sub:0.45,grit:0.65,vol:0.85},bahodir:{cyl:8,cut:1.3,sub:0.9,grit:0.55,vol:1.25},turon:{cyl:4,cut:1.05,sub:0.6,grit:0.4,vol:1},uchqun:{cyl:4,cut:0.9,sub:0.5,grit:0.6,vol:0.9},lazur:{cyl:4,cut:1,sub:0.55,grit:0.5,vol:1},sardor:{cyl:4,cut:1.15,sub:0.6,grit:0.35,vol:1},tuya:{cyl:4,cut:0.75,sub:0.8,grit:0.7,vol:1.1},bars:{cyl:6,cut:1.35,sub:0.45,grit:0.4,vol:1.05}};
function noiseBuf(sec,brown){const b=AC.createBuffer(1,AC.sampleRate*sec,AC.sampleRate),d=b.getChannelData(0);let last=0;
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){last=(last+0.02*w)/1.02;d[i]=last*3.5}else d[i]=w}return b}
function loopNoise(buf){const s=AC.createBufferSource();s.buffer=buf;s.loop=true;s.start(0,Math.random()*buf.duration);return s}
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.attack.value=0.005;comp.release.value=0.2;
  MASTER=AC.createGain();MASTER.gain.value=S.muted?0:0.9;MASTER.connect(comp);comp.connect(AC.destination);
  SFX=AC.createGain();SFX.gain.value=1;SFX.connect(MASTER);
  NOISE=noiseBuf(3,false);const BROWN=noiseBuf(4,true);
  // engine harmonic wave: strong 1st-4th orders, uneven firing gives the growl
  const N=24,re=new Float32Array(N),im=new Float32Array(N);
  for(let k=1;k<N;k++){im[k]=(1/Math.pow(k,1.1))*(k%2?1:0.65)*(k===2?1.4:1)*(k===4?1.2:1)}
  const wave=AC.createPeriodicWave(re,im);
  const o1=AC.createOscillator(),o2=AC.createOscillator(),sub=AC.createOscillator();o1.setPeriodicWave(wave);o2.setPeriodicWave(wave);sub.type='sine';
  o2.detune.value=9;
  const shaper=AC.createWaveShaper();{const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*2.2)}shaper.curve=c;shaper.oversample='2x'}
  const pre=AC.createGain();pre.gain.value=0.5;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.Q.value=0.9;lp.frequency.value=600;
  const body=AC.createBiquadFilter();body.type='peaking';body.frequency.value=180;body.gain.value=5;body.Q.value=1;
  const subG=AC.createGain();subG.gain.value=0.4;
  const intake=loopNoise(NOISE),ib=AC.createBiquadFilter();ib.type='bandpass';ib.Q.value=2.5;ib.frequency.value=400;const ig=AC.createGain();ig.gain.value=0;
  const eg=AC.createGain();eg.gain.value=0;
  o1.connect(pre);o2.connect(pre);pre.connect(shaper);shaper.connect(lp);lp.connect(body);body.connect(eg);
  sub.connect(subG);subG.connect(eg);intake.connect(ib);ib.connect(ig);ig.connect(eg);eg.connect(MASTER);
  o1.start();o2.start();sub.start();
  // tyres, wind, passing traffic
  const tyre=loopNoise(NOISE),tb=AC.createBiquadFilter();tb.type='bandpass';tb.frequency.value=1900;tb.Q.value=6;const tg=AC.createGain();tg.gain.value=0;
  const trem=AC.createOscillator();trem.frequency.value=23;const tremG=AC.createGain();tremG.gain.value=0;trem.connect(tremG);tremG.connect(tg.gain);trem.start();
  tyre.connect(tb);tb.connect(tg);tg.connect(MASTER);
  const wind=loopNoise(NOISE),wl=AC.createBiquadFilter();wl.type='lowpass';wl.frequency.value=700;const wg=AC.createGain();wg.gain.value=0;wind.connect(wl);wl.connect(wg);wg.connect(MASTER);
  const pass=loopNoise(NOISE),pb=AC.createBiquadFilter();pb.type='bandpass';pb.frequency.value=500;pb.Q.value=0.8;const pg=AC.createGain();pg.gain.value=0;pass.connect(pb);pb.connect(pg);pg.connect(MASTER);
  const nit=loopNoise(NOISE),nh=AC.createBiquadFilter();nh.type='highpass';nh.frequency.value=2500;const ng=AC.createGain();ng.gain.value=0;nit.connect(nh);nh.connect(ng);ng.connect(MASTER);
  eng={o1,o2,sub,lp,ig,ib,eg,subG,tg,tb,tremG,wg,wl,pg,pb,ng,rpm:850,gear:1,shiftT:0};
  // city ambience: distant traffic rumble
  const hum=loopNoise(BROWN),hl=AC.createBiquadFilter();hl.type='lowpass';hl.frequency.value=320;const hg=AC.createGain();hg.gain.value=0.05;hum.connect(hl);hl.connect(hg);hg.connect(MASTER);
  amb={hg,birdT:2,cricketT:1};
}
function setMute(m){if(MASTER)MASTER.gain.setTargetAtTime(m?0:0.9,AC.currentTime,0.05)}
function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function tone(freq,type,t,dur,peak,dest,glide){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(glide)o.frequency.exponentialRampToValueAtTime(glide,t+dur);
  env(g,t,0.008,peak,dur);o.connect(g);g.connect(dest||SFX);o.start(t);o.stop(t+dur+0.05)}
function noiseHit(t,dur,peak,ftype,freq,q){const s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type=ftype;f.frequency.value=freq;f.Q.value=q||1;const g=AC.createGain();env(g,t,0.004,peak,dur);
  s.connect(f);f.connect(g);g.connect(SFX);s.start(t,Math.random());s.stop(t+dur+0.05)}
function sfx(name){
  if(!AC||S.muted)return;const t=AC.currentTime;
  if(name==='order'){tone(988,'sine',t,0.35,0.16);tone(1319,'sine',t+0.14,0.5,0.14)}
  else if(name==='door'){noiseHit(t,0.12,0.5,'lowpass',380);tone(110,'sine',t,0.12,0.3,null,60)}
  else if(name==='cash'){[1568,2093,2637].forEach((f,i)=>tone(f,'triangle',t+i*0.07,0.25,0.12));noiseHit(t+0.2,0.25,0.12,'highpass',6000)}
  else if(name==='fine'){tone(660,'square',t,0.16,0.07);tone(494,'square',t+0.18,0.24,0.07)}
  else if(name==='click'){tone(1800,'sine',t,0.04,0.05)}
}
let sirenN=null;
function siren(on,dist){
  if(!AC||S.muted){if(sirenN&&!on)sirenN=null;return}
  if(on&&!sirenN){const o=AC.createOscillator(),lfo=AC.createOscillator(),lg=AC.createGain(),bp=AC.createBiquadFilter(),g=AC.createGain();
    o.type='sawtooth';o.frequency.value=900;lfo.type='sine';lfo.frequency.value=0.45;lg.gain.value=380;lfo.connect(lg);lg.connect(o.frequency);
    bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=0.8;g.gain.value=0;o.connect(bp);bp.connect(g);g.connect(SFX);o.start();lfo.start();sirenN={o,lfo,g}}
  if(sirenN){if(on)sirenN.g.gain.setTargetAtTime(Math.max(0.01,0.13*(1-Math.min(1,(dist||0)/260))),AC.currentTime,0.1);
    else{const n=sirenN;n.g.gain.setTargetAtTime(0,AC.currentTime,0.1);n.o.stop(AC.currentTime+0.4);n.lfo.stop(AC.currentTime+0.4);sirenN=null}}
}
function beep(freq,dur,vol){if(!AC||S.muted)return;tone(freq,'sine',AC.currentTime,dur,vol||0.06)}
function horn(on){
  if(!AC||S.muted)return;
  if(on&&!hornN){const t=AC.currentTime,g=AC.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.16,t+0.03);
    const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=0.7;const ws=AC.createWaveShaper();{const c=new Float32Array(256);for(let i=0;i<256;i++){const x=i/255*2-1;c[i]=Math.tanh(x*3)}ws.curve=c}
    const a=AC.createOscillator(),b=AC.createOscillator();a.type=b.type='sawtooth';a.frequency.value=415;b.frequency.value=523;
    a.connect(ws);b.connect(ws);ws.connect(bp);bp.connect(g);g.connect(SFX);a.start();b.start();hornN={a,b,g}}
  if(!on&&hornN){const t=AC.currentTime;hornN.g.gain.setTargetAtTime(0.0001,t,0.03);hornN.a.stop(t+0.15);hornN.b.stop(t+0.15);hornN=null}
}
function sfxThump(v){
  if(!AC||S.muted||v<2)return;const t=AC.currentTime,k=Math.min(1,v/14);
  noiseHit(t,0.35,0.25+k*0.5,'lowpass',900);tone(130,'sine',t,0.3,0.4*k+0.1,null,38);
  if(v>7){noiseHit(t+0.03,0.5,0.15*k,'highpass',3500);for(let i=0;i<4;i++)tone(2400+Math.random()*2500,'triangle',t+0.05+Math.random()*0.25,0.08,0.03*k)}
}
function engineSound(kmh,thr,dt){
  if(!eng)return;
  const sp=spec(),tn=ENGINE_TONE[sp.id]||ENGINE_TONE.lazur,band=sp.vmax/5;
  let gear=Math.min(5,Math.floor(kmh/band)+1),frac=Math.min(1,(kmh-(gear-1)*band)/band);
  if(gear!==eng.gear){eng.shiftT=0.22;eng.gear=gear}
  if(eng.shiftT>0)eng.shiftT-=dt||0.016;
  const rev=P.fwd<-0.3?Math.min(1,Math.abs(P.fwd)/7):frac;
  let target=kmh<1.5?(thr?2600:850):(1300+rev*(sp.id==='bars'?5600:4700));
  if(eng.shiftT>0)target*=0.72;
  eng.rpm+=(target-eng.rpm)*Math.min(1,(dt||0.016)*(thr?6:4));
  const rpm=eng.rpm,f0=rpm/60*tn.cyl/2,t=AC.currentTime,load=thr?1:0.25;
  $('gearN').textContent=P.fwd<-0.3?'R':kmh<1?'N':String(gear);
  eng.o1.frequency.setTargetAtTime(f0,t,0.03);eng.o2.frequency.setTargetAtTime(f0,t,0.03);eng.sub.frequency.setTargetAtTime(f0/2,t,0.03);
  eng.lp.frequency.setTargetAtTime((350+rpm*0.32*tn.cut)*(0.55+load*0.6)+(P.boost?900:0),t,0.06);
  eng.ib.frequency.setTargetAtTime(f0*3,t,0.05);eng.ig.gain.setTargetAtTime(tn.grit*(0.02+load*0.05)*(rpm/4000),t,0.08);
  eng.subG.gain.setTargetAtTime(tn.sub*0.5,t,0.1);
  const silent=paused;
  eng.eg.gain.setTargetAtTime(silent?0:tn.vol*(0.12+load*0.16+rpm/7000*0.12),t,0.08);
  // tyres: lateral slip, handbrake, hard braking
  const slip=Math.abs(P.lat||0),brk=(inp().down&&P.fwd>8)?0.5:0,sq=silent?0:Math.min(1,Math.max(0,(slip-2.2)/5)+brk*Math.min(1,kmh/60));
  eng.tg.gain.setTargetAtTime(sq*0.09,t,0.05);eng.tremG.gain.setTargetAtTime(sq*0.03,t,0.05);eng.tb.frequency.setTargetAtTime(1500+slip*80,t,0.1);
  // wind
  const w=silent?0:Math.min(1,kmh/150);eng.wg.gain.setTargetAtTime(w*w*0.12,t,0.2);eng.wl.frequency.setTargetAtTime(400+kmh*6,t,0.2);
  // passing cars
  let pass=0;for(const o of NPC){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<30)pass=Math.max(pass,(1-d/30)*Math.min(1,(o.v+kmh/3.6)/20))}
  eng.pg.gain.setTargetAtTime(silent?0:pass*0.08,t,0.1);
  eng.ng.gain.setTargetAtTime(P.boost&&!silent?0.05:0,t,0.08);
  // ambience: birds by day, crickets at night
  if(amb&&!silent){amb.hg.gain.setTargetAtTime(night?0.025:0.045,t,0.5);
    amb.birdT-=dt||0.016;if(!night&&amb.birdT<=0){amb.birdT=2+Math.random()*6;const b=2600+Math.random()*1800,n=2+Math.floor(Math.random()*4);for(let i=0;i<n;i++)tone(b+Math.random()*400,'sine',t+i*0.11,0.08,0.012,null,b*1.25)}
    amb.cricketT-=dt||0.016;if(night&&amb.cricketT<=0){amb.cricketT=0.7+Math.random()*1.2;for(let i=0;i<3;i++)tone(4300+Math.random()*200,'sine',t+i*0.06,0.035,0.008)}}
}

// ---------------- HUD ----------------
function toast(msg,bad,good){
  const el=document.createElement('div');el.className='toast'+(bad?' bad':'')+(good?' good':'');el.textContent=msg;
  const box=$('toasts');box.prepend(el);while(box.children.length>3)box.lastChild.remove();setTimeout(()=>el.remove(),3800);
}
function hudSlow(kmh){
  $('money').textContent=fmt(S.money);$('money').classList.toggle('neg',S.money<0);
  const up=unpaid();$('rating').textContent='★ '+(S.ratingN?(S.ratingSum/S.ratingN).toFixed(2):'—')+' · поездок '+S.trips+(up.length?' · штрафов к оплате: '+up.length:'');
  $('limit').classList.toggle('over',kmh>P.limit+5);autoChargeFines();
  $('street').textContent=(P.offroad?'Бездорожье':(P.street||'Безымянная улица'));
  $('limit').textContent=P.limit;
  const tg=target(),rem=curRoute?curRoute.len:tg?Math.hypot(tg.x-P.x,tg.z-P.z):0;
  let m='';
  const urg=T.job&&T.job.type==='urgent'?' · <span class="'+(T.job.left<=0?'late':T.job.left<30?'warn':'')+'">⏱ '+(T.job.left<=0?'опоздание':mmss(T.job.left))+'</span>':'';
  const tag=T.job&&JT[T.job.type].tag?'<i class="jtag">'+JT[T.job.type].tag+'</i> ':'';
  if(T.state==='pickup')m=tag+'Заберите <b>'+T.job.name+'</b> у «'+esc(T.job.pick.name)+'» · '+km(rem)+urg;
  else if(T.state==='boarding')m='Пассажир садится…';
  else if(T.state==='ride')m=tag+'Везите в «<b>'+esc(T.job.drop.name)+'</b>» · '+km(rem)+' · ★'+T.rating.toFixed(1)+urg;
  else if(way)m='Метка GPS · '+km(rem);
  else if(S.taxi&&T.state==='idle')m='На линии. Ищем заказ…';
  $('mission').innerHTML=m;
}
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

// ---------------- minimap ----------------
let mapC=null,MS=0.28;const RCOLS=['#ffd27e','#f5b864','#d99b58','#6f6450'];
function buildMapCanvas(){
  minX-=50;minZ-=50;maxX+=50;maxZ+=50;
  mapC=document.createElement('canvas');mapC.width=Math.ceil((maxX-minX)*MS);mapC.height=Math.ceil((maxZ-minZ)*MS);
  const x=mapC.getContext('2d');x.fillStyle='#10162a';x.fillRect(0,0,mapC.width,mapC.height);
  const poly=(f,c)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<f.length;i+=2){const X=(f[i]-minX)*MS,Y=(f[i+1]-minZ)*MS;i?x.lineTo(X,Y):x.moveTo(X,Y)}x.closePath();x.fill()};
  for(const f of D.parks)poly(f,'#173022');for(const f of D.water)poly(f,'#173a5c');
  x.strokeStyle='#1d4a72';x.lineWidth=5*MS;for(const f of D.canals){x.beginPath();for(let i=0;i<f.length;i+=2){const X=(f[i]-minX)*MS,Y=(f[i+1]-minZ)*MS;i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()}
  for(const b of D.blds)poly(b.slice(1),b[0]>=10?'#3a4870':'#2b3654');
  x.lineCap=x.lineJoin='round';
  const path=f=>{x.beginPath();for(let i=0;i<f.length;i+=2){const X=(f[i]-minX)*MS,Y=(f[i+1]-minZ)*MS;i?x.lineTo(X,Y):x.moveTo(X,Y)}};
  for(const r of D.roads){if(r[2]>2)continue;x.strokeStyle='rgba(255,165,70,0.13)';x.lineWidth=Math.max(5,r[0]*MS*5);path(r[5]);x.stroke()}
  for(const cls of[3,2,1,0])for(const r of D.roads){if(r[2]!==cls)continue;const f=r[5];
    x.strokeStyle=RCOLS[cls];x.lineWidth=Math.max(cls===3?0.9:1.4,r[0]*MS*(cls===3?1.1:1.6));
    x.beginPath();for(let i=0;i<f.length;i+=2){const X=(f[i]-minX)*MS,Y=(f[i+1]-minZ)*MS;i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()}
}
const mini=$('mini'),mctx=mini.getContext('2d');
function drawMarkers(c,toX,toY,sz){
  const dot=(p,col)=>{if(!p)return;c.fillStyle=col;c.strokeStyle='#0c191e';c.lineWidth=2;c.beginPath();c.arc(toX(p.x),toY(p.z),sz,0,7);c.fill();c.stroke()};
  if(curRoute){c.strokeStyle='#23e0d9';c.lineWidth=sz*0.8;c.lineCap=c.lineJoin='round';c.beginPath();curRoute.pts.forEach((p,i)=>i?c.lineTo(toX(p[0]),toY(p[1])):c.moveTo(toX(p[0]),toY(p[1])));c.stroke()}
  if(T.state==='pickup')dot(T.job.pick,'#23aeb0');
  if(T.state==='pickup'||T.state==='ride'||T.state==='boarding')dot(T.job.drop,'#ecb35a');
  dot(way,'#4f8fe0');
}
function drawMini(){
  const W=mini.width,Hh=mini.height,c=mctx,z=isTouch?2.4:3.2,R=W/2;
  c.save();c.clearRect(0,0,W,Hh);c.beginPath();c.arc(R,R,R,0,7);c.clip();c.fillStyle='#10162a';c.fillRect(0,0,W,Hh);
  c.translate(R,R);c.rotate(P.h-Math.PI);c.scale(z,z);
  const px=(P.x-minX)*MS,pz=(P.z-minZ)*MS,span=R/z*1.5;
  const sx=Math.max(0,px-span),sy=Math.max(0,pz-span),ex=Math.min(mapC.width,px+span),ey=Math.min(mapC.height,pz+span);
  if(ex>sx&&ey>sy)c.drawImage(mapC,sx,sy,ex-sx,ey-sy,sx-px,sy-pz,ex-sx,ey-sy);
  drawMarkers(c,x=>(x-P.x)*MS,y=>(y-P.z)*MS,6/z*2);
  c.restore();
  // traffic lights near you (colour = signal for your direction) and radars
  const th=P.h-Math.PI,ct=Math.cos(th),st2=Math.sin(th),k=MS*z,mXY=(x,y)=>{const a=(x-P.x)*k,b=(y-P.z)*k;return[R+a*ct-b*st2,R+a*st2+b*ct]};
  const fx=Math.sin(P.h),fz=Math.cos(P.h);
  c.save();c.beginPath();c.arc(R,R,R-2,0,7);c.clip();
  for(const sg of SIG){if(Math.abs(sg.x-P.x)>170||Math.abs(sg.z-P.z)>170)continue;const [X,Y]=mXY(sg.x,sg.z);const stt=sigState(sg,Math.abs(fx*sg.ax+fz*sg.az)>0.707?0:1);
    c.fillStyle='#05080f';c.beginPath();c.arc(X,Y,9,0,7);c.fill();c.fillStyle=SCOL[stt];c.beginPath();c.arc(X,Y,6.5,0,7);c.fill()}
  c.lineCap='round';for(const sg of jamSegs){if(Math.abs(sg[0]-P.x)>220||Math.abs(sg[1]-P.z)>220)continue;const a=mXY(sg[0],sg[1]),b=mXY(sg[2],sg[3]);c.strokeStyle='rgba(255,64,48,.85)';c.lineWidth=7;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
  for(const o of NPC){if(!o.police||o.chasing||Math.abs(o.x-P.x)>200||Math.abs(o.z-P.z)>200)continue;const [X,Y]=mXY(o.x,o.z);c.fillStyle='#3f7bff';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(X,Y,7,0,7);c.fill();c.stroke()}
  for(const p of POSTS){if(p.busy||Math.abs(p.x-P.x)>200||Math.abs(p.z-P.z)>200)continue;const [X,Y]=mXY(p.x,p.z);c.fillStyle='#1d4fa8';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(X,Y,9,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.font='bold 11px Manrope,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('П',X,Y)}
  if(CHASE){const [X,Y]=mXY(CHASE.x,CHASE.z);c.fillStyle=Math.floor(performance.now()/180)%2?'#ff2a1a':'#2f6bff';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(X,Y,9,0,7);c.fill();c.stroke()}
  for(const r of radars){if(Math.abs(r.x-P.x)>180||Math.abs(r.z-P.z)>180)continue;const [X,Y]=mXY(r.x,r.z);c.save();c.translate(X,Y);c.scale(1.5,1.5);drawRadarIcon(c,0,0,r.limit,true);c.restore()}
  c.restore();
  // player arrow
  c.fillStyle='#fff';c.strokeStyle='#0c191e';c.lineWidth=3;c.beginPath();c.moveTo(R,R-16);c.lineTo(R+11,R+12);c.lineTo(R,R+6);c.lineTo(R-11,R+12);c.closePath();c.fill();c.stroke();
  // north
  const a=P.h-Math.PI,nx=-Math.sin(a)*(R-18),ny=-Math.cos(a)*(R-18);
  c.fillStyle='#ecd19b';c.font='bold 22px Manrope,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('С',R+nx,R+ny);
}
// big map: whole city, live layers, hover info, search
const big=$('bigmap'),bctx=big.getContext('2d');
const MV={x:0,z:0,s:0.1,init:false,hover:null,tipX:0,tipY:0};let bigQueued=false,mapOpen=false,mapT=0;
const ML={sig:true,radar:true,poi:true,cars:true,jam:true,police:true};
const SCOL={g:'#2ee87a',y:'#ffc42e',r:'#ff4a3a'},SNAME={g:'зелёный',y:'жёлтый',r:'красный'};
function fitCity(){const W=innerWidth,H=innerHeight;MV.x=(minX+maxX)/2;MV.z=(minZ+maxZ)/2;MV.s=Math.min(W/(maxX-minX),(H-90)/(maxZ-minZ))*0.96;if(H>W)MV.s=Math.max(MV.s,(H*0.5)/(maxZ-minZ));MV.init=true}
function minS(){return Math.min(innerWidth/(maxX-minX),innerHeight/(maxZ-minZ))*0.5}
function reqBig(){if(bigQueued)return;bigQueued=true;requestAnimationFrame(()=>{bigQueued=false;drawBig()})}
function sigRemain(s,grp){return Math.max(1,Math.ceil(sigPhase(s,grp)[1]))}
function mapPath(c,f,toX,toY){c.beginPath();for(let i=0;i<f.length;i+=2)i?c.lineTo(toX(f[i]),toY(f[i+1])):c.moveTo(toX(f[i]),toY(f[i+1]))}
function drawRadarIcon(c,X,Y,lim,big2){
  if(!big2){c.fillStyle='#ff4a3a';c.strokeStyle='#0b1020';c.lineWidth=2;c.beginPath();c.rect(X-4,Y-4,8,8);c.fill();c.stroke();return}
  c.fillStyle='#fff';c.beginPath();c.arc(X,Y,11,0,7);c.fill();c.strokeStyle='#e5302a';c.lineWidth=3.2;c.beginPath();c.arc(X,Y,9.4,0,7);c.stroke();
  c.fillStyle='#111';c.font='bold 10px Manrope,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(lim),X,Y+0.5);
}
function drawBig(){
  if($('mapOv').hidden)return;
  const W=innerWidth,H=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(big.width!==Math.floor(W*dpr)||big.height!==Math.floor(H*dpr)){big.width=Math.floor(W*dpr);big.height=Math.floor(H*dpr)}
  const c=bctx;c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#0b1020';c.fillRect(0,0,W,H);
  const s=MV.s,toX=x=>(x-MV.x)*s+W/2,toY=z=>(z-MV.z)*s+H/2;
  const x0=MV.x-W/2/s,x1=MV.x+W/2/s,z0=MV.z-H/2/s,z1=MV.z+H/2/s,inV=(x,z,m)=>x>x0-m&&x<x1+m&&z>z0-m&&z<z1+m;
  const ax=Math.max(minX,x0),bx=Math.min(maxX,x1),az=Math.max(minZ,z0),bz=Math.min(maxZ,z1);
  if(s<=0.9){if(bx>ax&&bz>az){c.imageSmoothingEnabled=true;c.drawImage(mapC,(ax-minX)*MS,(az-minZ)*MS,(bx-ax)*MS,(bz-az)*MS,toX(ax),toY(az),(bx-ax)*s,(bz-az)*s)}}
  else{
    c.fillStyle='#10162a';c.fillRect(0,0,W,H);
    c.fillStyle='#173022';for(const f of D.parks){mapPath(c,f,toX,toY);c.fill()}
    c.fillStyle='#173a5c';for(const f of D.water){mapPath(c,f,toX,toY);c.fill()}
    for(const b of D.blds){if(!inV(b[1],b[2],60))continue;c.fillStyle=b[0]>=10?'#3a4870':'#2b3654';c.beginPath();for(let i=1;i<b.length;i+=2)i>1?c.lineTo(toX(b[i]),toY(b[i+1])):c.moveTo(toX(b[i]),toY(b[i+1]));c.closePath();c.fill()}
    c.lineCap=c.lineJoin='round';
    const vis=f=>{for(let i=0;i<f.length;i+=2)if(inV(f[i],f[i+1],50))return true;return false};
    for(const r of D.roads){if(r[2]>2||!vis(r[5]))continue;c.strokeStyle='rgba(255,165,70,0.14)';c.lineWidth=Math.max(6,r[0]*s*1.8);mapPath(c,r[5],toX,toY);c.stroke()}
    for(const cls of[3,2,1,0])for(const r of D.roads){if(r[2]!==cls||!vis(r[5]))continue;c.strokeStyle=RCOLS[cls];c.lineWidth=Math.max(1.5,r[0]*s);mapPath(c,r[5],toX,toY);c.stroke()}
    if(s>1.6){ // zebra crossings
      c.fillStyle='rgba(236,235,228,.75)';for(const z of ZEB){if(!inV(z.x,z.z,10))continue;const X=toX(z.x),Y=toY(z.z),hw=z.w/2*s;c.save();c.translate(X,Y);c.rotate(Math.atan2(z.rz,z.rx));for(let k=-hw+2;k<hw-1;k+=0.95*s)c.fillRect(k,-1.5*s,0.5*s,3*s);c.restore()}
    }
  }
  if(ML.jam){c.lineCap='round';for(const sg of jamSegs){if(!inV(sg[0],sg[1],60))continue;const w=Math.max(3,D.roads[sg[4]][0]*s*0.7);c.strokeStyle='rgba(255,60,40,0.28)';c.lineWidth=w*2.4;c.beginPath();c.moveTo(toX(sg[0]),toY(sg[1]));c.lineTo(toX(sg[2]),toY(sg[3]));c.stroke();c.strokeStyle='#ff4030';c.lineWidth=w;c.beginPath();c.moveTo(toX(sg[0]),toY(sg[1]));c.lineTo(toX(sg[2]),toY(sg[3]));c.stroke()}}
  drawMarkers(c,toX,toY,6);
  // live traffic
  if(ML.police){const ph=Math.floor(performance.now()/180)%2;
    for(const p of POSTS){if(p.busy||!inV(p.x,p.z,20))continue;const X=toX(p.x),Y=toY(p.z);c.fillStyle='#1d4fa8';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(X,Y-10);c.lineTo(X+8,Y-6);c.lineTo(X+7,Y+4);c.lineTo(X,Y+10);c.lineTo(X-7,Y+4);c.lineTo(X-8,Y-6);c.closePath();c.fill();c.stroke();c.fillStyle='#fff';c.font='bold 9px Manrope,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('П',X,Y)}
    for(const o of NPC){if(!o.police||o.chasing||!inV(o.x,o.z,10))continue;const X=toX(o.x),Y=toY(o.z);c.fillStyle='#3f7bff';c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(X,Y,5,0,7);c.fill();c.stroke()}
    if(CHASE){const X=toX(CHASE.x),Y=toY(CHASE.z);c.fillStyle=ph?'#ff2a1a':'#2f6bff';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(X,Y,7,0,7);c.fill();c.stroke()}}
  if(ML.cars)for(const o of NPC){if(o.police||o.chasing||o.idle||!inV(o.x,o.z,10))continue;const X=toX(o.x),Y=toY(o.z);
    if(s>1.3){const q=Math.max(s,2.2);c.save();c.translate(X,Y);c.rotate(-o.h);const bw=o.bus?1.25:0.9,bl=o.bus?6:2.2;c.fillStyle=o.bus?'#86c43d':'#e9eef2';c.strokeStyle='#0b1020';c.lineWidth=1.2;c.fillRect(-bw*q,-bl*q,2*bw*q,2*bl*q);c.strokeRect(-bw*q,-bl*q,2*bw*q,2*bl*q);c.fillStyle='#ff4a3a';c.fillRect(-0.8*q,-2.2*q,1.6*q,0.4*q);c.restore()}
    else{c.fillStyle='#e9eef2';c.strokeStyle='#0b1020';c.lineWidth=1.5;c.beginPath();c.arc(X,Y,s>0.5?4:3,0,7);c.fill();c.stroke()}}
  // traffic lights with their current colour
  if(ML.sig){
    if(s>=1.1){for(const hd of sigHeads){if(!inV(hd.x,hd.z,10))continue;const X=toX(hd.x),Y=toY(hd.z),R=Math.min(7,Math.max(3.2,1.5*s));
      c.fillStyle='#05080f';c.beginPath();c.arc(X,Y,R+1.8,0,7);c.fill();c.fillStyle=SCOL[hd.st||'r'];c.beginPath();c.arc(X,Y,R,0,7);c.fill();
      if(hd.ar){const a=-hd.h+Math.PI/2,ax2=X+Math.cos(a)*(R+7),ay2=Y+Math.sin(a)*(R+7);c.save();c.translate(ax2,ay2);c.rotate(a+Math.PI);c.fillStyle=SCOL.g;c.strokeStyle='#05080f';c.lineWidth=1.5;c.beginPath();c.moveTo(-5,0);c.lineTo(2,-5);c.lineTo(2,5);c.closePath();c.fill();c.stroke();c.restore()}}}
    else if(s>=0.2){const R=s<0.45?1.8:3.4,bd2=s<0.45?0.6:1.4;for(const sg of SIG){if(!inV(sg.x,sg.z,20))continue;const X=toX(sg.x),Y=toY(sg.z);
      c.fillStyle='#05080f';c.beginPath();c.arc(X,Y,R+bd2,0,7);c.fill();
      c.fillStyle=SCOL[sigState(sg,0)];c.beginPath();c.arc(X,Y,R,Math.PI/2,Math.PI*1.5);c.fill();
      c.fillStyle=SCOL[sigState(sg,1)];c.beginPath();c.arc(X,Y,R,-Math.PI/2,Math.PI/2);c.fill()}}
  }
  if(ML.poi&&s>0.45){for(const p of POI){if(!inV(p.x,p.z,10))continue;const X=toX(p.x),Y=toY(p.z);c.fillStyle='#ecd19b';c.strokeStyle='#0b1020';c.lineWidth=1.5;c.beginPath();c.arc(X,Y,s>1.5?4:2.6,0,7);c.fill();c.stroke()}
    if(s>2.4){c.font='600 11px Manrope,sans-serif';c.textAlign='left';c.textBaseline='middle';const used=[];for(const p of POI){if(!inV(p.x,p.z,10))continue;const X=toX(p.x)+7,Y=toY(p.z);if(used.some(u=>Math.abs(u[0]-X)<110&&Math.abs(u[1]-Y)<15))continue;used.push([X,Y]);c.fillStyle='rgba(11,16,32,.8)';const w=c.measureText(p.name).width;c.fillRect(X-3,Y-8,w+6,16);c.fillStyle='#ecd19b';c.fillText(p.name,X,Y)}}}
  if(ML.radar)for(const r of radars){if(!inV(r.x,r.z,20))continue;drawRadarIcon(c,toX(r.x),toY(r.z),r.limit,s>0.35)}
  if(s>1.2){ // street names on top
    c.font='600 12px Manrope,sans-serif';c.textAlign='center';c.textBaseline='middle';const used=[];
    for(const r of D.roads){if(!r[1]||r[2]>2)continue;const f=r[5];const k=Math.floor(f.length/4)*2;const px=toX(f[k]),py=toY(f[k+1]);
      if(px<0||px>W||py<0||py>H||used.some(u=>Math.abs(u[0]-px)<160&&Math.abs(u[1]-py)<24))continue;used.push([px,py]);
      const w=c.measureText(r[1]).width;c.fillStyle='rgba(11,16,32,.82)';c.fillRect(px-w/2-5,py-9,w+10,18);c.fillStyle='#ffd27e';c.fillText(r[1],px,py)}
  }
  // hover ring
  const hv=MV.hover;if(hv){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(toX(hv.x),toY(hv.z),12,0,7);c.stroke()}
  // player
  c.save();c.translate(toX(P.x),toY(P.z));c.rotate(Math.PI-P.h);c.fillStyle='#fff';c.strokeStyle='#0c191e';c.lineWidth=2.5;
  c.beginPath();c.moveTo(0,-13);c.lineTo(9,9);c.lineTo(0,4);c.lineTo(-9,9);c.closePath();c.fill();c.stroke();c.restore();
  // scale bar
  const m=[50,100,200,500,1000,2000].find(v=>v*s>70)||2000,bl=m*s;
  c.fillStyle='rgba(9,24,30,.8)';c.fillRect(14,H-44,bl+20,30);c.fillStyle='#f4ecdc';c.fillRect(24,H-22,bl,3);
  c.font='600 11px Manrope,sans-serif';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(m>=1000?m/1000+' км':m+' м',24,H-27);
  // info panel + tooltip
  const tg=target();let info;
  if(curRoute&&tg){const km2=curRoute.len/1000,min=Math.max(1,Math.round(curRoute.len/1000/32*60));info='<b>Маршрут '+(km2<1?Math.round(curRoute.len)+' м':km2.toFixed(1).replace('.',',')+' км')+' · ~'+min+' мин</b>'+(T.state==='pickup'?'<span>к пассажиру: '+esc(T.job.pick.name)+'</span>':T.state==='ride'?'<span>до места: '+esc(T.job.drop.name)+'</span>':'<span>до: '+esc(way&&way.label||'метки GPS')+'</span>')}
  else info='<b>Куда едем?</b><span>Найдите место в поиске или нажмите на карту</span>';
  info+='<span class="mstat">Светофоров '+SIG.length+' · радаров '+radars.length+' · пробок '+JAM.length+' · постов ДПС '+POSTS.length+'</span>';
  if($('mInfo').innerHTML!==info)$('mInfo').innerHTML=info;
  updateTip();
}
function featureAt(sx,sy){
  const W=innerWidth,H=innerHeight,s=MV.s,toX=x=>(x-MV.x)*s+W/2,toY=z=>(z-MV.z)*s+H/2;let best=null,bd=1e9;
  const test=(x,z,r,f)=>{const d=Math.hypot(toX(x)-sx,toY(z)-sy);if(d<r&&d<bd){bd=d;best=Object.assign({x,z},f)}};
  if(ML.radar)for(const r of radars)test(r.x,r.z,14,{type:'radar',r});
  if(ML.sig){if(s>=1.1){for(const hd of sigHeads)test(hd.x,hd.z,10,{type:'head',hd})}else for(const sg of SIG)test(sg.x,sg.z,8,{type:'sig',sg})}
  if(ML.poi&&s>0.45)for(const p of POI)test(p.x,p.z,9,{type:'poi',p});
  return best;
}
function updateTip(){
  const tip=$('mTip'),hv=MV.hover;if(!hv){tip.hidden=true;return}
  let h='';
  if(hv.type==='radar')h='<b>Радар скорости</b><span>Ограничение '+hv.r.limit+' км/ч'+(hv.r.street?' · '+esc(hv.r.street):'')+'</span><span>Штраф от 150 000 сум · нажмите, чтобы ехать сюда</span>';
  else if(hv.type==='head'){const st=hv.hd.st||'r',ar=hv.hd.ar;h='<b>Светофор: <i style="color:'+SCOL[st]+'">'+SNAME[st]+'</i>'+(ar?' + <i style="color:'+SCOL.g+'">стрелка налево</i>':'')+'</b><span>'+(ar?'поворот налево разрешён, прямо стоять':'стрелка налево горит после жёлтого')+'</span><span>переключится через '+sigRemain(SIG[hv.hd.sig],hv.hd.grp)+' с</span>'}
  else if(hv.type==='sig'){const a=sigState(hv.sg,0),b=sigState(hv.sg,1);h='<b>Перекрёсток со светофором</b><span>одно направление: <i style="color:'+SCOL[a]+'">'+SNAME[a]+'</i>, поперечное: <i style="color:'+SCOL[b]+'">'+SNAME[b]+'</i></span><span>приблизьте карту, чтобы видеть каждый светофор</span>'}
  else if(hv.type==='poi'){const d=Math.hypot(hv.p.x-P.x,hv.p.z-P.z);h='<b>'+esc(hv.p.name)+'</b><span>'+km(d)+' от вас · нажмите, чтобы проложить маршрут</span>'}
  if(tip.innerHTML!==h)tip.innerHTML=h;tip.hidden=false;
  const x=Math.min(innerWidth-tip.offsetWidth-10,MV.tipX+14),y=Math.min(innerHeight-tip.offsetHeight-10,MV.tipY+14);tip.style.left=x+'px';tip.style.top=y+'px';
}
function goTo(x,z,label){way={x,z,label};routeT=0;updateRoute();toast('Маршрут: '+label+(curRoute?' · '+km(curRoute.len):''));reqBig()}
function zoomAt(sx,sy,k){
  const W=innerWidth,H=innerHeight,wx=MV.x+(sx-W/2)/MV.s,wz=MV.z+(sy-H/2)/MV.s;
  MV.s=Math.max(minS(),Math.min(8,MV.s*k));MV.x=wx-(sx-W/2)/MV.s;MV.z=wz-(sy-H/2)/MV.s;reqBig();
}
const ptrs=new Map();let moved=0,pinch0=0;
big.addEventListener('pointerdown',e=>{big.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=ptrs.size>1?99:0;$('mResults').hidden=true;
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y)}});
big.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);
  if(!p){MV.tipX=e.clientX;MV.tipY=e.clientY;MV.hover=featureAt(e.clientX,e.clientY);big.style.cursor=MV.hover?'pointer':'grab';reqBig();return}
  if(ptrs.size===1){const dx=e.clientX-p.x,dy=e.clientY-p.y;moved+=Math.abs(dx)+Math.abs(dy);MV.x-=dx/MV.s;MV.z-=dy/MV.s;if(moved>6)MV.hover=null;reqBig()}
  p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0){zoomAt((a.x+b.x)/2,(a.y+b.y)/2,d/pinch0)}pinch0=d}});
big.addEventListener('pointerleave',()=>{if(!ptrs.size){MV.hover=null;reqBig()}});
const pend=e=>{const p=ptrs.get(e.pointerId);if(!p)return;ptrs.delete(e.pointerId);
  if(ptrs.size===0&&moved<6&&e.type==='pointerup'){
    const f=featureAt(e.clientX,e.clientY);MV.tipX=e.clientX;MV.tipY=e.clientY;
    if(f&&f.type==='poi')goTo(f.x,f.z,f.p.name);
    else if(f&&f.type==='radar'){const nr=nearestRoad(f.x,f.z,40);goTo(nr?nr.px:f.x,nr?nr.pz:f.z,'радар '+f.r.limit+' км/ч')}
    else if(f){MV.hover=f;reqBig()}
    else{const x=MV.x+(e.clientX-innerWidth/2)/MV.s,z=MV.z+(e.clientY-innerHeight/2)/MV.s;const nr=nearestRoad(x,z,150);goTo(nr?nr.px:x,nr?nr.pz:z,nr&&nr.road[1]?nr.road[1]:'метка GPS')}}
  if(ptrs.size<2)pinch0=0};
big.addEventListener('pointerup',pend);big.addEventListener('pointercancel',pend);
big.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*0.0016))},{passive:false});
$('mPlus').onclick=()=>zoomAt(innerWidth/2,innerHeight/2,1.6);
$('mMinus').onclick=()=>zoomAt(innerWidth/2,innerHeight/2,1/1.6);
$('mMe').onclick=()=>{MV.x=P.x;MV.z=P.z;MV.s=Math.max(MV.s,1.2);reqBig()};
$('mAll').onclick=()=>{fitCity();reqBig()};
$('mClear').onclick=()=>{way=null;routeT=0;updateRoute();reqBig()};
$('mClose').onclick=()=>toggleMap();
document.querySelectorAll('#mLayers button').forEach(b=>b.onclick=()=>{const l=b.dataset.l;ML[l]=!ML[l];b.classList.toggle('on',ML[l]);MV.hover=null;reqBig()});
// search
const msi=$('mSearch'),mres=$('mResults');
function searchPOI(q){q=q.trim().toLowerCase();if(q.length<2)return[];const seen=new Set(),out=[];
  for(const p of POI){const n=p.name.toLowerCase();if(!n.includes(q)||seen.has(n))continue;seen.add(n);out.push(p)}
  out.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));return out.slice(0,8)}
function pickPOI(p){MV.x=p.x;MV.z=p.z;MV.s=Math.max(MV.s,1.5);mres.hidden=true;msi.value=p.name;msi.blur();goTo(p.x,p.z,p.name)}
msi.addEventListener('input',()=>{const r=searchPOI(msi.value);mres.innerHTML='';
  if(!r.length){mres.hidden=msi.value.trim().length<2;if(!mres.hidden)mres.innerHTML='<div class="mnone">Ничего не нашлось</div>';return}
  for(const p of r){const b=document.createElement('button');b.innerHTML='<b>'+esc(p.name)+'</b><span>'+km(Math.hypot(p.x-P.x,p.z-P.z))+'</span>';b.onclick=()=>pickPOI(p);mres.appendChild(b)}mres.hidden=false});
msi.addEventListener('keydown',e=>{if(e.key==='Enter'){const r=searchPOI(msi.value);if(r[0])pickPOI(r[0])}});
addEventListener('resize',()=>reqBig());
function toggleMap(){const o=$('mapOv');if(o.hidden){$('garage').hidden=true;$('finesOv').hidden=true;$('careerOv').hidden=true;$('setOv').hidden=true;finesOpen=false;paused=false;o.hidden=false;mapOpen=true;if(!MV.init)fitCity();drawBig()}else{o.hidden=true;mapOpen=false;MV.hover=null;$('mTip').hidden=true}}

// ---------------- garage ----------------
function renderGarage(){
  const box=$('cars');box.innerHTML='';
  for(const c of CARS){
    const own=S.owned.includes(c.id),sel=S.car===c.id;
    const d=document.createElement('div');d.className='car'+(sel?' sel':'');
    const t0=(27.8/c.acc*1.35).toFixed(1);
    d.innerHTML='<div class="kind">'+c.kind+'</div><h4>'+c.name+'</h4>'+
      '<div class="stat">Скорость<i style="--v:'+Math.round(c.vmax/240*100)+'%"></i></div>'+
      '<div class="stat">Разгон<i style="--v:'+Math.round(c.acc/9*100)+'%"></i></div>'+
      '<div class="stat">Сцепление<i style="--v:'+Math.round(c.grip/12*100)+'%"></i></div>'+
      '<div style="font-size:12px;color:var(--muted)">'+c.vmax+' км/ч · 0–100 за ~'+t0+' с'+(c.offroad?' · бездорожье':'')+' · тариф ×'+c.mult+'</div>';
    const b=document.createElement('button');
    if(sel){b.textContent='Выбрана';b.disabled=true}
    else if(own){b.textContent='Выбрать';b.onclick=()=>{S.car=c.id;save();spawnCar();renderGarage()}}
    else if(lvl()<(CAR_LVL[c.id]||1)){b.textContent='С уровня '+CAR_LVL[c.id]+' · '+fmt(c.price);b.disabled=true}
    else{b.className='buy';b.textContent='Купить · '+fmt(c.price);b.disabled=S.money<c.price;
      b.onclick=()=>{if(S.money<c.price||lvl()<(CAR_LVL[c.id]||1))return;S.money-=c.price;S.owned.push(c.id);S.car=c.id;save();spawnCar();renderGarage();toast('Куплено: '+c.name,false,true)}}
    d.appendChild(b);box.appendChild(d);
  }
  const sw=$('swatches');sw.innerHTML='';const cur=S.color[S.car]||COLORS[0];
  for(const col of COLORS){const b=document.createElement('button');b.style.background=col;b.className=col===cur?'sel':'';b.setAttribute('aria-label','Цвет '+col);
    b.onclick=()=>{S.color[S.car]=col;save();carObj.userData.bodyM.color.set(col).convertSRGBToLinear();renderGarage()};sw.appendChild(b)}
  $('gMoney').textContent='На счету: '+fmt(S.money);
}
function toggleGarage(){const o=$('garage');if(o.hidden){if(!$('mapOv').hidden)toggleMap();$('finesOv').hidden=true;$('careerOv').hidden=true;$('setOv').hidden=true;finesOpen=false;renderGarage();o.hidden=false;paused=true}else{o.hidden=true;paused=false}}
$('gClose').onclick=toggleGarage;
$('fClose').onclick=toggleFines;$('bFines').onclick=toggleFines;
$('fPayAll').onclick=()=>{let n=0;for(const f of unpaid())if(payFine(f))n++;if(n)toast('Оплачено штрафов: '+n,false,true);renderFines()};
updFineBadge();

// toolbar
$('bTaxi').onclick=toggleTaxi;$('bMap').onclick=toggleMap;$('bGarage').onclick=toggleGarage;
$('bCam').onclick=()=>cycleCam();$('bNight').onclick=()=>setNight(!night);
$('bReset').onclick=()=>{placeOnRoad(P.x,P.z);toast('Вы снова на дороге')};
$('bSound').onclick=()=>{S.muted=!S.muted;save();$('bSound').classList.toggle('on',!S.muted);initAudio();setMute(S.muted);if(!S.muted)sfx('click')};
$('oYes').onclick=acceptOffer;$('oNo').onclick=declineOffer;
$('bTaxi').classList.toggle('on',S.taxi);$('bSound').classList.toggle('on',!S.muted);
// settings
function toggleSettings(){const o=$('setOv');if(o.hidden){if(!$('mapOv').hidden)toggleMap();$('garage').hidden=true;$('finesOv').hidden=true;$('careerOv').hidden=true;finesOpen=false;renderSettings();o.hidden=false;paused=true}else{o.hidden=true;paused=false}}
function renderSettings(){
  document.querySelectorAll('.qsel button').forEach(b=>b.classList.toggle('sel',b.dataset.q===GFX.q));
  $('sAuto').checked=GFX.auto;$('sFps').checked=GFX.fps;
  $('sInfo').textContent=PERF.fps?Math.round(PERF.fps)+' FPS · чёткость '+Math.round(PERF.pr/Q.pr*100)+'%':'';
}
function setQuality(q){if(q===GFX.q)return;GFX.q=q;saveGfx();save();renderSettings();
  const go=$('go');if(go){go.disabled=true;go.textContent='Перезапуск…'}setTimeout(()=>location.reload(),120)}
document.querySelectorAll('.qsel button').forEach(b=>b.onclick=()=>setQuality(b.dataset.q));
$('sAuto').onchange=e=>{GFX.auto=e.target.checked;saveGfx();if(!GFX.auto){PERF.pr=Q.pr;renderer.setPixelRatio(Q.pr)}};
$('sFps').onchange=e=>{GFX.fps=e.target.checked;saveGfx();$('fps').hidden=!GFX.fps};
$('bSet').onclick=toggleSettings;$('sClose').onclick=toggleSettings;
$('fps').hidden=!GFX.fps;renderSettings();
document.querySelectorAll('#tools button').forEach(b=>b.addEventListener('click',()=>b.blur()));

// ---------------- route update ----------------
function updateRoute(){const t=target();curRoute=t?route(P.x,P.z,t.x,t.z):null}

// ---------------- camera ----------------
let camMode=0;const camPos=new THREE.Vector3(),camLook=new THREE.Vector3();
function updateCamera(dt,snap){
  const fx=Math.sin(P.h),fz=Math.cos(P.h),sp=spec();
  let tp,tl;
  const nearW=camMode===2?0.03:0.3;if(camera.near!==nearW){camera.near=nearW;camera.updateProjectionMatrix()}
  if(camMode===2&&cockpit){cockpitCamera(dt,Math.hypot(P.vx,P.vz)*3.6);camPos.copy(camera.position);
    if(Math.abs(camera.fov-76)>0.2){camera.fov+=(76-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}return}
  camera.up.set(0,1,0);
  {
    const back=camMode===0?4.4:11,up=camMode===0?1.7:5.5;
    const vd=Math.hypot(P.vx,P.vz)>2&&P.fwd<-1?-1:1;
    tp=new THREE.Vector3(P.x-fx*back*vd,up,P.z-fz*back*vd);tl=new THREE.Vector3(P.x+fx*(camMode===0?4.5:3)*vd,camMode===0?0.85:1.1,P.z+fz*(camMode===0?4.5:3)*vd);
    const k=snap?1:Math.min(1,dt*5);camPos.lerp(tp,k);camLook.lerp(tl,Math.min(1,dt*10));
    if(snap)camLook.copy(tl);
  }
  camera.position.copy(camPos);
  if(P.shake>0){camera.position.x+=(rnd()-0.5)*P.shake*0.6;camera.position.y+=(rnd()-0.5)*P.shake*0.4;P.shake=Math.max(0,P.shake-dt*2.5)}
  camera.lookAt(camLook);
  const tf=camMode===2?70:(camMode===0?52:60);
  if(Math.abs(camera.fov-tf)>0.2){camera.fov+=(tf-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}
}

// ---------------- performance: FPS meter + adaptive resolution ----------------
// Counts frames over 1 s windows. With auto on, drops the pixel ratio in 10% steps while FPS stays
// under 40 (down to 60% of the profile's ratio) and restores it after 6 s of steady 57+ FPS.
function stepPerf(dt){
  PERF.n++;PERF.t+=dt;if(PERF.t<1)return;
  PERF.fps=PERF.n/PERF.t;PERF.n=0;PERF.t=0;
  if(GFX.fps){const f=$('fps');f.textContent=Math.round(PERF.fps)+' FPS'+(PERF.pr<Q.pr-0.01?' · '+Math.round(PERF.pr/Q.pr*100)+'%':'');f.classList.toggle('bad',PERF.fps<30)}
  if(!$('setOv').hidden)renderSettings();
  if(!started||paused||document.hidden)return;
  const minPr=Math.max(0.6,Q.pr*0.6);
  if(GFX.auto){
    if(PERF.fps<40){PERF.high=0;if(++PERF.low>=2&&PERF.pr>minPr+0.01){PERF.low=0;PERF.pr=Math.max(minPr,PERF.pr-Q.pr*0.1);renderer.setPixelRatio(PERF.pr)}}
    else if(PERF.fps>57){PERF.low=0;if(++PERF.high>=6&&PERF.pr<Q.pr-0.01){PERF.high=0;PERF.pr=Math.min(Q.pr,PERF.pr+Q.pr*0.1);renderer.setPixelRatio(PERF.pr)}}
    else{PERF.low=0;PERF.high=0}
  }
  // still slow at the lowest resolution: suggest a lighter profile once
  if(PERF.fps<28&&(!GFX.auto||PERF.pr<=minPr+0.01))PERF.slowS++;else PERF.slowS=0;
  if(PERF.slowS>=8&&!PERF.hinted&&GFX.q!=='low'){PERF.hinted=true;toast('Игра тормозит. В «Настройках» можно выбрать качество «'+(GFX.q==='high'?'Среднее':'Низкое')+'»')}
}

// ---------------- loop ----------------
let last=performance.now(),slowT=0,roadT=0,attract=0;
function frame(now){
  requestAnimationFrame(frame);
  const rdt=(now-last)/1000;const dt=Math.min(0.05,rdt);last=now;
  if(rdt>0&&rdt<1)stepPerf(rdt);
  if(!carObj){renderer.render(scene,camera);return}
  const I=started&&!paused&&!mapOpen?inp():{};
  if(mapOpen){mapT-=dt;if(mapT<=0){mapT=0.05;drawBig()}}
  if(finesOpen){finesT-=dt;if(finesT<=0){finesT=1;renderFines()}}
  const kmh=Math.abs(P.fwd)*3.6;
  if(started&&!paused){
    const hit=Math.max(stepPlayer(dt,I),collideNPC());
    if(hit>3.5&&P.crashCd<=0){P.crashCd=0.5;onCrash(hit)}P.crashCd-=dt;
    for(const o of NPC)stepNPC(o,dt);
    roadT-=dt;if(roadT<=0){roadT=0.15;const nr=nearestRoad(P.x,P.z,40);P.offroad=!nr||nr.d>nr.road[0]/2+1.5;if(nr){P.street=nr.road[1];P.limit=limitFor(nr.road[0])}}
    stepTaxi(dt,kmh);if(T.state==='ride')rideComfort(dt,kmh,I);careerDrive(dt,kmh);stepRadars(dt,kmh);playerSignals(kmh);radarWarn(dt,kmh);
    policeWatch(kmh);stepChase(dt,kmh);
    {const ji=jamAt(P.x,P.z);if(ji>=0&&ji!==jamIn)toast('Пробка: '+JAM[ji].name+'. Навигатор ищет объезд');jamIn=ji}
    sigTime+=dt;sigDirty-=dt;if(sigDirty<=0){sigDirty=0.2;updateSignalLamps(false)}
    stepPeds(dt);
    routeT-=dt;if(routeT<=0){routeT=1;updateRoute()}
  }else if(!started){attract+=dt*0.08}
  // car visuals
  carObj.position.set(P.x,0,P.z);carObj.rotation.y=P.h;
  carObj.rotation.z=-P.steer*Math.min(1,Math.abs(P.fwd)/20)*0.05;
  for(const w of carObj.userData.wheels)w.rotation.x+=P.fwd*dt/0.34;
  for(const s of carObj.userData.steer)s.rotation.y=P.steer;
  const ptl=carObj.userData.tail;if(ptl)ptl.material.emissiveIntensity=(I.down&&P.fwd>0.5)||I.hb?2:(night?0.9:0.25);
  // markers
  const tg=target();
  mkPick.visible=T.state==='pickup';if(mkPick.visible)mkPick.position.set(T.job.pick.x,0,T.job.pick.z);
  mkDrop.visible=T.state==='ride'||T.state==='boarding';if(mkDrop.visible)mkDrop.position.set(T.job.drop.x,0,T.job.drop.z);
  mkWay.visible=!!way&&!(T.state==='pickup'||T.state==='ride'||T.state==='boarding');if(mkWay.visible)mkWay.position.set(way.x,0,way.z);
  arrow.visible=!!(tg&&curRoute&&started&&camMode!==2);
  if(arrow.visible){
    let ax=tg.x,az=tg.z,acc=0;const pts=curRoute.pts;
    for(let i=1;i<pts.length;i++){acc+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(acc>22){ax=pts[i][0];az=pts[i][1];break}}
    arrow.position.set(P.x,spec().hgt+1.5+Math.sin(now/300)*0.12,P.z);arrow.rotation.y=Math.atan2(ax-P.x,az-P.z);
  }
  // sun follows
  sun.position.set(P.x+70,120,P.z+45);sun.target.position.set(P.x,0,P.z);sky.position.set(P.x,0,P.z);
  if(started)updateCamera(dt,false);
  else{const a=attract;camera.position.set(P.x+Math.sin(a)*60,32,P.z+Math.cos(a)*60);camera.lookAt(P.x,4,P.z)}
  engineSound(kmh,I.up,dt);
  const sp=$('speed');sp.textContent=Math.round(kmh);sp.classList.toggle('over',kmh>P.limit+10);
  $('nitro').firstChild.style.width=(P.nitro*100)+'%';
  slowT-=dt;if(slowT<=0){slowT=0.2;hudSlow(kmh)}
  if(started)drawMini();
  stepCockpit(dt,kmh);renderMirror();
  renderer.render(scene,camera);
}

// ---------------- boot ----------------
function boot(){
  buildWorld();
  buildSignals();
  buildRadars();
  buildJams();
  buildPosts();
  buildMapCanvas();
  const s=D.start;P.x=s[0];P.z=s[1];placeOnRoad(s[0],s[1]);
  spawnCar();
  for(let i=0;i<NPC_N;i++){const o=spawnNPC();if(o)NPC.push(o)}
  for(let i=0;i<JAM_N;i++){const o=spawnNPC();if(o){o.police=false;o.jamCar=true;NPC.push(o);spawnJamCar(o)}}
  initPeds();
  linearizeObj(scene);
  const h=(new Date().getUTCHours()+5)%24;setNight(h<6||h>=19);
  updateCamera(0,true);
  const go=$('go');go.disabled=false;go.textContent='Поехали';
  go.onclick=()=>{started=true;$('start').hidden=true;initAudio();updateCamera(0,true);
    toast(isTouch?'Кнопки внизу: руль, газ, тормоз':'WASD — езда · Пробел — ручник · Shift — нитро');
    if(S.taxi){T.timer=4}};
}
paintSky(0x4b93d6,0xeadfc6);
camera.position.set(0,200,200);camera.lookAt(0,0,0);
requestAnimationFrame(frame);
setTimeout(()=>{
  // real car models first (they replace procedural bodies); never wait more than 12 s for them
  let done=0;const total=Object.keys(MODEL_SRC).length*2;
  const prog=()=>{done++;$('go').textContent='Загружаем машины… '+Math.round(done/total*100)+'%'};
  if(useModels&&THREE.GLTFLoader)$('go').textContent='Загружаем машины…';
  Promise.race([loadModels(prog),new Promise(r=>setTimeout(r,12000))]).then(()=>{$('go').textContent='Строим город…';setTimeout(()=>{try{boot()}catch(e){console.error(e);$('go').textContent='Ошибка: '+e.message}},30)});
},60);
})();
