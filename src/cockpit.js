// ---------------- cockpit (interior driver view) ----------------
// The player's real body stays visible (hood, mirrors, roof shadow) with its paint drawn front-side only so the
// cabin is not boxed in; a detailed interior is built per car from the body profile: soft-touch dashboard with a
// cowled gauge cluster (live needles), centre stack with the minimap screen and controls, leather steering wheel
// with airbag hub, fabric pillars/headliner/visors, door cards, seats, carpet, faint glass reflections, and a
// live rear-view mirror on desktop.
let cockpit=null,ckGauge=null,ckGaugeCtx=null,ckScreenTex=null,ckMirrorRT=null,ckMirCam=null,ckN=0,ckLookYaw=0,ckLookPitch=0,ckDrag=null,ckOn=false;
const ckV=new THREE.Vector3(),ckV2=new THREE.Vector3(),ckQ=new THREE.Quaternion(),ckY=new THREE.Vector3(0,1,0);
function ckNoiseTex(base,amp,n,rep){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,n,n);
  const im=x.getImageData(0,0,n,n),d=im.data;for(let i=0;i<d.length;i+=4){const v=(rnd()-0.5)*amp;d[i]+=v;d[i+1]+=v;d[i+2]+=v}x.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
let CKM=null;
function ckMats(){
  if(CKM)return CKM;
  const env=(m,i)=>{if(envDay){m.envMap=envDay;m.envMapIntensity=i;m.userData.envI=i;envMats.push(m)}return m};
  const S=(o,i)=>env(new THREE.MeshStandardMaterial(o),i===undefined?0.35:i);
  const grain=ckNoiseTex('#808080',26,128,10),fabric=ckNoiseTex('#9a9a9a',40,128,18),leather=ckNoiseTex('#7a7a7a',30,64,14);
  CKM={
    dash:S({color:'#34353a',roughness:0.9,map:grain,emissive:'#2a2b2f'}),dashLow:S({color:'#2a2b2f',roughness:0.85,map:grain,emissive:'#202124'}),
    soft:S({color:'#3f4045',roughness:0.95,map:grain,emissive:'#2c2d31'}),
    accent:S({color:'#9a9fa5',metalness:0.75,roughness:0.32},0.9),chrome:S({color:'#d9dde1',metalness:1,roughness:0.16},1.2),
    gloss:S({color:'#16171a',metalness:0.3,roughness:0.18,emissive:'#0e0f11'},0.8),
    liner:S({color:'#d4d6d8',roughness:1,map:fabric,emissive:'#9a9c9f'},0.15),pillar:S({color:'#c8cacc',roughness:1,map:fabric,emissive:'#7f8184'},0.15),
    door:S({color:'#44454a',roughness:0.85,map:grain,emissive:'#2e2f33'}),doorIns:S({color:'#6a675f',roughness:1,map:fabric,emissive:'#3e3c37'}),
    seat:S({color:'#3c3d42',roughness:1,map:fabric,emissive:'#2a2b2f'}),seatIns:S({color:'#55555a',roughness:1,map:fabric,emissive:'#35353a'}),
    leather:S({color:'#26262a',roughness:0.55,map:leather,emissive:'#1e1e21'},0.6),carpet:S({color:'#1a1a1c',roughness:1,map:fabric},0),
    rubber:S({color:'#18181a',roughness:0.9,emissive:'#101012'},0.1),
    led:new THREE.MeshBasicMaterial({color:'#ffb347'}),ledB:new THREE.MeshBasicMaterial({color:'#5ec8ff'}),hazard:new THREE.MeshBasicMaterial({color:'#d4231c'}),
    glass:env(new THREE.MeshPhysicalMaterial({color:'#d8e6ee',metalness:0,roughness:0.04,transparent:true,opacity:0.07,depthWrite:false,side:THREE.DoubleSide}),0.9),
    strip:new THREE.MeshBasicMaterial({color:'#123a4a',transparent:true,opacity:0.32,depthWrite:false,side:THREE.DoubleSide})};
  {const mc=document.createElement('canvas');mc.width=64;mc.height=32;const x=mc.getContext('2d'),gr=x.createLinearGradient(0,0,0,32);
    gr.addColorStop(0,'#cfe2ef');gr.addColorStop(0.55,'#8fb0c6');gr.addColorStop(0.62,'#6f7a72');gr.addColorStop(1,'#4c5552');x.fillStyle=gr;x.fillRect(0,0,64,32);
    const t=new THREE.CanvasTexture(mc);t.encoding=THREE.sRGBEncoding;CKM.mirror=new THREE.MeshBasicMaterial({map:t})}
  for(const k of['dash','dashLow','soft','accent','chrome','gloss','liner','pillar','door','doorIns','seat','seatIns','leather','carpet','rubber']){CKM[k].color.convertSRGBToLinear();if(CKM[k].emissive)CKM[k].emissive.convertSRGBToLinear()}
  CKM.glass.color.convertSRGBToLinear();
  return CKM;
}
// box with rounded edges (w x h x d, edge radius r), centred
function rbox(w,h,d,r){r=Math.min(r,w/2-0.001,h/2-0.001,d/2-0.001);const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
  s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(0.001,d-2*r),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:4});
  g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return g}
