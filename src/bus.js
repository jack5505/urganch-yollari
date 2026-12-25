// ---------------- city bus: Yutong ZK6126HG (CNG) in the Toshshahartransxizmat livery, drawn by code ----------------
// Lime-green body with white slashes, black window band, three doors on the right, orange LED route boards,
// CNG tank covers on the roof. One shared body geometry and one 2048x1024 livery atlas (colour + night glow);
// the route board and the fleet number are small per-bus planes.
const BUS_SPEC={id:'bus',name:'Yutong',len:12.0,wid:2.55,hgt:3.3};
const BUS_D={W:2.55,L:12,y0:0.36,y1:3.22,belt:1.2,wtop:2.72,wr:0.51,zf:3.3,zr:-2.8,doors:[[4.0,4.95],[-0.55,0.75],[-4.55,-3.25]]};
const BUS_ROUTES=[['1','Aeroport'],['3','Vokzal'],['5','Avtovokzal'],['7','Dehqon bozori'],['12','UrDU'],['15','Yangi shahar'],['21','Shifoxona']];
let busG=null,busMat=null,busPodM=null,busAcM=null;

// rounded-rectangle cross section (x,y) with bottom/top corner radii; s = arc length from the bottom centre going right
function busProfile(W,y0,y1,rb,rt){
  const P=[],arc=(cx,cy,r,a0,a1,n)=>{for(let i=1;i<=n;i++){const a=a0+(a1-a0)*i/n;P.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}};
  P.push([0,y0]);P.push([W/2-rb,y0]);arc(W/2-rb,y0+rb,rb,-Math.PI/2,0,3);P.push([W/2,y1-rt]);arc(W/2-rt,y1-rt,rt,0,Math.PI/2,6);
  P.push([-W/2+rt,y1]);arc(-W/2+rt,y1-rt,rt,Math.PI/2,Math.PI,6);P.push([-W/2,y0+rb]);arc(-W/2+rb,y0+rb,rb,Math.PI,Math.PI*1.5,3);P.push([0,y0]);
  const s=[0];for(let i=1;i<P.length;i++)s.push(s[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const prof={P,s,len:s[s.length-1],y0,y1};
  // arc length at height h on the right ('R', going up) or left ('L', going down) wall
  prof.sAt=(side,h)=>{h=Math.max(y0+1e-4,Math.min(y1-1e-4,h));
    for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];
      if(side==='R'){if(a[0]<0||b[0]<0||b[1]<=a[1])continue;if(h>=a[1]&&h<=b[1])return s[i]+(s[i+1]-s[i])*(h-a[1])/(b[1]-a[1])}
      else{if(a[0]>0||b[0]>0||b[1]>=a[1])continue;if(h<=a[1]&&h>=b[1])return s[i]+(s[i+1]-s[i])*(a[1]-h)/(a[1]-b[1])}}
    return side==='R'?0:prof.len};
  return prof;
}
// sweep a profile along z through columns {z,sx,sy} (scaled about x=0,y=yb), closed with flat caps
function busSweep(prof,cols,yb,uvSide,uvCap){
  const P=prof.P,n=P.length,pos=[],uv=[],idx=[];
  for(const c of cols)for(let i=0;i<n;i++){const p=P[i],Y=yb+(p[1]-yb)*c.sy;pos.push(p[0]*c.sx,Y,c.z+(c.rake?c.rake(Y):0));const t=uvSide?uvSide(c.z,prof.s[i]/prof.len):[0,0];uv.push(t[0],t[1])}
  for(let j=0;j<cols.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c)}
  const pts=P.slice(0,-1),tris=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]);
  for(const [c,sg] of[[cols[cols.length-1],1],[cols[0],-1]]){const base=pos.length/3;
    for(const p of pts){const X=p[0]*c.sx,Y=yb+(p[1]-yb)*c.sy;pos.push(X,Y,c.z+(c.rake?c.rake(Y):0));const t=uvCap?uvCap(sg,X,Y):[0,0];uv.push(t[0],t[1])}
    for(const t of tris){const A=pts[t[0]],B=pts[t[1]],C=pts[t[2]],cr=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);
      if((cr>0)===(sg>0))idx.push(base+t[0],base+t[1],base+t[2]);else idx.push(base+t[0],base+t[2],base+t[1])}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// atlas layout (2048x1024): rows 0..768 = swept body (u along the bus, v around the section), rows 768..1024 = front cap (left half) and rear cap (right half)
