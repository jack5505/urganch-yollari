// ---------------- landmarks: Jaloliddin Manguberdi monument, railway station, airport ----------------
// Footprints are the real OpenStreetMap outlines in map metres; the architecture on top is drawn by code.
const LM={
  statue:{x:121.7,z:-53.3,name:'Памятник Джалолиддину Мангуберды'},
  station:{name:'Вокзал Ургенч',pts:[[145.4,1487.5],[155.8,1488.2],[155.9,1486.9],[208.0,1490.6],[207.8,1493.1],[218.3,1493.9],[220.5,1461.5],[196.5,1459.9],[196.7,1458.1],[190.9,1457.7],[191.2,1453.6],[174.3,1452.4],[174.1,1455.7],[170.4,1455.5],[170.3,1457.4],[153.9,1456.2],[154.0,1454.4],[147.7,1454.0]]},
  terminal:{name:'Аэропорт Ургенч',pts:[[252.1,-3912.4],[268.0,-3926.1],[272.9,-3930.3],[298.9,-3900.2],[303.7,-3904.4],[304.9,-3903.0],[306.8,-3904.6],[316.0,-3894.0],[314.5,-3892.7],[316.0,-3890.9],[311.9,-3887.4],[336.4,-3859.2],[329.7,-3853.6],[314.1,-3840.6]]},
  terminal2:{pts:[[226.5,-4061.1],[190.3,-4031.0],[209.1,-4010.2],[229.9,-3987.2],[244.4,-4001.9],[270.0,-3971.1],[289.1,-3986.9],[263.6,-4017.8]]},
  runway:[[156.7,-4773.6],[163.4,-4765.5],[199.2,-4723.5],[247.3,-4666.9],[336.1,-4562.6],[619.2,-4229.9],[659.5,-4182.5],[1032.7,-3743.9],[1077.7,-3690.7],[1454.2,-3248.5],[1878.0,-2750.3],[2016.3,-2587.8],[2051.4,-2546.5],[2100.5,-2486.2]],
  aprons:[[[423.6,-3837.0],[503.3,-3903.8],[570.0,-3827.9],[487.2,-3762.1]],[[121.8,-4195.0],[254.1,-4300.1],[344.6,-4194.7],[303.8,-4157.1],[410.0,-4035.3],[496.2,-3938.1],[410.4,-3872.4]]],
};
function lmInPoly(x,z,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
// generic OSM buildings that the landmarks replace
function lmSkip(x,z){return lmInPoly(x,z,LM.terminal.pts)||lmInPoly(x,z,LM.terminal2.pts)||Math.hypot(x-LM.statue.x,z-LM.statue.z)<30}
function lmCollide(pts){for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const id=bseg.length;bseg.push([a[0],a[1],b[0],b[1]]);addToGrid(bgrid,BC,a[0],a[1],b[0],b[1],id)}}
function lmPoi(x,z,name){const nr=nearestRoad(x,z,200);POI.push({x:nr?nr.px:x,z:nr?nr.pz:z,name})}
function lmText(text,w,h,fg,bg){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const k=c.getContext('2d');
  if(bg){k.fillStyle=bg;k.fillRect(0,0,c.width,c.height)}
  let px=Math.round(c.height*0.74);k.font='bold '+px+'px Manrope,Arial,sans-serif';while(px>8&&k.measureText(text).width>c.width*0.92){px=Math.round(px*0.92);k.font='bold '+px+'px Manrope,Arial,sans-serif'}
  k.fillStyle=fg;k.textAlign='center';k.textBaseline='middle';k.fillText(text,c.width/2,c.height*0.54);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:!bg,side:THREE.DoubleSide}));
}
const lmStone=new THREE.MeshLambertMaterial({color:0xd9d0bd}),lmGranite=new THREE.MeshLambertMaterial({color:0x6b4a3e}),lmWhite=new THREE.MeshLambertMaterial({color:0xf2f1ec}),
  lmDark=new THREE.MeshLambertMaterial({color:0x2a2c2f}),lmSteel=new THREE.MeshLambertMaterial({color:0x9ea4a8});
const lmBronze=stdM({color:0x5e4b2c,metalness:0.75,roughness:0.42},true),lmDome=new THREE.MeshLambertMaterial({color:0x2aa7b0}),lmGold=stdM({color:0xd8b25a,metalness:0.8,roughness:0.3},true);
const lmGlass=new THREE.MeshStandardMaterial({color:0x3f7aa6,metalness:0.35,roughness:0.18,emissive:0x0d1e30});

