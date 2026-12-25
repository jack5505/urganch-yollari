// ---------------- pedestrians ----------------
// Articulated people (pelvis, spine, head, two-segment arms and legs) drawn as instanced parts.
// Varied age, height, build and local clothing; gait with knee/elbow flex; pairs, chatting groups, phone calls.
const PED=[],PED_N=Q.peds;let pedParts=null,pedHitCd=0,pedFrame=0;
const PP={
  skin:['#d9a982','#c8956c','#e2b590','#b98260','#d4a07a','#c28a63'],
  shirt:['#f2f0ea','#dfe7f2','#2f6fc0','#1d2226','#8c1f28','#3d6b4f','#d9c8a5','#7a7f85','#c75b39','#4a5a7a','#e8e2d0','#b9c9d8'],
  jacket:['#1e2328','#2b3038','#3b3a36','#4a3a2c','#26303f','#5a5f66','#5b4a3a'],
  pants:['#1f2a44','#151719','#2c2f33','#4a4d52','#6b5e48','#2e3b2f','#3a4a66'],
  jeans:['#2c3e66','#3a4f80','#1d2a44','#4b5f8a'],
  dress:['#7a1f3d','#1f4f8c','#2f6b5a','#8a3c8f','#c2482f','#d9a520','#1d6f7a','#5a2a6b','#b83265','#355e3b','#e6d9c3','#a0522d'],
  dressOld:['#2b2f3a','#3a2f3f','#2f3b35','#4a3a33','#50463a'],
  scarf:['#f4efe6','#e8c8d8','#c9dbe8','#f2d7a0','#d24a5c','#3a6fb0','#8a6fb0','#e6e6e6','#9fc7a8','#f0a8a0'],
  top:['#f2f0ea','#e8b4b8','#9fc3e6','#1d2226','#c8a2c8','#efe2b0','#e07a5f'],
  kid:['#e63946','#2a9d8f','#f4a261','#457b9d','#ffb703','#8ecae6','#f2f0ea'],
  chapan:['#1f2f5a','#3a1f4a','#1d3b33','#4a2a20'],
  hair:['#16110e','#2b1d14','#3a2a1e','#0d0d0d','#4a3524'],gray:['#8a8682','#b5b0aa','#d9d6d0'],
  shoes:['#1a1a1a','#3b2a1e','#e8e6e0','#2a2a35','#5a4632'],
  bag:['#f4f4f2','#1d1d1d','#d8d2c4','#3a6fb0','#7a1f3d'],pack:['#1f3f8c','#c8102e','#2b2b2b','#3d7a4f','#e2a400']};
function mergeG(list){
  let n=0;const parts=list.map(g=>{g=g.index?g.toNonIndexed():g;n+=g.attributes.position.count;return g});
  const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
  for(const g of parts){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));return G}