function busGeometry(){
  if(busG)return busG;
  const D=BUS_D,W=D.W,hz=D.L/2,prof=busProfile(W,D.y0,D.y1,0.07,0.4);
  const rake=y=>-Math.max(0,y-1.05)*0.13; // windscreen leans back
  const cols=[{z:-hz,sx:0.93,sy:0.965},{z:-hz+0.45,sx:1,sy:1},{z:hz-0.45,sx:1,sy:1},{z:hz,sx:0.94,sy:0.985,rake}];
  const body=busSweep(prof,cols,D.y0,(z,t)=>[(z+hz)/D.L,0.25+0.75*t],(sg,X,Y)=>{const cx=sg>0?512+X/(W/2)*512:1536-X/(W/2)*512,cy=1024-(Y-D.y0)/(D.y1-D.y0)*256;return[cx/2048,1-cy/1024]});
  const podP=busProfile(2.1,0,0.42,0.08,0.2);
  const pod=z0=>busSweep(podP,[{z:z0[0],sx:0.9,sy:0.9},{z:z0[0]+0.3,sx:1,sy:1},{z:z0[1]-0.3,sx:1,sy:1},{z:z0[1],sx:0.9,sy:0.9}],0);
  busG={body,prof,pods:[pod([0.6,5.0]),pod([-4.6,-0.6])]};return busG;
}
function busAtlas(){
  const D=BUS_D,W=D.W,prof=busGeometry().prof,S=2048,H=1024;
  const mk=()=>{const c=document.createElement('canvas');c.width=S;c.height=H;return c};
  const cc=mk(),gc=mk(),x=cc.getContext('2d'),y=gc.getContext('2d');
  const X=z=>(z+D.L/2)/D.L*S,sY=(side,h)=>768-768*prof.sAt(side,h)/prof.len;
  const rect=(k,side,z0,z1,h0,h1,fill)=>{const a=sY(side,h0),b=sY(side,h1);k.fillStyle=fill;k.fillRect(X(z0),Math.min(a,b),X(z1)-X(z0),Math.abs(b-a))};
  const poly=(k,side,pts,fill)=>{k.fillStyle=fill;k.beginPath();pts.forEach((p,i)=>{const px=X(p[0]),py=sY(side,p[1]);i?k.lineTo(px,py):k.moveTo(px,py)});k.closePath();k.fill()};
  const GREEN='#7fbe3c',GLASS='#0d1115',GLOW='#3a2e1c',GLOW2='#8a7040',SEAM='#5e8f2b';
  x.fillStyle=GREEN;x.fillRect(0,0,S,H);y.fillStyle='#000';y.fillRect(0,0,S,H);
  // roof a touch darker, underside dark
  x.fillStyle='#78b336';x.fillRect(0,sY('L',D.y1),S,sY('R',D.y1)-sY('L',D.y1));
  x.fillStyle='#2b2d2f';x.fillRect(0,sY('R',D.y0),S,768-sY('R',D.y0));x.fillRect(0,0,S,sY('L',D.y0));
  for(const sd of['R','L']){
    rect(x,sd,-6,6,D.y0,D.y0+0.07,'#4f6a2c');
    poly(x,sd,[[-5.3,D.y0],[-4.45,D.y0],[-2.3,D.belt-0.03],[-3.15,D.belt-0.03]],'#f4f4f1');
    poly(x,sd,[[-4.35,D.y0],[-4.05,D.y0],[-1.9,D.belt-0.03],[-2.2,D.belt-0.03]],'#c8ccce');
    poly(x,sd,[[1.4,D.y0],[2.15,D.y0],[3.9,D.belt-0.03],[3.15,D.belt-0.03]],'#f4f4f1');
    // wheel arches
    for(const z of[D.zf,D.zr]){const Y0=sY(sd,D.y0),k=(sY(sd,D.y0+0.5)-Y0)/0.5,cy=Y0+(D.wr-D.y0)*k;
      x.save();x.beginPath();x.rect(X(z-0.8),Math.min(Y0,sY(sd,D.belt-0.05)),X(z+0.8)-X(z-0.8),Math.abs(sY(sd,D.belt-0.05)-Y0));x.clip();
      x.fillStyle='#0a0b0c';x.beginPath();x.ellipse(X(z),cy,0.66*S/D.L,0.66*Math.abs(k),0,0,7);x.fill();x.restore()}
    // window band with a sky reflection, pillars, belt trim
    rect(x,sd,-5.8,5.8,D.belt,D.wtop,GLASS);
    const g=x.createLinearGradient(0,sY(sd,D.wtop),0,sY(sd,D.belt));g.addColorStop(0,'rgba(120,150,170,0.38)');g.addColorStop(0.5,'rgba(60,80,95,0.14)');g.addColorStop(1,'rgba(0,0,0,0)');
    rect(x,sd,-5.8,5.8,D.belt,D.wtop,g);
    rect(y,sd,-5.8,5.8,D.belt+0.05,D.wtop-0.05,GLOW);rect(y,sd,-5.8,5.8,D.wtop-0.22,D.wtop-0.06,GLOW2);
    for(let z=-5.8+1.45;z<5.7;z+=1.45)rect(x,sd,z-0.03,z+0.03,D.belt,D.wtop,'#1c2124');
    rect(x,sd,-5.8,5.8,D.belt-0.03,D.belt,'#5f6a3a');
    // rubber seal around the glazing, panel seams, dirt film along the skirt
    rect(x,sd,-5.84,5.84,D.belt-0.05,D.belt,'#1a1d1f');rect(x,sd,-5.84,5.84,D.wtop,D.wtop+0.05,'#1a1d1f');rect(x,sd,-5.84,-5.8,D.belt-0.05,D.wtop+0.05,'#1a1d1f');rect(x,sd,5.8,5.84,D.belt-0.05,D.wtop+0.05,'#1a1d1f');
    for(const z of[-5.5,-1.3,1.3,5.5])rect(x,sd,z-0.012,z+0.012,D.y0+0.07,D.belt-0.05,SEAM);
    rect(x,sd,-6,6,0.98,1.0,SEAM);
    {const Y0=sY(sd,D.y0),Y1=sY(sd,D.y0+0.45),gr=x.createLinearGradient(0,Y0,0,Y1);gr.addColorStop(0,'rgba(55,48,38,0.42)');gr.addColorStop(1,'rgba(55,48,38,0)');rect(x,sd,-6,6,D.y0,D.y0+0.45,gr)}
    rect(x,sd,-6,6,D.y0,D.y0+0.16,'#2e3133');
  }
  // doors on the right side: dark leaf with glass, frames, split for the double doors
  for(const [z0,z1] of D.doors){
    rect(x,'R',z0,z1,D.y0+0.03,D.wtop,'#111417');rect(x,'R',z0,z1,D.y0+0.03,D.belt-0.25,'#1e2225');
    rect(x,'R',z0+0.05,z1-0.05,D.belt-0.2,D.wtop-0.05,'#0f1418');rect(y,'R',z0+0.05,z1-0.05,D.belt-0.2,D.wtop-0.05,GLOW);
    rect(x,'R',z0,z0+0.035,D.y0+0.03,D.wtop,'#30363a');rect(x,'R',z1-0.035,z1,D.y0+0.03,D.wtop,'#30363a');
    if(z1-z0>1.1)rect(x,'R',(z0+z1)/2-0.02,(z0+z1)/2+0.02,D.y0+0.03,D.wtop,'#30363a');
  }
  // caps: front (left half of the strip, +x to the right) and rear (mirrored so text reads right from behind)
  const FY=h=>1024-(h-D.y0)/(D.y1-D.y0)*256;
  const cap=(CX,k)=>(x0,x1,h0,h1,fill)=>{k.fillStyle=fill;k.fillRect(Math.min(CX(x0),CX(x1)),FY(h1),Math.abs(CX(x1)-CX(x0)),FY(h0)-FY(h1))};
  const FX=v=>512+v/(W/2)*512,RX=v=>1536-v/(W/2)*512;
  {const R=cap(FX,x),Rg=cap(FX,y);
    R(-W/2,W/2,D.y0,D.y1,GREEN);R(-W/2,W/2,D.y0,0.86,'#141719');
    R(-1.26,1.26,1.06,2.8,'#1a1d1f');R(-1.22,1.22,1.1,2.76,GLASS);const g=x.createLinearGradient(0,FY(2.76),0,FY(1.1));g.addColorStop(0,'rgba(130,160,180,0.4)');g.addColorStop(1,'rgba(0,0,0,0)');R(-1.22,1.22,1.1,2.76,g);
    Rg(-1.17,1.17,1.15,2.7,'#5a4a30');
    R(-1.05,1.05,2.8,3.08,'#050607');
    for(const s of[-1,1])R(s*0.6,s*1.14,0.58,0.84,'#dfe6ea');
    x.fillStyle='#9aa0a4';x.font='bold 24px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Y U T O N G',FX(0),FY(0.7));
    x.fillStyle='#2a2d30';x.fillRect(FX(-0.45),FY(0.56),FX(0.45)-FX(-0.45),FY(0.4)-FY(0.56));}
  {const R=cap(RX,x),Rg=cap(RX,y);
    R(-W/2,W/2,D.y0,D.y1,GREEN);R(-W/2,W/2,D.y0,0.64,'#141719');
    R(-1.18,1.18,1.4,2.76,GLASS);Rg(-1.13,1.13,1.45,2.7,'#5a4a30');
    x.fillStyle='#f4f4f1';x.beginPath();for(const [i,p] of[[0,[-1.25,0.64]],[1,[-0.62,0.64]],[2,[0.28,1.34]],[3,[-0.35,1.34]]])i?x.lineTo(RX(p[0]),FY(p[1])):x.moveTo(RX(p[0]),FY(p[1]));x.closePath();x.fill();
    for(const s of[-1,1])R(s*0.76,s*1.16,0.72,1.26,'#b01520');
    x.fillStyle='#2a2d30';x.fillRect(RX(0.5),FY(0.95),RX(-0.5)-RX(0.5),FY(0.7)-FY(0.95));
    x.fillStyle='#9aa0a4';x.font='bold 22px Arial,sans-serif';x.fillText('Y U T O N G',RX(0),FY(1.08));}
  const mkT=c=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
  return[mkT(cc),mkT(gc)];
}
let busGlassM=null,busSeatM=null,busFloorM=null;
function busMaterials(){
  if(busMat)return;
  busGlassM=CM.glass;busSeatM=new THREE.MeshLambertMaterial({color:0x2b4a8a});busFloorM=new THREE.MeshLambertMaterial({color:0x3a3c3e});
  const [map,glow]=busAtlas();
  busMat=new THREE.MeshPhysicalMaterial({map,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:0,metalness:0.1,roughness:0.32,clearcoat:0.7,clearcoatRoughness:0.08,side:THREE.DoubleSide});
  if(envDay){busMat.envMap=envDay;busMat.envMapIntensity=0.5;busMat.userData.envI=0.5;envMats.push(busMat)}
  busPodM=new THREE.MeshStandardMaterial({color:0x86c43d,roughness:0.42,metalness:0.1});
  busAcM=new THREE.MeshStandardMaterial({color:0xb9bec2,roughness:0.6});
}
function busNight(v){if(!busMat)return;busMat.emissiveIntensity=v?1:0;busMat.envMapIntensity=v?0.12:0.5}
// a small text plane: route board (orange LED on black) or fleet number (white on nothing)
function busBoard(w,h,draw){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const k=c.getContext('2d');draw(k,c.width,c.height);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));
}
function buildBus(opts){
  opts=opts||{};busMaterials();
  const D=BUS_D,W=D.W,hz=D.L/2,G=busGeometry(),g=new THREE.Group();
  const body=new THREE.Mesh(G.body,busMat);if(opts.shadow)body.castShadow=true;g.add(body);
  // real glazing over the painted band: side bands, raked windscreen, rear window (reflective, slightly see-through)
  const gh=D.wtop-D.belt,gy=(D.belt+D.wtop)/2;
  for(const s of[-1,1]){const pl=new THREE.Mesh(new THREE.PlaneGeometry(11.2,gh),busGlassM);pl.position.set(s*(W/2+0.012),gy,0);pl.rotation.y=s*Math.PI/2;g.add(pl)}
  {const q=new THREE.BufferGeometry(),y0=1.1,y1=2.76,xw=1.18,zz=y=>hz-Math.max(0,y-1.05)*0.13+0.012;
    q.setAttribute('position',new THREE.Float32BufferAttribute([-xw,y0,zz(y0),xw,y0,zz(y0),xw,y1,zz(y1),-xw,y0,zz(y0),xw,y1,zz(y1),-xw,y1,zz(y1)],3));q.computeVertexNormals();g.add(new THREE.Mesh(q,busGlassM))}
  {const rw=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.3),busGlassM);rw.position.set(0,2.08,-hz-0.012);rw.rotation.y=Math.PI;g.add(rw)}
  // interior: floor, 2+2 seats, driver's seat and wheel
  const floor=new THREE.Mesh(new THREE.BoxGeometry(W-0.3,0.06,D.L-1.0),busFloorM);floor.position.set(0,0.95,0);g.add(floor);
  const seatG=new THREE.BoxGeometry(0.44,0.42,0.44),backG=new THREE.BoxGeometry(0.44,0.62,0.1);
  const seatAt=(sx,z)=>{const m=new THREE.Mesh(seatG,busSeatM);m.position.set(sx,1.2,z);g.add(m);const b=new THREE.Mesh(backG,busSeatM);b.position.set(sx,1.7,z-0.2);g.add(b)};
  for(let z=-5.0;z<4.0;z+=0.82){if(D.doors.some(d=>z>d[0]-0.5&&z<d[1]+0.3))continue;for(const sx of[-0.95,-0.5,0.5,0.95])seatAt(sx,z)}
  seatAt(-0.85,4.6);const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.22,0.025,8,20),CM.trim);wheel.position.set(-0.85,1.75,5.2);wheel.rotation.x=-1.1;g.add(wheel);
  for(const p of G.pods){const m=new THREE.Mesh(p,busPodM);m.position.y=D.y1-0.02;g.add(m)}
  const ac=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.28,1.2),busAcM);ac.position.set(0,D.y1+0.12,-5.3);g.add(ac);
  const under=new THREE.Mesh(new THREE.BoxGeometry(W-0.3,0.12,D.L-0.9),CM.trim);under.position.set(0,D.y0-0.04,0);g.add(under);
  // mirrors on arms, headlights, tail lamps (one mesh so the brake swap works), plates
  for(const s of[-1,1]){
    const arm=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.04,0.04),CM.trim);arm.position.set(s*(W/2+0.1),2.55,hz-0.3);g.add(arm);
    const head=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.5,0.14),CM.trim);head.position.set(s*(W/2+0.3),2.3,hz-0.3);g.add(head);
    const hh=new THREE.Mesh(new THREE.BoxGeometry(0.56,0.3,0.1),CM.trim);hh.position.set(s*0.87,0.71,hz-0.05);g.add(hh);
    const hl=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.2,0.08),CM.head);hl.position.set(s*0.87,0.73,hz-0.03);g.add(hl);
    const drl=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.03,0.06),CM.lens);drl.position.set(s*0.87,0.58,hz-0.02);g.add(drl);
  }
  const tg=[];for(const s of[-1,1]){const b=new THREE.BoxGeometry(0.2,0.42,0.08);b.translate(s*1.0,0.99,-hz+0.03);tg.push(nonIdx(b))}
  const tail=new THREE.Mesh(mergeGeos(tg),CM.tail);g.add(tail);g.userData.tail=tail;
  const pm=new THREE.MeshStandardMaterial({map:plateTex(),roughness:0.5,metalness:0.1});
  const pf=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.115),pm);pf.position.set(0,0.47,hz+0.005);g.add(pf);
  const pr=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.115),pm);pr.position.set(0,0.5,-hz-0.005);pr.rotation.y=Math.PI;g.add(pr);
  // route boards: front LED, a smaller one in the first window; fleet number on the front and both sides
  const rt=BUS_ROUTES[Math.floor(rnd()*BUS_ROUTES.length)];
  const led=(k,w,h)=>{k.fillStyle='#050607';k.fillRect(0,0,w,h);k.fillStyle='#ff8c1a';k.textBaseline='middle';k.font='bold '+Math.round(h*0.78)+'px Arial,sans-serif';k.textAlign='left';k.fillText(rt[0],h*0.25,h*0.52);
    k.font='bold '+Math.round(h*0.56)+'px Arial,sans-serif';k.fillText('▸ '+rt[1],h*0.25+k.measureText(rt[0]).width*1.55,h*0.54)};
  const fb=busBoard(2.1,0.26,led);fb.position.set(0,2.94,hz+0.008);g.add(fb);
  const sb=busBoard(1.2,0.15,led);sb.position.set(W/2+0.006,2.52,5.0);sb.rotation.y=Math.PI/2;g.add(sb);
  const num='0'+(5+Math.floor(rnd()*4))+' '+String(100+Math.floor(rnd()*900));
  const numDraw=(k,w,h)=>{k.fillStyle='#f6f6f2';k.font='bold '+Math.round(h*0.9)+'px Arial,sans-serif';k.textAlign='center';k.textBaseline='middle';k.fillText(num,w/2,h*0.55)};
  const n1=busBoard(0.7,0.15,numDraw);n1.position.set(W/2+0.006,1.0,5.3);n1.rotation.y=Math.PI/2;g.add(n1);
  const n2=busBoard(0.7,0.15,numDraw);n2.position.set(-W/2-0.006,1.0,5.3);n2.rotation.y=-Math.PI/2;g.add(n2);
  const n3=busBoard(0.55,0.12,numDraw);n3.position.set(-0.9,1.0,hz+0.008);g.add(n3);
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(W+0.9,D.L+0.9),blobM);blob.rotation.x=-Math.PI/2;blob.position.y=0.11;blob.renderOrder=1;g.add(blob);
  // wheels: single front, dual rear
  const tireG=new THREE.CylinderGeometry(D.wr,D.wr,0.3,22);tireG.rotateZ(Math.PI/2);
  const rimG=new THREE.CylinderGeometry(0.33,0.33,0.31,18);rimG.rotateZ(Math.PI/2);
  const hubG=new THREE.CylinderGeometry(0.13,0.13,0.36,12);hubG.rotateZ(Math.PI/2);
  const wheels=[],steer=[];
  for(const sx of[-1,1])for(const [z,dual] of[[D.zf,false],[D.zr,true]]){
    const piv=new THREE.Group();piv.position.set(sx*(W/2-0.2),D.wr,z);const w=new THREE.Group();
    const add=dx=>{const t=new THREE.Mesh(tireG,CM.tire);t.position.x=dx;w.add(t);const r=new THREE.Mesh(rimG,CM.rim);r.position.x=dx;w.add(r)};
    add(0);if(dual)add(-sx*0.34);w.add(new THREE.Mesh(hubG,CM.trim));
    if(opts.shadow)w.children[0].castShadow=true;
    piv.add(w);g.add(piv);wheels.push(w);if(z===D.zf)steer.push(piv);
  }
  g.userData.wheels=wheels;g.userData.steer=steer;g.userData.bodyM=busMat;g.userData.bus=true;
  return g;
}