// ---- equestrian statue: horse rearing, rider with a raised sword (unit scale ≈ a real horse) ----
function lmHorseman(){
  const g=new THREE.Group(),M=lmBronze;
  const add=(geo,x,y,z,rx,ry,rz,sx,sy,sz)=>{const m=new THREE.Mesh(geo,M);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);if(sx)m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m};
  const body=add(new THREE.SphereGeometry(1,12,9),0,1.45,0,-0.3,0,0,0.5,0.56,1.3);
  add(new THREE.CylinderGeometry(0.22,0.34,1.1,10),0,2.0,0.95,-0.85);                 // neck
  add(new THREE.BoxGeometry(0.08,0.5,0.9),0,2.25,0.85,-0.85);                           // mane
  add(new THREE.BoxGeometry(0.3,0.34,0.78),0,2.5,1.5,0.75);                            // head
  add(new THREE.BoxGeometry(0.56,0.12,0.7),0,1.95,-0.05);                              // saddle
  for(const s of[-1,1])add(new THREE.ConeGeometry(0.06,0.22,5),s*0.1,2.82,1.25);      // ears
  for(const s of[-1,1]){add(new THREE.CylinderGeometry(0.11,0.08,1.3,8),s*0.25,0.65,-0.85);    // hind legs on the ground
    add(new THREE.CylinderGeometry(0.11,0.08,1.25,8),s*0.26,1.5,1.05,-1.25)}           // forelegs raised
  add(new THREE.CylinderGeometry(0.12,0.04,1.3,8),0,1.0,-1.35,0.75);                   // tail
  add(new THREE.BoxGeometry(0.46,0.72,0.34),0,2.35,-0.05,-0.15);                       // rider torso
  add(new THREE.SphereGeometry(0.19,10,8),0,2.92,-0.02);add(new THREE.ConeGeometry(0.2,0.3,10),0,3.1,-0.02); // head, helmet
  for(const s of[-1,1])add(new THREE.BoxGeometry(0.16,0.75,0.2),s*0.42,1.75,0.1,0.25,0,s*0.2);  // legs
  add(new THREE.BoxGeometry(0.14,0.8,0.14),0.5,2.75,0.15,0,0,-0.7);                    // raised arm
  add(new THREE.BoxGeometry(0.06,1.5,0.14),0.82,3.55,0.2,0,0,-0.15);                   // sword
  add(new THREE.BoxGeometry(0.14,0.7,0.14),-0.4,2.3,0.3,-0.9);                        // rein arm
  add(new THREE.BoxGeometry(0.7,1.1,0.12),0,1.95,-0.45,0.35);                          // cape
  return g;
}
function buildMonument(){
  const {x,z}=LM.statue,g=new THREE.Group();g.position.set(x,0,z);
  const disk=(r,y0,y1,mat,seg)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,y1-y0,seg||48),mat);m.position.y=(y0+y1)/2;m.receiveShadow=true;g.add(m);return m};
  disk(26,0,0.12,lmStone);disk(16,0.12,0.2,new THREE.MeshLambertMaterial({color:0xb9ad98}));
  disk(9.5,0.2,0.65,lmGranite);disk(8,0.65,1.1,lmGranite);disk(6.6,1.1,1.55,lmGranite);
  const ped=new THREE.Mesh(new THREE.CylinderGeometry(2.7,3.4,11,4),lmGranite);ped.rotation.y=Math.PI/4;ped.position.y=1.55+5.5;ped.castShadow=true;g.add(ped);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(6.2,0.5,6.2),lmStone);cap.position.y=12.8;g.add(cap);
  const plaque=lmText('JALOLIDDIN MANGUBERDI',5.5,0.7,'#e8d8a8');plaque.position.set(0,4.5,3.35);g.add(plaque);
  const h=lmHorseman();h.scale.setScalar(2.9);h.position.y=13.05;h.rotation.y=Math.PI;g.add(h);
  // flagpoles with the national flag, lamps around the plaza
  const flagT=canvasTex(128,64,(k)=>{k.fillStyle='#1eb4e6';k.fillRect(0,0,128,22);k.fillStyle='#fff';k.fillRect(0,22,128,20);k.fillStyle='#1eb53a';k.fillRect(0,42,128,22);k.fillStyle='#ce1126';k.fillRect(0,20,128,3);k.fillRect(0,41,128,3)});
  flagT.wrapS=flagT.wrapT=THREE.ClampToEdgeWrapping;
  for(const a of[-0.5,0.5]){const px=Math.sin(a)*20,pz=-Math.cos(a)*20;
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,16,8),lmSteel);pole.position.set(px,8,pz);g.add(pole);
    const f=new THREE.Mesh(new THREE.PlaneGeometry(3,1.8),new THREE.MeshLambertMaterial({map:flagT,side:THREE.DoubleSide}));f.position.set(px+1.5,15,pz);g.add(f)}
  scene.add(g);
  lmCollide([[x-3.5,z-3.5],[x+3.5,z-3.5],[x+3.5,z+3.5],[x-3.5,z+3.5]]);
  lmPoi(x,z,LM.statue.name);
}