function initPeds(){
  const V2=(a,b)=>new THREE.Vector2(a,b);
  // body-space units: an adult of 1.75 m; joints are geometry origins, limbs hang along -y
  const torsoG=new THREE.LatheGeometry([V2(0.001,-0.02),V2(0.148,0),V2(0.158,0.1),V2(0.172,0.26),V2(0.196,0.4),V2(0.19,0.47),V2(0.12,0.53),V2(0.05,0.55)],12);torsoG.scale(1,1,0.6);
  const pelvisG=new THREE.CylinderGeometry(0.128,0.152,0.2,12);pelvisG.scale(1,1,0.66);
  const neckG=new THREE.CylinderGeometry(0.045,0.052,0.12,8);
  const nose=new THREE.ConeGeometry(0.018,0.045,5);nose.rotateX(Math.PI/2);nose.translate(0,-0.005,0.1);
  const earL=new THREE.SphereGeometry(0.022,5,4);earL.scale(0.5,1,0.8);earL.translate(-0.095,0,0);const earR=earL.clone();earR.translate(0.19,0,0);
  const skull=new THREE.SphereGeometry(0.1,14,10);skull.scale(0.92,1.12,1);
  const headG=mergeG([skull,nose,earL,earR]);
  const hairTop=new THREE.SphereGeometry(0.108,14,6,0,Math.PI*2,0,Math.PI*0.34);const hairBk=new THREE.SphereGeometry(0.108,12,8,Math.PI/2+1.2,Math.PI*2-2.4,Math.PI*0.3,Math.PI*0.32);
  const hairS=mergeG([hairTop,hairBk]);hairS.scale(0.94,1.1,1.03);hairS.translate(0,0.012,-0.006);
  const hairLb=new THREE.BoxGeometry(0.17,0.24,0.06);hairLb.translate(0,-0.07,-0.085);
  const hairShort=hairS,hairLong=mergeG([hairS.clone(),hairLb]);
  const scS=new THREE.SphereGeometry(0.122,14,10,Math.PI/2+0.95,Math.PI*2-1.9,0,Math.PI*0.78);scS.scale(0.95,1.1,1.02);
  const scD=new THREE.CylinderGeometry(0.1,0.135,0.17,12,1,true);scD.translate(0,-0.15,-0.035);const scT=new THREE.ConeGeometry(0.06,0.16,6);scT.rotateX(-0.25);scT.translate(0,-0.2,-0.1);
  const scarfG=mergeG([scS,scD,scT]);
  const eyeA=new THREE.SphereGeometry(0.014,6,4);eyeA.scale(1.2,0.8,0.6);eyeA.translate(-0.034,0.018,0.083);const eyeB=eyeA.clone();eyeB.translate(0.068,0,0);
  const browA=new THREE.BoxGeometry(0.034,0.007,0.01);browA.translate(-0.034,0.042,0.084);const browB=browA.clone();browB.translate(0.068,0,0);
  const mouth=new THREE.BoxGeometry(0.03,0.006,0.01);mouth.translate(0,-0.045,0.086);
  const eyesG=mergeG([eyeA,eyeB,browA,browB,mouth]);
  const doppiG=new THREE.CylinderGeometry(0.098,0.106,0.075,4,1);doppiG.rotateY(Math.PI/4);doppiG.translate(0,0.09,0);
  const capT=new THREE.SphereGeometry(0.112,12,6,0,Math.PI*2,0,Math.PI*0.5);capT.translate(0,0.02,0);const brim=new THREE.BoxGeometry(0.16,0.012,0.09);brim.translate(0,0.025,0.13);
  const capG=mergeG([capT,brim]);
  const thighC=new THREE.CylinderGeometry(0.083,0.064,0.46,8);thighC.translate(0,-0.23,0);const thighG=mergeG([thighC,new THREE.SphereGeometry(0.08,8,5)]);
  const shinC=new THREE.CylinderGeometry(0.06,0.044,0.45,8);shinC.translate(0,-0.225,0);const shinG=mergeG([shinC,new THREE.SphereGeometry(0.062,8,5)]);
  const shoeB=new THREE.BoxGeometry(0.09,0.065,0.23);shoeB.translate(0,-0.03,0.05);const toe=new THREE.CylinderGeometry(0.045,0.045,0.065,8,1,false,0,Math.PI);toe.rotateY(Math.PI/2);toe.translate(0,-0.03,0.165);const shoeG=mergeG([shoeB,toe]);
  const uarmC=new THREE.CylinderGeometry(0.054,0.045,0.3,8);uarmC.translate(0,-0.15,0);const dlt=new THREE.SphereGeometry(0.055,8,6);dlt.scale(1,0.9,0.95);dlt.translate(0,-0.01,0);const uarmG=mergeG([uarmC,dlt]);
  const farmC=new THREE.CylinderGeometry(0.044,0.035,0.26,8);farmC.translate(0,-0.13,0);const farmG=mergeG([farmC,new THREE.SphereGeometry(0.046,7,5)]);
  const handG=new THREE.SphereGeometry(0.045,7,5);handG.scale(0.75,1.25,0.55);handG.translate(0,-0.045,0);
  const skirtG=new THREE.CylinderGeometry(0.142,0.27,1,16,1,true);skirtG.scale(1,1,0.74);skirtG.translate(0,-0.5,0);
  const bagG=new THREE.BoxGeometry(0.22,0.28,0.07);bagG.translate(0,-0.2,0);
  const packG=new THREE.BoxGeometry(0.27,0.33,0.13);
  const mk=(g,n,dbl)=>{const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xffffff,side:dbl?THREE.DoubleSide:THREE.FrontSide}),n);
    m.frustumCulled=false;m.castShadow=true;const H=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++)m.setMatrixAt(i,H);scene.add(m);return m};
  const N=PED_N,N2=PED_N*2;
  pedParts={eyes:mk(eyesG,N),pelvis:mk(pelvisG,N),torso:mk(torsoG,N),neck:mk(neckG,N),head:mk(headG,N),hairS:mk(hairShort,N),hairL:mk(hairLong,N),scarf:mk(scarfG,N,true),doppi:mk(doppiG,N),cap:mk(capG,N),
    thigh:mk(thighG,N2),shin:mk(shinG,N2),shoe:mk(shoeG,N2),uarm:mk(uarmG,N2),farm:mk(farmG,N2),hand:mk(handG,N2),skirt:mk(skirtG,N,true),bag:mk(bagG,N),pack:mk(packG,N)};
  for(let i=0;i<PED_N;i++){
    const p={i,ph:rnd()*6,px:0,pz:0,stun:0,kx:0,kz:0,rh:0,t:rnd()*50};
    dressPed(p);
    // ~22% walk with a companion: the follower copies its leader's route
    if(i>0&&!PED[i-1].lead&&!PED[i-1].fol&&rnd()<0.28){p.lead=PED[i-1];PED[i-1].fol=p;p.v=p.lead.v}
    PED.push(p);if(!p.lead)spawnPed(p,true);
  }
  for(const k in pedParts)if(pedParts[k].instanceColor)pedParts[k].instanceColor.needsUpdate=true;
}
function dressPed(p){
  const C=h=>new THREE.Color(h).convertSRGBToLinear(),pk=a=>a[Math.floor(rnd()*a.length)],P2=pedParts,i=p.i;
  const r=rnd(),kind=r<0.1?'kid':r<0.24?'old':'adult',fem=rnd()<0.48;
  p.kind=kind;p.fem=fem;
  p.sc=kind==='kid'?0.62+rnd()*0.14:fem?0.91+rnd()*0.08:0.97+rnd()*0.09;
  p.w=(kind==='kid'?0.92:0.9)+rnd()*0.22+(kind==='old'?0.06:0);
  p.v=kind==='old'?0.75+rnd()*0.25:kind==='kid'?1.2+rnd()*0.5:1.12+rnd()*0.48;
  p.lean=kind==='old'?0.12+rnd()*0.08:0.03+rnd()*0.03;p.hs=kind==='kid'?1.14:1;
  const skin=C(pk(PP.skin));let torso,uarm,farm,legs,shoes=pk(PP.shoes),skirt=null,skirtL=0,head=null,hair=pk(PP.hair),hairT='S';
  if(kind==='kid'){
    const school=rnd()<0.5;torso=school?'#f4f4f2':pk(PP.kid);uarm=torso;farm=school?torso:'skin';
    if(fem&&rnd()<0.6){skirt=school?'#1d2a44':pk(PP.kid);skirtL=0.42;legs='skin';hairT='L'}else legs=school?'#1d2a44':pk(PP.jeans);
    p.pack=school||rnd()<0.3;
  }else if(!fem){
    const st=rnd();
    if(kind==='old'&&rnd()<0.5){torso=pk(PP.chapan);uarm=farm=torso;skirt=torso;skirtL=0.8;legs=pk(PP.pants)}
    else if(st<0.42){torso=pk(PP.shirt);uarm=farm=torso;legs=pk(PP.pants)}
    else if(st<0.7){torso=pk(PP.jacket);uarm=farm=torso;legs=pk(PP.pants)}
    else{torso=pk(PP.shirt.concat(PP.kid));uarm=torso;farm='skin';legs=rnd()<0.6?pk(PP.jeans):pk(PP.pants)}
    if(kind==='old'){hair=pk(PP.gray);if(rnd()<0.7)head='doppi'}else{const hw=rnd();if(hw<0.11)head='doppi';else if(hw<0.24)head='cap'}
  }else{
    hairT='L';
    if(kind==='old'||rnd()<0.62){ // traditional long dress (ko'ylak) over trousers (lozim), most with a headscarf
      torso=kind==='old'?pk(PP.dressOld):pk(PP.dress);uarm=farm=torso;skirt=torso;skirtL=0.74+rnd()*0.1;legs=rnd()<0.5?torso:pk(PP.pants);
      if(kind==='old'||rnd()<0.7)head='scarf';
    }else{torso=pk(PP.top);uarm=torso;farm=rnd()<0.5?torso:'skin';
      if(rnd()<0.45){skirt=pk(PP.pants.concat(PP.dress));skirtL=0.5+rnd()*0.25;legs=rnd()<0.5?'skin':'#2a2a2a'}else legs=pk(PP.jeans)}
    if(kind==='old')hair=pk(PP.gray);
  }
  p.bag=kind!=='kid'&&!p.pack&&rnd()<(fem?0.4:0.14);p.phone=kind==='adult'&&rnd()<0.1;
  p.skirtL=skirtL;p.head=head;p.hairT=head==='scarf'||head==='doppi'&&rnd()<0.5?'':hairT;
  const c=h=>h==='skin'?skin:C(h),set=(m,col,two)=>{if(two){m.setColorAt(i*2,col);m.setColorAt(i*2+1,col)}else m.setColorAt(i,col)};
  set(P2.torso,C(torso));set(P2.pelvis,c(skirt||legs));set(P2.neck,skin);set(P2.head,skin);set(P2.eyes,C(pk(['#1a1210','#24170f','#120d0b'])));
  set(P2.hairS,C(hair));set(P2.hairL,C(hair));set(P2.scarf,C(kind==='old'?pk(['#f4efe6','#e6e6e6','#d8d2c4']):pk(PP.scarf)));
  set(P2.doppi,C(pk(['#14161a','#1d3b2a','#2a1d14'])));set(P2.cap,C(pk(['#1d2226','#f2f0ea','#2f6fc0','#8c1f28'])));
  set(P2.thigh,c(legs),1);set(P2.shin,c(legs),1);set(P2.shoe,C(shoes),1);set(P2.uarm,c(uarm),1);set(P2.farm,c(farm),1);set(P2.hand,skin,1);
  if(skirt)set(P2.skirt,C(skirt));set(P2.bag,C(pk(PP.bag)));set(P2.pack,C(pk(PP.pack)));
}
function spawnAtZebra(p,initial){
  for(let t=0;t<80&&ZEB.length;t++){
    const z=ZEB[Math.floor(rnd()*ZEB.length)],d=Math.hypot(z.x-P.x,z.z-P.z);if(d>230||(!initial&&d<60))continue;
    const r=D.roads[z.r],f=r[5];let bv=-1,bs=0,bd=1e9;
    for(let k=0;k<f.length-2;k+=2){const q=segDist(z.x,z.z,f[k],f[k+1],f[k+2],f[k+3]);if(q[0]<bd){bd=q[0];bv=k;bs=q[3]*Math.hypot(f[k+2]-f[k],f[k+3]-f[k+1])}}
    if(bv<0)continue;
    Object.assign(p,{r:z.r,vi:bv,s:bs,dir:rnd()<0.5?1:-1,side:rnd()<0.5?1:-1,off:r[0]/2+(r[2]<=1?1.6:1.1),mode:'walk',cool:0,badT:0,chk:0.3});
    pedPos(p);if(nearBuilding(p.x,p.z,0.6))continue;
    if(!pedStartCross(p,z,true))continue;return true;
  }
  return false;
}
function pedStartCross(p,z,force){
  const vx=p.x-z.x,vz=p.z-z.z,a=vx*z.rx+vz*z.rz,al=Math.abs(vx*z.rz-vz*z.rx);
  if(!force&&(al>1.3||Math.abs(a)<z.w/2-0.5||Math.abs(a)>z.w/2+3.2))return false;
  if(Math.abs(a)<z.w/2-0.5)return false;
  p.sx=z.x+z.rx*a;p.sz=z.z+z.rz*a;p.ex=z.x-z.rx*a;p.ez=z.z-z.rz*a;p.x=p.sx;p.z=p.sz;p.zb=z;p.mode='wait';p.wt=0;return true;
}
function spawnPed(p,initial){
  p.mode='walk';p.cool=4+rnd()*8;p.stun=0;
  if(rnd()<0.28&&spawnAtZebra(p,initial)){p.rh=p.h;return true}
  p.mode='walk';
  const ci=Math.floor(P.x/RC),cj=Math.floor(P.z/RC);
  for(let t=0;t<60;t++){
    const a=rgrid.get(GK(ci+Math.floor((rnd()-0.5)*12),cj+Math.floor((rnd()-0.5)*12)));if(!a)continue;
    const s=rseg[a[Math.floor(rnd()*a.length)]],r=D.roads[s[4]];if(r[0]<7)continue;
    const f=r[5];let vi=-1;for(let k=0;k<f.length-2;k+=2)if(f[k]===s[0]&&f[k+1]===s[1]){vi=k;break}if(vi<0)continue;
    const L=Math.hypot(f[vi+2]-f[vi],f[vi+3]-f[vi+1]);if(L<2)continue;
    const idle=rnd()<(p.fol?0.3:0.14);
    Object.assign(p,{r:s[4],vi,s:rnd()*L,dir:rnd()<0.5?1:-1,side:rnd()<0.5?1:-1,off:r[0]/2+(r[2]<=1?1.6:1.1)+(rnd()-0.5)*0.6+(idle?0.7:0)});
    pedPos(p);
    const d=Math.hypot(p.x-P.x,p.z-P.z);if(!initial&&d<60)continue;if(nearBuilding(p.x,p.z,0.6)||pedOnRoad(p))continue;p.badT=0;p.chk=rnd()*0.3;
    if(idle){p.mode='idle';p.it=15+rnd()*45;p.h+=(rnd()-0.5)*2}
    p.rh=p.h;return true;
  }
  return false;
}
// at a junction: turn the corner onto the crossing street's pavement (if it has one) or walk back
function pedCorner(p,nr){
  const r=nr.road,ri=nr.s[4];
  if(r[0]>=7&&rnd()<0.7){
    const f=r[5],s=nr.s;let vi=-1;for(let k=0;k<f.length-2;k+=2)if(f[k]===s[0]&&f[k+1]===s[1]){vi=k;break}
    if(vi>=0){const L=Math.hypot(s[2]-s[0],s[3]-s[1])||1,ux=(s[2]-s[0])/L,uz=(s[3]-s[1])/L;
      const v=-(p.x-s[0])*uz+(p.z-s[1])*ux,t=(p.x-s[0])*ux+(p.z-s[1])*uz,old=p.r;
      Object.assign(p,{r:ri,vi,s:Math.max(0,Math.min(L,t)),side:v>0?1:-1,off:r[0]/2+(r[2]<=1?1.6:1.1)+(rnd()-0.5)*0.4,dir:rnd()<0.5?1:-1});
      pedPos(p);
      const qx=p.x+Math.sin(p.h)*3,qz=p.z+Math.cos(p.h)*3,q=nearestRoad(qx,qz,24);if(q&&q.s[4]===old&&q.d<q.road[0]/2+0.5){p.dir*=-1;pedPos(p)}
      p.cool=Math.max(p.cool,6);p.badT=0;return}
  }
  p.dir*=-1;pedPos(p);p.badT=0;
}
function pedOnRoad(p){const nr=nearestRoad(p.x,p.z,24);return !!(nr&&nr.s[4]!==p.r&&nr.d<nr.road[0]/2+0.3)}
function pedPos(p){
  const f=D.roads[p.r][5],ax=f[p.vi],az=f[p.vi+1],bx=f[p.vi+2],bz=f[p.vi+3],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L;
  p.L=L;p.x=ax+ux*p.s-uz*p.off*p.side;p.z=az+uz*p.s+ux*p.off*p.side;p.h=Math.atan2(ux*p.dir,uz*p.dir);
}
// a companion stays at its leader's shoulder (walking, waiting, crossing) or faces it (chatting)
function followPed(p,dt){
  const l=p.lead;p.mode=l.mode==='idle'?'idle':'walkF';p.stun=l.stun;
  if(l.mode==='idle'){p.x=l.x+Math.sin(l.h)*0.95;p.z=l.z+Math.cos(l.h)*0.95;p.h=l.h+Math.PI}
  else{const rx=Math.cos(l.rh),rz=-Math.sin(l.rh),sd=l.mode==='walk'?-l.side*l.dir:1;p.x=l.x+rx*0.62*sd;p.z=l.z+rz*0.62*sd;p.h=l.rh}
  if(pedOnRoad(p)&&l.mode==='walk'){p.x=l.x-Math.cos(l.rh)*0.62*(-l.side*l.dir);p.z=l.z+Math.sin(l.rh)*0.62*(-l.side*l.dir)}
  p.moving=l.moving;p.ph=l.ph+0.9;
}
const _pM=new THREE.Matrix4(),_pS=new THREE.Matrix4(),_pH=new THREE.Matrix4(),_pA=new THREE.Matrix4(),_pB=new THREE.Matrix4(),_pC=new THREE.Matrix4(),_pL=new THREE.Matrix4(),
  _peu=new THREE.Euler(),_pv=new THREE.Vector3(),_pq=new THREE.Quaternion(),_psc=new THREE.Vector3(),_psv=new THREE.Vector3(),_UP=new THREE.Vector3(0,1,0),_pHID=new THREE.Matrix4().makeScale(0,0,0);