function buildCockpit(sp){
  const M=ckMats(),f=sp.f,hw=sp.wid/2,g=new THREE.Group();g.name='cockpit';
  const b=f.belt,ex=hw*0.42,ey=Math.min(f.roof-0.27,f.belt+0.33),ez=Math.min(f.xrf-0.38,f.xa-0.9);
  g.userData.eye=new THREE.Vector3(ex,ey+0.05,ez-0.2);
  const add=(geo,m,x,y,z,rx,ry,rz,par)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);(par||g).add(o);return o};
  const W=sp.wid-0.1,zt=ez+0.8;
  // ---- dashboard: rounded profile extruded across the cabin ----
  {const s=new THREE.Shape(),z0=f.xa+0.06;
    s.moveTo(z0,b+0.02);s.bezierCurveTo(z0-0.15,b+0.06,zt+0.2,b+0.1,zt+0.03,b+0.085);s.quadraticCurveTo(zt-0.03,b+0.08,zt-0.03,b+0.03);
    s.quadraticCurveTo(zt-0.02,b-0.06,zt+0.04,b-0.1);s.lineTo(zt+0.06,b-0.38);s.lineTo(z0,b-0.38);s.closePath();
    const dg=new THREE.ExtrudeGeometry(s,{depth:W-0.04,bevelEnabled:true,bevelSize:0.02,bevelThickness:0.02,bevelSegments:2,curveSegments:10});
    dg.rotateY(-Math.PI/2);dg.translate((W-0.04)/2,0,0);dg.computeVertexNormals();add(dg,M.dash,0,0,0);
    add(rbox(W-0.06,0.24,0.1,0.03),M.dashLow,0,b-0.26,zt+0.06,-0.18);
    add(rbox(W-0.12,0.022,0.02,0.008),M.accent,0,b-0.085,zt+0.005,-0.1);
    add(new THREE.BoxGeometry(0.42,0.004,0.004),M.rubber,-hw*0.45,b-0.13,zt+0.035);add(new THREE.BoxGeometry(0.004,0.15,0.004),M.rubber,-hw*0.45-0.21,b-0.2,zt+0.05);
    add(rbox(0.09,0.018,0.012,0.006),M.accent,-hw*0.45,b-0.15,zt+0.04);
    for(let k=0;k<14;k++)add(new THREE.BoxGeometry(0.012,0.004,0.12),M.rubber,-W*0.35+k*W*0.7/13,b+0.055,f.xa-0.05);
  }
  // ---- instrument cluster: cowl, deep-set gauges, glass ----
  {const cow=new THREE.CylinderGeometry(0.22,0.22,0.17,24,1,true,-Math.PI/2,Math.PI);cow.rotateX(Math.PI/2);cow.scale(1,0.42,1);
    const cm=M.soft.clone();cm.side=THREE.DoubleSide;add(cow,cm,ex,b+0.105,zt-0.11);add(rbox(0.42,0.12,0.06,0.02),M.dash,ex,b+0.04,zt-0.06);
    const gc=document.createElement('canvas');gc.width=1024;gc.height=400;ckGaugeCtx=gc.getContext('2d');ckGauge=new THREE.CanvasTexture(gc);ckGauge.encoding=THREE.sRGBEncoding;ckGauge.anisotropy=4;
    const gp=new THREE.Mesh(new THREE.PlaneGeometry(0.38,0.148),new THREE.MeshBasicMaterial({map:ckGauge}));gp.position.set(ex,b+0.1,zt-0.095);gp.rotation.set(-0.12,Math.PI,0);g.add(gp);
    add(new THREE.PlaneGeometry(0.4,0.16),M.glass,ex,b+0.102,zt-0.13,-0.12,Math.PI,0);
  }
  // ---- centre stack: screen, vents, climate, hazard ----
  {const cz=zt+0.015;
    add(rbox(0.3,0.36,0.05,0.02),M.dashLow,0,b-0.12,cz+0.01,-0.12);
    add(rbox(0.24,0.15,0.02,0.012),M.gloss,0,b-0.01,cz-0.02,-0.12);
    ckScreenTex=new THREE.CanvasTexture($('mini'));ckScreenTex.encoding=THREE.sRGBEncoding;
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.135,0.135),new THREE.MeshBasicMaterial({map:ckScreenTex}));scr.position.set(0,b-0.01,cz-0.032);scr.rotation.set(-0.12,Math.PI,0);g.add(scr);
    for(const s of[-1,1]){add(rbox(0.04,0.13,0.012,0.005),M.gloss,s*0.1,b-0.01,cz-0.03,-0.12);for(let k=0;k<4;k++)add(new THREE.BoxGeometry(0.022,0.012,0.004),M.accent,s*0.1,b+0.035-k*0.03,cz-0.037,-0.12)}
    for(const vx of[-0.06,0.06,-hw*0.72,hw*0.72]){const side=Math.abs(vx)>0.1,vy=b-0.12+(side?0.06:0),vz=cz+(side?-0.01:-0.025);
      add(rbox(0.1,0.05,0.03,0.012),M.accent,vx,vy,vz,-0.1);add(rbox(0.088,0.04,0.02,0.01),M.rubber,vx,vy,vz-0.006,-0.1);
      for(let k=0;k<4;k++)add(new THREE.BoxGeometry(0.084,0.003,0.016),M.gloss,vx,vy-0.015+k*0.01,vz-0.012,-0.1)}
    add(rbox(0.03,0.016,0.012,0.004),M.gloss,0,b-0.165,cz-0.03,-0.12);add(new THREE.CircleGeometry(0.006,3),M.hazard,0,b-0.165,cz-0.037,-0.12,Math.PI,0);
    for(const kx of[-0.08,0,0.08]){add(new THREE.CylinderGeometry(0.022,0.024,0.025,20),M.gloss,kx,b-0.215,cz-0.03,Math.PI/2-0.12);add(new THREE.TorusGeometry(0.023,0.003,6,24),M.chrome,kx,b-0.215,cz-0.045,-0.12,Math.PI,0)}
    for(let k=0;k<5;k++){add(rbox(0.032,0.016,0.01,0.004),M.gloss,-0.08+k*0.04,b-0.26,cz-0.025,-0.12);add(new THREE.BoxGeometry(0.008,0.002,0.002),k%2?M.led:M.ledB,-0.08+k*0.04,b-0.254,cz-0.032,-0.12)}
  }
  // ---- console tunnel, gear lever with boot, handbrake, cupholders ----
  {add(rbox(0.24,0.2,0.95,0.04),M.dashLow,0,b-0.46,ez+0.28);add(rbox(0.2,0.012,0.6,0.005),M.gloss,0,b-0.355,ez+0.28);
    add(new THREE.CylinderGeometry(0.02,0.055,0.08,12),M.leather,0,b-0.31,ez+0.42);
    add(new THREE.CylinderGeometry(0.011,0.011,0.12,8),M.chrome,0,b-0.24,ez+0.43,-0.15);const knob=add(new THREE.SphereGeometry(0.03,16,12),M.leather,0,b-0.18,ez+0.44);knob.scale.set(1,0.85,1.1);
    add(new THREE.TorusGeometry(0.029,0.003,6,20),M.chrome,0,b-0.193,ez+0.44,Math.PI/2);
    add(rbox(0.045,0.04,0.24,0.015),M.leather,0,b-0.33,ez+0.12,0.22);add(rbox(0.05,0.012,0.05,0.004),M.chrome,0,b-0.305,ez+0.235,0.22);
    for(const cz of[ez+0.24,ez+0.32])add(new THREE.CylinderGeometry(0.035,0.035,0.01,20),M.rubber,0,b-0.349,cz);
  }
  // ---- steering wheel: leather rim, spokes, airbag hub, column shroud and stalks ----
  {const sw=new THREE.Group();sw.position.set(ex,b-0.075,ez+0.47);sw.rotation.x=-0.38;g.add(sw);
    add(new THREE.TorusGeometry(0.188,0.022,14,64),M.leather,0,0,0,0,0,0,sw);
    const hub=add(new THREE.SphereGeometry(1,24,16),M.leather,0,-0.01,-0.02,0,0,0,sw);hub.scale.set(0.078,0.066,0.03);
    add(rbox(0.13,0.1,0.03,0.012),M.dash,0,-0.012,0.005,0,0,0,sw);
    add(new THREE.CircleGeometry(0.014,20),M.chrome,0,-0.008,-0.052,0,Math.PI,0,sw);
    for(const s of[-1,1]){add(rbox(0.1,0.032,0.018,0.008),M.dash,s*0.12,-0.008,0,0,0,0,sw);
      for(let k=0;k<2;k++)add(rbox(0.014,0.012,0.006,0.003),M.gloss,s*(0.105+k*0.022),-0.004,-0.011,0,0,0,sw);
      add(rbox(0.06,0.006,0.004,0.002),M.accent,s*0.12,0.009,-0.008,0,0,0,sw)}
    add(rbox(0.04,0.12,0.018,0.008),M.dash,0,-0.12,0,0,0,0,sw);
    g.userData.wheel=sw;
    add(rbox(0.1,0.09,0.28,0.03),M.dashLow,ex,b-0.12,ez+0.62,-0.38);
    for(const s of[-1,1])add(rbox(0.12,0.016,0.016,0.006),M.dash,ex+s*0.09,b-0.08,ez+0.56,0,s*0.25,s*0.12);
  }
  // ---- pillars and headliner (fabric) ----
  {const pil=(a,bp,r,m)=>{const d=new THREE.Vector3().subVectors(bp,a),L=d.length(),c=new THREE.CylinderGeometry(r,r*1.25,L,10);c.scale(1.6,1,1);
      const o=new THREE.Mesh(c,m);o.position.copy(a).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(ckY,d.normalize());g.add(o);return o};
    for(const s of[-1,1]){pil(new THREE.Vector3(s*(hw-0.07),b+0.06,f.xa-0.02),new THREE.Vector3(s*(hw-0.15),f.roof-0.06,f.xrf+0.02),0.032,M.pillar);
      pil(new THREE.Vector3(s*(hw-0.06),b,ez-0.5),new THREE.Vector3(s*(hw-0.13),f.roof-0.06,ez-0.52),0.045,M.pillar)}
    const lgW=sp.wid-0.24,lgL=Math.max(0.6,f.xrf-f.xrr),lg=new THREE.PlaneGeometry(lgW,lgL,10,6),pa=lg.attributes.position;
    for(let i=0;i<pa.count;i++){const x=pa.getX(i)/(lgW/2);pa.setZ(i,-0.05*x*x)}lg.computeVertexNormals();
    const ln=new THREE.Mesh(lg,M.liner);ln.rotation.x=Math.PI/2;ln.position.set(0,f.roof-0.07,(f.xrf+f.xrr)/2);g.add(ln);
    add(rbox(sp.wid-0.28,0.05,0.1,0.02),M.liner,0,f.roof-0.07,f.xrf-0.01);
    add(rbox(0.2,0.035,0.14,0.015),M.liner,0,f.roof-0.095,f.xrf-0.14);for(const s of[-1,1])add(rbox(0.05,0.006,0.035,0.003),M.gloss,s*0.045,f.roof-0.113,f.xrf-0.14);
    for(const s of[-1,1]){add(rbox(0.36,0.018,0.17,0.008),M.liner,s*hw*0.45,f.roof-0.095,f.xrf-0.12,0.18);add(rbox(0.04,0.01,0.012,0.004),M.dash,s*(hw*0.45-0.15),f.roof-0.105,f.xrf-0.045)}
  }
  // ---- rear-view mirror (live render target on desktop) ----
  {add(new THREE.CylinderGeometry(0.009,0.012,0.07,8),M.gloss,0,f.roof-0.13,f.xrf-0.12);
    add(rbox(0.26,0.078,0.03,0.025),M.gloss,0,f.roof-0.175,f.xrf-0.13,0.12);
    let mm=M.mirror;
    if(Q.mirror){if(!ckMirrorRT){ckMirrorRT=new THREE.WebGLRenderTarget(384,112);ckMirCam=new THREE.PerspectiveCamera(40,384/112,0.3,260)}
      const tx=ckMirrorRT.texture;tx.repeat.x=-1;tx.offset.x=1;mm=new THREE.MeshBasicMaterial({map:tx})}
    add(new THREE.PlaneGeometry(0.235,0.06),mm,0,f.roof-0.175,f.xrf-0.147,0.12,Math.PI,0);
  }
  // ---- door cards ----
  for(const s of[-1,1]){const x=s*(hw-0.035),z0=f.xa-0.02,z1=ez-0.5,L=z0-z1,zc=(z0+z1)/2;
    add(rbox(0.05,0.5,L,0.02),M.door,x,b-0.22,zc);
    add(rbox(0.09,0.05,L-0.02,0.022),M.soft,x-s*0.02,b+0.015,zc);
    add(rbox(0.02,0.18,L*0.6,0.015),M.doorIns,x-s*0.027,b-0.13,zc-L*0.05);
    add(rbox(0.11,0.05,L*0.45,0.02),M.soft,x-s*0.06,b-0.24,zc-L*0.12);
    add(rbox(0.02,0.03,0.11,0.01),M.chrome,x-s*0.03,b-0.08,zc+L*0.22);
    add(new THREE.CylinderGeometry(0.06,0.06,0.012,24),M.rubber,x-s*0.026,b-0.38,zc+L*0.3,0,0,Math.PI/2);
    add(rbox(0.05,0.02,0.1,0.008),M.gloss,x-s*0.085,b-0.215,zc-L*0.05);
    add(new THREE.BoxGeometry(0.03,0.012,L),M.rubber,x-s*0.005,b+0.045,zc);
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(L,f.roof-b-0.12),M.glass);sg.position.set(s*(hw-0.02),(b+f.roof)/2,zc);sg.rotation.y=Math.PI/2;g.add(sg);
  }
  // ---- seats, carpet, rear bench ----
  {const seat=(sx,sz)=>{add(rbox(0.5,0.13,0.5,0.05),M.seat,sx,b-0.45,sz);add(rbox(0.3,0.03,0.42,0.012),M.seatIns,sx,b-0.38,sz);
      const bk=new THREE.Group();bk.position.set(sx,b-0.4,sz-0.24);bk.rotation.x=-0.18;g.add(bk);
      add(rbox(0.5,0.62,0.13,0.05),M.seat,0,0.31,0,0,0,0,bk);add(rbox(0.3,0.5,0.02,0.01),M.seatIns,0,0.3,0.06,0,0,0,bk);
      for(const s of[-1,1])add(rbox(0.07,0.5,0.16,0.035),M.seat,s*0.22,0.3,0.02,0,0,0,bk);
      add(rbox(0.27,0.17,0.1,0.045),M.seat,0,0.74,0,0,0,0,bk);for(const s of[-1,1])add(new THREE.CylinderGeometry(0.007,0.007,0.08,6),M.chrome,s*0.07,0.63,0,0,0,0,bk)};
    seat(-ex,ez+0.05);seat(ex,ez+0.05);
    add(new THREE.PlaneGeometry(sp.wid-0.1,sp.len*0.62),M.carpet,0,b-0.56,ez+0.1,-Math.PI/2);
    if(f.xc<ez-0.9){add(rbox(sp.wid-0.24,0.14,0.48,0.05),M.seat,0,b-0.45,ez-0.85);add(rbox(sp.wid-0.24,0.55,0.14,0.05),M.seat,0,b-0.12,ez-1.12,-0.2)}
  }
  if(Q.mirror&&!ckMirrorRT){ckMirrorRT=new THREE.WebGLRenderTarget(384,112);ckMirCam=new THREE.PerspectiveCamera(40,384/112,0.3,260)}
  // ---- hood (crowned, body colour) with cowl and wipers; exterior mirrors ----
  {const bm=carObj&&carObj.userData.bodyM,hm=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:bm?bm.metalness:0.4,roughness:bm?bm.roughness:0.35,clearcoat:1,clearcoatRoughness:0.05});
    if(bm)hm.color=bm.color;if(envDay){hm.envMap=envDay;hm.envMapIntensity=1;hm.userData.envI=1;envMats.push(hm)}
    const hl=Math.max(0.6,f.xf+0.45-f.xa),hg=new THREE.PlaneGeometry(sp.wid-0.16,hl,12,6),pa=hg.attributes.position;
    for(let i=0;i<pa.count;i++){const x=pa.getX(i)/((sp.wid-0.16)/2),y=pa.getY(i)/hl+0.5;pa.setX(i,pa.getX(i)*(1-0.12*y*y));pa.setZ(i,0.05*(1-x*x)-0.02*y)}hg.computeVertexNormals();
    const hood=new THREE.Mesh(hg,hm);hood.rotation.x=-Math.PI/2+Math.atan2(f.hood-f.nose,hl);hood.position.set(0,(f.hood+f.nose)/2+0.01,f.xa+0.04+hl/2);g.add(hood);
    add(rbox(sp.wid-0.14,0.03,0.14,0.012),M.rubber,0,f.hood+0.02,f.xa+0.02,-0.25);
    for(const s of[-1,1]){const wp=add(rbox(0.55,0.012,0.016,0.005),M.rubber,s*0.28+0.04,f.hood+0.045,f.xa+0.06,0,0,s*0.04);
      const mx=s*(hw+0.1),my=b+0.12,mz=f.xa-0.08;const mh=new THREE.Mesh(rbox(0.19,0.12,0.08,0.035),hm);mh.position.set(mx,my,mz);g.add(mh);
      add(rbox(0.06,0.035,0.05,0.012),M.rubber,s*(hw+0.015),my-0.035,mz+0.01);
      const mg=new THREE.PlaneGeometry(0.165,0.095);let sm=M.mirror;
      if(ckMirrorRT){sm=new THREE.MeshBasicMaterial({map:ckMirrorRT.texture});const uv=mg.attributes.uv;for(let i=0;i<uv.count;i++){const u=uv.getX(i);uv.setX(i,s>0?0.55+u*0.45:u*0.45);uv.setY(i,0.15+uv.getY(i)*0.7)}}
      add(mg,sm,mx,my,mz-0.042,0,Math.PI,0)}
  }
  // ---- windscreen: faint reflections + tinted sun strip ----
  {const wl=Math.hypot(f.xa-f.xrf,f.roof-b),wa=Math.atan2(f.xa-f.xrf,f.roof-b);
    const ws=new THREE.Mesh(new THREE.PlaneGeometry(sp.wid-0.18,wl),M.glass);ws.position.set(0,(b+f.roof)/2+0.01,(f.xa+f.xrf)/2-0.01);ws.rotation.x=-wa;g.add(ws);
    const st=new THREE.Mesh(new THREE.PlaneGeometry(sp.wid-0.18,wl*0.14),M.strip);st.position.set(0,f.roof-0.03-wl*0.07*Math.cos(wa),f.xrf+wl*0.07*Math.sin(wa)-0.01);st.rotation.x=-wa;g.add(st);
  }
  g.visible=false;
  g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=!o.material.transparent&&!o.material.isMeshBasicMaterial}});
  return g;
}
function drawGauges(kmh,rpm,gear){
  const c=ckGaugeCtx;if(!c)return;
  c.fillStyle='#050607';c.fillRect(0,0,1024,400);
  const dial=(cx,cy,r,max,step,val,lbl,red)=>{
    c.save();c.translate(cx,cy);
    const gr=c.createRadialGradient(0,0,r*0.2,0,0,r);gr.addColorStop(0,'#14181c');gr.addColorStop(1,'#08090b');c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.strokeStyle='#8d949b';c.lineWidth=7;c.beginPath();c.arc(0,0,r+3,0,7);c.stroke();c.strokeStyle='#2b3035';c.lineWidth=2;c.beginPath();c.arc(0,0,r-4,0,7);c.stroke();
    const a0=Math.PI*0.75,a1=Math.PI*2.25;
    if(red){c.strokeStyle='rgba(255,60,40,0.85)';c.lineWidth=10;c.beginPath();c.arc(0,0,r-14,a0+(a1-a0)*red/max,a1);c.stroke()}
    for(let v=0;v<=max+1e-6;v+=step/4){const a=a0+(a1-a0)*v/max,maj=Math.abs(v/step-Math.round(v/step))<0.01,mid=!maj&&Math.abs(v/(step/2)-Math.round(v/(step/2)))<0.01;
      c.strokeStyle='#eef3f6';c.lineWidth=maj?5:mid?3:1.6;const l=maj?28:mid?18:11;
      c.beginPath();c.moveTo(Math.cos(a)*(r-8),Math.sin(a)*(r-8));c.lineTo(Math.cos(a)*(r-8-l),Math.sin(a)*(r-8-l));c.stroke();
      if(maj){c.fillStyle='#f2f6f8';c.font='bold 30px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(Math.round(v)),Math.cos(a)*(r-62),Math.sin(a)*(r-62))}}
    const a=a0+(a1-a0)*Math.min(1,Math.max(0,val)/max);
    c.shadowColor='rgba(255,90,40,0.8)';c.shadowBlur=12;c.strokeStyle='#ff5a24';c.lineWidth=7;c.lineCap='round';
    c.beginPath();c.moveTo(-Math.cos(a)*22,-Math.sin(a)*22);c.lineTo(Math.cos(a)*(r-20),Math.sin(a)*(r-20));c.stroke();c.shadowBlur=0;
    const hg=c.createRadialGradient(-4,-4,2,0,0,20);hg.addColorStop(0,'#5a6168');hg.addColorStop(1,'#1a1d20');c.fillStyle=hg;c.beginPath();c.arc(0,0,18,0,7);c.fill();
    c.fillStyle='#9fb0b9';c.font='22px Arial';c.textAlign='center';c.fillText(lbl,0,r*0.5);c.restore()};
  dial(222,205,180,8,1,rpm/1000,'x1000 /мин',6);
  dial(802,205,180,200,20,kmh,'км/ч');
  c.fillStyle='#0b1013';c.fillRect(436,110,152,190);c.strokeStyle='#1f2a30';c.lineWidth=2;c.strokeRect(436,110,152,190);
  c.fillStyle='#7fe3ff';c.font='bold 62px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(Math.round(kmh)),512,168);
  c.fillStyle='#8aa0aa';c.font='20px Arial';c.fillText('км/ч',512,210);
  c.fillStyle='#e8eef2';c.font='bold 38px Arial';c.fillText(P.fwd<-0.5?'R':gear?'D'+gear:'N',512,262);
  c.fillStyle=night?'#36d36c':'#1c2a20';c.beginPath();c.arc(470,345,9,0,7);c.fill();
  c.fillStyle=P.nitro<0.2?'#ff4a3a':'#1d262b';c.fillRect(498,337,36,16);
  c.fillStyle=(P.limit&&kmh>P.limit+10)?'#ffb020':'#1d262b';c.beginPath();c.arc(556,345,9,0,7);c.fill();
  ckGauge.needsUpdate=true;
}
function setCockpitVisible(on){
  ckOn=on;if(!carObj)return;const sign=carObj.userData.sign,bm=carObj.userData.bodyM;
  // inside: the body shell is drawn into the shadow map only (roof and pillars shade the cabin) and other exterior parts are hidden
  if(bm){bm.colorWrite=!on;bm.depthWrite=!on;bm.needsUpdate=true}
  for(const ch of carObj.children){
    if(ch===cockpit){ch.visible=on;continue}
    if(ch.isLight||ch===headlight.target)continue;
    if(ch===sign){ch.visible=!on&&S.taxi;continue}
    if(ch.isMesh&&ch.material!==bm&&ch.geometry.type!=='PlaneGeometry'){ch.visible=!on;continue}
    ch.visible=true;
  }
  const sc=sun.shadow.camera,R=on?45:90;if(sc.right!==R){Object.assign(sc,{left:-R,right:R,top:R,bottom:-R});sc.updateProjectionMatrix()}
  document.body.classList.toggle('incab',on);
}
function stepCockpit(dt,kmh){
  if(!cockpit||!cockpit.visible)return;
  ckN++;
  cockpit.userData.wheel.rotation.z=-P.steer*5;
  if(CKM&&CKM._night!==night){CKM._night=night;for(const k in CKM){const m=CKM[k];if(m&&m.emissive)m.emissiveIntensity=night?0.18:1}}
  if(ckN%2===0){const rpm=eng?eng.rpm:900+kmh*30;drawGauges(kmh,rpm,eng?eng.gear:1)}
  if(ckN%3===0&&ckScreenTex)ckScreenTex.needsUpdate=true;
  if(!ckDrag){ckLookYaw*=Math.exp(-dt*2.5);ckLookPitch*=Math.exp(-dt*2.5)}
}
function cockpitCamera(dt,kmh){
  const e=cockpit.userData.eye,vib=Math.min(1,kmh/120)*(P.offroad?0.01:0.0018),t=performance.now()/1000;
  const sway=Math.sin(t*1.7)*0.002*Math.min(1,kmh/40);
  ckV.set(e.x+(rnd()-0.5)*vib+sway,e.y+(rnd()-0.5)*vib,e.z);carObj.localToWorld(ckV);camera.position.copy(ckV);
  if(P.shake>0){camera.position.y+=(rnd()-0.5)*P.shake*0.06;P.shake=Math.max(0,P.shake-dt*2.5)}
  const yaw=ckLookYaw+P.steer*0.28*Math.min(1,Math.abs(P.fwd)/8),pitch=-0.09+ckLookPitch;
  ckV2.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  carObj.getWorldQuaternion(ckQ);ckV2.applyQuaternion(ckQ);
  camera.up.set(0,1,0).applyQuaternion(ckQ);
  camera.lookAt(ckV.add(ckV2));
}
function renderMirror(){
  if(!ckMirrorRT||!cockpit||!cockpit.visible||ckN%3!==0)return;
  const f=spec().f;ckV.set(0,f.roof+0.05,f.xrr-0.4);carObj.localToWorld(ckV);ckMirCam.position.copy(ckV);
  ckV2.set(0,f.roof-0.8,f.xrr-30);carObj.localToWorld(ckV2);ckMirCam.lookAt(ckV2);
  const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;const bv=[];
  for(const ch of carObj.children)if(ch.visible&&!ch.isLight){bv.push(ch);ch.visible=false}
  renderer.setRenderTarget(ckMirrorRT);renderer.render(scene,ckMirCam);renderer.setRenderTarget(null);
  for(const ch of bv)ch.visible=true;renderer.shadowMap.autoUpdate=au;
}
// drag (mouse or finger on the 3D view) to look around inside the cabin
(function(){
  const el=renderer.domElement;
  el.addEventListener('pointerdown',e=>{if(camMode!==2)return;ckDrag={x:e.clientX,y:e.clientY,yaw:ckLookYaw,pitch:ckLookPitch}});
  addEventListener('pointermove',e=>{if(!ckDrag)return;ckLookYaw=Math.max(-2.3,Math.min(2.3,ckDrag.yaw-(e.clientX-ckDrag.x)*0.006));ckLookPitch=Math.max(-0.6,Math.min(0.5,ckDrag.pitch-(e.clientY-ckDrag.y)*0.005))});
  addEventListener('pointerup',()=>{ckDrag=null});addEventListener('pointercancel',()=>{ckDrag=null});
})();
const CAM_NAMES=['Камера: сзади','Камера: дальняя','Вид из салона · потяните, чтобы осмотреться'];
function cycleCam(){camMode=(camMode+1)%3;setCockpitVisible(camMode===2);ckLookYaw=ckLookPitch=0;toast(CAM_NAMES[camMode])}