// ---- railway station: the OSM block stays, we add the portal, dome, clock, lettering, platform canopy and tracks ----
function buildStation(){
  const pts=LM.station.pts,ob=polyOBB(pts),cx=ob.cx,cz=ob.cz;
  // the city is north (−z): main façade on the −z side, tracks on the +z side
  let zmin=1e9,zmax=-1e9;for(const p of pts){zmin=Math.min(zmin,p[1]);zmax=Math.max(zmax,p[1])}
  const H=14.4,g=new THREE.Group();
  // portal: tall stone frame with an arched glass wall, pediment and clock
  const portal=new THREE.Mesh(new THREE.BoxGeometry(18,21,5),lmStone);portal.position.set(cx,10.5,zmin-1.5);portal.castShadow=true;g.add(portal);
  for(const s of[-1,1]){const col=new THREE.Mesh(new THREE.BoxGeometry(1.6,21,1.6),lmStone);col.position.set(cx+s*9.6,10.5,zmin-3.4);g.add(col)}
  const sh=new THREE.Shape();sh.moveTo(-6,0);sh.lineTo(6,0);sh.lineTo(6,10);sh.absarc(0,10,6,0,Math.PI,false);sh.lineTo(-6,0);
  const arch=new THREE.Mesh(new THREE.ShapeGeometry(sh,24),lmGlass);arch.position.set(cx,0.3,zmin-4.03);arch.rotation.y=Math.PI;g.add(arch);
  const tri=new THREE.Shape();tri.moveTo(-9.6,0);tri.lineTo(9.6,0);tri.lineTo(0,4.2);tri.closePath();
  const ped=new THREE.Mesh(new THREE.ExtrudeGeometry(tri,{depth:5.2,bevelEnabled:false}),lmStone);ped.position.set(cx,21,zmin+1.1);ped.rotation.y=Math.PI;ped.castShadow=true;g.add(ped);
  const clock=canvasTex(128,128,(k)=>{k.fillStyle='#f6f3ea';k.beginPath();k.arc(64,64,62,0,7);k.fill();k.strokeStyle='#222';k.lineWidth=5;k.beginPath();k.arc(64,64,58,0,7);k.stroke();
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2;k.fillStyle='#222';k.fillRect(64+Math.sin(a)*50-2,64-Math.cos(a)*50-2,4,4)}k.lineWidth=5;k.beginPath();k.moveTo(64,64);k.lineTo(64,24);k.moveTo(64,64);k.lineTo(92,76);k.stroke()});
  clock.wrapS=clock.wrapT=THREE.ClampToEdgeWrapping;
  const ck=new THREE.Mesh(new THREE.CircleGeometry(1.8,32),new THREE.MeshBasicMaterial({map:clock}));ck.position.set(cx,18.5,zmin-4.05);ck.rotation.y=Math.PI;g.add(ck);
  const sign=lmText('URGANCH',16,2.2,'#f4efe0','#1c3f6e');sign.position.set(cx,H+1.6,zmin-4.3);sign.rotation.y=Math.PI;g.add(sign);
  // dome on a drum behind the portal
  const drum=new THREE.Mesh(new THREE.CylinderGeometry(7,7,2.2,24),lmStone);drum.position.set(cx,H+1.1,cz);g.add(drum);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(7,24,12,0,Math.PI*2,0,Math.PI/2),lmDome);dome.position.set(cx,H+2.2,cz);g.add(dome);
  const spire=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.35,2.4,8),lmGold);spire.position.set(cx,H+2.2+7+1.1,cz);g.add(spire);
  // platform canopy on the track side, then two tracks with ballast and sleepers
  const canopy=new THREE.Mesh(new THREE.BoxGeometry(ob.hu*2+10,0.4,9),lmWhite);canopy.position.set(cx,5.6,zmax+5.5);canopy.castShadow=true;g.add(canopy);
  for(let u=-ob.hu-4;u<=ob.hu+4;u+=8)for(const v of[1.5,8.5]){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,5.5,8),lmSteel);c.position.set(cx+u,2.75,zmax+v);g.add(c)}
  const tg=GB(),BAL=hex('#6b655c'),RAIL=hex('#b8bcbf'),SLP=hex('#4a4038'),PLT=hex('#c9c2b3');
  ribbon(tg,cx-ob.hu-8,zmax+0.2,cx+ob.hu+8,zmax+0.2,0.1,0.9,PLT);
  triUp(tg,cx-ob.hu-8,zmax,cx+ob.hu+8,zmax,cx+ob.hu+8,zmax+10,0.9,PLT,0,0);triUp(tg,cx-ob.hu-8,zmax,cx+ob.hu+8,zmax+10,cx-ob.hu-8,zmax+10,0.9,PLT,0,0);
  for(const tz of[zmax+13,zmax+18.5]){
    ribbon(tg,cx-420,tz,cx+420,tz,4.2,0.12,BAL);
    for(let u=-420;u<420;u+=0.72)ribbon(tg,cx+u,tz-1.3,cx+u,tz+1.3,0.24,0.2,SLP);
    for(const s of[-0.76,0.76])ribbon(tg,cx-420,tz+s,cx+420,tz+s,0.08,0.3,RAIL);
  }
  const tm=toMesh(tg,new THREE.MeshLambertMaterial({vertexColors:true}));tm.receiveShadow=true;g.add(tm);
  scene.add(g);
  lmPoi(cx,zmin-12,LM.station.name);
}