// out = parent * T(x,y,z) * R(a,b,c) [* S(sx,sy,sz)]
function pJ(out,par,x,y,z,a,b,c,sx,sy,sz){_pL.makeRotationFromEuler(_peu.set(a,b||0,c||0));if(sx!==undefined){_psv.set(sx,sy,sz);_pL.scale(_psv)}_pL.setPosition(x,y,z);return out.multiplyMatrices(par,_pL)}
function pedPose(p){
  const P2=pedParts,i=p.i,mv=p.moving,t=p.t;
  const amp=mv?Math.min(1.3,Math.max(0.55,p.v/1.35)):0,phi=p.ph,aL=phi,aR=phi+Math.PI;
  const bob=mv?0.022*amp*Math.cos(2*phi):0,twist=mv?0.08*amp*Math.sin(phi):0;
  const scared=p.stun>0.2&&!mv,waiting=p.mode==='wait',talk=p.mode==='idle'&&(p.fol||p.lead),phone=p.phone&&!mv;
  _pv.set(p.x+p.kx,0.13+bob*p.sc,p.z+p.kz);_pq.setFromAxisAngle(_UP,p.rh);_psc.set(p.sc*p.w,p.sc,p.sc*p.w);_pM.compose(_pv,_pq,_psc);
  const sway=mv?0:0.018*Math.sin(t*0.7+p.ph);
  P2.pelvis.setMatrixAt(i,pJ(_pA,_pM,sway,0.97,0,0,-twist*0.6,0));
  pJ(_pS,_pM,sway*0.6,1.0,0,p.lean+(mv?0.03*amp:0),twist,-sway*0.6);P2.torso.setMatrixAt(i,_pS);
  P2.neck.setMatrixAt(i,pJ(_pA,_pS,0,0.56,0,0,0,0));
  let hy=-twist,hp=0,hr=0;
  if(waiting)hy+=0.75*Math.sin(t*0.9+p.ph);else if(p.mode==='idle'&&!talk)hy+=0.5*Math.sin(t*0.35+p.ph);else if(talk)hy+=0.15*Math.sin(t*0.6+p.ph);
  if(phone){hr=0.18;hp=0.1}if(scared)hp=-0.15;
  pJ(_pH,_pS,0,0.69,0.01,hp-p.lean*0.7,hy,hr,p.hs,p.hs,p.hs);P2.head.setMatrixAt(i,_pH);P2.eyes.setMatrixAt(i,_pH);
  if(p.hairT==='S')P2.hairS.setMatrixAt(i,_pH);else if(p.hairT==='L')P2.hairL.setMatrixAt(i,_pH);
  if(p.head==='scarf')P2.scarf.setMatrixAt(i,_pH);else if(p.head==='doppi')P2.doppi.setMatrixAt(i,_pH);else if(p.head==='cap')P2.cap.setMatrixAt(i,_pH);
  // arms
  const Aa=0.42*amp;
  for(let sd=0;sd<2;sd++){const sg=sd?1:-1,a=sd?aR:aL;
    let ua=mv?Aa*Math.sin(sd?aL:aR)*-1:0.04,el=mv?-0.2+Math.min(0,ua)*0.9:-0.14,ab=sg*(0.07+(p.w-1)*0.2),uy=0;
    if(!mv&&!scared)ua+=0.03*Math.sin(t*0.8+sd);
    if(talk&&sd===1){const g=Math.max(0,Math.sin(t*1.6+p.ph));ua=-0.25*g;el=-0.5-0.7*g;ab=0.12}
    if(phone&&sd===1){ua=-0.45;ab=0.5;el=-2.3;uy=-0.5}
    if(p.bag&&sd===1&&!phone){el=Math.max(el,-0.1);ab=sg*0.12}
    if(scared){ua=-1.15;el=-1.2;ab=sg*0.35}
    if(p.pack&&mv)ua*=0.7;
    pJ(_pA,_pS,sg*0.18,0.435,0,ua,uy,ab);P2.uarm.setMatrixAt(i*2+sd,_pA);
    pJ(_pB,_pA,0,-0.3,0,el,0,0);P2.farm.setMatrixAt(i*2+sd,_pB);
    pJ(_pC,_pB,0,-0.26,0,0,0,0);P2.hand.setMatrixAt(i*2+sd,_pC);
    if(sd===1&&p.bag){if(!phone&&!scared)P2.bag.setMatrixAt(i,pJ(_pA,_pC,0,-0.02,0,-ua-el,0,-ab));else P2.bag.setMatrixAt(i,_pHID)}
  }
  if(p.pack)P2.pack.setMatrixAt(i,pJ(_pA,_pS,0,0.3,-0.17,0,0,0));
  // legs: hip flexion, knee flex peaking in swing, foot kept level
  for(let sd=0;sd<2;sd++){const sg=sd?1:-1,a=sd?aR:aL;
    const th=mv?-0.42*amp*Math.sin(a):(sd?0.02:-0.02)+sway*0.5*sg,kn=mv?0.06+0.95*amp*Math.pow(Math.max(0,Math.cos(a+0.25)),2):0.03;
    pJ(_pA,_pM,sg*0.09+sway,0.97,0,th,0,sg*0.02);P2.thigh.setMatrixAt(i*2+sd,_pA);
    pJ(_pB,_pA,0,-0.46,0,kn,0,0);P2.shin.setMatrixAt(i*2+sd,_pB);
    P2.shoe.setMatrixAt(i*2+sd,pJ(_pC,_pB,0,-0.45,0,-(th+kn)*0.92,0,0));
  }
  if(p.skirtL){const sp=1+(mv?0.22*amp*Math.abs(Math.sin(phi)):0);P2.skirt.setMatrixAt(i,pJ(_pA,_pM,sway,1.04,0,mv?0.04*amp*Math.sin(2*phi):0,-twist*0.5,0,sp,p.skirtL,1+(sp-1)*1.4))}
}
function stepPeds(dt){
  if(!pedParts)return;pedHitCd-=dt;pedFrame++;
  const sp=Math.hypot(P.vx,P.vz);
  for(const p of PED){
    p.t+=dt;
    if(p.lead){followPed(p,dt);p.rh=p.h;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d>150&&(pedFrame+p.i)%3)continue;pedPose(p);continue}
    if(p.stun>0)p.stun-=dt;
    // dodge the player's car
    const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);
    if(d<2.3&&sp>1.5){const k=(2.3-d)/2.3;p.kx+=dx/(d||1)*k*3;p.kz+=dz/(d||1)*k*3;p.stun=1.5;
      if(pedHitCd<=0&&sp>4){pedHitCd=3;P.vx*=0.55;P.vz*=0.55;addFine('ped',200000,'Наезд на тротуар рядом с пешеходом');penal(1,'Пешеход испугался')}}
    else if(d<9&&sp>3){const fx=Math.sin(P.h),fz=Math.cos(P.h);if(-(dx*fx+dz*fz)<0&&Math.abs(dx*fz-dz*fx)<2.2)p.stun=Math.max(p.stun,0.6)}
    p.kx*=Math.exp(-dt*3);p.kz*=Math.exp(-dt*3);
    let moving=p.stun<=0;
    if(p.mode==='idle'){moving=false;p.it-=dt;if(p.it<=0){p.mode='walk';p.cool=10;pedPos(p)}}
    else if(p.mode==='wait'){
      p.wt+=dt;const z=p.zb,st=sigState(SIG[z.sig],z.grp),carNear=Math.hypot(P.x-z.x,P.z-z.z)<10&&sp>2;
      p.x=p.sx;p.z=p.sz;p.h=Math.atan2(p.ex-p.sx,p.ez-p.sz);moving=false;
      if(st==='r'&&!sigArrow(SIG[z.sig],z.grp)&&!carNear&&p.stun<=0)p.mode='cross';else if(p.wt>35){p.mode='walk';p.cool=15}
    }else if(p.mode==='cross'){
      const ex=p.ex-p.x,ez=p.ez-p.z,dl=Math.hypot(ex,ez);
      if(moving){const st=p.v*1.15*dt;if(dl<=st){p.side*=-1;p.mode='walk';p.cool=25;pedPos(p)}else{p.x+=ex/dl*st;p.z+=ez/dl*st;p.h=Math.atan2(ex,ez);p.ph+=p.v*1.15*dt*2*Math.PI/(1.35*p.sc)}}
      if(p.mode==='cross'&&d<5&&sp>4&&pedHitCd<=0){pedHitCd=3;addFine('zebra',250000,'Проезд мимо пешехода на зебре');penal(0.8,'Опасная езда у перехода')}
    }else if(moving){
      p.s+=p.dir*p.v*dt;const f=D.roads[p.r][5];
      if(p.s>p.L){if(p.vi+4<f.length){p.s-=p.L;p.vi+=2}else{p.s=p.L;p.dir=-1}}
      else if(p.s<0){if(p.vi>=2){p.vi-=2;const L2=Math.hypot(f[p.vi+2]-f[p.vi],f[p.vi+3]-f[p.vi+1]);p.s+=L2}else{p.s=0;p.dir=1}}
      p.ph+=p.v*dt*2*Math.PI/(1.35*p.sc);
    }
    if(p.mode==='walk'){
      pedPos(p);
      p.chk-=dt;if(p.chk<=0){p.chk=0.3;p.cool-=0.3;
        {const ax=p.x+Math.sin(p.h)*1.3,az=p.z+Math.cos(p.h)*1.3,nr=nearestRoad(ax,az,24);if(nr&&nr.s[4]!==p.r&&nr.d<nr.road[0]/2+0.5)pedCorner(p,nr)}
        if(pedOnRoad(p)){p.badT+=0.3;if(p.badT>1.2){p.dir*=-1;p.badT=0}}else p.badT=0;
        if(p.cool<=0){const a=zebGrid.get(GK(Math.floor(p.x/50),Math.floor(p.z/50)));if(a)for(const zi of a){const z=ZEB[zi];if(z.r===p.r&&pedStartCross(p,z,false)){if(rnd()<0.35){p.mode='walk';p.cool=12}break}}}
      }
    }
    if(d>300){spawnPed(p,false);if(p.mode==='walk')pedPos(p)}
    p.moving=moving&&p.mode!=='wait'&&p.mode!=='idle';
    let dh=p.h-p.rh;dh=Math.atan2(Math.sin(dh),Math.cos(dh));p.rh+=dh*Math.min(1,dt*7);
    if(d>150&&(pedFrame+p.i)%3)continue;
    pedPose(p);
  }
  for(const k in pedParts)pedParts[k].instanceMatrix.needsUpdate=true;
}