// ---- airport: glass terminal with a wide white roof and canopy, control tower, runway, aprons, two airliners ----
function lmAirliner(){
  const g=new THREE.Group(),W=lmWhite,B=new THREE.MeshLambertMaterial({color:0x1d5aa8});
  const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;g.add(m);return m};
  const fus=new THREE.CylinderGeometry(1.9,1.9,28,16);fus.rotateX(Math.PI/2);add(fus,W,0,3.6,0);
  const nose=new THREE.ConeGeometry(1.9,5,16);nose.rotateX(Math.PI/2);add(nose,W,0,3.6,16.5);
  const tailc=new THREE.ConeGeometry(1.9,8,16);tailc.rotateX(-Math.PI/2);add(tailc,W,0,4.2,-18);
  for(const s of[-1,1]){const wg=new THREE.BoxGeometry(14,0.35,4.5);add(wg,W,s*8.5,2.6,-1,0,s*0.35,s*0.05);
    const en=new THREE.CylinderGeometry(1.0,1.0,3.6,12);en.rotateX(Math.PI/2);add(en,new THREE.MeshLambertMaterial({color:0xcfd4d7}),s*5.5,1.9,0.8);
    add(new THREE.BoxGeometry(5,0.25,2.2),W,s*3.6,4.5,-16.5,0,s*0.3,0)}
  add(new THREE.BoxGeometry(0.4,5.5,4.5),B,0,8.5,-16.5,0.35);
  add(new THREE.BoxGeometry(0.2,2.4,30),new THREE.MeshLambertMaterial({color:0x1d8f3c}),0,3.2,0);
  const gear=new THREE.CylinderGeometry(0.12,0.12,1.9,6);for(const [x,z] of[[0,12],[-1.6,-1],[1.6,-1]])add(gear,lmDark,x,0.95,z);
  return g;
}
function buildAirport(){
  const g=new THREE.Group();
  // ground: runway with a centreline, concrete aprons
  const rg=GB(),RW=hex('#3b3d40'),CL=hex('#e8e6dc'),AP=hex('#8e9094');
  for(const a of LM.aprons)polyFill(rg,a.flat(),0.045,AP);
  const r=LM.runway;for(let i=0;i<r.length-1;i++){ribbon(rg,r[i][0],r[i][1],r[i+1][0],r[i+1][1],45,0.05,RW);
    const L=Math.hypot(r[i+1][0]-r[i][0],r[i+1][1]-r[i][1]),ux=(r[i+1][0]-r[i][0])/L,uz=(r[i+1][1]-r[i][1])/L;
    for(let s=10;s<L-30;s+=60)ribbon(rg,r[i][0]+ux*s,r[i][1]+uz*s,r[i][0]+ux*(s+30),r[i][1]+uz*(s+30),0.9,0.06,CL)}
  const rm=toMesh(rg,new THREE.MeshLambertMaterial({vertexColors:true}));rm.receiveShadow=true;g.add(rm);
  // terminals: curtain-wall atlas on the real outlines, flat roof, white overhanging roof slab on the oriented box
  const bb=BB(),wc=lin('#eef1f2'),roofC=lin('#d6d8d6'),ty=TY.o;
  for(const [key,H] of[['terminal',10.8],['terminal2',8.0]]){
    const pts=LM[key].pts,n=pts.length;let A=0;for(let i=0;i<n;i++){const a=pts[i],c=pts[(i+1)%n];A+=a[0]*c[1]-c[0]*a[1]}
    for(let i=0;i<n;i++){const ax=pts[i][0],az=pts[i][1],bx=pts[(i+1)%n][0],bz=pts[(i+1)%n][1],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<0.3)continue;
      const nx=A>0?dz/L:-dz/L,nz=A>0?-dx/L:dx/L,nb=Math.max(1,Math.round(L/ty.bw));
      bWall(bb,ax,az,bx,bz,nx,nz,0,4.4,nb/4,0,1,wc,ty.gr);bWall(bb,ax,az,bx,bz,nx,nz,4.4,H,nb/4,0,Math.max(1,Math.round((H-4.4)/3.6))/4,wc,ty.up);
      bWall(bb,ax,az,bx,bz,nx,nz,H,H+0.5,0.5,0.5,0.5,roofC,AT.SOLID)}
    const tris=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]);
    for(const t of tris){const q=t.map(j=>[pts[j][0],H+0.5,pts[j][1],pts[j][0]/8,pts[j][1]/8]);bTri(bb,q[0],q[1],q[2],roofC,AT.R_FLAT,0,1,0)}
    const ob=polyOBB(pts);bBox(bb,ob.cx,ob.cz,ob.ex,ob.ez,ob.hu+3,ob.hv+3,H+0.5,H+1.3,lin('#f4f4f1'),AT.SOLID);
    lmCollide(pts);
  }
  const bm=bMesh(bb,bldMat);bm.castShadow=true;bm.receiveShadow=true;g.add(bm);
  // entrance side faces the city (+z): canopy on columns, lettering on the roof edge
  const ob=polyOBB(LM.terminal.pts);let vx=-ob.ez,vz=ob.ex;if(vz<0){vx=-vx;vz=-vz}
  const fx=ob.cx+vx*(ob.hv+7),fz=ob.cz+vz*(ob.hv+7),rotY=Math.atan2(vx,vz);
  const can=new THREE.Mesh(new THREE.BoxGeometry(36,0.5,9),lmWhite);can.position.set(fx,5.6,fz);can.rotation.y=rotY;can.castShadow=true;g.add(can);
  for(const u of[-15,-5,5,15])for(const v of[-3.5,3.5]){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,5.5,10),lmSteel);c.position.set(fx+ob.ex*u+vx*v,2.75,fz+ob.ez*u+vz*v);g.add(c)}
  const sign=lmText('URGANCH',26,2.6,'#ffffff','#1c3f6e');sign.position.set(ob.cx+vx*(ob.hv+3.2),10.8+2.7,ob.cz+vz*(ob.hv+3.2));sign.rotation.y=rotY;g.add(sign);
  // control tower on the airfield side
  const tx=ob.cx-vx*(ob.hv+28)+ob.ex*30,tz=ob.cz-vz*(ob.hv+28)+ob.ez*30;
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.2,26,16),lmWhite);shaft.position.set(tx,13,tz);shaft.castShadow=true;g.add(shaft);
  const cab=new THREE.Mesh(new THREE.CylinderGeometry(5.2,4.2,4.5,16),lmWhite);cab.position.set(tx,28.2,tz);cab.castShadow=true;g.add(cab);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(5.3,5.3,2.2,16,1,true),new THREE.MeshLambertMaterial({color:0x17262f,side:THREE.DoubleSide}));band.position.set(tx,29.2,tz);g.add(band);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(5.6,5.6,0.5,16),lmWhite);top.position.set(tx,30.7,tz);g.add(top);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,8,6),lmSteel);mast.position.set(tx,34.9,tz);g.add(mast);
  lmCollide([[tx-3.2,tz-3.2],[tx+3.2,tz-3.2],[tx+3.2,tz+3.2],[tx-3.2,tz+3.2]]);
  // two airliners on the main apron, noses toward the terminal
  for(const [px,pz,ry] of[[300,-4105,rotY+0.3],[385,-4030,rotY-0.2]]){const a=lmAirliner();a.position.set(px,0,pz);a.rotation.y=ry;g.add(a)}
  scene.add(g);
  lmPoi(fx,fz+30,LM.terminal.name);
}
function buildLandmarks(){try{buildMonument()}catch(e){console.warn('monument',e)}try{buildStation()}catch(e){console.warn('station',e)}try{buildAirport()}catch(e){console.warn('airport',e)}}
